import type { ContentItem, Difficulty } from '../domain/types';
import type { ArtName } from '../ui/Art';

/**
 * A word with one voweled letter missing. The first option is the right
 * voweled letter; the game shuffles the tiles.
 */
export function missingLetter(
  id: string,
  difficulty: Difficulty,
  before: string,
  after: string,
  options: string[],
  explanation: string,
  extra: { picture?: ArtName; text?: string } = {},
): ContentItem {
  return {
    id,
    status: 'draft',
    difficulty,
    type: 'missing_letter',
    skill: 'missing_letter',
    world: 'words',
    text: extra.text ?? 'הִסְתַּכֵּל עַל הַתְּמוּנָה וְהַשְׁלֵם אֶת הַמִּלָּה.',
    question: 'אֵיזוֹ אוֹת עִם נִקּוּד חֲסֵרָה?',
    explanation,
    missingWord: { before, after, picture: extra.picture },
    options: options.map((label, i) => ({ id: `l${i + 1}`, text: label, isCorrect: i === 0 })),
  };
}

export const missingLetterPack: ContentItem[] = [
  // Easy: clear picture, distinct letters
  missingLetter('ml_e_pizza', 'easy', 'פִּי', 'ה', ['צָ', 'מָ', 'לָ'], 'הַמִּלָּה הִיא פִּיצָה.', { picture: 'pizza' }),
  missingLetter('ml_e_carrot', 'easy', 'גֶּ', 'ר', ['זֶ', 'בֶּ', 'נֶ'], 'הַמִּלָּה הִיא גֶּזֶר.', { picture: 'carrot' }),
  missingLetter('ml_e_banana', 'easy', 'בָּ', 'נָה', ['נָ', 'רָ', 'לָ'], 'הַמִּלָּה הִיא בָּנָנָה.', { picture: 'banana' }),
  missingLetter('ml_e_apple', 'easy', '', 'פּוּחַ', ['תַּ', 'מַ', 'דַּ'], 'הַמִּלָּה הִיא תַּפּוּחַ.', { picture: 'apple' }),
  missingLetter('ml_e_fish', 'easy', '', 'ג', ['דָּ', 'מָ', 'רָ'], 'הַמִּלָּה הִיא דָּג.', { picture: 'fish' }),
  missingLetter('ml_e_cat', 'easy', '', 'תוּל', ['חָ', 'דָּ', 'גָּ'], 'הַמִּלָּה הִיא חָתוּל.', { picture: 'cat' }),
  missingLetter('ml_e_turtle', 'easy', '', 'ב', ['צָ', 'שָׁ', 'לָ'], 'הַמִּלָּה הִיא צָב.', { picture: 'turtle' }),
  missingLetter('ml_e_bee', 'easy', 'דְּבוֹ', 'ה', ['רָ', 'מָ', 'נָ'], 'הַמִּלָּה הִיא דְּבוֹרָה.', { picture: 'bee' }),
  missingLetter('ml_e_ball', 'easy', '', 'דּוּר', ['כַּ', 'בַּ', 'תַּ'], 'הַמִּלָּה הִיא כַּדּוּר.', { picture: 'ball' }),
  missingLetter('ml_e_book', 'easy', 'סֵ', 'ר', ['פֶ', 'מֶ', 'נֶ'], 'הַמִּלָּה הִיא סֵפֶר.', { picture: 'book' }),
  missingLetter('ml_e_map', 'easy', 'מַ', 'ה', ['פָּ', 'רָ', 'נָ'], 'הַמִּלָּה הִיא מַפָּה.', { picture: 'map' }),
  missingLetter('ml_e_moon', 'easy', 'יָ', 'חַ', ['רֵ', 'מֵ', 'לֵ'], 'הַמִּלָּה הִיא יָרֵחַ.', { picture: 'moon' }),
  missingLetter('ml_e_crown', 'easy', 'כֶּ', 'ר', ['תֶ', 'מֶ', 'דֶ'], 'הַמִּלָּה הִיא כֶּתֶר.', { picture: 'crown' }),
  missingLetter('ml_e_tree', 'easy', '', 'ץ', ['עֵ', 'מֵ', 'רֵ'], 'הַמִּלָּה הִיא עֵץ.', { picture: 'tree' }),
  missingLetter('ml_e_bed', 'easy', 'מִ', 'ה', ['טָּ', 'נָ', 'רָ'], 'הַמִּלָּה הִיא מִטָּה.', { picture: 'bed' }),

  // Medium: same consonant with different vowels
  missingLetter('ml_m_train', 'medium', 'רַ', 'בֶת', ['כֶּ', 'כָּ', 'כִּ'], 'בְּרַכֶּבֶת יֵשׁ סֶגּוֹל: כֶּ.', { picture: 'train' }),
  missingLetter('ml_m_magnet', 'medium', 'מַגְ', 'ט', ['נֵ', 'נָ', 'נִ'], 'בְּמַגְנֵט יֵשׁ צֵירֵי: נֵ.', { picture: 'magnet' }),
  missingLetter('ml_m_drum', 'medium', '', 'ף', ['תֹּ', 'תַּ', 'תִּ'], 'בְּתֹף יֵשׁ חוֹלָם: תֹּ.', { picture: 'drum' }),
  missingLetter('ml_m_star', 'medium', 'כּוֹ', 'ב', ['כָ', 'כִ', 'כֶ'], 'בְּכוֹכָב יֵשׁ קָמָץ: כָ.', { picture: 'star' }),
  missingLetter('ml_m_butterfly', 'medium', 'פַּרְ', 'ר', ['פַּ', 'פִּ', 'פֶּ'], 'בְּפַרְפַּר יֵשׁ פַּתָּח: פַּ.', { picture: 'butterfly' }),
  missingLetter('ml_m_rainbow', 'medium', 'קֶ', 'ת', ['שֶׁ', 'שָׁ', 'שִׁ'], 'בְּקֶשֶׁת יֵשׁ סֶגּוֹל: שֶׁ.', { picture: 'rainbow' }),
  missingLetter('ml_m_castle', 'medium', 'טִי', 'ה', ['רָ', 'רִ', 'רֶ'], 'בְּטִירָה יֵשׁ קָמָץ: רָ.', { picture: 'castle' }),
  missingLetter('ml_m_gift', 'medium', 'מַתָּ', 'ה', ['נָ', 'נִ', 'נֶ'], 'בְּמַתָּנָה יֵשׁ קָמָץ: נָ.', { picture: 'gift' }),
  missingLetter('ml_m_key', 'medium', 'מַפְ', 'חַ', ['תֵּ', 'תָּ', 'תִּ'], 'בְּמַפְתֵּחַ יֵשׁ צֵירֵי: תֵּ.', { picture: 'key' }),
  missingLetter('ml_m_guitar', 'medium', 'גִּי', 'רָה', ['טָ', 'טִ', 'טֶ'], 'בְּגִיטָרָה יֵשׁ קָמָץ: טָ.', { picture: 'guitar' }),
  missingLetter('ml_m_water', 'medium', 'מַ', 'ם', ['יִ', 'יָ', 'יֶ'], 'בְּמַיִם יֵשׁ חִירִיק: יִ.', { picture: 'water' }),
  missingLetter('ml_m_wheel', 'medium', 'גַּלְ', 'ל', ['גַּ', 'גִּ', 'גֶּ'], 'בְּגַלְגַּל יֵשׁ פַּתָּח: גַּ.', { picture: 'wheel' }),
  missingLetter('ml_m_flag', 'medium', 'דֶּ', 'ל', ['גֶ', 'גָ', 'גִ'], 'בְּדֶגֶל יֵשׁ סֶגּוֹל: גֶ.', { picture: 'flag' }),
  missingLetter('ml_m_boat', 'medium', 'סְפִי', 'ה', ['נָ', 'נֹ', 'נֵ'], 'בִּסְפִינָה יֵשׁ קָמָץ: נָ.', { picture: 'boat' }),
  missingLetter('ml_m_bird', 'medium', '', 'פּוֹר', ['צִ', 'צָ', 'צֶ'], 'בְּצִפּוֹר יֵשׁ חִירִיק: צִ.', { picture: 'bird' }),

  // Hard: confusable letters (shin/sin, tet/tav, het/kaf, alef/ayin) or sentence clue
  missingLetter('ml_h_sun', 'hard', '', 'מֶשׁ', ['שֶׁ', 'שֶׂ', 'סֶ'], 'הַמִּלָּה הִיא שֶׁמֶשׁ, עִם שִׁין יְמָנִית.', {
    text: 'בַּבֹּקֶר זוֹרַחַת בַּשָּׁמַיִם הַמִּלָּה הַחֲסֵרָה.',
  }),
  missingLetter('ml_h_field', 'hard', '', 'דֶה', ['שָׂ', 'שָׁ', 'צָ'], 'הַמִּלָּה הִיא שָׂדֶה, עִם שִׂין שְׂמָאלִית.', {
    text: 'הַפְּרָחִים פּוֹרְחִים בַּשָּׂדֶה הַיָּרֹק.',
  }),
  missingLetter('ml_h_pan', 'hard', 'מַ', 'בַת', ['חֲ', 'כַ', 'הַ'], 'הַמִּלָּה הִיא מַחֲבַת, עִם חֵית.', { picture: 'frying_pan' }),
  missingLetter('ml_h_rocket', 'hard', '', 'יל', ['טִ', 'תִּ', 'דִּ'], 'הַמִּלָּה הִיא טִיל, עִם טֵית.', { picture: 'rocket' }),
  missingLetter('ml_h_dog', 'hard', '', 'לֶב', ['כֶּ', 'קֶ', 'חֶ'], 'הַמִּלָּה הִיא כֶּלֶב, עִם כַּף.', { picture: 'puppy' }),
  missingLetter('ml_h_milk', 'hard', '', 'לָב', ['חָ', 'כָּ', 'הָ'], 'הַמִּלָּה הִיא חָלָב, עִם חֵית.', {
    text: 'שׁוֹתִים כּוֹס קָרָה וּלְבָנָה עִם עוּגִיָּה.',
  }),
  missingLetter('ml_h_bread', 'hard', 'לֶ', 'ם', ['חֶ', 'כֶ', 'הֶ'], 'הַמִּלָּה הִיא לֶחֶם, עִם חֵית.', {
    text: 'מְכִינִים כָּרִיךְ טָעִים מִן הַמַּאֲכָל הַזֶּה.',
  }),
  missingLetter('ml_h_cloud', 'hard', '', 'נָן', ['עָ', 'אָ', 'הָ'], 'הַמִּלָּה הִיא עָנָן, עִם עַיִן.', {
    text: 'הַגֶּשֶׁם יוֹרֵד מִלְּמַעְלָה מִן הַשָּׁמַיִם.',
  }),
  missingLetter('ml_h_earth', 'hard', '', 'דָמָה', ['אֲ', 'עֲ', 'הֲ'], 'הַמִּלָּה הִיא אֲדָמָה, עִם אָלֶף.', {
    text: 'שׁוֹתְלִים זֶרַע קָטָן בַּגִּנָּה.',
  }),
  missingLetter('ml_h_umbrella', 'hard', 'מִ', 'רִיָּה', ['טְ', 'תְ', 'דְ'], 'הַמִּלָּה הִיא מִטְרִיָּה, עִם טֵית.', { picture: 'umbrella' }),
  missingLetter('ml_h_brick', 'hard', '', 'בִּיָּה', ['קֻ', 'כֻּ', 'חֻ'], 'הַמִּלָּה הִיא קֻבִּיָּה, עִם קוֹף.', { picture: 'brick' }),
  missingLetter('ml_h_cookie', 'hard', 'עוּ', 'יָּה', ['גִ', 'דִ', 'זִ'], 'הַמִּלָּה הִיא עוּגִיָּה, עִם גִּימֶל.', { picture: 'cookie' }),
  missingLetter('ml_h_flashlight', 'hard', 'פָּ', 'ס', ['נָ', 'מָ', 'נִ'], 'הַמִּלָּה הִיא פָּנָס, עִם נוּן.', { picture: 'flashlight' }),
  missingLetter('ml_h_soap', 'hard', '', 'בּוֹן', ['סַ', 'שַׂ', 'שַׁ'], 'הַמִּלָּה הִיא סַבּוֹן, עִם סָמֶךְ.', { picture: 'soap' }),
  missingLetter('ml_h_honey', 'hard', 'דְּ', 'שׁ', ['בַ', 'פַ', 'כַ'], 'הַמִּלָּה הִיא דְּבַשׁ, עִם בֵּית רָפָה.', {
    text: 'הַדְּבוֹרִים מְכִינוֹת אוֹתוֹ, וְהוּא מָתוֹק עַל פַּנְקֵייקִים.',
  }),
];
