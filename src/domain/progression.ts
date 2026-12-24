import type {
  ActivityMode,
  AttemptRecord,
  ClickEvent,
  ContentItem,
  Difficulty,
  GameState,
  ReadingSkill,
  ReviewScheduleItem,
} from './types';

export interface GrowthStage {
  level: number;
  minXp: number;
  title: string;
}

export const GROWTH_STAGES: GrowthStage[] = [
  { level: 1, minXp: 0, title: 'גּוּר קְטַנְטַן בַּסַּלְסִלָּה' },
  { level: 2, minXp: 60, title: 'אַרְנָבוֹן סַקְרָן' },
  { level: 3, minXp: 150, title: 'אַרְנָב שׁוֹבָב' },
  { level: 4, minXp: 280, title: 'אַרְנָב הַרְפַּתְקָן' },
  { level: 5, minXp: 450, title: 'שׁוֹמֵר הַיַּעַר' },
  { level: 6, minXp: 660, title: 'אַרְנָב קוֹסֵם' },
  { level: 7, minXp: 920, title: 'אַרְנָב מַלְכוּתִי' },
  { level: 8, minXp: 1250, title: 'אַרְנָב הַכּוֹכָבִים הָאַגָּדִי' },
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

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function computeReadingDelayMs(
  item: ContentItem,
  setting: number | 'auto',
): number {
  if (typeof setting === 'number') {
    return Math.max(0, Math.min(10, setting)) * 1000;
  }
  const words = countWords(item.text) + countWords(item.question);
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

export function computeAdaptiveDifficulty(
  attempts: AttemptRecord[],
  fallback: Difficulty = 'easy',
): Difficulty {
  const recent = attempts.slice(-10);
  if (recent.length < 5) return fallback;

  const firstTryRate =
    recent.filter((a) => a.firstTryCorrect).length / recent.length;
  const lastDifficulty = recent[recent.length - 1]?.difficulty ?? fallback;

  if (firstTryRate >= 0.85) {
    if (lastDifficulty === 'easy') return 'medium';
    if (lastDifficulty === 'medium') return 'hard';
    return 'hard';
  }
  if (firstTryRate <= 0.5) {
    if (lastDifficulty === 'hard') return 'medium';
    if (lastDifficulty === 'medium') return 'easy';
    return 'easy';
  }
  return lastDifficulty;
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

  if (!existing) {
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

export function computeReward(firstTryCorrect: boolean): {
  coins: number;
  xp: number;
  bonusLabel: string;
} {
  if (firstTryCorrect) {
    return {
      coins: 15,
      xp: 20,
      bonusLabel: 'בּוֹנוּס הַצְלָחָה בַּנִּסָּיוֹן הָרִאשׁוֹן!',
    };
  }
  return {
    coins: 12,
    xp: 15,
    bonusLabel: 'כָּל הַכָּבוֹד שֶׁחָזַרְתָּ לַטֶּקְסְט!',
  };
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function selectNextItem(
  allItems: ContentItem[],
  state: GameState,
  modeOverride?: ActivityMode,
  now: Date = new Date(),
): ContentItem | null {
  const hidden = new Set(state.settings.hiddenQuestionIds);
  const mode = modeOverride ?? state.settings.activityMode;

  let pool = allItems.filter((item) => !hidden.has(item.id));
  if (mode === 'reading_mcq') {
    pool = pool.filter((item) => item.type === 'reading_mcq');
  } else if (mode === 'read_and_do') {
    pool = pool.filter((item) => item.type === 'read_and_do');
  } else if (mode === 'story') {
    pool = pool.filter((item) => item.type === 'story_part');
  }

  if (pool.length === 0) {
    pool = allItems.filter((item) => !hidden.has(item.id));
  }
  if (pool.length === 0) return null;

  // If in story mode, pick the next uncompleted story part in order
  if (mode === 'story') {
    const answeredIds = new Set(state.attempts.map((a) => a.questionId));
    const ordered = [...pool].sort(
      (a, b) => (a.storyOrder ?? 0) - (b.storyOrder ?? 0),
    );
    const nextUnanswered = ordered.find((item) => !answeredIds.has(item.id));
    return nextUnanswered ?? ordered[0] ?? null;
  }

  // Check spaced repetition due skills
  const dueSkills = new Set(
    state.progress.reviewQueue
      .filter((r) => new Date(r.nextDueAt).getTime() <= now.getTime())
      .map((r) => r.skill),
  );

  // Filter by difficulty
  let targetDifficulty: Difficulty | null =
    state.settings.difficulty === 'mixed' ? null : state.settings.difficulty;
  if (targetDifficulty === null && state.settings.adaptiveDifficulty) {
    targetDifficulty = computeAdaptiveDifficulty(state.attempts, 'easy');
  }

  const byDifficulty = targetDifficulty
    ? pool.filter((i) => i.difficulty === targetDifficulty)
    : pool;
  const activePool = byDifficulty.length > 0 ? byDifficulty : pool;

  const recentIds = new Set(state.attempts.slice(-8).map((a) => a.questionId));
  const fresh = activePool.filter((i) => !recentIds.has(i.id));
  const candidates = fresh.length > 0 ? fresh : activePool;

  const dueCandidate = candidates.find((c) => dueSkills.has(c.skill));
  if (dueCandidate) return dueCandidate;

  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}
