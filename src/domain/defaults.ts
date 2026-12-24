import type { GameState } from './types';

export const CURRENT_SCHEMA_VERSION = 1;

export function createDefaultGameState(now: Date = new Date()): GameState {
  const iso = now.toISOString();
  const dateOnly = iso.slice(0, 10);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    pet: {
      name: 'קְפִיצִי',
      xp: 0,
      level: 1,
      happiness: 100,
      fullness: 80,
      energy: 100,
      lastPlayedAt: iso,
      nameChosen: false,
    },
    appearance: {
      furColor: '#f4f1ea',
      secondaryColor: '#ffffff',
      innerEarColor: '#f7b2c4',
      eyeColor: '#3d2c2e',
      earStyle: 'upright',
      furPattern: 'belly',
    },
    equipped: {
      hat: null,
      face: null,
      body: null,
      hand: null,
      background: 'sunny_garden',
      roomToys: [],
    },
    inventory: {
      ownedItems: ['sunny_garden'],
      unlockedStoryIds: [],
      unlockedStickers: [],
      foundEndings: [],
      pantry: { food_carrot: 2 },
    },
    wallet: {
      balance: 0,
      ledger: [],
    },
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
      hiddenQuestionIds: [],
      reviewedQuestionIds: [],
      reviewedOnly: false,
    },
    progress: {
      shuffleBags: { easy: [], medium: [], hard: [] },
      dailyMission: {
        date: dateOnly,
        completed: 0,
        target: 3,
        claimed: false,
      },
      streak: 0,
      reviewQueue: [],
    },
    attempts: [],
  };
}

export function mergeWithDefaults(partial: unknown): GameState {
  const base = createDefaultGameState();
  if (!partial || typeof partial !== 'object') {
    return base;
  }

  const raw = partial as Partial<GameState>;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    pet: { ...base.pet, ...(raw.pet ?? {}) },
    appearance: { ...base.appearance, ...(raw.appearance ?? {}) },
    equipped: {
      ...base.equipped,
      ...(raw.equipped ?? {}),
      roomToys: Array.isArray(raw.equipped?.roomToys)
        ? raw.equipped.roomToys
        : base.equipped.roomToys,
    },
    inventory: {
      ownedItems: Array.isArray(raw.inventory?.ownedItems)
        ? raw.inventory.ownedItems
        : base.inventory.ownedItems,
      unlockedStoryIds: Array.isArray(raw.inventory?.unlockedStoryIds)
        ? raw.inventory.unlockedStoryIds
        : base.inventory.unlockedStoryIds,
      unlockedStickers: Array.isArray(raw.inventory?.unlockedStickers)
        ? raw.inventory.unlockedStickers
        : base.inventory.unlockedStickers,
      foundEndings: Array.isArray(raw.inventory?.foundEndings) ? raw.inventory.foundEndings : [],
      pantry: { ...(raw.inventory?.pantry ?? base.inventory.pantry) },
    },
    wallet: {
      balance:
        typeof raw.wallet?.balance === 'number'
          ? raw.wallet.balance
          : base.wallet.balance,
      ledger: Array.isArray(raw.wallet?.ledger)
        ? raw.wallet.ledger
        : base.wallet.ledger,
    },
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
      hiddenQuestionIds: Array.isArray(raw.settings?.hiddenQuestionIds)
        ? raw.settings.hiddenQuestionIds
        : base.settings.hiddenQuestionIds,
      reviewedQuestionIds: Array.isArray(raw.settings?.reviewedQuestionIds)
        ? raw.settings.reviewedQuestionIds
        : base.settings.reviewedQuestionIds,
    },
    progress: {
      shuffleBags: {
        easy: Array.isArray(raw.progress?.shuffleBags?.easy)
          ? raw.progress.shuffleBags.easy
          : base.progress.shuffleBags.easy,
        medium: Array.isArray(raw.progress?.shuffleBags?.medium)
          ? raw.progress.shuffleBags.medium
          : base.progress.shuffleBags.medium,
        hard: Array.isArray(raw.progress?.shuffleBags?.hard)
          ? raw.progress.shuffleBags.hard
          : base.progress.shuffleBags.hard,
      },
      dailyMission: {
        ...base.progress.dailyMission,
        ...(raw.progress?.dailyMission ?? {}),
      },
      streak:
        typeof raw.progress?.streak === 'number'
          ? raw.progress.streak
          : base.progress.streak,
      reviewQueue: Array.isArray(raw.progress?.reviewQueue)
        ? raw.progress.reviewQueue
        : base.progress.reviewQueue,
    },
    attempts: Array.isArray(raw.attempts) ? raw.attempts : base.attempts,
  };
}
