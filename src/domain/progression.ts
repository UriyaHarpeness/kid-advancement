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

function countAttempts(attempts: AttemptRecord[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const a of attempts) {
    counts.set(a.questionId, (counts.get(a.questionId) ?? 0) + 1);
  }
  return counts;
}

/** The next chapter of each story, with a story already in progress first. */
export function getNextStoryParts(
  items: ContentItem[],
  attempts: AttemptRecord[],
): ContentItem[] {
  const counts = countAttempts(attempts);
  const groups = new Map<string, ContentItem[]>();
  for (const item of items) {
    if (!item.storyGroupId) continue;
    groups.set(item.storyGroupId, [...(groups.get(item.storyGroupId) ?? []), item]);
  }
  return Array.from(groups.values())
    .map((group) => {
      const parts = [...group].sort((a, b) => (a.storyOrder ?? 0) - (b.storyOrder ?? 0));
      const partCounts = parts.map((p) => counts.get(p.id) ?? 0);
      const min = Math.min(...partCounts);
      const index = partCounts.indexOf(min);
      return { part: parts[index]!, inProgress: index > 0, reads: min };
    })
    .sort((a, b) => Number(b.inProgress) - Number(a.inProgress) || a.reads - b.reads)
    .map((entry) => entry.part);
}

function isWordGame(item: ContentItem): boolean {
  return item.type === 'match_pairs' || item.type === 'order_words' || item.clues !== undefined;
}

export function selectNextItem(
  allItems: ContentItem[],
  state: GameState,
  modeOverride?: ActivityMode,
  /** Keeps a story round inside the story that was chosen. */
  storyId?: string | null,
  now: Date = new Date(),
): ContentItem | null {
  const { settings, attempts } = state;
  const hidden = new Set(settings.hiddenQuestionIds);
  const reviewed = new Set(settings.reviewedQuestionIds);
  const mode = modeOverride ?? settings.activityMode;
  const available = allItems.filter(
    (item) => !hidden.has(item.id) && (!settings.reviewedOnly || reviewed.has(item.id)),
  );

  const storyParts = getNextStoryParts(available, attempts);
  if (mode === 'story') {
    return storyParts.find((p) => !storyId || p.storyGroupId === storyId) ?? null;
  }

  const lastId = attempts[attempts.length - 1]?.questionId;
  let pool = available.filter((item) => item.type !== 'story_part');
  if (mode === 'mixed') {
    // Chapters are only offered in order, never at random.
    pool = [...pool, ...storyParts.slice(0, 1)];
  } else {
    pool = pool.filter((item) => (mode === 'word_games' ? isWordGame(item) : item.type === mode));
  }
  // Never show the item that was just answered while there is any alternative.
  const withoutLast = pool.filter((item) => item.id !== lastId);
  if (withoutLast.length > 0) pool = withoutLast;
  if (pool.length === 0) return null;

  let target: Difficulty | null = settings.difficulty === 'mixed' ? null : settings.difficulty;
  if (target === null && settings.adaptiveDifficulty) {
    target = computeAdaptiveDifficulty(attempts);
  }
  const byDifficulty = target
    ? pool.filter((i) => i.difficulty === target || i.type === 'story_part')
    : pool;
  const active = byDifficulty.length > 0 ? byDifficulty : pool;

  // Like a deck of cards: nothing repeats until everything was seen equally often.
  const counts = countAttempts(attempts);
  const fewest = Math.min(...active.map((i) => counts.get(i.id) ?? 0));
  const fresh = active.filter((i) => (counts.get(i.id) ?? 0) === fewest);

  const dueSkills = new Set(
    state.progress.reviewQueue
      .filter((r) => new Date(r.nextDueAt).getTime() <= now.getTime())
      .map((r) => r.skill),
  );
  const due = fresh.filter((i) => dueSkills.has(i.skill));
  const candidates = due.length > 0 ? due : fresh;
  return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
}
