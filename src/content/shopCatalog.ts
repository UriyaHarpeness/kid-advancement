import type { ArtName } from '../ui/Art';

export type ShopCategory =
  | 'food'
  | 'hat'
  | 'face'
  | 'body'
  | 'hand'
  | 'background'
  | 'toy';

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  art: ArtName;
}

export const SHOP_CATALOG: ShopItem[] = [
  // Food (consumables)
  { id: 'food_carrot', name: 'גֶּזֶר טָרִי', category: 'food', price: 8, art: 'carrot' },
  { id: 'food_berry', name: 'תּוּת יַעַר', category: 'food', price: 12, art: 'berry' },
  { id: 'food_banana', name: 'בָּנָנָה', category: 'food', price: 14, art: 'banana' },
  { id: 'food_golden_carrot', name: 'גֶּזֶר זָהֹב', category: 'food', price: 25, art: 'golden_carrot' },
  { id: 'food_pizza', name: 'פִּיצַת "אֵשׁ גָּלַקְטִית"', category: 'food', price: 35, art: 'pizza' },

  // Hats
  { id: 'rescue_helmet', name: 'קַסְדַּת חִלּוּץ', category: 'hat', price: 45, art: 'rescue_helmet' },
  { id: 'wizard_hat', name: 'כּוֹבַע קוֹסֵם', category: 'hat', price: 70, art: 'wizard_hat' },
  { id: 'crown', name: 'כֶּתֶר מַלְכוּתִי', category: 'hat', price: 120, art: 'crown' },

  // Face
  { id: 'goggles', name: 'מִשְׁקְפֵי מָגֵן עֲגֻלִּים', category: 'face', price: 40, art: 'goggles' },
  { id: 'sunglasses', name: 'מִשְׁקְפֵי שֶׁמֶשׁ', category: 'face', price: 50, art: 'sunglasses' },

  // Body
  { id: 'scarf', name: 'צָעִיף כָּחֹל', category: 'body', price: 35, art: 'scarf' },
  { id: 'bowtie', name: 'פַּפִּיּוֹן', category: 'body', price: 30, art: 'bowtie' },
  { id: 'rescue_vest', name: 'אֵפוֹד חִלּוּץ', category: 'body', price: 55, art: 'rescue_vest' },
  { id: 'hero_cape', name: 'גְּלִימַת גִּבּוֹר', category: 'body', price: 90, art: 'hero_cape' },
  { id: 'dragon_wings', name: 'כַּנְפֵי דְּרָקוֹן', category: 'body', price: 160, art: 'dragon_wings' },

  // Hand
  { id: 'golden_carrot_wand', name: 'שַׁרְבִיט גֶּזֶר זָהֹב', category: 'hand', price: 110, art: 'golden_carrot_wand' },

  // Backgrounds
  { id: 'sunny_garden', name: 'גִּנָּה שְׁטוּפַת שֶׁמֶשׁ', category: 'background', price: 0, art: 'sunflower' },
  { id: 'magic_forest', name: 'יַעַר קָסוּם', category: 'background', price: 65, art: 'tree' },
  { id: 'cloud_kingdom', name: 'מַמְלֶכֶת הָעֲנָנִים', category: 'background', price: 110, art: 'castle' },
  { id: 'crystal_planet', name: 'כּוֹכַב הַקְּרִיסְטָלִים', category: 'background', price: 180, art: 'crystal' },

  // Interactive Room Toys
  { id: 'toy_ball', name: 'כַּדּוּר קוֹפֵץ', category: 'toy', price: 30, art: 'ball' },
  { id: 'toy_bubbles', name: 'מְכוֹנַת בּוּעוֹת', category: 'toy', price: 55, art: 'bubbles' },
  { id: 'toy_drums', name: 'מַעֲרֶכֶת תֻּפִּים', category: 'toy', price: 95, art: 'drum' },
  { id: 'toy_rocket', name: 'טִיל קַרְטוֹן', category: 'toy', price: 140, art: 'rocket' },
];

export interface StickerDef {
  id: string;
  title: string;
  art: ArtName;
  description: string;
}

export const STICKERS: StickerDef[] = [
  { id: 'first_read', title: 'קוֹרֵא מַתְחִיל', art: 'star', description: 'הַשְׁלָמַת שְׁאֵלָה רִאשׁוֹנָה' },
  { id: 'streak_3', title: 'שָׁלוֹשׁ בְּרֶצֶף', art: 'fire', description: 'שָׁלוֹשׁ מְשִׂימוֹת' },
  { id: 'story_hero', title: 'אוֹהֵב סִפּוּרִים', art: 'book', description: 'פְּתִיחַת סִפּוּר בַּסִּפְרִיָּה' },
  { id: 'fashion_star', title: 'מְעַצֵּב אַרְנָבִים', art: 'palette', description: 'קְנִיַּת פְּרִיט בַּחֲנוּת' },
];
