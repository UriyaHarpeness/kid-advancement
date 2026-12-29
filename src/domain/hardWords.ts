import { findBareWord, HEBREW_WORD, stripNikud } from '../content/bareWords';
import type { AttemptRecord, ContentItem } from './types';

/** Older help says little about today. */
const RECENT_ATTEMPTS = 60;
/** Times a word is read without help before it is no longer practised. */
const CLEAN_READS = 2;
const MOST_WORDS = 12;
const PREFIX_LETTERS = /^[והבלכשמ]{1,3}$/;

/** One key for all the forms of a listed word, and the plain letters for any other. */
const keyOf = (word: string) => findBareWord(word)?.id ?? stripNikud(word);
const keysIn = (text: string) => [...new Set((text.match(HEBREW_WORD) ?? []).map(keyOf))];

/** Also finds וְהַמִּגְדַּלּוֹר for מִגְדַּלּוֹר. */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.length >= 3 && long.endsWith(short) && PREFIX_LETTERS.test(long.slice(0, -short.length));
}

export function hasWord(item: ContentItem, words: string[]): boolean {
  if (words.length === 0 || item.type === 'match_pairs') return false;
  const keys = keysIn(item.text);
  return words.some((w) => keys.some((k) => sameWord(k, w)));
}

/** Words the child asked for help with and has not yet read alone, newest first. */
export function hardWords(attempts: AttemptRecord[], items: ContentItem[], extraWords: string[] = []): string[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const clean = new Map<string, number>();
  for (const raw of extraWords) {
    const k = keyOf(raw);
    if (k.length >= 3) clean.set(k, 0);
  }
  for (const attempt of attempts.slice(-RECENT_ATTEMPTS)) {
    const helped = [...attempt.decodedWords.map(keyOf), ...(attempt.revealedWords ?? [])].filter((w) => w.length >= 3);
    const item = byId.get(attempt.questionId);
    for (const [word, reads] of [...clean]) {
      if (helped.some((h) => sameWord(h, word))) clean.delete(word);
      else if (item && hasWord(item, [word])) {
        if (reads + 1 >= CLEAN_READS) clean.delete(word);
        else clean.set(word, reads + 1);
      }
    }
    for (const word of helped) clean.set(word, 0);
  }
  return [...clean.keys()].reverse().slice(0, MOST_WORDS);
}
