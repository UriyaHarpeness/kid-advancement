import { expect, it, vi } from 'vitest';
import { createDefaultGameState } from './defaults';
import { hasPattern, patternStats, richestIn } from './letterPatterns';
import { growthStep, mistakePauseMs, selectNextItem, computeReward } from './progression';
import type { AttemptRecord, ContentItem } from './types';

const item = (id: string, text: string): ContentItem => ({
  id, text, status: 'draft', difficulty: 'medium', type: 'reading_mcq', skill: 'comprehension', world: '', question: '', options: [],
});
const read = (questionId: string, decodedWords: string[] = []) => ({ questionId, decodedWords, ts: '2026-01-01', skill: 'comprehension', difficulty: 'medium', firstTryCorrect: true }) as unknown as AttemptRecord;

it('recognises what makes a word hard', () => {
  expect(hasPattern('שְׁבִיל', 'shva_start')).toBe(true);
  expect(hasPattern('מִגְדָּל', 'shva_middle')).toBe(true);
  expect(hasPattern('מֶלֶךְ', 'shva_middle')).toBe(false);
  expect(hasPattern('חֲלוֹם', 'hataf')).toBe(true);
  expect(hasPattern('כֶּלֶב', 'soft_letters')).toBe(true);
  expect(hasPattern('סַבָּא', 'soft_letters')).toBe(false);
  expect(hasPattern('שָׂדֶה', 'sin')).toBe(true);
  expect(hasPattern('שֶׁמֶשׁ', 'sin')).toBe(false);
  expect(hasPattern('סוּס', 'vav_vowel')).toBe(true);
  expect(hasPattern('וָרֹד', 'vav_vowel')).toBe(false);
  expect(hasPattern('תַּפּוּחַ', 'stolen_patah')).toBe(true);
  expect(hasPattern('מִטְרִיָּה', 'long_word')).toBe(false);
  expect(hasPattern('אֲבַטִּיחִים', 'long_word')).toBe(true);
});

const ITEMS = [item('a', 'חֲלוֹם אָרֹךְ עַל דָּג'), item('b', 'חֲתוּל קָטָן עַל גַּג'), item('c', 'אֲגַם גָּדוֹל עִם דָּג')];

it('finds a pattern that needs help more than others, and offers texts with it', () => {
  const attempts = [read('a', ['חֲלוֹם']), read('b', ['חֲתוּל']), read('c', ['אֲגַם'])];
  const hataf = patternStats(attempts, ITEMS).find((s) => s.pattern === 'hataf')!;
  expect(hataf).toMatchObject({ seen: 3, helped: 3, weak: true });
  expect(patternStats(attempts.slice(1), ITEMS).some((s) => s.weak)).toBe(false);

  const fresh = [item('x', 'דָּג קָטָן'), item('y', 'עֲנַן חֲלוֹם'), item('z', 'סוּס גָּדוֹל')];
  expect(richestIn(fresh, 'hataf').map((i) => i.id)).toEqual(['y']);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const state = createDefaultGameState();
  expect(selectNextItem(fresh, state)?.id).toBe('x');
  state.settings.focusPattern = 'hataf';
  expect(selectNextItem(fresh, state)?.id).toBe('y');
  vi.restoreAllMocks();
});

it('pays less for each guess but always something, and waits longer after quick taps', () => {
  expect([0, 1, 2, 3, 9].map((n) => computeReward(n).coins)).toEqual([15, 10, 6, 3, 3]);
  expect(mistakePauseMs(2, false, false)).toBeGreaterThan(mistakePauseMs(1, false, false));
  expect(mistakePauseMs(1, true, false)).toBeGreaterThan(mistakePauseMs(1, false, false));
  expect(mistakePauseMs(9, true, false)).toBeLessThanOrEqual(8000);
});

it('keeps growing after the last stage', () => {
  expect(growthStep(1249)).toMatchObject({ level: 7, stars: 0 });
  expect(growthStep(1250)).toMatchObject({ level: 8, stars: 0, share: 0 });
  expect(growthStep(1350)).toMatchObject({ level: 8, stars: 0, share: 0.5 });
  expect(growthStep(1650)).toMatchObject({ level: 8, stars: 2, share: 0 });
});
