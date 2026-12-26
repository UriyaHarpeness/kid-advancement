import { dayOf } from './day';
import type { AttemptRecord } from './types';

export interface WeekSummary {
  questions: number;
  days: number;
  /** Null when nothing was read. */
  firstTryPct: number | null;
}

/** Seven whole days that end today, or `weeksBack` weeks earlier. */
export function summarizeWeek(attempts: AttemptRecord[], weeksBack = 0, now: Date = new Date()): WeekSummary {
  const dates = new Set(
    Array.from({ length: 7 }, (_, i) => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - weeksBack * 7 - i))),
  );
  const inWeek = attempts.map((a) => ({ day: dayOf(new Date(a.ts)), first: a.firstTryCorrect })).filter((a) => dates.has(a.day));
  return {
    questions: inWeek.length,
    days: new Set(inWeek.map((a) => a.day)).size,
    firstTryPct: inWeek.length ? Math.round((inWeek.filter((a) => a.first).length / inWeek.length) * 100) : null,
  };
}

const BACKUP_EVERY_MS = 14 * 24 * 60 * 60 * 1000;
const WORTH_KEEPING = 20;

/** Enough was read since the last backup that losing it would hurt. */
export function needsBackup(attempts: AttemptRecord[], lastBackupAt: string | null, now: Date = new Date()): boolean {
  const last = lastBackupAt ? Date.parse(lastBackupAt) : 0;
  return now.getTime() - last >= BACKUP_EVERY_MS && attempts.filter((a) => Date.parse(a.ts) > last).length >= WORTH_KEEPING;
}
