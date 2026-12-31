import { useMemo } from 'react';
import type { ContentItem, GameState } from '../../domain/types';
import { patternStats } from '../../domain/letterPatterns';
import { PATTERN_LABELS } from './labels';

export function PatternPanel({ state, items }: { state: GameState; items: ContentItem[] }) {
  const stats = useMemo(() => patternStats(state.attempts, items).filter((s) => s.helped > 0), [state.attempts, items]);
  const { focusPattern } = state.settings;
  const active = focusPattern ?? stats.find((s) => s.weak)?.pattern;
  return (
    <section className="panel">
      <h2>דפוסי קריאה</h2>
      {stats.length === 0 && <p className="muted-text">הנתונים יופיעו אחרי שתתבקש עזרה במילים.</p>}
      {stats.map((s) => (
        <div key={s.pattern}>
          <span className="set-split">
            <span>{PATTERN_LABELS[s.pattern]}{s.weak && <b> (כדאי לחזק)</b>}</span>
            <span className="muted-text">עזרה ב־{s.helped} מתוך {s.seen}</span>
          </span>
          <span className="muted-text">{s.examples.join(', ')}</span>
        </div>
      ))}
      <p className="muted-text">
        {active ? `כרגע מועדפים טקסטים עם: ${PATTERN_LABELS[active]}. ` : ''}
        נספרות רק מילים שהתבקשה בהן עזרה. אם שמעתם קושי אחר בקריאה בקול, אפשר לבחור אותו בהגדרות, תחת "חיזוק דפוס קריאה".
      </p>
    </section>
  );
}
