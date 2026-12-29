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
export function hardWords(attempts: AttemptRecord[], items: ContentItem[], adventureHelp: Record<string, string> = {}): string[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const clean = new Map<string, number>();
  // Taken in order of time, so reading a word before it was hard does not count.
  const waiting = Object.entries(adventureHelp)
    .map(([word, at]) => ({ word: keyOf(word), at }))
    .filter((h) => h.word.length >= 3)
    .sort((a, b) => a.at.localeCompare(b.at));
  const addHelp = (until?: string) => {
    while (waiting.length > 0 && (until === undefined || waiting[0]!.at <= until)) {
      const { word } = waiting.shift()!;
      clean.delete(word);
      clean.set(word, 0);
    }
  };
  for (const attempt of attempts.slice(-RECENT_ATTEMPTS)) {
    addHelp(attempt.ts);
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
  addHelp();
  return [...clean.keys()].reverse().slice(0, MOST_WORDS);
}
