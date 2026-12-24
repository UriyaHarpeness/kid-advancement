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
  emoji: string;
  bgColor?: string;
}

export const SHOP_CATALOG: ShopItem[] = [
  // Food (consumables)
  { id: 'food_carrot', name: 'גֶּזֶר טָרִי', category: 'food', price: 8, emoji: '🥕' },
  { id: 'food_berry', name: 'תּוּת יַעַר', category: 'food', price: 12, emoji: '🍓' },
  { id: 'food_banana', name: 'בָּנָנָה', category: 'food', price: 14, emoji: '🍌' },
  { id: 'food_golden_carrot', name: 'גֶּזֶר זָהֹב', category: 'food', price: 25, emoji: '✨🥕' },
  { id: 'food_pizza', name: 'פִּיצַת "אֵשׁ גָּלַקְטִית"', category: 'food', price: 35, emoji: '🍕' },

  // Hats
  { id: 'rescue_helmet', name: 'קַסְדַּת חִלּוּץ', category: 'hat', price: 45, emoji: '⛑️' },
  { id: 'wizard_hat', name: 'כּוֹבַע קוֹסֵם', category: 'hat', price: 70, emoji: '🧙' },
  { id: 'crown', name: 'כֶּתֶר מַלְכוּתִי', category: 'hat', price: 120, emoji: '👑' },

  // Face
  { id: 'goggles', name: 'מִשְׁקְפֵי מָגֵן עֲגֻלִּים', category: 'face', price: 40, emoji: '🥽' },
  { id: 'sunglasses', name: 'מִשְׁקְפֵי שֶׁמֶשׁ', category: 'face', price: 50, emoji: '🕶️' },

  // Body
  { id: 'scarf', name: 'צָעִיף כָּחֹל', category: 'body', price: 35, emoji: '🧣' },
  { id: 'bowtie', name: 'פַּפִּיּוֹן', category: 'body', price: 30, emoji: '🎀' },
  { id: 'rescue_vest', name: 'אֵפוֹד חִלּוּץ', category: 'body', price: 55, emoji: '🦺' },
  { id: 'hero_cape', name: 'גְּלִימַת גִּבּוֹר', category: 'body', price: 90, emoji: '🦸' },
  { id: 'dragon_wings', name: 'כַּנְפֵי דְּרָקוֹן', category: 'body', price: 160, emoji: '🐉' },

  // Hand
  { id: 'golden_carrot_wand', name: 'שַׁרְבִיט גֶּזֶר זָהֹב', category: 'hand', price: 110, emoji: '🪄' },

  // Backgrounds
  { id: 'sunny_garden', name: 'גִּנָּה שְׁטוּפַת שֶׁמֶשׁ', category: 'background', price: 0, emoji: '🌻', bgColor: '#e9f6e5' },
  { id: 'magic_forest', name: 'יַעַר קָסוּם', category: 'background', price: 65, emoji: '🌲', bgColor: '#dff2eb' },
  { id: 'cloud_kingdom', name: 'מַמְלֶכֶת הָעֲנָנִים', category: 'background', price: 110, emoji: '☁️', bgColor: '#e6f2fc' },
  { id: 'crystal_planet', name: 'כּוֹכַב הַקְּרִיסְטָלִים', category: 'background', price: 180, emoji: '🌌', bgColor: '#ece7fa' },

  // Interactive Room Toys
  { id: 'toy_ball', name: 'כַּדּוּר קוֹפֵץ', category: 'toy', price: 30, emoji: '⚽' },
  { id: 'toy_bubbles', name: 'מְכוֹנַת בּוּעוֹת', category: 'toy', price: 55, emoji: '🫧' },
  { id: 'toy_drums', name: 'מַעֲרֶכֶת תֻּפִּים', category: 'toy', price: 95, emoji: '🥁' },
  { id: 'toy_rocket', name: 'טִיל קַרְטוֹן', category: 'toy', price: 140, emoji: '🚀' },
];

export interface StickerDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
}

export const STICKERS: StickerDef[] = [
  { id: 'first_read', title: 'קוֹרֵא מַתְחִיל', emoji: '⭐', description: 'הַשְׁלָמַת שְׁאֵלָה רִאשׁוֹנָה' },
  { id: 'streak_3', title: 'רֶצֶף שֶׁל 3', emoji: '🔥', description: '3 מְשִׂימוֹת בְּרֶצֶף' },
  { id: 'story_hero', title: 'אוֹהֵב סִפּוּרִים', emoji: '📖', description: 'פְּתִיחַת סִפּוּר בַּסִּפְרִיָּה' },
  { id: 'fashion_star', title: 'מְעַצֵּב אַרְנָבִים', emoji: '🎨', description: 'קְנִיַּת פְּרִיט בַּחֲנוּת' },
];
