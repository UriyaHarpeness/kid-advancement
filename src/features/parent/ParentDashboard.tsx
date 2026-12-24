import { useMemo, useState } from 'react';
import type {
  ContentItem,
  GameState,
  ParentSettings,
  ReadingSkill,
} from '../../domain/types';
import { characterOf } from '../../characters';
import { modeOf } from '../../domain/activities';
import { getAllowedItems } from '../../domain/progression';
import { BARE_WORDS } from '../../content/bareWords';
import { knownWords } from '../../domain/wordProgress';
import { InstallCard } from './InstallCard';
import { SettingsPanel } from './SettingsPanel';
import { formatPetText } from '../../content';
import { Bar } from '../../ui/widgets';
import { Art } from '../../ui/Art';
import { Icon } from '../../ui/Icon';
import { getWalletSummary } from '../../domain/wallet';
import {
  exportGameStateJson,
  parseImportedGameState,
} from '../../storage/storage';

interface ParentDashboardProps {
  state: GameState;
  allItems: ContentItem[];
  storageWarning: string | null;
  onUpdateSettings: (settings: ParentSettings) => void;
  onRename: (name: string) => void;
  onImportState: (nextState: GameState) => void;
  onReset: () => void;
  onClose: () => void;
}

const SKILL_LABELS: Record<ReadingSkill, string> = {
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
};

const MODE_LABELS = [
  ['reading_mcq', 'קריאה ושאלה'],
  ['word_games', 'משחקי מילים'],
  ['read_and_do', 'קרא ועשה'],
  ['story', 'פרקים בסיפורים'],
] as const;

const DIFFICULTY_LABELS = { easy: 'קל', medium: 'בינוני', hard: 'מאתגר' };

export function ParentDashboard({
  state,
  allItems,
  storageWarning,
  onUpdateSettings,
  onRename,
  onImportState,
  onReset,
  onClose,
}: ParentDashboardProps) {
  const fill = (text: string) => formatPetText(text, state.pet.name, state.settings.petGender);
  const [tab, setTab] = useState<'overview' | 'log' | 'settings' | 'questions' | 'backup'>('overview');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [onlyGuesses, setOnlyGuesses] = useState(false);
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [onlyUnreviewed, setOnlyUnreviewed] = useState(true);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<GameState | null>(null);

  const walletSummary = useMemo(() => getWalletSummary(state.wallet), [state.wallet]);

  const kpis = useMemo(() => {
    const total = state.attempts.length;
    if (total === 0) {
      return { total: 0, firstTryPct: 0, avgSec: 0, guesses: 0 };
    }
    const firstTry = state.attempts.filter((a) => a.firstTryCorrect).length;
    const totalMs = state.attempts.reduce((s, a) => s + a.activeDurationMs, 0);
    const guesses = state.attempts.filter((a) => a.suspectedGuess).length;
    return {
      total,
      firstTryPct: Math.round((firstTry / total) * 100),
      avgSec: Math.round((totalMs / total / 1000) * 10) / 10,
      guesses,
    };
  }, [state.attempts]);

  const skillStats = useMemo(() => {
    const map = new Map<ReadingSkill, { total: number; firstTry: number }>();
    for (const a of state.attempts) {
      const cur = map.get(a.skill) ?? { total: 0, firstTry: 0 };
      cur.total += 1;
      if (a.firstTryCorrect) cur.firstTry += 1;
      map.set(a.skill, cur);
    }
    return Array.from(map.entries()).map(([skill, s]) => ({
      skill,
      total: s.total,
      pct: Math.round((s.firstTry / s.total) * 100),
    }));
  }, [state.attempts]);

  const filteredAttempts = useMemo(() => {
    return [...state.attempts]
      .reverse()
      .filter((a) => (!onlyErrors || !a.firstTryCorrect))
      .filter((a) => (!onlyGuesses || a.suspectedGuess))
      .filter((a) => skillFilter === 'all' || a.skill === skillFilter);
  }, [state.attempts, onlyErrors, onlyGuesses, skillFilter]);

  const supply = useMemo(() => {
    const allowed = getAllowedItems(allItems, state.settings);
    return MODE_LABELS.map(([mode, label]) => {
      const items = allowed.filter((i) => modeOf(i) === mode);
      return { label, total: items.length, left: items.filter((i) => !state.progress.done[i.id]).length };
    });
  }, [allItems, state.settings, state.progress.done]);

  const known = knownWords(state.progress.words);

  function patchSettings(partial: Partial<ParentSettings>) {
    onUpdateSettings({ ...state.settings, ...partial });
  }

  function toggleHiddenQuestion(id: string) {
    const exists = state.settings.hiddenQuestionIds.includes(id);
    const next = exists
      ? state.settings.hiddenQuestionIds.filter((q) => q !== id)
      : [...state.settings.hiddenQuestionIds, id];
    patchSettings({ hiddenQuestionIds: next });
  }

  function toggleReviewed(id: string) {
    const ids = state.settings.reviewedQuestionIds;
    patchSettings({
      reviewedQuestionIds: ids.includes(id) ? ids.filter((q) => q !== id) : [...ids, id],
    });
  }

  function exportCsv() {
    const header = 'date,questionId,skill,difficulty,durationSec,firstTry,suspectedGuess,decodedWords\n';
    const rows = state.attempts
      .map((a) =>
        [
          a.ts,
          a.questionId,
          a.skill,
          a.difficulty,
          (a.activeDurationMs / 1000).toFixed(1),
          a.firstTryCorrect,
          a.suspectedGuess,
          `"${a.decodedWords.join(';')}"`,
        ].join(','),
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'rabbit-reading-log.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function downloadBackup() {
    const json = exportGameStateJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rabbit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handlePrepareImport() {
    const { state: parsed, error } = parseImportedGameState(importText);
    if (error || !parsed) {
      setImportError(error ?? 'שגיאה בייבוא');
      setPendingImport(null);
    } else {
      setImportError(null);
      setPendingImport(parsed);
    }
  }

  return (
    <div className="parent">
      <header className="screen-head">
        <h1>אזור הורים</h1>
        <button type="button" className="round-btn" onClick={onClose} aria-label="סגירה">
          <Icon name="close" />
        </button>
      </header>

      {storageWarning && <div className="warning-box">{storageWarning}</div>}

      <div className="chips chips-scroll parent-tabs">
        {(
          [
            ['overview', 'סקירה'],
            ['log', 'יומן'],
            ['settings', 'הגדרות'],
            ['questions', 'שאלות'],
            ['backup', 'גיבוי'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`chip ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <div className="kpi"><strong>{kpis.firstTryPct}%</strong>הצלחה בניסיון ראשון</div>
            <div className="kpi"><strong>{kpis.total}</strong>שאלות שנפתרו</div>
            <div className="kpi"><strong>{kpis.avgSec} שנ׳</strong>זמן ממוצע לשאלה</div>
            <div className="kpi"><strong>{kpis.guesses}</strong>חשד לניחוש</div>
          </div>
          <section className="panel">
            <h2>כמה חדש נשאר</h2>
            {supply.map((s) => (
              <div key={s.label} className="skill">
                <span className="set-split">
                  {s.label}
                  <span className="muted-text">{s.left} חדשות מתוך {s.total}</span>
                </span>
                <Bar value={s.total ? s.left / s.total : 0} label={s.label} />
              </div>
            ))}
          </section>
          {state.settings.nikud !== 'full' && (
            <section className="panel">
              <h2>קריאה בלי ניקוד</h2>
              <div className="skill">
                <span className="set-split">
                  מילים שקורא בלי ניקוד
                  <span className="muted-text">{known.length} מתוך {BARE_WORDS.size}</span>
                </span>
                <Bar value={known.length / BARE_WORDS.size} label="מילים שקורא בלי ניקוד" />
              </div>
              {known.length > 0 && <p className="muted-text">{known.join(', ')}</p>}
            </section>
          )}
          <InstallCard />
          <section className="panel">
            <h2>הצלחה ראשונה לפי מיומנות</h2>
            {skillStats.length === 0 && <p className="muted-text">הנתונים יופיעו אחרי השאלה הראשונה.</p>}
            {skillStats.map((s) => (
              <div key={s.skill} className={`skill ${s.pct < 65 ? 'weak' : ''}`}>
                <span className="set-split">
                  {SKILL_LABELS[s.skill]}
                  <span className="muted-text">{s.pct}% מתוך {s.total}</span>
                </span>
                <Bar value={s.pct / 100} label={SKILL_LABELS[s.skill]} />
              </div>
            ))}
          </section>
        </>
      )}

      {tab === 'log' && (
        <div className="panel">
          <div className="row-actions">
            <label>
              <input
                type="checkbox"
                checked={onlyErrors}
                onChange={(e) => setOnlyErrors(e.target.checked)}
              />{' '}
              טעויות בלבד
            </label>
            <label>
              <input
                type="checkbox"
                checked={onlyGuesses}
                onChange={(e) => setOnlyGuesses(e.target.checked)}
              />{' '}
              חשד לניחוש בלבד
            </label>
            <select
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
            >
              <option value="all">כל המיומנויות</option>
              {Object.entries(SKILL_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button type="button" className="soft-btn" onClick={exportCsv}>
              ייצוא CSV
            </button>
          </div>

          <div className="log-list">
            {filteredAttempts.map((a) => (
              <div key={a.id} className="log-row">
                <div>
                  <strong>{fill(a.questionText)}</strong>
                  <div className="muted-text">
                    {new Date(a.ts).toLocaleString('he-IL')} •{' '}
                    {SKILL_LABELS[a.skill]} • {(a.activeDurationMs / 1000).toFixed(1)} שנ׳ •{' '}
                    {a.firstTryCorrect ? 'הצלחה ראשונה' : `${a.clickSequence.length} לחיצות`}
                    {a.suspectedGuess && ' • חשד לניחוש'}
                    {a.decodedWords.length > 0 &&
                      ` • פענוח: ${a.decodedWords.join(', ')}`}
                  </div>
                </div>
                <button
                  type="button"
                  className="chip"
                  onClick={() => toggleHiddenQuestion(a.questionId)}
                >
                  {state.settings.hiddenQuestionIds.includes(a.questionId)
                    ? 'החזר שאלה'
                    : 'הסתר שאלה'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <SettingsPanel petKind={characterOf(state).words.plain} onBackup={downloadBackup} onReset={onReset} settings={state.settings} petName={state.pet.name} onChange={patchSettings} onRename={onRename} />
      )}

      {tab === 'questions' && (
        <>
          <p className="muted-text">
            אישרתם {state.settings.reviewedQuestionIds.length} מתוך {allItems.length}. הניקוד נבדק אוטומטית, אבל רק קריאה שלכם מוודאת שהוא נכון.
          </p>
          <label className="set-card set-row">
            להציג רק שאלות שטרם אושרו
            <input type="checkbox" role="switch" className="switch" checked={onlyUnreviewed} onChange={(e) => setOnlyUnreviewed(e.target.checked)} />
          </label>
          <div className="log-list">
            {allItems
              .filter((item) => !onlyUnreviewed || !state.settings.reviewedQuestionIds.includes(item.id))
              .map((item) => {
                const isHidden = state.settings.hiddenQuestionIds.includes(item.id);
                const isReviewed = state.settings.reviewedQuestionIds.includes(item.id);
                return (
                  <article key={item.id} className={`log-row ${isHidden ? 'hidden-item' : ''}`}>
                    <span className="muted-text">
                      {DIFFICULTY_LABELS[item.difficulty]}, {SKILL_LABELS[item.skill]}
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
                      <button type="button" className={`chip ${isReviewed ? 'active' : ''}`} onClick={() => toggleReviewed(item.id)}>
                        {isReviewed ? 'מאושר' : 'אישור'}
                      </button>
                      <button type="button" className="chip" onClick={() => toggleHiddenQuestion(item.id)}>
                        {isHidden ? 'להחזיר למשחק' : 'להסתיר'}
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </>
      )}

      {tab === 'backup' && (
        <div className="panel">
          <h3>ארנק</h3>
          <p>
            סך הכנסות ({walletSummary.totalEarned}) − סך הוצאות (
            {walletSummary.totalSpent}) = יתרה ({walletSummary.balance}){' '}
            {walletSummary.isConsistent ? 'תקין' : 'אי-התאמה'}
          </p>

          <h3>גיבוי ושחזור</h3>
          <div className="row-actions">
            <button type="button" className="soft-btn" onClick={downloadBackup}>
              הורדת קובץ גיבוי (.json)
            </button>
            <button
              type="button"
              className="soft-btn"
              onClick={() => {
                void navigator.clipboard?.writeText(exportGameStateJson(state));
              }}
            >
              העתקת קוד גיבוי
            </button>
          </div>

          <textarea
            rows={4}
            placeholder="הדביקו כאן קוד גיבוי JSON לשחזור..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            />
          {importError && <p className="error-text">{importError}</p>}
          <button type="button" className="soft-btn" onClick={handlePrepareImport}>
            בדיקת קוד גיבוי
          </button>

          {pendingImport && (
            <div className="warning-box">
              <p>
                נמצא גיבוי תקין: ארנב בשם {pendingImport.pet.name}, יתרה{' '}
                {pendingImport.wallet.balance} מטבעות,{' '}
                {pendingImport.attempts.length} שאלות בהיסטוריה.
              </p>
              <button
                type="button"
                className="soft-btn"
                onClick={() => {
                  onImportState(pendingImport);
                  setPendingImport(null);
                  setImportText('');
                }}
              >
                אישור ושחזור (דריסת מצב נוכחי)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
