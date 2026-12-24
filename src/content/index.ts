import type { ContentItem } from '../domain/types';
import basePack from './basePack.json';
import homePack from './homePack.json';

export const ALL_CONTENT_ITEMS: ContentItem[] = [
  ...(basePack as ContentItem[]),
  ...(homePack as ContentItem[]),
];

export function getApprovedContent(includeHomePack = true): ContentItem[] {
  return ALL_CONTENT_ITEMS.filter(
    (item) =>
      item.status === 'approved' &&
      (includeHomePack || !item.commercialPack),
  );
}

export interface StoryGroup {
  id: string;
  title: string;
  parts: ContentItem[];
}

export const STORY_TITLES: Record<string, string> = {
  story_forest_map: 'הַמַּפָּה הַסּוֹדִית בַּיַּעַר',
};

export function getStoryGroups(items: ContentItem[]): StoryGroup[] {
  const byGroup = new Map<string, ContentItem[]>();
  for (const item of items) {
    if (item.storyGroupId) {
      const list = byGroup.get(item.storyGroupId) ?? [];
      list.push(item);
      byGroup.set(item.storyGroupId, list);
    }
  }
  return Array.from(byGroup.entries()).map(([id, parts]) => ({
    id,
    title: STORY_TITLES[id] ?? id,
    parts: parts.sort((a, b) => (a.storyOrder ?? 0) - (b.storyOrder ?? 0)),
  }));
}

export function formatPetText(text: string, petName: string): string {
  return text.replace(/\{name\}/g, petName);
}
