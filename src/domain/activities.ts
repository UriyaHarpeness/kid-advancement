import type { ActivityMode, ContentItem, QuestionType } from './types';

export interface ActivityRules {
  /** The button on the home screen that offers this kind of activity. */
  mode: Exclude<ActivityMode, 'mixed'>;
  /** How many options must be marked as correct. */
  correctCount: (item: ContentItem) => number;
  /** The options are written in their solved order, so it must never be shown. */
  hideSolvedOrder?: boolean;
}

const one = () => 1;
const steps = (item: ContentItem) => item.sequence?.length ?? 1;

/**
 * Every kind of activity. To add one: extend `QuestionType`, then add its rules
 * here and its board in `features/reading/boards.tsx`. The compiler points at
 * whatever is still missing.
 */
export const ACTIVITIES: Record<QuestionType, ActivityRules> = {
  reading_mcq: { mode: 'reading_mcq', correctCount: one },
  sentence_completion: { mode: 'reading_mcq', correctCount: one },
  true_false: { mode: 'reading_mcq', correctCount: one },
  riddle: { mode: 'reading_mcq', correctCount: one },
  story_part: { mode: 'story', correctCount: one },
  read_and_do: { mode: 'read_and_do', correctCount: steps },
  match_pairs: { mode: 'word_games', correctCount: (item) => item.options.length, hideSolvedOrder: true },
  bare_word: { mode: 'word_games', correctCount: one },
  order_words: { mode: 'word_games', correctCount: steps, hideSolvedOrder: true },
  odd_one_out: { mode: 'word_games', correctCount: one },
  rhyme: { mode: 'word_games', correctCount: one },
  opposite: { mode: 'word_games', correctCount: one },
  spotlight: { mode: 'word_games', correctCount: one },
  missing_letter: { mode: 'word_games', correctCount: one },
};

export function modeOf(item: ContentItem): ActivityRules['mode'] {
  // A riddle whose clues open one by one is a game.
  return item.clues ? 'word_games' : ACTIVITIES[item.type].mode;
}
