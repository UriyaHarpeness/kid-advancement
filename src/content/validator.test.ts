import { describe, expect, it } from 'vitest';
import { checkHebrewNikud, validateContentItems } from './validator';
import { ALL_CONTENT_ITEMS } from './index';
import type { ContentItem } from '../domain/types';

describe('content validator', () => {
  it('validates all bundled content packs with zero nikud or schema issues', () => {
    expect(ALL_CONTENT_ITEMS.length).toBeGreaterThanOrEqual(30);
    expect(validateContentItems(ALL_CONTENT_ITEMS)).toEqual([]);
  });
  it('detects unvoweled Hebrew words and shin without dot', () => {
    expect(checkHebrewNikud('שלום עולם')).toHaveLength(3);
    expect(checkHebrewNikud('שָׁלוֹם עוֹלָם')).toHaveLength(0);
    expect(checkHebrewNikud('שָלוֹם')).toEqual([
      'אות ש ללא נקודת שין/שין שמאלית: "שָלוֹם"',
    ]);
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
    expect(issues.some((i) => i.message.includes('תשובה נכונה אחת'))).toBe(true);
  });
});
