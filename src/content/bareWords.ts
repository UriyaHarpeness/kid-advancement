/**
 * Words that can be shown without nikud. Each entry is one word, with other
 * forms after `|`. `=` gives the usual spelling when it is not simply the same
 * letters (גִּנָּה is written גינה). Prefixes such as הַ and לַ are found on their own.
 * Words with two readings, such as סֵפֶר and סַפָּר, stay out: a test checks it.
 */
const WORDS = `
הוּא הִיא הֵם אֲנִי לֹא יֵשׁ אֵין עַל שֶׁל אֲבָל כָּל רַק גַּם כִּי לוֹ לִי אֶחָד אַחַת כְּבָר עוֹד זֶה שֶׁלּוֹ שֶׁלִּי כָּךְ כְּמוֹ
מְאֹד=מאוד יוֹתֵר לִפְנֵי אַחֲרֵי לְיַד בְּלִי עַכְשָׁו=עכשיו מַהֵר לְאַט תָּמִיד כֻּלָּם=כולם הַכֹּל=הכול בְּיַחַד פִּתְאוֹם לָכֵן כַּמָּה מִי
אֵיפֹה=איפה אֵיךְ מַשֶּׁהוּ תּוֹדָה שָׁלוֹם בְּתוֹךְ מִתַּחַת מֵעַל לְמַעְלָה אוּלַי
גָּדוֹל|גְּדוֹלָה|גְּדוֹלִים|גְּדוֹלוֹת קָטָן|קְטַנָּה|קְטַנִּים|קְטַנּוֹת חָזָק|חֲזָקָה גָּבוֹהַּ|גְּבוֹהָה אָרֹךְ=ארוך קָצָר|קְצָרָה טוֹב|טוֹבָה|טוֹבִים חַם קַר
אָדֹם=אדום כָּחֹל=כחול צָהֹב=צהוב יָרֹק=ירוק לָבָן|לְבָנָה שָׁחֹר=שחור מָתוֹק|מְתוּקָה חָדָשׁ|חֲדָשָׁה יָפֶה|יָפָה עָיֵף רָעֵב
אַרְנָב כֶּלֶב חָתוּל צָב דָּג|דָּגִים קוֹף פִּיל סוּס דֹּב=דוב צִפּוֹר=ציפור יַנְשׁוּף דְּרָקוֹן פִּינְגְּוִין=פינגווין פַּרְפַּר
אִמָּא אַבָּא סַבָּא סַבְתָּא יֶלֶד|יְלָדִים יַלְדָּה חָבֵר|חֲבֵרִים מֶלֶךְ
אָמַר|אָמְרָה הָיָה|הָיְתָה=הייתה|הָיוּ קָפַץ|קָפְצָה מָצָא|מָצְאָה אָכַל|אָכְלָה עָמַד יָשַׁב|יָשְׁבָה צָחַק|צָחֲקָה|צָחֲקוּ רָץ עָף הָלַךְ|הָלְכוּ חָזַר רָאָה|רָאֲתָה
קָרָא|קָרְאָה רוֹצֶה|רוֹצָה אוֹהֵב|אוֹהֶבֶת הוֹלֵךְ יוֹדֵעַ צָרִיךְ לִרְאוֹת לִישֹׁן=לישון חִפֵּשׂ=חיפש|מְחַפֵּשׂ
בַּיִת|הַבַּיְתָה יַעַר יָם הַר|הָהָר|בָּהָר גִּנָּה=גינה דֶּרֶךְ דֶּלֶת חַלּוֹן שֻׁלְחָן=שולחן מִטָּה=מיטה קִיר גַּג גֶּשֶׁר עֵץ|עֵצִים מִטְבָּח חֶדֶר שְׁבִיל מְעָרָה
אוֹר חֹשֶׁךְ=חושך מַיִם גֶּשֶׁם רוּחַ שֶׁמֶשׁ יָרֵחַ כּוֹכָב|כּוֹכַב|כּוֹכָבִים עָנָן|עֲנַן|עֲנָנִים שָׁמַיִם=שמיים שֶׁלֶג קֶרַח אֵשׁ סֶלַע פֶּרַח|פְּרָחִים חוֹל
בֹּקֶר=בוקר עֶרֶב לַיְלָה יוֹם רֹאשׁ אַף יָד|יָדַיִם=ידיים רַגְלַיִם=רגליים עַיִן|עֵינַיִם=עיניים אָזְנַיִם=אוזניים בֶּטֶן זָנָב לֵב
גֶּזֶר|גְּזָרִים בָּנָנָה|בָּנָנוֹת תַּפּוּחַ תּוּת עוּגָה פִּיצָה מָרָק גְּלִידָה לֶחֶם שׁוֹקוֹלָד דְּבַשׁ
כַּדּוּר מַפָּה מַפְתֵּחַ מַתָּנָה פָּנָס צָעִיף סַבּוֹן טִיל כֶּתֶר טִירָה מַגְנֵט מִטְרִיָּה=מטרייה תֹּף=תוף גִּיטָרָה קְעָרָה פִּטְרִיָּה=פטרייה
כּוֹבַע שָׁעוֹן מִכְתָּב סוֹד סִפּוּר=סיפור מִלָּה=מילה מִשְׂחָק מְכוֹנִית אוֹטוֹבּוּס סִירָה עֲפִיפוֹן פַּעֲמוֹן בָּלוֹן|בָּלוֹנִים
מִן אוֹתוֹ|אוֹתָהּ|אוֹתָם|אוֹתִי אֲנַחְנוּ מִישֶׁהוּ כְּלוּם שָׁלוֹשׁ|שְׁלוֹשׁ|שְׁלוֹשָׁה הַרְבֵּה כִּמְעַט לִפְעָמִים בְּדִיּוּק אֶפְשָׁר סְבִיב רָחוֹק|רְחוֹקָה יָשָׁר רִאשׁוֹן אַחֲרוֹן
לָעוּף לָלֶכֶת יָכוֹל|יְכוֹלָה נָפַל נִכְנַס חָשַׁב רֶגַע זְמַן מָקוֹם רַעַשׁ רַעְיוֹן תַּחֲרוּת חוּץ
סְעָרָה אֲוִיר=אוויר נָהָר בֹּץ=בוץ כְּנָפַיִם=כנפיים סְנָאִי נְמָלָה צְפַרְדֵּעַ תִּינוֹק אֲנָשִׁים
פֵּרוֹת=פירות גְּבִינָה כָּרִיךְ חֶבֶל רִצְפָּה נְיָר=נייר אוֹצָר רוֹבּוֹט רַכֶּבֶת סְפִינָה חֲלָלִית
`;

const MARKS = /[\u0591-\u05C7]/g;
export const stripNikud = (text: string) => text.replace(MARKS, '');

export interface BareWord {
  /** The word itself, the same for all of its forms. Stored in the save. */
  id: string;
  /** This form, as it is written without nikud. */
  bare: string;
}

/** A prefix changes the dagesh of the letter after it, so it is ignored there. */
const softStart = (word: string) => word.replace(/^([\u05D0-\u05EA][\u05B0-\u05BB\u05BD-\u05C7]*)\u05BC/, '$1');

const FORMS = new Map<string, BareWord>();
/** Every word: its id, and how it looks with nikud. */
export const BARE_WORDS = new Map<string, string>();
for (const entry of WORDS.trim().split(/\s+/)) {
  const forms = entry.split('|').map((f) => {
    const [full, spelling] = f.split('=');
    return { full: full!.normalize('NFC'), bare: spelling ?? stripNikud(full!) };
  });
  const id = forms[0]!.bare;
  BARE_WORDS.set(id, forms[0]!.full);
  for (const f of forms) FORMS.set(softStart(f.full), { id, bare: f.bare });
}

/** Words that only look like a prefix and a listed word (מִיָּד is not מִ + יָד), and בשביל and במקום, which have two readings. */
const LOOKALIKES = new Set(['בִּשְׁבִיל', 'בַּשְּׁבִיל', 'בִּמְקוֹם', 'בַּמָּקוֹם', 'מִיָּד', 'כְּלִי', 'מַטִּיל', 'לְהַטִּיל', 'הֲכִי', 'שֶׁהֲכִי', 'מְמַהֵר', 'שֶׁמְּמַהֵר'].map((w) => w.normalize('NFC')));

const PREFIX = /^[והבלכשמ][\u05B0-\u05BC\u05C1\u05C7]+/;

export function findBareWord(word: string): BareWord | null {
  let rest = word.normalize('NFC');
  if (LOOKALIKES.has(rest)) return null;
  let prefix = '';
  for (let i = 0; i < 3; i++) {
    const found = FORMS.get(softStart(rest));
    if (found) return { id: found.id, bare: prefix + found.bare };
    const cut = rest.match(PREFIX)?.[0];
    if (!cut || cut.length === rest.length) return null;
    prefix += stripNikud(cut);
    rest = rest.slice(cut.length);
  }
  return null;
}

export const HEBREW_WORD = /[\u0591-\u05EA]+/g;

/** The ids of the words in a text, each once, in order. */
export function bareWordsIn(text: string): string[] {
  const ids = (text.match(HEBREW_WORD) ?? []).flatMap((w) => findBareWord(w)?.id ?? []);
  return [...new Set(ids)];
}
