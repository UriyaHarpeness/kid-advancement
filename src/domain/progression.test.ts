import { describe, expect, it } from 'vitest';
import {
  computeAdaptiveDifficulty,
  computeLevel,
  computeReadingDelayMs,
  detectSuspectedGuess,
  updateReviewQueue,
} from './progression';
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

  it('schedules spaced repetition intervals (1d -> 3d -> 7d -> cleared)', () => {
    const now = new Date('2026-12-24T10:00:00Z');
    let queue = updateReviewQueue([], 'negation', false, now);
    expect(queue[0]?.intervalDays).toBe(1);

    queue = updateReviewQueue(queue, 'negation', true, now);
    expect(queue[0]?.intervalDays).toBe(3);

    queue = updateReviewQueue(queue, 'negation', true, now);
    expect(queue[0]?.intervalDays).toBe(7);

    queue = updateReviewQueue(queue, 'negation', true, now);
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
