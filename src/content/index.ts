import type { ContentItem } from '../domain/types';
import type { ArtName } from '../ui/Art';
import basePack from './basePack.json';
import homePack from './homePack.json';
import { gamesPack } from './gamesPack';
import { growPack } from './growPack';
import { wordPack } from './wordPack';
import { heroesPack } from './heroesPack';
import { knowledgePack } from './knowledgePack';
import { morePack } from './morePack';
import { tasksPack } from './tasksPack';
import { moonStory, worldsPack } from './worldsPack';

export const ALL_CONTENT_ITEMS: ContentItem[] = [
  ...(basePack as ContentItem[]),
  ...(homePack as ContentItem[]),
  ...knowledgePack,
  ...tasksPack,
  ...gamesPack,
  ...moonStory,
  ...worldsPack,
  ...morePack,
  ...growPack, ...wordPack,
  ...heroesPack,
];

/**
 * `includeHomePack: false` leaves out trademarked characters. Builds for a
 * public address set VITE_HOME_PACK=off.
 */
export function getContent(includeHomePack = import.meta.env.VITE_HOME_PACK !== 'off'): ContentItem[] {
  return ALL_CONTENT_ITEMS.filter((item) => includeHomePack || !item.commercialPack);
}

export interface StoryGroup {
  id: string;
  title: string;
  cover: ArtName;
  parts: ContentItem[];
}

export const STORIES: Record<string, { title: string; cover: ArtName }> = {
  story_forest_map: { title: 'הַמַּפָּה הַסּוֹדִית בַּיַּעַר', cover: 'map' },
  story_moon_letter: { title: 'מִכְתָּב מִן הַיָּרֵחַ', cover: 'moon' },
  story_lost_cloud: { title: 'הֶעָנָן שֶׁהָלַךְ לְאִבּוּד', cover: 'umbrella' },
  story_night_train: { title: 'רַכֶּבֶת הַלַּיְלָה', cover: 'star' },
  story_paw_storm: { title: 'סְעָרָה בַּמִּפְרָץ', cover: 'puppy' },
  story_time_crystal: { title: 'קְרִיסְטַל הַזְּמַן', cover: 'crystal' },
  story_last_banana: { title: 'הַבָּנָנָה הָאַחֲרוֹנָה', cover: 'banana' },
  story_pika_night: { title: 'הַלַּיְלָה שֶׁל פִּיקָאצ׳וּ', cover: 'flashlight' },
};

export function getStoryGroups(items: ContentItem[]): StoryGroup[] {
  return Object.entries(STORIES)
    .map(([id, info]) => ({
      id,
      ...info,
      parts: items
        .filter((item) => item.storyGroupId === id)
        .sort((a, b) => (a.storyOrder ?? 0) - (b.storyOrder ?? 0)),
    }))
    .filter((group) => group.parts.length > 0);
}

export function formatPetText(text: string, petName: string, petGender: 'male' | 'female' = 'male'): string {
  return text
    .replace(/\{([^|{}]+)\|([^|{}]+)\}/g, (_, male: string, female: string) => (petGender === 'female' ? female : male))
    .replace(/\{name\}/g, petName);
}
