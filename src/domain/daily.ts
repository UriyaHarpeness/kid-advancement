import { dayOf } from './day';
import type { DailyMission, GameState } from './types';

export const DAILY_COINS = 20;

/** Today's mission. The one in the save may still be from another day. */
export function dailyOf(state: Pick<GameState, 'progress'>, now: Date = new Date()): DailyMission {
  const { dailyMission } = state.progress;
  const today = dayOf(now);
  return dailyMission.date === today ? dailyMission : { date: today, completed: 0, target: 3, claimed: false };
}

/** Every solved question counts as one, and so does a new adventure ending. */
export function addToDaily(state: Pick<GameState, 'progress'>): DailyMission {
  const daily = dailyOf(state);
  return { ...daily, completed: daily.completed + 1 };
}

export const dailyDone = (daily: DailyMission) => Math.min(daily.completed, daily.target);
export const dailyReady = (daily: DailyMission) => !daily.claimed && daily.completed >= daily.target;
