import { modeOf, type ActivityRules } from '../../domain/activities';
import type { ContentItem, Difficulty, GameState } from '../../domain/types';

export type QuestionStatus = 'all' | 'unreviewed' | 'reviewed' | 'hidden' | 'solved' | 'new';

export interface QuestionFilter {
  search: string;
  status: QuestionStatus;
  mode: ActivityRules['mode'] | 'all';
  difficulty: Difficulty | 'all';
}

export const NO_FILTER: QuestionFilter = { search: '', status: 'all', mode: 'all', difficulty: 'all' };

/**
 * Letters only. A parent types without nikud, often with an extra ו or י
 * (גינה for גִּנָּה), so these count only at the start of a word.
 */
export function searchable(text: string): string {
  return text
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[^\u05D0-\u05EA\w]+/g, ' ')
    .replace(/([\u05D0-\u05EA])[וי]+/g, '$1')
    .trim();
}

const everythingIn = (item: ContentItem) =>
  searchable([item.text, item.question, item.starter ?? '', item.explanation ?? '', ...item.options.map((o) => o.text)].join(' '));

export function filterQuestions(items: ContentItem[], filter: QuestionFilter, { settings, progress }: Pick<GameState, 'settings' | 'progress'>): ContentItem[] {
  const reviewed = new Set(settings.reviewedQuestionIds);
  const hidden = new Set(settings.hiddenQuestionIds);
  const hasStatus: Record<QuestionStatus, (id: string) => boolean> = {
    all: () => true,
    unreviewed: (id) => !reviewed.has(id),
    reviewed: (id) => reviewed.has(id),
    hidden: (id) => hidden.has(id),
    solved: (id) => Boolean(progress.done[id]),
    new: (id) => !progress.done[id],
  };
  const words = searchable(filter.search).split(' ').filter(Boolean);
  return items.filter((item) => {
    if (!hasStatus[filter.status](item.id)) return false;
    if (filter.mode !== 'all' && modeOf(item) !== filter.mode) return false;
    if (filter.difficulty !== 'all' && item.difficulty !== filter.difficulty) return false;
    if (words.length === 0) return true;
    const text = everythingIn(item);
    return words.every((w) => text.includes(w));
  });
}
