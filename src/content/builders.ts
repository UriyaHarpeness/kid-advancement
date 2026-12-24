import type { ContentItem, Difficulty, QuestionType, ReadingSkill } from '../domain/types';

export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+["״]?/g) ?? [text]).map((s) => s.trim());
}

const OPTION_IDS = ['a', 'b', 'c', 'd'];

const TYPE_BY_SKILL: Partial<Record<ReadingSkill, QuestionType>> = {
  sentence_completion: 'sentence_completion',
  riddle: 'riddle',
  true_false: 'true_false',
};

/**
 * Compact question builder. The first option is the correct one (the game
 * shuffles them), and `hint` is the index of the sentence to go back to.
 */
export function ask(
  id: string,
  difficulty: Difficulty,
  skill: ReadingSkill,
  world: string,
  text: string,
  question: string,
  options: string[],
  hint: number,
  explanation: string,
): ContentItem {
  return {
    id,
    status: 'draft',
    difficulty,
    type: TYPE_BY_SKILL[skill] ?? 'reading_mcq',
    skill,
    world,
    text,
    question,
    hintSentence: splitSentences(text)[hint],
    explanation,
    options: options.map((label, i) => ({
      id: OPTION_IDS[i]!,
      text: label,
      isCorrect: i === 0,
    })),
  };
}

export function asHomePack(items: ContentItem[]): ContentItem[] {
  return items.map((item) => ({ ...item, commercialPack: true }));
}

/** Turns a list of chapters into one ordered story. */
export function story(groupId: string, chapters: ContentItem[]): ContentItem[] {
  return chapters.map((chapter, i) => ({
    ...chapter,
    type: 'story_part',
    skill: 'story',
    storyGroupId: groupId,
    storyOrder: i + 1,
  }));
}
