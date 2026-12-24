import type { RefObject } from 'react';

const MARKS: readonly [mark: string, preview: string, label: string][] = [
  ['\u05B8', 'אָ', 'קמץ'],
  ['\u05B7', 'אַ', 'פתח'],
  ['\u05B5', 'אֵ', 'צירי'],
  ['\u05B6', 'אֶ', 'סגול'],
  ['\u05B4', 'אִ', 'חיריק'],
  ['\u05B9', 'אֹ', 'חולם'],
  ['\u05BB', 'אֻ', 'קובוץ'],
  ['\u05B0', 'אְ', 'שווא'],
  ['\u05BC', 'וּ', 'דגש או שורוק'],
  ['\u05C1', 'שׁ', 'שין ימנית'],
  ['\u05C2', 'שׂ', 'שין שמאלית'],
];

interface NikudBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (next: string) => void;
}

export function NikudBar({ inputRef, value, onChange }: NikudBarProps) {
  function insert(mark: string) {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + mark + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + mark.length;
      el.setSelectionRange(pos, pos);
    });
  }

  return (
    <div className="nikud-bar" role="group" aria-label="הוספת ניקוד">
      {MARKS.map(([mark, preview, label]) => (
        <button
          key={label}
          type="button"
          className="nikud-key"
          title={label}
          aria-label={label}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => insert(mark)}
        >
          {preview}
        </button>
      ))}
    </div>
  );
}
