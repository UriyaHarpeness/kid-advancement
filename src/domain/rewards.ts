import { getStoryGroups } from '../content';
import type { ShopItem } from '../content/shopCatalog';
import { addToDaily, DAILY_COINS, dailyOf, dailyReady } from './daily';
import { dayOf } from './day';
import { computeLevel, getAllowedItems, markDone, updateReviewQueue } from './progression';
import type { AttemptRecord, ContentItem, GameState } from './types';
import { recordTransaction } from './wallet';
import { recordWords, type WordReading } from './wordProgress';

export const ENDING_COINS = 20;

export interface CompletedItem extends Omit<WordReading, 'day'> {
  attempt: AttemptRecord;
  coins: number;
  xp: number;
  stars: number;
  storyGroupId?: string | null;
  item: ContentItem;
}

export const withItem = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

export function applyCompletedItem(prev: GameState, result: CompletedItem, items: ContentItem[]): GameState {
  const { attempt } = result;
  const xp = prev.pet.xp + result.xp;
  const done = markDone(prev.progress.done, attempt.questionId, attempt.ts);

  let { unlockedStoryIds } = prev.inventory;
  const story = getStoryGroups(items).find((s) => s.id === result.storyGroupId);
  // A chapter that the parent hid cannot be read, so it does not hold the story back.
  const allowed = new Set(getAllowedItems(items, prev.settings).map((i) => i.id));
  if (story?.parts.every((p) => done[p.id] || !allowed.has(p.id))) {
    unlockedStoryIds = withItem(unlockedStoryIds, story.id);
  }

  return {
    ...prev,
    pet: { ...prev.pet, xp, level: computeLevel(xp).level, lastPlayedAt: attempt.ts },
    wallet: recordTransaction(prev.wallet, {
      id: `tx_${attempt.id}`,
      ts: attempt.ts,
      amount: result.coins,
      reason: `השלמת שאלה: ${attempt.questionId}`,
    }),
    inventory: { ...prev.inventory, unlockedStoryIds },
    progress: {
      ...prev.progress,
      done,
      words: recordWords(prev.progress.words, result.item, { ...result, day: dayOf() }),
      dailyMission: addToDaily(prev),
      streak: prev.progress.streak + 1,
      reviewQueue: updateReviewQueue(prev.progress.reviewQueue, attempt.skill, attempt.firstTryCorrect),
    },
    attempts: [...prev.attempts, attempt],
  };
}

/** Only a new ending is rewarded, so rereading stays free of pressure. */
export function applyEnding(prev: GameState, key: string): GameState {
  if (prev.inventory.foundEndings.includes(key)) return prev;
  const xp = prev.pet.xp + 15;
  const ts = new Date().toISOString();
  return {
    ...prev,
    pet: { ...prev.pet, xp, level: computeLevel(xp).level, lastPlayedAt: ts },
    wallet: recordTransaction(prev.wallet, { id: `tx_end_${key}`, ts, amount: ENDING_COINS, reason: `סוף חדש בהרפתקה: ${key}` }),
    inventory: { ...prev.inventory, foundEndings: [...prev.inventory.foundEndings, key] },
    progress: { ...prev.progress, dailyMission: addToDaily(prev) },
  };
}

export function applyFeeding(prev: GameState, item: ShopItem): GameState {
  const left = (prev.inventory.pantry[item.id] ?? 0) - 1;
  if (left < 0) return prev;
  return {
    ...prev,
    pet: { ...prev.pet, lastFedAt: new Date().toISOString() },
    inventory: { ...prev.inventory, pantry: { ...prev.inventory.pantry, [item.id]: left } },
  };
}

/** Opens the daily gift. Unchanged when it is not ready. */
export function claimDaily(prev: GameState): GameState {
  const daily = dailyOf(prev);
  if (!dailyReady(daily)) return prev;
  return {
    ...prev,
    wallet: recordTransaction(prev.wallet, {
      id: `tx_daily_${daily.date}`, ts: new Date().toISOString(), amount: DAILY_COINS, reason: 'תיבת משימה יומית',
    }),
    progress: { ...prev.progress, dailyMission: { ...daily, claimed: true } },
  };
}
