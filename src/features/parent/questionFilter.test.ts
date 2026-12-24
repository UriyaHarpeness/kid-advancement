import { describe, expect, it } from 'vitest';
import { ALL_CONTENT_ITEMS } from '../../content';
import { modeOf } from '../../domain/activities';
import { createDefaultGameState } from '../../domain/defaults';
import { markDone } from '../../domain/progression';
import { filterQuestions, NO_FILTER, searchable } from './questionFilter';

describe('question filter', () => {
  const state = createDefaultGameState();
  const [first, second] = ALL_CONTENT_ITEMS;
  state.settings.reviewedQuestionIds = [first!.id];
  state.settings.hiddenQuestionIds = [second!.id];
  state.progress.done = markDone({}, first!.id, '2026-01-01');
  const find = (part: Partial<typeof NO_FILTER>) => filterQuestions(ALL_CONTENT_ITEMS, { ...NO_FILTER, ...part }, state);

  it('matches words typed without nikud, in the usual spelling', () => {
    expect(searchable('גינה')).toBe(searchable('גִּנָּה'));
    expect(searchable('ירח')).toBe('ירח');
    expect(find({ search: 'גינה' }).length).toBeGreaterThan(0);
    expect(find({ search: ' , ' })).toHaveLength(ALL_CONTENT_ITEMS.length);
    expect(find({ search: 'קשקשקש' })).toEqual([]);
  });

  it('filters by status, kind and difficulty together', () => {
    expect(find({ status: 'reviewed' })).toEqual([first]);
    expect(find({ status: 'solved' })).toEqual([first]);
    expect(find({ status: 'hidden' })).toEqual([second]);
    expect(find({ status: 'unreviewed' })).toHaveLength(ALL_CONTENT_ITEMS.length - 1);
    const games = find({ mode: 'word_games', difficulty: 'hard' });
    expect(games.length).toBeGreaterThan(0);
    expect(games.every((i) => modeOf(i) === 'word_games' && i.difficulty === 'hard')).toBe(true);
  });
});
