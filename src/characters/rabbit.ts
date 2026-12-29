import { momentLines, RABBIT_LINES } from '../content/rabbitTalk';
import { RabbitSvg } from '../pet/RabbitSvg';
import type { CharacterDef } from './types';

export const rabbit: CharacterDef = {
  id: 'rabbit',
  Figure: RabbitSvg,
  defaultName: 'קְפִיצִי',
  suggestedNames: ['קְפִיצִי', 'שֶׁלֶג', 'פִּסְטוּק', 'בָּרָק', 'שׁוֹקוֹ', 'כּוֹכָב', 'פּוּפִי', 'בֶּלָּה'],
  defaultAppearance: {
    furColor: '#f4f1ea',
    secondaryColor: '#ffffff',
    innerEarColor: '#f7b2c4',
    eyeColor: '#3d2c2e',
    earStyle: 'upright',
    furPattern: 'belly',
  },
  stageTitles: [
    '{גּוּר קְטַנְטַן|גּוּרָה קְטַנְטַנָּה} בַּסַּלְסִלָּה',
    '{אַרְנָבוֹן סַקְרָן|אַרְנָבוֹנֶת סַקְרָנִית}',
    '{אַרְנָב שׁוֹבָב|אַרְנֶבֶת שׁוֹבָבָה}',
    '{אַרְנָב הַרְפַּתְקָן|אַרְנֶבֶת הַרְפַּתְקָנִית}',
    '{שׁוֹמֵר|שׁוֹמֶרֶת} הַיַּעַר',
    '{אַרְנָב קוֹסֵם|אַרְנֶבֶת קוֹסֶמֶת}',
    '{אַרְנָב מַלְכוּתִי|אַרְנֶבֶת מַלְכוּתִית}',
    '{אַרְנָב הַכּוֹכָבִים הָאַגָּדִי|אַרְנֶבֶת הַכּוֹכָבִים הָאַגָּדִית}',
  ],
  words: {
    askName: 'אֵיךְ קוֹרְאִים {לָאַרְנָב|לָאַרְנֶבֶת}?',
    namePlaceholder: 'שֵׁם {הָאַרְנָב|הָאַרְנֶבֶת}',
    grew: '{הָאַרְנָב גָּדַל|הָאַרְנֶבֶת גָּדְלָה}!',
    howItGrows: 'כָּכָה {הָאַרְנָב גָּדֵל|הָאַרְנֶבֶת גְּדֵלָה}',
    plain: '{הארנב|הארנבת}',
  },
  label: 'אַרְנָב',
  reactions: {
    pet: ['אֵיזֶה כֵּיף! עוֹד לִטּוּף!', 'הַפַּרְוָה שֶׁלִּי רַכָּה, נָכוֹן?', 'הֵי, זֶה מְדַגְדֵּג בַּבֶּטֶן!'],
    nose: ['אַפְּצִ׳י!', 'אַפְּצִ׳י! דִּגְדּוּג בָּאַף!', 'בּוּפּ! הָאַף שֶׁלִּי רוֹעֵד!'],
    ears: ['הָאָזְנַיִם מְנַפְנְפוֹת!', 'שְׁשְׁשׁ... אֲנִי {שׁוֹמֵעַ|שׁוֹמַעַת} גֶּזֶר מֵרָחוֹק!', 'הֵי, אֵלֶּה הָאָזְנַיִם הַמְּיֻחָדוֹת שֶׁלִּי!'],
  },
  lines: RABBIT_LINES,
  momentLines,
  colors: [
    { key: 'furColor', label: 'פַּרְוָה', colors: ['#f4f1ea', '#ffffff', '#2b2b30', '#c79b73', '#a6a6b8', '#f5cba7', '#d8b4f8', '#9fd8ff'] },
    { key: 'secondaryColor', label: 'בֶּטֶן', colors: ['#ffffff', '#fff1cf', '#ffd6e0', '#cfeaff', '#e3d4ff', '#8a6a52'] },
    { key: 'innerEarColor', label: 'אָזְנַיִם', colors: ['#f7b2c4', '#ff8fab', '#ffb37a', '#c9a0ff', '#8fd3c8'] },
    { key: 'eyeColor', label: 'עֵינַיִם', colors: ['#3d2c2e', '#2463b4', '#2f8a4e', '#8a4fd0', '#a3541c'] },
  ],
  shapes: [
    { key: 'earStyle', title: 'אָזְנַיִם', options: [['upright', 'זְקוּפוֹת'], ['lop', 'שְׁמוּטוֹת'], ['half_lop', 'אַחַת לְמַטָּה']] },
    { key: 'furPattern', title: 'דֻּגְמָה', options: [['solid', 'חָלָק'], ['belly', 'בֶּטֶן בְּהִירָה'], ['spotted', 'נְקֻדּוֹת'], ['ear_tips', 'קְצוֹת אָזְנַיִם'], ['sparkles', 'נִצְנוּצִים']] },
  ],
};
