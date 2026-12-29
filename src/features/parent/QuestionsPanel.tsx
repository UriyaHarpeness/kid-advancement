import { useEffect, useMemo, useState } from 'react';
import type { ContentItem, GameState } from '../../domain/types';
import { CUSTOM_PREFIX } from '../../domain/progression';
import { Art } from '../../ui/Art';
import { CustomQuestionForm } from './CustomQuestionForm';
import { DIFFICULTY_LABELS, MODE_LABELS, SKILL_LABELS } from './labels';
import { filterQuestions, NO_FILTER, type QuestionFilter, type QuestionStatus } from './questionFilter';

const PAGE_SIZE = 30;

const STATUS_LABELS: [QuestionStatus, string][] = [
  ['all', 'כל המצבים'],
  ['unreviewed', 'טרם אושרו'],
  ['reviewed', 'אושרו'],
  ['hidden', 'מוסתרות'],
  ['solved', 'כבר נפתרו'],
  ['new', 'עוד לא נפתרו'],
];

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  );
}

interface QuestionsPanelProps {
  state: GameState;
  items: ContentItem[];
  filter: QuestionFilter;
  fill: (text: string) => string;
  onFilter: (filter: QuestionFilter) => void;
  onToggleReviewed: (id: string) => void;
  onToggleHidden: (id: string) => void;
  onAddCustom: (item: ContentItem) => void;
  onDeleteCustom: (id: string) => void;
}

export function QuestionsPanel({ state, items, filter, fill, onFilter, onToggleReviewed, onToggleHidden, onAddCustom, onDeleteCustom }: QuestionsPanelProps) {
  const { settings, progress } = state;
  const shown = useMemo(() => filterQuestions(items, filter, { settings, progress }), [items, filter, settings, progress]);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const patch = (part: Partial<QuestionFilter>) => onFilter({ ...filter, ...part });
  const isFiltered = JSON.stringify(filter) !== JSON.stringify(NO_FILTER);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [filter.search, filter.status, filter.mode, filter.difficulty]);

  const visible = shown.slice(0, limit);
  const remaining = shown.length - visible.length;

  return (
    <>
      <p className="muted-text">
        אישרתם {settings.reviewedQuestionIds.length} מתוך {items.length}. הניקוד נבדק אוטומטית, אבל רק קריאה שלכם מוודאת שהוא נכון.
      </p>
      <CustomQuestionForm onAdd={onAddCustom} />
      <div className="panel question-filter">
        <input type="search" aria-label="חיפוש בשאלות" placeholder="חיפוש מילה, גם בלי ניקוד" value={filter.search} onChange={(e) => patch({ search: e.target.value })} />
        <div className="filter-row">
          <Pick label="מצב" value={filter.status} options={STATUS_LABELS} onChange={(status) => patch({ status })} />
          <Pick label="סוג" value={filter.mode} options={[['all', 'כל הסוגים'], ...MODE_LABELS]} onChange={(mode) => patch({ mode })} />
          <Pick
            label="רמה"
            value={filter.difficulty}
            options={[['all', 'כל הרמות'], ['easy', DIFFICULTY_LABELS.easy], ['medium', DIFFICULTY_LABELS.medium], ['hard', DIFFICULTY_LABELS.hard]]}
            onChange={(difficulty) => patch({ difficulty })}
          />
        </div>
        <div className="set-split filter-count">
          <span aria-live="polite">{shown.length === 0 ? 'אין שאלות שמתאימות לסינון' : `מוצגות ${shown.length} מתוך ${items.length}`}</span>
          {isFiltered && <button type="button" className="soft-btn" onClick={() => onFilter(NO_FILTER)}>ניקוי הסינון</button>}
        </div>
      </div>
      <div className="log-list">
        {visible.map((item) => {
          const isHidden = settings.hiddenQuestionIds.includes(item.id);
          const isReviewed = settings.reviewedQuestionIds.includes(item.id);
          return (
            <article key={item.id} className={`log-row ${isHidden ? 'hidden-item' : ''}`}>
              <span className="muted-text">
                {DIFFICULTY_LABELS[item.difficulty]}, {SKILL_LABELS[item.skill]}
                {progress.done[item.id] && ', נפתרה'}
              </span>
              <p className="item-text">{fill(item.text)}</p>
              <p className="item-text"><strong>{fill(item.question)}</strong></p>
              <p className="item-text">
                {item.starter && `${item.starter} `}
                {item.options.map((o, i) => (
                  <span key={o.id}>
                    {i > 0 && (item.starter ? ' ' : ' | ')}
                    {o.isCorrect && !item.starter && '✓ '}
                    {o.picture && <Art name={o.picture} />} {fill(o.text)}
                  </span>
                ))}
              </p>
              <p className="muted-text item-text">{fill(item.explanation ?? '')}</p>
              <div className="row-actions">
                <button type="button" className={`chip ${isReviewed ? 'active' : ''}`} onClick={() => onToggleReviewed(item.id)}>
                  {isReviewed ? 'מאושר' : 'אישור'}
                </button>
                <button type="button" className="chip" onClick={() => onToggleHidden(item.id)}>
                  {isHidden ? 'להחזיר למשחק' : 'להסתיר'}
                </button>
                {item.id.startsWith(CUSTOM_PREFIX) && (
                  <button type="button" className="chip" onClick={() => onDeleteCustom(item.id)}>מחיקה</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {remaining > 0 && (
        <button type="button" className="soft-btn" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
          הצגת עוד שאלות (נשארו {remaining})
        </button>
      )}
    </>
  );
}
