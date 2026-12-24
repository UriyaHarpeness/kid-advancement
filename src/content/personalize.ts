import type { ContentItem, GenderAddressing, ParentSettings } from '../domain/types';
import type { Adventure } from './adventures';

/** Texts hold both forms as `{male|female}`. This keeps the one that fits. */
export function inGender(text: string, gender: GenderAddressing): string {
  return text.replace(/\{([^|{}]+)\|([^|{}]+)\}/g, (_, male: string, female: string) => (gender === 'female' ? female : male));
}

/** Activities whose question tells the child what to do. */
const INSTRUCTION_TYPES: ContentItem['type'][] = ['read_and_do', 'order_words', 'match_pairs'];

/** Instructions speak to the child, and are written once, to a boy. */
const TO_A_GIRL: Record<string, string> = {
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
export function personalizeItem(item: ContentItem, { petGender, addressing }: Genders): ContentItem {
  const pet = (text: string) => inGender(text, petGender);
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

export function personalizeAdventure(adventure: Adventure, { petGender }: Pick<Genders, 'petGender'>): Adventure {
  const pet = (text: string) => inGender(text, petGender);
  const pages = Object.entries(adventure.pages).map(([id, page]) => [
    id,
    { ...page, text: pet(page.text), ...(page.ending && { ending: { ...page.ending, title: pet(page.ending.title) } }) },
  ]);
  return { ...adventure, pages: Object.fromEntries(pages) };
}
