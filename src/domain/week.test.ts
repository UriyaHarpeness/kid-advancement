import { expect, it } from 'vitest';
import type { AttemptRecord } from './types';
import { needsBackup, summarizeWeek } from './week';

const NOW = new Date(2026, 11, 26, 9);
const ago = (days: number, firstTryCorrect = true) =>
  ({ ts: new Date(2026, 11, 26 - days, 20).toISOString(), firstTryCorrect }) as AttemptRecord;

it('splits the attempts into whole weeks', () => {
  const attempts = [ago(14), ago(13), ago(7), ago(6), ago(6, false), ago(0)];
  expect(summarizeWeek(attempts, 0, NOW)).toEqual({ questions: 3, days: 2, firstTryPct: 67 });
  expect(summarizeWeek(attempts, 1, NOW)).toEqual({ questions: 2, days: 2, firstTryPct: 100 });
  expect(summarizeWeek([], 0, NOW).firstTryPct).toBeNull();
});

it('asks for a backup only after enough new reading and enough time', () => {
  const many = Array.from({ length: 20 }, () => ago(1));
  expect(needsBackup(many, null, NOW)).toBe(true);
  expect(needsBackup(many.slice(1), null, NOW)).toBe(false);
  expect(needsBackup(many, ago(3).ts, NOW)).toBe(false);
  expect(needsBackup(many, ago(20).ts, NOW)).toBe(true);
});
