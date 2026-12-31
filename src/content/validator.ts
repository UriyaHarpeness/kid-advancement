import { ACTIVITIES } from '../domain/activities';
import type { ContentItem } from '../domain/types';

export interface ValidationIssue {
  itemId: string;
  field: string;
  message: string;
}

const HEBREW_LETTER_RE = /[\u05D0-\u05EA]/;
const LETTER_WITH_MARKS_RE = /[\u05D0-\u05EA][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C7]*/g;
const VOWEL_RE = /[\u05B0-\u05BB\u05C7]/;
const REDUCED_RE = /[\u05B0-\u05B3]/; // sheva and hatafs
const SHEVA = '\u05B0';
const DAGESH = '\u05BC';
const HOLAM = '\u05B9';
/** Foreign words that really start with a soft letter. */
const SOFT_START = new Set(['פוּ']);

/**
 * Catches mechanical nikud mistakes. It cannot prove that a word is vowelled
 * correctly, so a person still has to read the content.
 */
export function checkHebrewNikud(text: string): string[] {
  const issues: string[] = [];
  // A prefix glued to the name changes its own vowel depending on the name.
  if (/[\u05D0-\u05EA][\u0591-\u05C7]*\{name\}/.test(text)) {
    issues.push('אות שימוש צמודה לשם הארנב');
  }
  const words = text
    .replace(/\{name\}/g, '')
    .replace(/['׳]/g, '')
    .split(/[\s,.;:!?()[\]{}|"״־–—_-]+/)
    .filter((w) => HEBREW_LETTER_RE.test(w));

  for (const word of words) {
    const letters = word.match(LETTER_WITH_MARKS_RE) ?? [];
    if (!/[\u05B0-\u05BC\u05C7]/.test(word)) {
      issues.push(`מילה ללא ניקוד: "${word}"`);
      continue;
    }

    letters.forEach((letter, i) => {
      const base = letter[0]!;
      const next = letters[i + 1];
      if (base === 'ש' && !/[\u05C1\u05C2]/.test(letter)) {
        issues.push(`אות ש ללא נקודת שין/שין שמאלית: "${word}"`);
      }
      const nextIsVowelVav =
        next?.[0] === 'ו' &&
        (next.includes(HOLAM) || (next.includes(DAGESH) && !VOWEL_RE.test(next)));
      if (next && !'אהוי'.includes(base) && !VOWEL_RE.test(letter) && !nextIsVowelVav) {
        issues.push(`אות ללא תנועה (${base}): "${word}"`);
      }
      if (base === 'ך' && !VOWEL_RE.test(letter)) {
        issues.push(`ך ללא ניקוד: "${word}"`);
      }
    });

    const first = letters[0]!;
    const second = letters[1];
    if (letters.length > 1 && 'בגדכפת'.includes(first[0]!) && !first.includes(DAGESH) && !SOFT_START.has(word)) {
      issues.push(`חסר דגש בתחילת מילה: "${word}"`);
    }
    if (second && first.includes(SHEVA)) {
      if (first[0] === 'ו' && 'במפ'.includes(second[0]!)) {
        issues.push(`ו החיבור צריכה שורוק: "${word}"`);
      } else if ('ובכל'.includes(first[0]!) && REDUCED_RE.test(second)) {
        issues.push(`אות שימוש בשווא לפני שווא או חטף: "${word}"`);
      }
    }
  }
  return issues;
}

export function validateContentItems(items: ContentItem[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (!item.id || typeof item.id !== 'string') {
      issues.push({ itemId: '(missing)', field: 'id', message: 'חסר מזהה פריט' });
      continue;
    }
    if (seenIds.has(item.id)) {
      issues.push({ itemId: item.id, field: 'id', message: `מזהה כפול: ${item.id}` });
    }
    seenIds.add(item.id);

    if (!item.text?.trim()) {
      issues.push({ itemId: item.id, field: 'text', message: 'טקסט ריק' });
    } else {
      for (const msg of checkHebrewNikud(item.text)) {
        issues.push({ itemId: item.id, field: 'text', message: msg });
      }
    }

    if (!item.question?.trim()) {
      issues.push({ itemId: item.id, field: 'question', message: 'שאלה ריקה' });
    } else {
      for (const msg of checkHebrewNikud(item.question)) {
        issues.push({ itemId: item.id, field: 'question', message: msg });
      }
    }

    if (item.hintSentence) {
      for (const msg of checkHebrewNikud(item.hintSentence)) {
        issues.push({ itemId: item.id, field: 'hintSentence', message: msg });
      }
    }

    for (const msg of checkHebrewNikud(item.starter ?? '')) {
      issues.push({ itemId: item.id, field: 'starter', message: msg });
    }

    if (item.explanation) {
      for (const msg of checkHebrewNikud(item.explanation)) {
        issues.push({ itemId: item.id, field: 'explanation', message: msg });
      }
    }

    if (!Array.isArray(item.options) || item.options.length < 2) {
      issues.push({
        itemId: item.id,
        field: 'options',
        message: 'נדרשות לפחות 2 אפשרויות תשובה',
      });
      continue;
    }

    const correctCount = item.options.filter((o) => o.isCorrect).length;
    const expected = ACTIVITIES[item.type].correctCount(item);
    if (correctCount !== expected) {
      issues.push({
        itemId: item.id,
        field: 'options',
        message: `מספר תשובות נכונות שגוי: נדרש ${expected}, נמצאו ${correctCount}`,
      });
    }

    if (new Set(item.options.map((o) => o.text)).size !== item.options.length) {
      issues.push({ itemId: item.id, field: 'options', message: 'שתי אפשרויות זהות' });
    }

    const optionIds = new Set<string>();
    for (const opt of item.options) {
      if (optionIds.has(opt.id)) {
        issues.push({
          itemId: item.id,
          field: 'options',
          message: `מזהה אפשרות כפול: ${opt.id}`,
        });
      }
      optionIds.add(opt.id);

      for (const msg of checkHebrewNikud(opt.text)) {
        issues.push({
          itemId: item.id,
          field: `options.${opt.id}`,
          message: msg,
        });
      }
    }
  }

  return issues;
}
