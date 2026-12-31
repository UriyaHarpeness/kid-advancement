import type { AttemptRecord, GameState } from '../domain/types';
import { knownWords } from '../domain/wordProgress';
import type { ArtName } from '../ui/Art';

export interface StickerDef {
  id: string;
  /** Speaks about the child, so it may hold both genders, as `{male|female}`. */
  title: string;
  art: ArtName;
  description: string;
  goal: number;
  count: (state: GameState) => number;
}

const attempts = (test: (a: AttemptRecord) => boolean) => (s: GameState) => s.attempts.filter(test).length;
const all = (s: GameState) => s.attempts.length;
/** Different days in total. A missed day never sets the child back. */
const days = (s: GameState) => new Set(s.attempts.map((a) => new Date(a.ts).toDateString())).size;
const endings = (s: GameState) => s.inventory.foundEndings.length;
const words = (s: GameState) => knownWords(s.progress.words).length;
const stories = (s: GameState) => s.inventory.unlockedStoryIds.length;

export const STICKERS: StickerDef[] = [
  { id: 'first_read', title: '{קוֹרֵא מַתְחִיל|קוֹרֵאת מַתְחִילָה}', art: 'star', description: 'מְשִׁימָה רִאשׁוֹנָה', goal: 1, count: all },
  { id: 'streak_3', title: 'הַתְחָלָה טוֹבָה', art: 'fire', description: 'שָׁלוֹשׁ מְשִׂימוֹת', goal: 3, count: all },
  { id: 'fashion_star', title: '{מְעַצֵּב|מְעַצֶּבֶת} אַרְנָבִים', art: 'palette', description: 'קְנִיַּת פְּרִיט בַּחֲנוּת', goal: 1, count: (s) => s.inventory.ownedItems.filter((i) => i !== 'sunny_garden').length },
  { id: 'story_hero', title: '{אוֹהֵב|אוֹהֶבֶת} סִפּוּרִים', art: 'book', description: 'סִפּוּר שָׁלֵם', goal: 1, count: stories },
  { id: 'read_10', title: 'עֲשָׂרָה גְּזָרִים', art: 'carrot', description: 'עֶשֶׂר מְשִׂימוֹת', goal: 10, count: all },
  { id: 'first_try_10', title: '{קוֹרֵא מְדֻיָּק|קוֹרֵאת מְדֻיֶּקֶת}', art: 'target', description: 'עֶשֶׂר הַצְלָחוֹת בַּנִּסָּיוֹן הָרִאשׁוֹן', goal: 10, count: attempts((a) => a.firstTryCorrect) },
  { id: 'endings_3', title: '{הַרְפַּתְקָן|הַרְפַּתְקָנִית}', art: 'map', description: 'שְׁלוֹשָׁה סוֹפִים בְּהַרְפַּתְקָאוֹת', goal: 3, count: endings },
  { id: 'words_5', title: 'מִשְׁקְפֵי קֶסֶם', art: 'sunglasses', description: 'חָמֵשׁ מִלִּים בְּלִי נִקּוּד', goal: 5, count: words },
  { id: 'riddles_5', title: '{בַּלָּשׁ|בַּלָּשִׁית} חִידוֹת', art: 'search', description: 'חָמֵשׁ חִידוֹת', goal: 5, count: attempts((a) => a.skill === 'riddle') },
  { id: 'match_5', title: '{אַלּוּף|אַלּוּפַת} הַהַתְאָמוֹת', art: 'puzzle', description: 'חָמֵשׁ הַתְאָמוֹת', goal: 5, count: attempts((a) => a.skill === 'matching') },
  { id: 'order_5', title: '{בּוֹנֵה|בּוֹנָה} מִשְׁפָּטִים', art: 'key', description: 'חֲמִשָּׁה מִשְׁפָּטִים', goal: 5, count: attempts((a) => a.skill === 'word_order') },
  { id: 'tasks_10', title: '{עוֹזֵר נֶאֱמָן|עוֹזֶרֶת נֶאֱמָנָה}', art: 'gift', description: 'עֶשֶׂר מְשִׂימוֹת שֶׁל {קְרָא וַעֲשֵׂה|קִרְאִי וַעֲשִׂי}', goal: 10, count: attempts((a) => a.skill === 'instruction') },
  { id: 'days_3', title: 'גִּנָּה פּוֹרַחַת', art: 'sunflower', description: 'קְרִיאָה בִּשְׁלוֹשָׁה יָמִים', goal: 3, count: days },
  { id: 'toys_2', title: 'חָבֵר לְמִשְׂחָק', art: 'ball', description: 'שְׁנֵי צַעֲצוּעִים', goal: 2, count: (s) => s.inventory.ownedItems.filter((i) => i.startsWith('toy_')).length },
  { id: 'read_30', title: 'טִיל קְרִיאָה', art: 'rocket', description: 'שְׁלוֹשִׁים מְשִׂימוֹת', goal: 30, count: all },
  { id: 'stories_2', title: '{חוֹקֵר|חוֹקֶרֶת} סִפּוּרִים', art: 'moon', description: 'שְׁנֵי סִפּוּרִים שְׁלֵמִים', goal: 2, count: stories },
  { id: 'hard_10', title: '{אוֹהֵב|אוֹהֶבֶת} אֶתְגָּרִים', art: 'crystal', description: 'עֶשֶׂר מְשִׂימוֹת קָשׁוֹת', goal: 10, count: attempts((a) => a.difficulty === 'hard') },
  { id: 'days_10', title: 'עֵץ חָזָק', art: 'tree', description: 'קְרִיאָה בַּעֲשָׂרָה יָמִים', goal: 10, count: days },
  { id: 'endings_12', title: '{מְגַלֵּה|מְגַלַּת} הַסּוֹפִים', art: 'flashlight', description: 'שְׁנֵים עָשָׂר סוֹפִים בְּהַרְפַּתְקָאוֹת', goal: 12, count: endings },
  { id: 'words_25', title: '{צַיַּד|צַיֶּדֶת} מִלִּים', art: 'telescope', description: 'עֶשְׂרִים וְחָמֵשׁ מִלִּים בְּלִי נִקּוּד', goal: 25, count: words },
  { id: 'read_75', title: '{שׁוֹמֵר|שׁוֹמֶרֶת} הַטִּירָה', art: 'castle', description: 'שִׁבְעִים וְחָמֵשׁ מְשִׂימוֹת', goal: 75, count: all },
  { id: 'words_80', title: '{קוֹסֵם|קוֹסֶמֶת} הַמִּלִּים', art: 'wizard_hat', description: 'שְׁמוֹנִים מִלִּים בְּלִי נִקּוּד', goal: 80, count: words },
  { id: 'spot_games_5', title: '{חוֹקֵר|חוֹקֶרֶת} בַּפָּנָס', art: 'flashlight', description: 'חֲמִשָּׁה מִשְׂחַקֵי פָּנָס', goal: 5, count: attempts((a) => a.questionId.startsWith('g_spot')) },
  { id: 'pic_games_5', title: '{אוֹהֵב|אוֹהֶבֶת} תְּמוּנוֹת', art: 'search', description: 'חָמֵשׁ שְׁאֵלוֹת עִם תְּמוּנוֹת', goal: 5, count: attempts((a) => a.questionId.includes('_pic_')) },
  { id: 'racer_10', title: '{נֶהָג מֵרוֹץ|נֶהֶגֶת מֵרוֹץ}', art: 'race_car', description: 'עֶשֶׂר מְשִׂימוֹת בַּמֵּרוֹץ', goal: 10, count: attempts((a) => a.questionId.startsWith('rc_')) },
  { id: 'letters_5', title: '{אַלּוּף|אַלּוּפַת} הָאוֹתִיּוֹת', art: 'magic_book', description: 'חֲמִשָּׁה מִשְׂחֲקֵי אוֹת חֲסֵרָה', goal: 5, count: attempts((a) => a.skill === 'missing_letter') },
  { id: 'stories_5', title: '{מֶלֶךְ|מַלְכַּת} הַסִּפּוּרִים', art: 'treasure', description: 'חֲמִשָּׁה סִפּוּרִים שְׁלֵמִים', goal: 5, count: stories },
  { id: 'read_150', title: '{גִּבּוֹר|גִּבּוֹרַת} הַקְּרִיאָה', art: 'planet', description: 'מֵאָה וַחֲמִשִּׁים מְשִׂימוֹת', goal: 150, count: all },
  { id: 'odd_5', title: '{מְזַהֶה|מְזַהָה} יוֹצֵא דֹּפֶן', art: 'search', description: 'חָמֵשׁ חִידוֹת יוֹצֵא דֹּפֶן', goal: 5, count: attempts((a) => a.skill === 'odd_one_out') },
  { id: 'rhymes_5', title: '{חַרְזָן|חַרְזָנִית}', art: 'guitar', description: 'חֲמִשָּׁה חֲרוּזִים', goal: 5, count: attempts((a) => a.skill === 'rhyme') },
  { id: 'friends_2', title: 'חֲבֵרִים טוֹבִים', art: 'puppy', description: 'מִשְׂחָק עִם שְׁנֵי חֲבֵרִים', goal: 1, count: (s) => Object.keys(s.parkedCharacters).length },
  { id: 'endings_20', title: '{אַלּוּף|אַלּוּפַת} הַהַרְפַּתְקָאוֹת', art: 'telescope', description: 'עֶשְׂרִים סוֹפִים בְּהַרְפַּתְקָאוֹת', goal: 20, count: endings },
  { id: 'read_150', title: 'כֶּתֶר הַקְּרִיאָה', art: 'crown', description: 'מֵאָה וַחֲמִשִּׁים מְשִׂימוֹת', goal: 150, count: all },
];

/** Adds every sticker that was just earned. Stickers are never taken away. */
export function awardStickers(state: GameState): GameState {
  const have = state.inventory.unlockedStickers;
  const earned = STICKERS.filter((s) => !have.includes(s.id) && s.count(state) >= s.goal).map((s) => s.id);
  if (earned.length === 0) return state;
  return { ...state, inventory: { ...state.inventory, unlockedStickers: [...have, ...earned] } };
}
