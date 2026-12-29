import { momentLines } from '../content/rabbitTalk';
import type { RabbitLine } from '../content/rabbitTalk';
import { PuppySvg } from '../pet/PuppySvg';
import type { CharacterDef } from './types';

const PUPPY_LINES: RabbitLine[] = [
  'הַאוּ! אֵיזֶה כֵּיף שֶׁבָּאתָ לִקְרֹא אִתִּי!',
  'הַזָּנָב שֶׁלִּי מְכַשְׁכֵּשׁ כְּשֶׁאֲנַחְנוּ קוֹרְאִים!',
  'הַאִם יָדַעְתָּ? לִכְלָבִים יֵשׁ חוּשׁ רֵיחַ מַדְהִים!',
  ['מָה אוֹמֵר כֶּלֶב שֶׁאוֹהֵב לִקְרֹא?', 'הַאוּ־סִפּוּר!'],
  'בּוֹא נֵצֵא לְהַרְפַּתְקָה חֲדָשָׁה!',
  'כָּל מִלָּה שֶׁקּוֹרְאִים עוֹזֶרֶת לִי לִגְדֹּל.',
  'אוּלַי נְשַׂחֵק בְּמִשְׂחֲקֵי מִלִּים?',
  'אֲנִי {שָׂמֵחַ|שְׂמֵחָה} שֶׁאֲנַחְנוּ חֲבֵרִים טוֹבִים!',
];

export const puppy: CharacterDef = {
  id: 'puppy',
  Figure: PuppySvg,
  defaultName: 'בּוֹנִי',
  suggestedNames: ['בּוֹנִי', 'לַאקִי', 'שׁוֹקוֹ', 'רֶקְס', 'מוֹקָה', 'פַּאפִּי', 'בֶּלָּה', 'כֶּתֶם'],
  defaultAppearance: {
    furColor: '#d9a066',
    secondaryColor: '#fff5e4',
    innerEarColor: '#f2a6b3',
    eyeColor: '#3d2c2e',
    earStyle: 'lop',
    furPattern: 'belly',
  },
  stageTitles: [
    '{גּוּר קְטַנְטַן|גּוּרָה קְטַנְטַנָּה} בַּסַּלְסִלָּה',
    '{גּוּר סַקְרָן|גּוּרָה סַקְרָנִית}',
    '{כְּלַבְלַב שׁוֹבָב|כְּלַבְלָבָה שׁוֹבָבָה}',
    '{כְּלַבְלַב הַרְפַּתְקָן|כְּלַבְלָבָה הַרְפַּתְקָנִית}',
    '{גַּשָּׁשׁ|גַּשֶּׁשֶׁת} הַיַּעַר',
    '{כְּלַבְלַב חָכָם|כְּלַבְלָבָה חֲכָמָה}',
    '{אַלּוּף|אַלּוּפַת} הַחִלּוּץ',
    '{כֶּלֶב הַכּוֹכָבִים הָאַגָּדִי|כַּלְבַּת הַכּוֹכָבִים הָאַגָּדִית}',
  ],
  words: {
    askName: 'אֵיךְ קוֹרְאִים {לַכְּלַבְלַב|לַכְּלַבְלָבָה}?',
    namePlaceholder: 'שֵׁם {הַכְּלַבְלַב|הַכְּלַבְלָבָה}',
    grew: '{הַכְּלַבְלַב גָּדַל|הַכְּלַבְלָבָה גָּדְלָה}!',
    howItGrows: 'כָּכָה {הַכְּלַבְלַב גָּדֵל|הַכְּלַבְלָבָה גְּדֵלָה}',
    plain: '{הכלבלב|הכלבלבה}',
  },
  lines: PUPPY_LINES,
  momentLines,
  colors: [
    { key: 'furColor', label: 'פַּרְוָה', colors: ['#d9a066', '#f4f1ea', '#8d5524', '#3b3538', '#c68642', '#e0c097', '#a6a6b8', '#9fd8ff'] },
    { key: 'secondaryColor', label: 'בֶּטֶן', colors: ['#fff5e4', '#ffffff', '#f5cba7', '#ffd6e0', '#cfeaff'] },
    { key: 'innerEarColor', label: 'אָזְנַיִם', colors: ['#f2a6b3', '#ffb37a', '#c79b73', '#c9a0ff'] },
    { key: 'eyeColor', label: 'עֵינַיִם', colors: ['#3d2c2e', '#2463b4', '#2f8a4e', '#8a4fd0', '#a3541c'] },
  ],
  shapes: [
    { key: 'earStyle', title: 'אָזְנַיִם', options: [['lop', 'שְׁמוּטוֹת'], ['upright', 'זְקוּפוֹת'], ['half_lop', 'אַחַת לְמַטָּה']] },
    { key: 'furPattern', title: 'דֻּגְמָה', options: [['belly', 'בֶּטֶן בְּהִירָה'], ['spotted', 'כְּתָמִים'], ['solid', 'חָלָק'], ['sparkles', 'נִצְנוּצִים']] },
  ],
};
