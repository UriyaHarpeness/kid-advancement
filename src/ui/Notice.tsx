import { useCallback, useEffect, useRef, useState } from 'react';

export interface NoticeMessage {
  text: string;
  /** Offers to take the action back. */
  undo?: () => void;
}
export type Notify = (text: string, undo?: () => void) => void;

/** One short message at a time, which leaves by itself. */
export function useNotice() {
  const [notice, setNotice] = useState<NoticeMessage | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    setNotice(null);
  }, []);
  const notify = useCallback<Notify>((text, undo) => {
    window.clearTimeout(timer.current);
    setNotice({ text, undo });
    timer.current = window.setTimeout(() => setNotice(null), undo ? 7000 : 3500);
  }, []);
  return { notice, notify, clear };
}

/** Stays in the page also when empty, so screen readers announce every message. */
export function Notice({ notice, onClear }: { notice: NoticeMessage | null; onClear: () => void }) {
  return (
    <div className="notice-area" role="status">
      {notice && (
        <div className="notice">
          <span>{notice.text}</span>
          {notice.undo && (
            <button type="button" onClick={() => { notice.undo?.(); onClear(); }}>ביטול</button>
          )}
        </div>
      )}
    </div>
  );
}
