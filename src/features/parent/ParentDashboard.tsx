import { useMemo, useState } from 'react';
import type {
  ActivityMode,
  ContentItem,
  DifficultySetting,
  GameState,
  GenderAddressing,
  ParentSettings,
  ReadingSkill,
} from '../../domain/types';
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
  onImportState: (nextState: GameState) => void;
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
};

export function ParentDashboard({
  state,
  allItems,
  storageWarning,
  onUpdateSettings,
  onImportState,
  onClose,
}: ParentDashboardProps) {
  const [tab, setTab] = useState<'overview' | 'log' | 'settings' | 'questions' | 'backup'>('overview');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [onlyGuesses, setOnlyGuesses] = useState(false);
  const [skillFilter, setSkillFilter] = useState<string>('all');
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
    <section className="card parent-area">
      <div className="stage-header">
        <h2>אזור הורים</h2>
        <button type="button" className="btn-secondary" onClick={onClose}>
          סגירה
        </button>
      </div>

      {storageWarning && <div className="warning-box">{storageWarning}</div>}

      <div className="chip-row">
        {(
          [
            ['overview', 'סקירה ומיומנויות'],
            ['log', 'יומן שאלות'],
            ['settings', 'הגדרות'],
            ['questions', 'ניהול שאלות'],
            ['backup', 'גיבוי וארנק'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`btn-chip ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="parent-section">
          <div className="kpi-grid">
            <div className="kpi-card">
              <span>הצלחה בניסיון ראשון</span>
              <strong>{kpis.firstTryPct}%</strong>
            </div>
            <div className="kpi-card">
              <span>ממוצע זמן לשאלה</span>
              <strong>{kpis.avgSec} שנ׳</strong>
            </div>
            <div className="kpi-card">
              <span>סך שאלות</span>
              <strong>{kpis.total}</strong>
            </div>
            <div className="kpi-card">
              <span>חשד לניחוש</span>
              <strong>{kpis.guesses}</strong>
            </div>
          </div>

          <h3>ניתוח לפי מיומנות קריאה</h3>
          {skillStats.length === 0 ? (
            <p className="muted-text">עדיין אין ניסיונות מתועדים.</p>
          ) : (
            <div className="skill-list">
              {skillStats.map((s) => (
                <div
                  key={s.skill}
                  className={`skill-row ${s.pct < 65 ? 'skill-weak' : ''}`}
                >
                  <span>{SKILL_LABELS[s.skill]}</span>
                  <span>
                    {s.pct}% ({s.total} שאלות)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'log' && (
        <div className="parent-section">
          <div className="chip-row">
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
            <button type="button" className="btn-secondary" onClick={exportCsv}>
              ייצוא CSV
            </button>
          </div>

          <div className="log-list">
            {filteredAttempts.map((a) => (
              <div key={a.id} className="log-row">
                <div>
                  <strong>{a.questionText}</strong>
                  <div className="muted-text">
                    {new Date(a.ts).toLocaleString('he-IL')} •{' '}
                    {SKILL_LABELS[a.skill]} • {(a.activeDurationMs / 1000).toFixed(1)} שנ׳ •{' '}
                    {a.firstTryCorrect ? 'הצלחה ראשונה' : `${a.clickSequence.length} לחיצות`}
                    {a.suspectedGuess && ' • ⚠️ חשד לניחוש'}
                    {a.decodedWords.length > 0 &&
                      ` • פענוח: ${a.decodedWords.join(', ')}`}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-chip"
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
        <div className="parent-section settings-list">
          <label>
            סוג פעילות:
            <select
              value={state.settings.activityMode}
              onChange={(e) =>
                patchSettings({ activityMode: e.target.value as ActivityMode })
              }
            >
              <option value="mixed">משולב (הכול)</option>
              <option value="reading_mcq">קריאה ושאלה בלבד (פשוט)</option>
              <option value="read_and_do">קרא ועשה בלבד</option>
              <option value="story">סיפור בהמשכים</option>
            </select>
          </label>

          <label>
            רמת קושי:
            <select
              value={state.settings.difficulty}
              onChange={(e) =>
                patchSettings({ difficulty: e.target.value as DifficultySetting })
              }
            >
              <option value="mixed">משולב / מסתגל</option>
              <option value="easy">קל</option>
              <option value="medium">בינוני</option>
              <option value="hard">מאתגר</option>
            </select>
          </label>

          <label>
            <input
              type="checkbox"
              checked={state.settings.adaptiveDifficulty}
              onChange={(e) =>
                patchSettings({ adaptiveDifficulty: e.target.checked })
              }
            />{' '}
            רמה מסתגלת אוטומטית (יעד ~80%)
          </label>

          <label>
            השהיית קריאה:{' '}
            {state.settings.readingDelaySeconds === 'auto'
              ? 'אוטומטית לפי אורך הטקסט'
              : `${state.settings.readingDelaySeconds} שניות`}
            <div className="chip-row">
              <button
                type="button"
                className={`btn-chip ${
                  state.settings.readingDelaySeconds === 'auto' ? 'active' : ''
                }`}
                onClick={() => patchSettings({ readingDelaySeconds: 'auto' })}
              >
                אוטומטי
              </button>
              <input
                type="range"
                min={0}
                max={10}
                value={
                  state.settings.readingDelaySeconds === 'auto'
                    ? 5
                    : state.settings.readingDelaySeconds
                }
                onChange={(e) =>
                  patchSettings({ readingDelaySeconds: Number(e.target.value) })
                }
              />
            </div>
          </label>

          <label>
            לשון פנייה לילד:
            <select
              value={state.settings.addressing}
              onChange={(e) =>
                patchSettings({ addressing: e.target.value as GenderAddressing })
              }
            >
              <option value="male">זכר (קרא קודם)</option>
              <option value="female">נקבה (קראי קודם)</option>
            </select>
          </label>

          <label>
            <input
              type="checkbox"
              checked={state.settings.decodingHelperEnabled}
              onChange={(e) =>
                patchSettings({ decodingHelperEnabled: e.target.checked })
              }
            />{' '}
            עזרת פענוח הברות למילים ארוכות
          </label>

          <label>
            <input
              type="checkbox"
              checked={state.settings.soundEnabled}
              onChange={(e) => patchSettings({ soundEnabled: e.target.checked })}
            />{' '}
            צלילים פעילים
          </label>

          <label>
            גודל גופן ({Math.round(state.settings.fontScale * 100)}%):
            <input
              type="range"
              min={0.85}
              max={1.4}
              step={0.05}
              value={state.settings.fontScale}
              onChange={(e) =>
                patchSettings({ fontScale: Number(e.target.value) })
              }
            />
          </label>

          <label>
            מרווח שורות ({state.settings.lineHeight}):
            <input
              type="range"
              min={1.8}
              max={2.4}
              step={0.1}
              value={state.settings.lineHeight}
              onChange={(e) =>
                patchSettings({ lineHeight: Number(e.target.value) })
              }
            />
          </label>
        </div>
      )}

      {tab === 'questions' && (
        <div className="parent-section log-list">
          {allItems.map((item) => {
            const isHidden = state.settings.hiddenQuestionIds.includes(item.id);
            return (
              <div key={item.id} className="log-row">
                <div>
                  <strong>{item.id}</strong> ({item.difficulty} • {SKILL_LABELS[item.skill]})
                  <div className="muted-text">{item.question}</div>
                </div>
                <button
                  type="button"
                  className="btn-chip"
                  onClick={() => toggleHiddenQuestion(item.id)}
                >
                  {isHidden ? 'מוסתר (החזר)' : 'פעיל (הסתר)'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'backup' && (
        <div className="parent-section">
          <h3>אימות ארנק (Ledger)</h3>
          <p>
            סך הכנסות ({walletSummary.totalEarned}) − סך הוצאות (
            {walletSummary.totalSpent}) = יתרה ({walletSummary.balance}){' '}
            {walletSummary.isConsistent ? '✅ תקין' : '⚠️ אי-התאמה'}
          </p>

          <h3>גיבוי ושחזור</h3>
          <div className="btn-row">
            <button type="button" className="btn-primary" onClick={downloadBackup}>
              הורדת קובץ גיבוי (.json)
            </button>
            <button
              type="button"
              className="btn-secondary"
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
            className="text-input"
          />
          {importError && <p className="error-text">{importError}</p>}
          <button type="button" className="btn-secondary" onClick={handlePrepareImport}>
            בדיקת קוד גיבוי
          </button>

          {pendingImport && (
            <div className="hint-box">
              <p>
                נמצא גיבוי תקין: ארנב בשם {pendingImport.pet.name}, יתרה{' '}
                {pendingImport.wallet.balance} מטבעות,{' '}
                {pendingImport.attempts.length} שאלות בהיסטוריה.
              </p>
              <button
                type="button"
                className="btn-primary"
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
    </section>
  );
}
