import { describe, expect, it } from 'vitest';
import { ALL_CONTENT_ITEMS } from './index';
import { BARE_WORDS, bareWordsIn, findBareWord, HEBREW_WORD, stripNikud } from './bareWords';
import { checkHebrewNikud } from './validator';
import { createDefaultGameState } from '../domain/defaults';
import { selectNextItem } from '../domain/progression';
import type { ContentItem } from '../domain/types';
import { chooseBareWords, knownWords, recordWords, type WordReading } from '../domain/wordProgress';

/** Written with an extra letter when there is no nikud (אוכל, לדרוך, מיהר), so there is no clash. */
const SPELLED_APART = ['אֹכֶל', 'לִדְרֹךְ', 'מִהֵר'];
/** The same noun before another noun (בַּחֲדַר הַשֵּׁנָה, דַּג זָהָב): the vowels differ, the meaning does not. */
const CONSTRUCT_FORMS = ['בַּחֲדַר', 'דַּג'];
const allWords = new Set(ALL_CONTENT_ITEMS.flatMap((i) => i.text.match(HEBREW_WORD) ?? []));

describe('words without nikud', () => {
  it('finds a word behind its prefixes, with the usual spelling', () => {
    expect(findBareWord('וְהַיָּרֵחַ')).toEqual({ id: 'ירח', bare: 'והירח' });
    expect(findBareWord('בַּגִּנָּה')).toEqual({ id: 'גינה', bare: 'בגינה' });
    expect(findBareWord('סֵפֶר')).toBeNull();
    expect(findBareWord('מִיָּד')).toBeNull();
  });

  it('only holds words that are met in enough texts to become familiar, with valid nikud', () => {
    const texts = new Map<string, number>();
    for (const i of ALL_CONTENT_ITEMS) for (const id of bareWordsIn(i.text)) texts.set(id, (texts.get(id) ?? 0) + 1);
    expect([...BARE_WORDS.keys()].filter((id) => (texts.get(id) ?? 0) < 3).join(' ')).toBe('');
    expect([...BARE_WORDS.values()].flatMap(checkHebrewNikud)).toEqual([]);
  });

  it('never strips a word that can be read as another word in the texts', () => {
    const bareForms = new Map<string, string>();
    for (const w of allWords) {
      const found = findBareWord(w);
      if (found) bareForms.set(found.bare, w);
    }
    const clashes = [...allWords].filter((w) => !SPELLED_APART.includes(w) && !CONSTRUCT_FORMS.includes(w) && !findBareWord(w) && bareForms.has(stripNikud(w)));
    expect(clashes.map((w) => `${w} / ${bareForms.get(stripNikud(w))}`).join(' ; ')).toBe('');
  });

  const item = { id: 'x', type: 'reading_mcq', text: 'הַיָּרֵחַ מֵאִיר.' } as ContentItem;
  const read = (over: Partial<WordReading>): WordReading => ({ shownText: item.text, bare: [], helped: [], glasses: false, day: '1', ...over });

  it('removes nikud only from a familiar word, collects it, and returns it after help', () => {
    const state = createDefaultGameState();
    const step = (over: Partial<WordReading>) => (state.progress.words = recordWords(state.progress.words, item, read(over)));
    step({});
    step({});
    step({});
    // Three texts, but all on one day.
    expect(chooseBareWords(item, state)).toEqual([]);
    step({ day: '2' });
    expect(chooseBareWords(item, state)).toEqual(['ירח']);

    step({ day: '2', bare: ['ירח'], glasses: true });
    expect(state.progress.words['ירח']?.bareReads).toBe(0);
    for (let i = 0; i < 3; i++) step({ day: '3', bare: ['ירח'] });
    expect(knownWords(state.progress.words)).toEqual(['ירח']);

    step({ day: '4', bare: ['ירח'], helped: ['ירח'] });
    expect(knownWords(state.progress.words)).toEqual([]);
    expect(chooseBareWords(item, state)).toEqual([]);
  });

  it('counts only words that were on screen', () => {
    expect(recordWords({}, item, read({ shownText: 'הָעֵץ גָּבוֹהַּ.' }))).not.toHaveProperty('ירח');
    expect(recordWords({}, item, read({}))).toHaveProperty('ירח');
  });

  it('follows the parent setting', () => {
    const state = createDefaultGameState();
    state.settings.nikud = 'advanced';
    expect(chooseBareWords(item, state)).toEqual(['ירח']);
    const game = ALL_CONTENT_ITEMS.filter((i) => i.type === 'bare_word');
    expect(selectNextItem(game, state)).not.toBeNull();
    state.settings.nikud = 'full';
    expect(chooseBareWords(item, state)).toEqual([]);
    expect(selectNextItem(game, state)).toBeNull();
  });
});
