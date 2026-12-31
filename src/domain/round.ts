import { getStoryGroups } from '../content';
import { getAllowedItems, selectNextItem } from './progression';
import type { ActivityMode, ContentItem, GameState, RoundSoFar } from './types';
import { knownWords } from './wordProgress';

export const ROUND_TARGET = 3;

export interface Round {
  mode: ActivityMode;
  /** The chosen story, when the round is a story. */
  storyId: string | null;
  item: ContentItem;
  index: number;
  target: number;
  soFar: RoundSoFar;
}

export const emptyRound = (state: GameState): RoundSoFar => ({
  coins: 0,
  stars: 0,
  levelUp: false,
  stickersBefore: state.inventory.unlockedStickers,
  wordsBefore: knownWords(state.progress.words),
});

/** Null when nothing new is left to read. */
export function openRound(mode: ActivityMode, items: ContentItem[], state: GameState, storyId?: string): Round | null {
  const item = selectNextItem(items, state, mode, storyId);
  if (!item) return null;
  let target = ROUND_TARGET;
  if (mode === 'story') {
    // A story round runs to the end of the story.
    const parts = getStoryGroups(getAllowedItems(items, state.settings)).find((s) => s.id === item.storyGroupId)?.parts ?? [];
    target = Math.max(1, parts.length - parts.findIndex((p) => p.id === item.id));
  }
  return { mode, storyId: mode === 'story' ? (item.storyGroupId ?? null) : null, item, index: 0, target, soFar: emptyRound(state) };
}

/** The next question of the round, or its end when enough was solved or nothing new is left. */
export function advanceRound(round: Round, items: ContentItem[], state: GameState): { round: Round; over: boolean } {
  const index = round.index + 1;
  const item = index < round.target ? selectNextItem(items, state, round.mode, round.storyId) : null;
  return item ? { round: { ...round, item, index }, over: false } : { round: { ...round, target: index }, over: true };
}
