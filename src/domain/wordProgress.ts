import { bareWordsIn } from '../content/bareWords';
import type { ContentItem, GameState, WordProgress } from './types';

type Words = Record<string, WordProgress>;

const READY_TEXTS = 3;
const READY_DAYS = 2;
/** Times a word is read without nikud before it joins the collection. */
export const KNOWN_READS = 3;

export const isKnown = (w?: WordProgress) => (w?.bareReads ?? 0) >= KNOWN_READS;
/** Met often enough with nikud, and without asking for help. */
const isReady = (w?: WordProgress) => (w?.texts ?? 0) >= READY_TEXTS && (w?.days ?? 0) >= READY_DAYS;

export function knownWords(words: Words): string[] {
  return Object.keys(words).filter((id) => isKnown(words[id]));
}

/** Its text is only an instruction, the same in every game. */
const hasOwnText = (item: ContentItem) => item.type !== 'match_pairs';

/**
 * Which words of this item appear without nikud. Known words always do. A few
 * others are practised with them, so the text gets harder only as fast as the
 * child's own collection grows.
 */
export function chooseBareWords(item: ContentItem, state: GameState): string[] {
  const mode = state.settings.nikud;
  if (mode === 'full' || !hasOwnText(item)) return [];
  const ids = bareWordsIn(item.text);
  if (mode === 'advanced' || item.type === 'bare_word') return ids;

  const { words } = state.progress;
  const known = ids.filter((id) => isKnown(words[id]));
  const total = knownWords(words).length;
  const practice = total >= 30 ? 3 : total >= 10 ? 2 : 1;
  const next = ids
    .filter((id) => !isKnown(words[id]) && isReady(words[id]))
    // Finish the words that were already started.
    .sort((a, b) => words[b]!.bareReads - words[a]!.bareReads)
    .slice(0, practice);
  return [...known, ...next];
}

/** Word and picture games open for familiar words, and for all once a few are known. */
export function isWordGameOpen(item: ContentItem, state: GameState): boolean {
  if (item.type !== 'bare_word') return true;
  if (state.settings.nikud === 'full') return false;
  const { words } = state.progress;
  return state.settings.nikud === 'advanced' || knownWords(words).length >= 5 || bareWordsIn(item.text).some((id) => isReady(words[id]));
}

export interface WordReading {
  /** What was really on screen. A riddle may be solved before all its clues are open. */
  shownText: string;
  /** Shown without nikud. */
  bare: string[];
  /** The child brought the nikud back, or asked for help with the word. */
  helped: string[];
  /** The nikud of the whole text was brought back. */
  glasses: boolean;
  day: string;
}

export function recordWords(words: Words, item: ContentItem, reading: WordReading): Words {
  if (!hasOwnText(item)) return words;
  const next = { ...words };
  for (const id of bareWordsIn(reading.shownText)) {
    const w = next[id] ?? { texts: 0, days: 0, lastDay: '', bareReads: 0 };
    const newDay = w.lastDay !== reading.day;
    if (reading.helped.includes(id)) {
      // The word quietly returns to nikud, and will be tried again later.
      next[id] = { texts: 0, days: 0, lastDay: reading.day, bareReads: 0 };
    } else if (reading.bare.includes(id)) {
      if (reading.glasses) continue;
      // Finding the right picture is stronger evidence than reading past the word.
      next[id] = { ...w, bareReads: w.bareReads + (item.type === 'bare_word' ? 2 : 1), lastDay: reading.day };
    } else {
      next[id] = { ...w, texts: w.texts + 1, days: w.days + (newDay ? 1 : 0), lastDay: reading.day };
    }
  }
  return next;
}
