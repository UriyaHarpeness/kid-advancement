import type { ContentItem } from '../domain/types';
import type { ArtName } from '../ui/Art';
import basePack from './basePack.json';
import homePack from './homePack.json';
import { gamesPack } from './gamesPack';
import { expansionPack } from './expansionPack';
import { growPack } from './growPack';
import { wordPack } from './wordPack';
import { heroesPack } from './heroesPack';
import { knowledgePack } from './knowledgePack';
import { morePack } from './morePack';
import { missingLetterPack } from './missingLetterPack';
import { megaPack } from './megaPack';
import { challengePack } from './challengePack';
import { extraPack } from './extraPack';
import { rhymePack } from './rhymePack';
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
  ...expansionPack,
  ...rhymePack,
  ...missingLetterPack,
  ...megaPack,
  ...challengePack,
  ...extraPack,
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
  story_time_crystal: { title: 'קְרִיסְטָל הַזְּמַן', cover: 'crystal' },
  story_last_banana: { title: 'הַבָּנָנָה הָאַחֲרוֹנָה', cover: 'banana' },
  story_pika_night: { title: 'הַלַּיְלָה שֶׁל פִּיקָאצ׳וּ', cover: 'flashlight' },
  story_dino_egg: { title: 'הַבֵּיצָה שֶׁל הַדִּינוֹזָאוּר', cover: 'tree' },
  story_sea_shell: { title: 'הַקּוֹנְכִיָּה הַשָּׁרָה', cover: 'water' },
  story_kite_wind: { title: 'הָעֲפִיפוֹן שֶׁעָף לָעֲנָנִים', cover: 'star' },
  story_lego_rocket: { title: 'טִיל הַלֶּגוֹ הַגָּדוֹל', cover: 'rocket' },
  story_pancake_party: { title: 'מְסִבַּת הַפַּנְקֵייקִים', cover: 'pancake' },
  story_animal_circus: { title: 'הַקִּרְקָס שֶׁל הַחַיּוֹת', cover: 'lion' },
  story_dragon_friend: { title: 'הַדְּרָקוֹן הַקָּטָן שֶׁלִּי', cover: 'dragon' },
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

export function formatPetText(text: string, petName: string): string {
  return text.replace(/\{name\}/g, petName);
}
