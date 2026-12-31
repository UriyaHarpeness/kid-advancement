import { modeOf } from './activities';
import { hardWords, hasWord } from './hardWords';
import { patternStats, richestIn } from './letterPatterns';
import { isWordGameOpen } from './wordProgress';
import type {
  ActivityMode,
  AttemptRecord,
  ClickEvent,
  ContentItem,
  Difficulty,
  DoneRecord,
  GameState,
  ParentSettings,
  PetState,
  ReadingSkill,
  ReviewScheduleItem,
} from './types';

export interface GrowthStage {
  level: number;
  minXp: number;
}

export const HUNGRY_AFTER_MS = 2 * 60 * 60 * 1000;

/** Two hours without a meal and the rabbit mentions her tummy. No stat goes down and no game is blocked to say so. */
export function isHungry(pet: Pick<PetState, 'lastFedAt'>, now: Date = new Date()): boolean {
  if (!pet.lastFedAt) return true;
  const since = now.getTime() - Date.parse(pet.lastFedAt);
  return Number.isNaN(since) || since >= HUNGRY_AFTER_MS;
}

export const GROWTH_STAGES: GrowthStage[] = [
  { level: 1, minXp: 0 },
  { level: 2, minXp: 60 },
  { level: 3, minXp: 150 },
  { level: 4, minXp: 280 },
  { level: 5, minXp: 450 },
  { level: 6, minXp: 660 },
  { level: 7, minXp: 920 },
  { level: 8, minXp: 1250 },
];

export function computeLevel(xp: number): GrowthStage {
  let current = GROWTH_STAGES[0]!;
  for (const stage of GROWTH_STAGES) {
    if (xp >= stage.minXp) {
      current = stage;
    }
  }
  return current;
}

export function getNextStage(level: number): GrowthStage | null {
  return GROWTH_STAGES.find((s) => s.level === level + 1) ?? null;
}

/** How much reading adds one more star after the last stage. */
const XP_PER_STAR = 200;

/** Growth never ends: after the last stage every bit of reading leads to another star. */
export function growthStep(xp: number): { level: number; stars: number; share: number } {
  const { level, minXp } = computeLevel(xp);
  const next = getNextStage(level);
  if (next) return { level, stars: 0, share: (xp - minXp) / (next.minXp - minXp) };
  const extra = xp - minXp;
  return { level, stars: Math.floor(extra / XP_PER_STAR), share: (extra % XP_PER_STAR) / XP_PER_STAR };
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function computeReadingDelayMs(
  item: Pick<ContentItem, 'text' | 'question' | 'clues'>,
  setting: number | 'auto',
): number {
  if (typeof setting === 'number') {
    return Math.max(0, Math.min(10, setting)) * 1000;
  }
  // A riddle opens with only its first clue on screen.
  const words = countWords(item.clues?.[0] ?? item.text) + countWords(item.question);
  const seconds = Math.max(2, Math.min(10, Math.round(words * 0.3)));
  return seconds * 1000;
}

export function detectSuspectedGuess(
  item: ContentItem,
  clicks: ClickEvent[],
): boolean {
  if (clicks.length === 0) return false;
  const words = countWords(item.text) + countWords(item.question);
  const first = clicks[0]!;

  // Very fast first click on a multi-sentence item right after unlock
  if (words >= 12 && first.elapsedMsFromUnlock < 1200) {
    return true;
  }

  // Two consecutive wrong clicks within 2 seconds
  for (let i = 1; i < clicks.length; i++) {
    const prev = clicks[i - 1]!;
    const curr = clicks[i]!;
    if (
      !prev.isCorrect &&
      !curr.isCorrect &&
      curr.elapsedMsFromStart - prev.elapsedMsFromStart < 2000
    ) {
      return true;
    }
  }
  return false;
}

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Judges only the current run at one difficulty, so a child who levels up
 * gets several items at the new level before moving again.
 */
export function computeAdaptiveDifficulty(
  attempts: AttemptRecord[],
  fallback: Difficulty = 'medium',
): Difficulty {
  // Story chapters keep their own order and do not reflect the chosen level.
  const relevant = attempts.filter((a) => a.skill !== 'story');
  const current = relevant[relevant.length - 1]?.difficulty;
  if (!current) return fallback;

  const run: AttemptRecord[] = [];
  for (let i = relevant.length - 1; i >= 0 && run.length < 10; i--) {
    if (relevant[i]!.difficulty !== current) break;
    run.push(relevant[i]!);
  }
  if (run.length < 4) return current;

  const rate = run.filter((a) => a.firstTryCorrect).length / run.length;
  const index = DIFFICULTY_ORDER.indexOf(current);
  if (rate >= 0.8) return DIFFICULTY_ORDER[Math.min(2, index + 1)]!;
  if (rate <= 0.5) return DIFFICULTY_ORDER[Math.max(0, index - 1)]!;
  return current;
}

export function updateReviewQueue(
  queue: ReviewScheduleItem[],
  skill: ReadingSkill,
  firstTryCorrect: boolean,
  now: Date = new Date(),
): ReviewScheduleItem[] {
  const existing = queue.find((q) => q.skill === skill);
  const others = queue.filter((q) => q.skill !== skill);

  if (!firstTryCorrect) {
    const nextDue = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    return [
      ...others,
      { skill, nextDueAt: nextDue.toISOString(), intervalDays: 1 },
    ];
  }

  // Only a success after the wait shows that it was remembered.
  if (!existing || Date.parse(existing.nextDueAt) > now.getTime()) {
    return queue;
  }

  if (existing.intervalDays >= 7) {
    return others;
  }

  const nextInterval = existing.intervalDays === 1 ? 3 : 7;
  const nextDue = new Date(
    now.getTime() + nextInterval * 24 * 60 * 60 * 1000,
  );
  return [
    ...others,
    { skill, nextDueAt: nextDue.toISOString(), intervalDays: nextInterval },
  ];
}

const REWARDS = [{ coins: 15, xp: 20 }, { coins: 10, xp: 15 }, { coins: 6, xp: 10 }, { coins: 3, xp: 6 }];

/** Reading pays more than guessing, and finishing always pays something. */
export function computeReward(mistakes: number): { coins: number; xp: number } {
  return REWARDS[Math.min(mistakes, REWARDS.length - 1)]!;
}

/**
 * A short stop after a mistake, to look at the text again. Longer when the taps
 * come too fast for reading, short where trying is part of the game.
 */
export function mistakePauseMs(mistakes: number, quick: boolean, trying: boolean): number {
  if (trying) return quick ? 2000 : 1000;
  return Math.min(8000, 1500 + mistakes * 1500 + (quick ? 2000 : 0));
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

const HARD_WORD_SHARE = 0.6;
const FOCUS_SHARE = 0.7;
const PATTERN_SHARE = 0.5;
/** Ids of questions that parents wrote. */
export const CUSTOM_PREFIX = 'custom_';

type Done = Record<string, DoneRecord>;
const timesDone = (done: Done, item: ContentItem) => done[item.id]?.times ?? 0;

export function markDone(done: Done, id: string, ts: string): Done {
  return { ...done, [id]: { times: (done[id]?.times ?? 0) + 1, lastAt: ts } };
}

/** The next chapter of each story, with a story already in progress first. */
export function getNextStoryParts(items: ContentItem[], done: Done): ContentItem[] {
  const groups = new Map<string, ContentItem[]>();
  for (const item of items) {
    if (!item.storyGroupId) continue;
    groups.set(item.storyGroupId, [...(groups.get(item.storyGroupId) ?? []), item]);
  }
  return Array.from(groups.values())
    .map((group) => {
      const parts = [...group].sort((a, b) => (a.storyOrder ?? 0) - (b.storyOrder ?? 0));
      const partCounts = parts.map((p) => timesDone(done, p));
      const min = Math.min(...partCounts);
      const index = partCounts.indexOf(min);
      return { part: parts[index]!, inProgress: index > 0, reads: min };
    })
    .sort((a, b) => Number(b.inProgress) - Number(a.inProgress) || a.reads - b.reads)
    .map((entry) => entry.part);
}

/** What the parent allows, whether or not it was done. */
export function getAllowedItems(allItems: ContentItem[], settings: ParentSettings): ContentItem[] {
  const hidden = new Set(settings.hiddenQuestionIds);
  const reviewed = new Set(settings.reviewedQuestionIds);
  return allItems.filter((item) => !hidden.has(item.id) && (item.type !== 'bare_word' || settings.nikud !== 'full') && (!settings.reviewedOnly || reviewed.has(item.id)));
}

/**
 * Picks something the child has not done yet. When the wanted difficulty runs
 * out, the nearest one is used before anything repeats. Finished items return
 * only if the parent allows it; otherwise the answer is null.
 */
export function selectNextItem(
  allItems: ContentItem[],
  state: GameState,
  modeOverride?: ActivityMode,
  /** Keeps a story round inside the story that was chosen. */
  storyId?: string | null,
  now: Date = new Date(),
): ContentItem | null {
  const { settings, attempts } = state;
  const { done } = state.progress;
  const mode = modeOverride ?? settings.activityMode;
  const allowed = getAllowedItems(allItems, settings);
  const mayShow = (item: ContentItem) => (settings.allowRepeats || timesDone(done, item) === 0) && isWordGameOpen(item, state);

  const storyParts = getNextStoryParts(allowed, done).filter(mayShow);
  if (mode === 'story') {
    return storyParts.find((p) => !storyId || p.storyGroupId === storyId) ?? null;
  }

  // Chapters are only offered in order, never at random.
  let pool = allowed.filter((item) => modeOf(item) !== 'story' && (mode === 'mixed' || modeOf(item) === mode) && mayShow(item));
  if (mode === 'mixed') pool = [...pool, ...storyParts.slice(0, 1)];
  if (pool.length === 0) return null;

  // Like a deck of cards: nothing repeats until everything was seen equally often.
  const fewest = Math.min(...pool.map((i) => timesDone(done, i)));
  pool = pool.filter((i) => timesDone(done, i) === fewest);
  const lastId = attempts[attempts.length - 1]?.questionId;
  const withoutLast = pool.filter((item) => item.id !== lastId);
  if (withoutLast.length > 0) pool = withoutLast;

  // A question from the family is a surprise that should not wait behind hundreds of others.
  const personal = pool.filter((i) => i.id.startsWith(CUSTOM_PREFIX) && timesDone(done, i) === 0);
  if (personal.length > 0) return personal[0]!;

  // Before the difficulty, which may hold nothing of this skill.
  const focused = pool.filter((i) => i.skill === settings.focusSkill);
  if (focused.length > 0 && Math.random() < FOCUS_SHARE) pool = focused;

  let target: Difficulty | null = settings.difficulty === 'mixed' ? null : settings.difficulty;
  if (target === null && settings.adaptiveDifficulty) {
    target = computeAdaptiveDifficulty(attempts);
  }
  if (target) {
    const wanted = DIFFICULTY_ORDER.indexOf(target);
    const distance = (i: ContentItem) => Math.abs(DIFFICULTY_ORDER.indexOf(i.difficulty) - wanted);
    const regular = pool.filter((i) => i.type !== 'story_part');
    const nearest = Math.min(...regular.map(distance));
    pool = pool.filter((i) => i.type === 'story_part' || distance(i) === nearest);
  }

  const dueSkills = new Set(
    state.progress.reviewQueue
      .filter((r) => new Date(r.nextDueAt).getTime() <= now.getTime())
      .map((r) => r.skill),
  );
  const due = pool.filter((i) => dueSkills.has(i.skill));
  const base = due.length > 0 ? due : pool;
  // New texts with words that needed help come more often, but not always, so rounds stay varied.
  const hard = hardWords(attempts, allItems, state.progress.adventureHelp);
  const practice = base.filter((i) => hasWord(i, hard));
  let candidates = base;
  if (practice.length > 0 && Math.random() < HARD_WORD_SHARE) candidates = practice;
  else {
    const pattern = settings.focusPattern ?? patternStats(attempts, allItems).find((s) => s.weak)?.pattern;
    const rich = pattern ? richestIn(base, pattern) : [];
    if (rich.length > 0 && Math.random() < PATTERN_SHARE) candidates = rich;
  }
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}
