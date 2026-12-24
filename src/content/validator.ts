import type { ContentItem } from '../domain/types.ts';

export interface ValidationIssue {
  itemId: string;
  field: string;
  message: string;
}

const HEBREW_LETTER_RE = /[\u05D0-\u05EA]/;
const NIKUD_RE = /[\u0591-\u05C7]/;
const SHIN_WITHOUT_DOT_RE = /\u05E9(?![\u0591-\u05C0\u05C3-\u05C7]*[\u05C1\u05C2])/;

function stripPlaceholders(text: string): string {
  return text.replace(/\{name\}/g, '');
}

export function checkHebrewNikud(text: string): string[] {
  const issues: string[] = [];
  const cleaned = stripPlaceholders(text);
  const words = cleaned.split(/[\s,.;:!?()[\]"'״׳־–—-]+/).filter(Boolean);

  for (const word of words) {
    if (!HEBREW_LETTER_RE.test(word)) {
      continue;
    }
    if (!NIKUD_RE.test(word)) {
      issues.push(`מילה ללא ניקוד: "${word}"`);
    }
    if (SHIN_WITHOUT_DOT_RE.test(word)) {
      issues.push(`אות ש ללא נקודת שין/שין שמאלית: "${word}"`);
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
    if (correctCount !== 1) {
      issues.push({
        itemId: item.id,
        field: 'options',
        message: `נדרשת בדיוק תשובה נכונה אחת (נמצאו ${correctCount})`,
      });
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
