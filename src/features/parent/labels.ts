import type { ActivityRules } from '../../domain/activities';
import type { Difficulty, ReadingSkill, LetterPattern } from '../../domain/types';

export const SKILL_LABELS: Record<ReadingSkill, string> = {
  comprehension: 'הבנת הנקרא',
  detail: 'פרט קטן בטקסט',
  sentence_completion: 'השלמת משפט',
  riddle: 'חידת מי אני',
  negation: 'מילות שלילה',
  true_false: 'נכון / לא נכון',
  instruction: 'קרא ועשה',
  story: 'מיני-סיפור',
  matching: 'התאמת מילים לתמונות',
  word_order: 'סידור משפט',
  bare_word: 'מילה בלי ניקוד',
  odd_one_out: 'יוצא דופן',
  rhyme: 'חרוזים',
  opposite: 'הפכים',
  missing_letter: 'אות חסרה עם ניקוד',
};

export const MODE_LABELS: [ActivityRules['mode'], string][] = [
  ['reading_mcq', 'קריאה ושאלה'],
  ['word_games', 'משחקי מילים'],
  ['read_and_do', 'קרא ועשה'],
  ['story', 'פרקים בסיפורים'],
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'קל', medium: 'בינוני', hard: 'מאתגר' };

export const PATTERN_LABELS: Record<LetterPattern, string> = {
  shva_start: 'שווא בתחילת מילה',
  shva_middle: 'שווא באמצע מילה',
  hataf: 'חטפים',
  soft_letters: 'ב, כ, פ בלי דגש',
  sin: 'ש שמאלית',
  vav_vowel: 'חולם מלא ושורוק',
  final_letter: 'אותיות סופיות',
  stolen_patah: 'פתח גנובה (תפוח, גבוה)',
  long_word: 'מילים ארוכות',
};
