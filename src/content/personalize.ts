import type { ContentItem, GenderAddressing, ParentSettings } from '../domain/types';
import type { Adventure } from './adventures';

/** Texts hold both forms as `{male|female}`. This keeps the one that fits. */
export function inGender(text: string, gender: GenderAddressing): string {
  return text.replace(/\{([^|{}]+)\|([^|{}]+)\}/g, (_, male: string, female: string) => (gender === 'female' ? female : male));
}

export interface Species {
  male: string;
  female: string;
  /** The vowelled "and" before it, and the word as it is written after that. */
  and: string;
  soft: [male: string, female: string];
}

/** Only the forms inside `{male|female}` mean the companion. Any other rabbit in a text stays a rabbit. */
function asSpecies(text: string, species?: Species): string {
  if (!species) return text;
  const { male, female, and, soft } = species;
  const forms = new Map(
    ([['אַרְנָב', male, soft[0]], ['אַרְנֶבֶת', female, soft[1]]] as const).flatMap(([rabbit, word, afterAnd]) => [
      [rabbit, word],
      [`הָ${rabbit}`, `הַ${word}`],
      [`לָ${rabbit}`, `לַ${word}`],
      [`וְ${rabbit}`, `${and}${afterAnd}`],
      [`וְהָ${rabbit}`, `וְהַ${word}`],
    ].map(([from, to]) => [from!.normalize('NFC'), to!] as const)),
  );
  return text.replace(/\{[^{}]*\|[^{}]*\}/g, (token) => token.replace(/[\u0591-\u05EA]+/g, (w) => forms.get(w.normalize('NFC')) ?? w));
}

/** Activities whose question tells the child what to do. */
const INSTRUCTION_TYPES: ContentItem['type'][] = ['read_and_do', 'order_words', 'match_pairs'];

/** Instructions speak to the child, and are written once, to a boy. */
const TO_A_GIRL: Record<string, string> = {
  'לְחַץ': 'לַחֲצִי',
  'תֵּן': 'תְּנִי',
  'קַח': 'קְחִי',
  'בְּחַר': 'בַּחֲרִי',
  'שִׂים': 'שִׂימִי',
  'מְצָא': 'מִצְאִי',
  'סַדֵּר': 'סַדְּרִי',
  'חַבֵּר': 'חַבְּרִי',
  'עֲזֹר': 'עִזְרִי',
  'הַגֵּשׁ': 'הַגִּישִׁי',
  'הָאֵר': 'הָאִירִי',
  'הָבֵא': 'הָבִיאִי',
  'פְּתַח': 'פִּתְחִי',
  'הַשְׁקֵה': 'הַשְׁקִי',
  'תִּתֵּן': 'תִּתְּנִי',
  'שֶׁתִּתֵּן': 'שֶׁתִּתְּנִי',
  'תִּשְׁלַח': 'תִּשְׁלְחִי',
  'שֶׁשָּׁתַלְתָּ': 'שֶׁשָּׁתַלְתְּ',
  'שֶׁנִּכְנַסְתָּ': 'שֶׁנִּכְנַסְתְּ',
};
const FEMALE_FORMS = new Map(Object.entries(TO_A_GIRL).map(([male, female]) => [male.normalize('NFC'), female]));

function instruct(text: string, child: GenderAddressing): string {
  if (child === 'male') return text;
  return text.replace(/[\u0591-\u05EA]+/g, (word) => FEMALE_FORMS.get(word.normalize('NFC')) ?? word);
}

type Genders = Pick<ParentSettings, 'petGender' | 'addressing'>;

/** The item as this child sees it. Only the name is left to fill in. */
export function personalizeItem(item: ContentItem, { petGender, addressing }: Genders, species?: Species): ContentItem {
  const pet = (text: string) => inGender(asSpecies(text, species), petGender);
  const toChild = (text: string) => (INSTRUCTION_TYPES.includes(item.type) ? instruct(pet(text), addressing) : pet(text));
  return {
    ...item,
    text: pet(item.text),
    question: toChild(item.question),
    ...(item.hintSentence !== undefined && { hintSentence: toChild(item.hintSentence) }),
    ...(item.explanation !== undefined && { explanation: pet(item.explanation) }),
    options: item.options.map((o) => ({ ...o, text: pet(o.text) })),
  };
}

export function personalizeAdventure(adventure: Adventure, { petGender }: Pick<Genders, 'petGender'>, species?: Species): Adventure {
  const pet = (text: string) => inGender(asSpecies(text, species), petGender);
  const pages = Object.entries(adventure.pages).map(([id, page]) => [
    id,
    { ...page, text: pet(page.text), ...(page.ending && { ending: { ...page.ending, title: pet(page.ending.title) } }) },
  ]);
  return { ...adventure, pages: Object.fromEntries(pages) };
}
