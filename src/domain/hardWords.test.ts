import { afterEach, expect, it, vi } from 'vitest';
import type { AttemptRecord, ContentItem } from './types';
import { createDefaultGameState } from './defaults';
import { hardWords, hasWord } from './hardWords';
import { selectNextItem } from './progression';

const item = (id: string, text: string) =>
  ({ id, text, type: 'reading_mcq', skill: 'explicit_info', difficulty: 'easy', question: 'מָה?', options: [] }) as unknown as ContentItem;
const read = (questionId: string, decodedWords: string[] = []) => ({ questionId, decodedWords }) as unknown as AttemptRecord;
const ITEMS = [
  item('plain', 'הַיֶּלֶד אָכַל תַּפּוּחַ.'),
  item('a', 'מִגְדַּלּוֹר גָּבוֹהַּ.'),
  item('b', 'הַמִּגְדַּלּוֹר הֵאִיר.'),
  item('c', 'וְהַמִּגְדַּלּוֹר כָּבָה.'),
];

afterEach(() => vi.restoreAllMocks());

it('keeps a word until it was read twice without help, with any prefix', () => {
  const asked = read('a', ['מִגְדַּלּוֹר']);
  expect(hardWords([asked], ITEMS)).toEqual(['מגדלור']);
  expect(hardWords([asked, read('b')], ITEMS)).toHaveLength(1);
  expect(hardWords([asked, read('b'), read('c')], ITEMS)).toEqual([]);
  expect(hardWords([asked, read('b'), read('c', ['וְהַמִּגְדַּלּוֹר'])], ITEMS)).toHaveLength(1);
  expect(hasWord(ITEMS[0]!, ['מגדלור'])).toBe(false);
});

it('prefers new texts with a hard word, and never repeats a finished one', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const state = createDefaultGameState();
  state.attempts = [read('a', ['מִגְדַּלּוֹר'])];
  state.progress.done = { a: { times: 1, lastAt: '' } };
  expect(selectNextItem(ITEMS, state)?.id).toBe('b');
  state.progress.done.b = { times: 1, lastAt: '' };
  state.progress.done.c = { times: 1, lastAt: '' };
  expect(selectNextItem(ITEMS, state)?.id).toBe('plain');
});

it('includes words helped during adventures and respects focusSkill', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const state = createDefaultGameState();
  state.progress.adventureHelp = { 'מִגְדַּלּוֹר': '2026-01-02' };
  expect(hardWords([], ITEMS, state.progress.adventureHelp)).toEqual(['מגדלור']);
  const at = (ts: string) => ['b', 'c'].map((id) => ({ ...read(id), ts }));
  // Reading it before the help says nothing about the help.
  expect(hardWords(at('2026-01-01'), ITEMS, state.progress.adventureHelp)).toHaveLength(1);
  expect(hardWords(at('2026-01-03'), ITEMS, state.progress.adventureHelp)).toEqual([]);
  expect(selectNextItem(ITEMS, state)?.id).toBe('a');

  const focusedItems = [
    { ...ITEMS[0]!, id: 'neg1', skill: 'negation' as const },
    { ...ITEMS[0]!, id: 'odd1', type: 'odd_one_out' as const, skill: 'odd_one_out' as const },
  ];
  state.progress.adventureHelp = {};
  state.settings.focusSkill = 'odd_one_out';
  expect(selectNextItem(focusedItems, state)?.id).toBe('odd1');
});

it('focuses on a skill also when its questions have another difficulty, and offers family questions first', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const state = createDefaultGameState();
  state.settings.difficulty = 'easy';
  state.settings.focusSkill = 'rhyme';
  const items = [ITEMS[0]!, { ...ITEMS[0]!, id: 'r', type: 'rhyme', skill: 'rhyme', difficulty: 'hard' } as ContentItem];
  expect(selectNextItem(items, state)?.id).toBe('r');
  const family = { ...ITEMS[0]!, id: 'custom_1', difficulty: 'hard' } as ContentItem;
  expect(selectNextItem([...items, family], state)?.id).toBe('custom_1');
  state.progress.done.custom_1 = { times: 1, lastAt: '' };
  expect(selectNextItem([...items, family], state)?.id).toBe('r');
});
