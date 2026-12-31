import { describe, expect, it } from 'vitest';
import { ALL_ADVENTURES } from './adventures';
import { ALL_CONTENT_ITEMS } from './index';
import { STICKERS } from './stickers';
import { checkHebrewNikud } from './validator';

/** Mistakes that shipped once. The mechanical nikud check cannot see them, because each has a legal shape. */
const KNOWN_MISTAKES = [
  'מַשָּׁאִית', 'מְשִׁימָה', 'שַׁקִּית', 'שַׁק', 'מְגַדְּלוֹר', 'אַגּוֹזִים', 'אַלְמֹגִים', 'הָעֲנָף', 'הָעָלֶה', 'קְסַדָּה',
  'קַשְׂקַשִּׁים', 'עַכְּבִישׁ', 'מַקְלַחַת', 'גַּלְגַּלִים', 'מַסְמֵרִים', 'הַצָּד', 'שֶׁלוֹ', 'כּוֹבָע', 'טֵלֶפוֹן', 'לְעָזֹר',
];

describe('nikud regressions', () => {
  it('never brings back a known mistake', () => {
    const all = JSON.stringify([ALL_CONTENT_ITEMS, ALL_ADVENTURES, STICKERS]);
    const found = KNOWN_MISTAKES.filter((w) => new RegExp(`${w}(?![\\u0591-\\u05EA])`).test(all));
    expect(found).toEqual([]);
  });

  it('builds a valid word in every missing letter game', () => {
    const bad = ALL_CONTENT_ITEMS.flatMap((i) => {
      if (!i.missingWord) return [];
      const word = i.missingWord.before + i.options.find((o) => o.isCorrect)!.text + i.missingWord.after;
      return checkHebrewNikud(word).length || /\u05D5\u05B9\u05D5/.test(word) ? [`${i.id}: ${word}`] : [];
    });
    expect(bad).toEqual([]);
  });

  it('gives every sticker its own id', () => {
    const ids = STICKERS.map((s) => s.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});
