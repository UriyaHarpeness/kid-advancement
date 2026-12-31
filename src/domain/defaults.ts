import { dayOf } from './day';
import { CHARACTERS } from '../characters';
import type { CharacterDef } from '../characters/types';
import type { CharacterSave, GameState, GenderAddressing } from './types';

/** Raise it together with a new step in `storage/migrations.ts`. */
export const CURRENT_SCHEMA_VERSION = 2;

function newCharacter(character: CharacterDef, iso: string): CharacterSave {
  return {
    pet: {
      name: character.defaultName,
      xp: 0,
      level: 1,
      lastPlayedAt: iso,
      lastFedAt: iso,
      nameChosen: false,
    },
    appearance: { ...character.defaultAppearance },
    equipped: { hat: null, face: null, body: null, hand: null, background: 'sunny_garden', roomToys: [] },
  };
}

export function createDefaultGameState(now: Date = new Date()): GameState {
  const iso = now.toISOString();
  const first = CHARACTERS[0]!;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    activeCharacter: first.id,
    parkedCharacters: {},
    ...newCharacter(first, iso),
    inventory: {
      ownedItems: ['sunny_garden'],
      unlockedStoryIds: [],
      unlockedStickers: [],
      foundEndings: [],
      pantry: { food_carrot: 2 },
      giftCoins: 0,
      endingPaths: {},
    },
    wallet: { balance: 0, ledger: [] },
    settings: {
      difficulty: 'mixed',
      activityMode: 'mixed',
      adaptiveDifficulty: true,
      readingDelaySeconds: 'auto',
      decodingHelperEnabled: true,
      soundEnabled: true,
      wordAudioEnabled: true,
      fontScale: 1.0,
      lineHeight: 2.0,
      addressing: 'male',
      petGender: 'male',
      hiddenQuestionIds: [],
      reviewedQuestionIds: [],
      reviewedOnly: false,
      allowRepeats: false,
      nikud: 'auto',
      focusSkill: null,
      focusPattern: null,
    },
    progress: {
      done: {},
      words: {},
      dailyMission: { date: dayOf(now), completed: 0, target: 3, claimed: false },
      streak: 0,
      reviewQueue: [],
      bookmarks: {},
      trails: {},
      adventureHelp: {},
    },
    attempts: [],
    lastBackupAt: null,
    customQuestions: [],
  };
}

export function characterGender(state: GameState, id: string): GenderAddressing {
  if (id === state.activeCharacter) return state.settings.petGender;
  return state.parkedCharacters[id]?.petGender ?? 'male';
}

export function setCharacterGender(
  state: GameState,
  character: CharacterDef,
  petGender: GenderAddressing,
  now: Date = new Date(),
): GameState {
  if (character.id === state.activeCharacter) {
    return { ...state, settings: { ...state.settings, petGender } };
  }
  const existing = state.parkedCharacters[character.id] ?? newCharacter(character, now.toISOString());
  return {
    ...state,
    parkedCharacters: { ...state.parkedCharacters, [character.id]: { ...existing, petGender } },
  };
}

/**
 * Puts another companion on screen. Each keeps its own name, look and growth.
 * What was read, the coins and the settings belong to the child and stay.
 */
export function switchCharacter(state: GameState, next: CharacterDef, now: Date = new Date()): GameState {
  if (next.id === state.activeCharacter) return state;
  const { [next.id]: returning, ...others } = state.parkedCharacters;
  const { pet, appearance, equipped } = state;
  return {
    ...state,
    ...newCharacter(next, now.toISOString()),
    ...(returning && { pet: returning.pet, appearance: returning.appearance, equipped: returning.equipped }),
    settings: { ...state.settings, petGender: returning?.petGender ?? 'male' },
    activeCharacter: next.id,
    parkedCharacters: { ...others, [state.activeCharacter]: { pet, appearance, equipped, petGender: state.settings.petGender } },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Missing or broken fields get the default. Unknown fields are kept, never dropped. */
function fill<T>(base: T, raw: unknown): T {
  if (Array.isArray(base)) return Array.isArray(raw) ? (raw as T) : base;
  if (isObject(base)) {
    if (!isObject(raw)) return base;
    const merged: Record<string, unknown> = { ...raw };
    for (const key of Object.keys(base)) merged[key] = fill(base[key], raw[key]);
    return merged as T;
  }
  return raw === undefined || (raw === null && base !== null) ? base : (raw as T);
}

export function mergeWithDefaults(partial: unknown): GameState {
  const merged = fill(createDefaultGameState(), partial);
  const pantry = (partial as Partial<GameState> | null)?.inventory?.pantry;
  // Food that is not in the save was eaten, so the starting food is not given again.
  if (isObject(pantry)) merged.inventory.pantry = { ...pantry };
  return merged;
}
