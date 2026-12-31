import { HEBREW_WORD, stripNikud } from '../content/bareWords';
import type { AttemptRecord, ContentItem, LetterPattern } from './types';

const LETTER = /[\u05D0-\u05EA][\u0591-\u05BD\u05BF-\u05C7]*/g;
const SHVA = '\u05B0';
const DAGESH = '\u05BC';
const FULL_VOWEL = /[\u05B1-\u05BB\u05C7]/;
const isShuruk = (l: string) => l[0] === 'ו' && l.includes(DAGESH) && !FULL_VOWEL.test(l) && !l.includes(SHVA);

/** What can make a vowelled word hard to decode. Each test gets the letters with their marks. */
const TESTS: Record<LetterPattern, (letters: string[]) => boolean> = {
  shva_start: (l) => l[0]!.includes(SHVA),
  shva_middle: (l) => l.slice(1, -1).some((x) => x.includes(SHVA)),
  hataf: (l) => l.some((x) => /[\u05B1-\u05B3]/.test(x)),
  soft_letters: (l) => l.some((x, i) => i > 0 && 'בכפ'.includes(x[0]!) && !x.includes(DAGESH)),
  sin: (l) => l.some((x) => x.includes('\u05C2')),
  vav_vowel: (l) => l.some((x) => isShuruk(x) || (x[0] === 'ו' && x.includes('\u05B9'))),
  final_letter: (l) => 'ךםןףץ'.includes(l[l.length - 1]![0]!),
  stolen_patah: (l) => /^[חעה]/.test(l[l.length - 1]!) && l[l.length - 1]!.includes('\u05B7'),
  long_word: (l) => l.filter((x) => FULL_VOWEL.test(x) || isShuruk(x)).length >= 4,
};
export const LETTER_PATTERNS = Object.keys(TESTS) as LetterPattern[];

export function hasPattern(word: string, pattern: LetterPattern): boolean {
  const letters = word.normalize('NFD').match(LETTER) ?? [];
  return letters.length > 1 && TESTS[pattern](letters);
}

const wordsIn = (text: string) => [...new Set(text.match(HEBREW_WORD) ?? [])];

/** The part of the words in a text that have the pattern. */
export function patternShare(text: string, pattern: LetterPattern): number {
  const words = wordsIn(text);
  return words.length === 0 ? 0 : words.filter((w) => hasPattern(w, pattern)).length / words.length;
}

export interface PatternStat {
  pattern: LetterPattern;
  seen: number;
  helped: number;
  /** Words that needed help, newest first. */
  examples: string[];
  /** Needs help clearly more often than the other words. */
  weak: boolean;
}

const RECENT_ATTEMPTS = 80;
const ENOUGH_WORDS = 3;
const CLEARLY_MORE = 1.4;

/**
 * Compares words with a pattern to all the words. It knows only what the child
 * asked help with, so a word misread in silence is not counted.
 */
export function patternStats(attempts: AttemptRecord[], items: ContentItem[]): PatternStat[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const seen: string[] = [];
  const helped: string[] = [];
  for (const attempt of attempts.slice(-RECENT_ATTEMPTS)) {
    const item = byId.get(attempt.questionId);
    if (!item) continue;
    const asked = new Set(attempt.decodedWords.map(stripNikud));
    for (const word of wordsIn(item.text)) {
      seen.push(word);
      if (asked.has(stripNikud(word))) helped.push(word);
    }
  }
  const usual = seen.length ? helped.length / seen.length : 0;
  return LETTER_PATTERNS.map((pattern) => {
    const mine = helped.filter((w) => hasPattern(w, pattern));
    const total = seen.filter((w) => hasPattern(w, pattern)).length;
    const examples = [...new Set(mine.reverse())];
    return {
      pattern,
      seen: total,
      helped: mine.length,
      examples: examples.slice(0, 4),
      weak: examples.length >= ENOUGH_WORDS && mine.length / total >= usual * CLEARLY_MORE,
    };
  }).sort((a, b) => b.helped / (b.seen || 1) - a.helped / (a.seen || 1));
}

/** The third of the items that give the most practice, or none when the pattern is not there. */
export function richestIn(items: ContentItem[], pattern: LetterPattern): ContentItem[] {
  return items
    .map((item) => ({ item, share: patternShare(item.text, pattern) }))
    .filter((x) => x.share > 0)
    .sort((a, b) => b.share - a.share)
    .slice(0, Math.ceil(items.length / 3))
    .map((x) => x.item);
}
