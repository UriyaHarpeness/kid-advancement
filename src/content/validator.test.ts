import { describe, expect, it } from 'vitest';
import { checkHebrewNikud, validateContentItems } from './validator';
import { ALL_CONTENT_ITEMS, getContent } from './index';
import { ALL_RABBIT_TEXTS } from './rabbitTalk';
import { STICKERS } from './stickers';
import { SYLLABLES } from './syllables';
import type { ContentItem } from '../domain/types';

describe('content validator', () => {
  it('validates all bundled content packs with zero nikud or schema issues', () => {
    expect(ALL_CONTENT_ITEMS.length).toBeGreaterThanOrEqual(220);
    expect(validateContentItems(ALL_CONTENT_ITEMS)).toEqual([]);
  });
  it('detects unvoweled Hebrew words and shin without dot', () => {
    expect(checkHebrewNikud('שלום עולם')).toHaveLength(2);
    expect(checkHebrewNikud('שָׁלוֹם עוֹלָם')).toHaveLength(0);
    expect(checkHebrewNikud('שָלוֹם')).toEqual([
      'אות ש ללא נקודת שין/שין שמאלית: "שָלוֹם"',
    ]);
  });

  it.each([['reading_mcq', 4], ['read_and_do', 4], ['match_pairs', 3], ['order_words', 4]])('%s has items at every difficulty', (type, least) => {
    for (const d of ['easy', 'medium', 'hard']) {
      const n = ALL_CONTENT_ITEMS.filter((i) => i.type === type && i.difficulty === d).length;
      expect(n).toBeGreaterThanOrEqual(least as number);
    }
  });

  it('has valid nikud in the rabbit lines and stickers', () => {
    const texts = [...ALL_RABBIT_TEXTS, ...STICKERS.flatMap((s) => [s.title, s.description])];
    expect(texts.flatMap(checkHebrewNikud)).toEqual([]);
  });

  it('leaves out trademarked characters when the home pack is off', () => {
    const open = getContent(false);
    expect(open.length).toBeGreaterThanOrEqual(100);
    expect(open.some((i) => i.commercialPack)).toBe(false);
  });

  it('only offers syllable help for words that appear in the content, spelled the same', () => {
    const all = ALL_CONTENT_ITEMS.map((i) => i.text).join(' ');
    expect([...SYLLABLES.keys()].filter((word) => !all.includes(word))).toEqual([]);
  });

  it('catches missing vowels, missing dagesh and wrong prefix vowels', () => {
    expect(checkHebrewNikud('הָאַרנָב')[0]).toContain('ללא תנועה');
    expect(checkHebrewNikud('בַיִת')[0]).toContain('חסר דגש');
    expect(checkHebrewNikud('וְבַּיִת')[0]).toContain('שורוק');
    expect(checkHebrewNikud('לְצְלִיל')[0]).toContain('אות שימוש');
    expect(checkHebrewNikud('לְ{name}')[0]).toContain('שם הארנב');
  });

  it('detects duplicate IDs and invalid correct option counts', () => {
    const sample: ContentItem = {
      id: 'q_1',
      status: 'approved',
      difficulty: 'easy',
      type: 'reading_mcq',
      skill: 'comprehension',
      world: 'nature',
      text: 'הָאַרְנָב אָכַל גֶּזֶר.',
      question: 'מַה הָאַרְנָב אָכַל?',
      options: [
        { id: 'a', text: 'גֶּזֶר', isCorrect: true },
        { id: 'b', text: 'תַּפּוּחַ', isCorrect: true },
      ],
    };

    const issues = validateContentItems([sample, sample]);
    expect(issues.some((i) => i.message.includes('מזהה כפול'))).toBe(true);
    expect(issues.some((i) => i.message.includes('תשובות נכונות'))).toBe(true);
  });
});
