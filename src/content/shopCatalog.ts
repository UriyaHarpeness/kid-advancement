import type { ArtName } from '../ui/Art';

export type ShopCategory =
  | 'food'
  | 'hat'
  | 'face'
  | 'body'
  | 'hand'
  | 'background'
  | 'toy';

/** How much of one food can wait in the pantry. Food already in a save is kept; it just cannot be topped up. */
export const PANTRY_LIMIT = 6;

/** Said to the child right after buying. */
export const BOUGHT_TEXT: Record<ShopCategory, string> = {
  food: 'הָאֹכֶל בַּקְּעָרָה!',
  hat: '{תִּתְחַדֵּשׁ|תִּתְחַדְּשִׁי}!',
  face: '{תִּתְחַדֵּשׁ|תִּתְחַדְּשִׁי}!',
  body: '{תִּתְחַדֵּשׁ|תִּתְחַדְּשִׁי}!',
  hand: '{תִּתְחַדֵּשׁ|תִּתְחַדְּשִׁי}!',
  toy: 'הַצַּעֲצוּעַ מְחַכֶּה בַּבַּיִת!',
  background: 'עָבַרְנוּ לְמָקוֹם חָדָשׁ!',
};

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  art: ArtName;
  /** Costumes of well-known characters, sold only with the home pack. */
  commercialPack?: boolean;
}

const ITEMS: ShopItem[] = [
  // Food (consumables)
  { id: 'food_carrot', name: 'גֶּזֶר טָרִי', category: 'food', price: 8, art: 'carrot' },
  { id: 'food_berry', name: 'תּוּת יַעַר', category: 'food', price: 12, art: 'berry' },
  { id: 'food_banana', name: 'בָּנָנָה', category: 'food', price: 14, art: 'banana' },
  { id: 'food_golden_carrot', name: 'גֶּזֶר זָהָב', category: 'food', price: 25, art: 'golden_carrot' },
  { id: 'food_apple', name: 'תַּפּוּחַ אָדֹם', category: 'food', price: 10, art: 'apple' },
  { id: 'food_pizza', name: 'פִּיצַת "אֵשׁ גָּלַקְטִית"', category: 'food', price: 35, art: 'pizza' },
  { id: 'food_pancake', name: 'פַּנְקֵייקִים חַמִּים', category: 'food', price: 20, art: 'pancake' },
  { id: 'food_cookie', name: 'עוּגִיָּה', category: 'food', price: 15, art: 'cookie' },

  // Hats
  { id: 'rescue_helmet', name: 'קַסְדַּת חִלּוּץ', category: 'hat', price: 45, art: 'rescue_helmet' },
  { id: 'pirate_hat', name: 'כּוֹבַע פִּירָאט', category: 'hat', price: 65, art: 'pirate_hat' },
  { id: 'wizard_hat', name: 'כּוֹבַע קוֹסֵם', category: 'hat', price: 70, art: 'wizard_hat' },
  { id: 'crown', name: 'כֶּתֶר מַלְכוּתִי', category: 'hat', price: 120, art: 'crown' },

  { id: 'plumber_cap', name: 'הַכּוֹבַע שֶׁל מַרְיוֹ', category: 'hat', price: 60, art: 'plumber_cap', commercialPack: true },
  { id: 'pup_cap', name: 'הַכּוֹבַע שֶׁל צֵ׳יְיס', category: 'hat', price: 60, art: 'pup_cap', commercialPack: true },

  // Face
  { id: 'goggles', name: 'מִשְׁקְפֵי מָגֵן עֲגֻלִּים', category: 'face', price: 40, art: 'goggles' },
  { id: 'sunglasses', name: 'מִשְׁקְפֵי שֶׁמֶשׁ', category: 'face', price: 50, art: 'sunglasses' },
  { id: 'star_glasses', name: 'מִשְׁקְפֵי כּוֹכָבִים', category: 'face', price: 65, art: 'star_glasses' },

  // Body
  { id: 'scarf', name: 'צָעִיף כָּחֹל', category: 'body', price: 35, art: 'scarf' },
  { id: 'bowtie', name: 'פַּפִּיּוֹן', category: 'body', price: 30, art: 'bowtie' },
  { id: 'rescue_vest', name: 'אֵפוֹד חִלּוּץ', category: 'body', price: 55, art: 'rescue_vest' },
  { id: 'explorer_vest', name: 'אֵפוֹד חוֹקֵר', category: 'body', price: 65, art: 'explorer_vest' },
  { id: 'hero_cape', name: 'גְּלִימַת גִּבּוֹר', category: 'body', price: 90, art: 'hero_cape' },
  { id: 'dragon_wings', name: 'כַּנְפֵי דְּרָקוֹן', category: 'body', price: 160, art: 'dragon_wings' },

  { id: 'overalls', name: 'הַסַּרְבָּל שֶׁל הַמִּינְיוֹנִים', category: 'body', price: 75, art: 'overalls', commercialPack: true },

  // Hand
  { id: 'magic_book', name: 'סֵפֶר קְסָמִים', category: 'hand', price: 75, art: 'magic_book' },
  { id: 'golden_carrot_wand', name: 'שַׁרְבִיט גֶּזֶר זָהָב', category: 'hand', price: 110, art: 'golden_carrot_wand' },

  // Backgrounds
  { id: 'sunny_garden', name: 'גִּנָּה שְׁטוּפַת שֶׁמֶשׁ', category: 'background', price: 0, art: 'sunflower' },
  { id: 'magic_forest', name: 'יַעַר קָסוּם', category: 'background', price: 65, art: 'tree' },
  { id: 'ocean_world', name: 'מַעֲמַקֵּי הַיָּם', category: 'background', price: 85, art: 'water' },
  { id: 'dino_valley', name: 'עֵמֶק הַדִּינוֹזָאוּרִים', category: 'background', price: 95, art: 'dinosaur' },
  { id: 'cloud_kingdom', name: 'מַמְלֶכֶת הָעֲנָנִים', category: 'background', price: 110, art: 'castle' },
  { id: 'crystal_planet', name: 'כּוֹכַב הַקְּרִיסְטָלִים', category: 'background', price: 180, art: 'crystal' },
  { id: 'race_track', name: 'מִסְלוּל מֵרוֹץ', category: 'background', price: 120, art: 'flag' },
  { id: 'bakery', name: 'מַאֲפִיָּה חַמָּה', category: 'background', price: 100, art: 'pancake' },

  { id: 'rescue_bay', name: 'מִפְרַץ הַהַרְפַּתְקָאוֹת', category: 'background', price: 90, art: 'puppy', commercialPack: true },

  // Interactive Room Toys
  { id: 'toy_ball', name: 'כַּדּוּר קוֹפֵץ', category: 'toy', price: 30, art: 'ball' },
  { id: 'toy_bubbles', name: 'מְכוֹנַת בּוּעוֹת', category: 'toy', price: 55, art: 'bubbles' },
  { id: 'toy_guitar', name: 'גִּיטָרָה קְטַנָּה', category: 'toy', price: 75, art: 'guitar' },
  { id: 'toy_drums', name: 'מַעֲרֶכֶת תֻּפִּים', category: 'toy', price: 95, art: 'drum' },
  { id: 'toy_rocket', name: 'טִיל קַרְטוֹן', category: 'toy', price: 140, art: 'rocket' },
  { id: 'toy_racecar', name: 'מְכוֹנִית מֵרוֹץ קְטַנָּה', category: 'toy', price: 90, art: 'race_car' },
  { id: 'toy_pan', name: 'מַחֲבַת פַּנְקֵייקִים', category: 'toy', price: 70, art: 'frying_pan' },
  { id: 'toy_pokeball', name: 'הַכַּדּוּר שֶׁל פִּיקָאצ׳וּ', category: 'toy', price: 70, art: 'pokeball', commercialPack: true },
];

export const SHOP_CATALOG = ITEMS.filter((i) => !i.commercialPack || import.meta.env.VITE_HOME_PACK !== 'off');
