import { describe, expect, it } from 'vitest';
import {
  computeAdaptiveDifficulty,
  computeLevel,
  computeReadingDelayMs,
  detectSuspectedGuess,
  isHungry,
  markDone,
  selectNextItem,
  updateReviewQueue,
} from './progression';
import { createDefaultGameState } from './defaults';
import type { AttemptRecord, ContentItem } from './types';

const sampleItem: ContentItem = {
  id: 'q_test',
  status: 'approved',
  difficulty: 'easy',
  type: 'reading_mcq',
  skill: 'negation',
  world: 'nature',
  text: 'לְרֶקְס יֵשׁ כּוֹבַע חִלּוּץ וּפָנָס חָזָק, אֲבָל אֵין לוֹ אֵפוֹד.',
  question: 'מַה חָסֵר לְרֶקְס?',
  options: [
    { id: 'a', text: 'אֵפוֹד', isCorrect: true },
    { id: 'b', text: 'כּוֹבַע', isCorrect: false },
  ],
};

describe('progression', () => {
  it('computes 8 growth stages from XP', () => {
    expect(computeLevel(0).level).toBe(1);
    expect(computeLevel(60).level).toBe(2);
    expect(computeLevel(1300).level).toBe(8);
  });

  it('is hungry only after two hours without a meal', () => {
    const now = new Date(2026, 0, 5, 12, 0);
    const fedAt = (minutesAgo: number) => new Date(now.getTime() - minutesAgo * 60_000).toISOString();
    expect(isHungry({ lastFedAt: fedAt(119) }, now)).toBe(false);
    expect(isHungry({ lastFedAt: fedAt(120) }, now)).toBe(true);
    expect(isHungry({}, now)).toBe(true);
    expect(isHungry({ lastFedAt: 'לא תאריך' }, now)).toBe(true);
  });

  it('scales reading delay by word count in auto mode and respects manual setting', () => {
    const autoMs = computeReadingDelayMs(sampleItem, 'auto');
    expect(autoMs).toBeGreaterThanOrEqual(2000);
    expect(autoMs).toBeLessThanOrEqual(10000);
    expect(computeReadingDelayMs(sampleItem, 5)).toBe(5000);
    expect(computeReadingDelayMs(sampleItem, 0)).toBe(0);
  });

  it('adapts difficulty up on high accuracy and down on low accuracy', () => {
    const makeAttempt = (
      firstTryCorrect: boolean,
      difficulty: 'easy' | 'medium' | 'hard',
    ): AttemptRecord => ({
      id: Math.random().toString(),
      ts: '2026-12-24T10:00:00Z',
      questionId: 'q_1',
      questionText: '...',
      skill: 'comprehension',
      difficulty,
      activeDurationMs: 5000,
      firstTryCorrect,
      clickSequence: [],
      decodedWords: [],
      suspectedGuess: false,
    });

    const high = Array.from({ length: 10 }, () => makeAttempt(true, 'easy'));
    expect(computeAdaptiveDifficulty(high, 'easy')).toBe('medium');

    const low = Array.from({ length: 10 }, () => makeAttempt(false, 'medium'));
    expect(computeAdaptiveDifficulty(low, 'medium')).toBe('easy');
  });

  it('stays at a new level until there are enough answers at that level', () => {
    const at = (difficulty: 'easy' | 'medium' | 'hard') =>
      ({ questionId: 'q', skill: 'detail', difficulty, firstTryCorrect: true }) as AttemptRecord;
    const easy = Array.from({ length: 10 }, () => at('easy'));
    expect(computeAdaptiveDifficulty([...easy, at('medium')])).toBe('medium');
    expect(computeAdaptiveDifficulty([...easy, ...Array(4).fill(at('medium'))])).toBe('hard');
    expect(computeAdaptiveDifficulty([])).toBe('medium');
  });

  it('keeps story chapters in order and starts another story when one is finished', () => {
    const part = (group: string, order: number) =>
      ({ ...sampleItem, id: `${group}${order}`, type: 'story_part', skill: 'story', storyGroupId: group, storyOrder: order }) as ContentItem;
    const items = [part('b', 2), part('a', 2), part('a', 1), part('b', 1)];
    const state = createDefaultGameState();
    const order: string[] = [];
    for (let i = 0; i < 4; i++) {
      const next = selectNextItem(items, state, 'story')!;
      order.push(next.id);
      state.progress.done = markDone(state.progress.done, next.id, '');
    }
    expect(order).toEqual(['b1', 'b2', 'a1', 'a2']);
  });

  it('never repeats a finished item, unless the parent allows it', () => {
    const seen: string[] = [];
    const items = ['1', '2', '3', '4'].map((id) => ({ ...sampleItem, id }));
    const state = createDefaultGameState();
    for (let i = 0; i < 4; i++) {
      const next = selectNextItem(items, state, 'reading_mcq')!;
      seen.push(next.id);
      state.progress.done = markDone(state.progress.done, next.id, '');
    }
    expect(new Set(seen).size).toBe(4);
    // Nothing new is left, and only the parent can allow another lap.
    expect(selectNextItem(items, state, 'reading_mcq')).toBeNull();
    expect(selectNextItem(items, state, 'mixed')).toBeNull();
    state.settings.allowRepeats = true;
    expect(selectNextItem(items, state, 'reading_mcq')).not.toBeNull();
  });

  it('moves to the nearest difficulty instead of repeating', () => {
    const items = (['easy', 'medium', 'hard'] as const).map((difficulty) => ({ ...sampleItem, id: difficulty, difficulty }));
    const state = createDefaultGameState();
    state.settings.difficulty = 'hard';
    state.settings.allowRepeats = true;
    const order: string[] = [];
    for (let i = 0; i < 3; i++) {
      const next = selectNextItem(items, state)!;
      order.push(next.id);
      state.progress.done = markDone(state.progress.done, next.id, '');
    }
    expect(order).toEqual(['hard', 'medium', 'easy']);
  });

  it('schedules spaced repetition intervals (1d -> 3d -> 7d -> cleared)', () => {
    const now = new Date('2026-12-24T10:00:00Z');
    let queue = updateReviewQueue([], 'negation', false, now);
    expect(queue[0]?.intervalDays).toBe(1);

    const later = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    // More successes on the same day do not count as remembering.
    expect(updateReviewQueue(queue, 'negation', true, now)).toEqual(queue);

    queue = updateReviewQueue(queue, 'negation', true, later(1));
    expect(queue[0]?.intervalDays).toBe(3);

    queue = updateReviewQueue(queue, 'negation', true, later(4));
    expect(queue[0]?.intervalDays).toBe(7);

    queue = updateReviewQueue(queue, 'negation', true, later(11));
    expect(queue).toHaveLength(0);
  });

  it('flags suspected guesses on rapid wrong clicks', () => {
    expect(
      detectSuspectedGuess(sampleItem, [
        {
          optionId: 'b',
          isCorrect: false,
          elapsedMsFromStart: 5200,
          elapsedMsFromUnlock: 200,
        },
      ]),
    ).toBe(true);
  });
});
