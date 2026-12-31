import { useMemo, useState } from 'react';
import type {
  ContentItem,
  GameState,
  GenderAddressing,
  ParentSettings,
  ReadingSkill,
} from '../../domain/types';
import { characterOf } from '../../characters';
import type { CharacterDef } from '../../characters/types';
import { dayOf } from '../../domain/day';
import { modeOf } from '../../domain/activities';
import { getAllowedItems } from '../../domain/progression';
import { BARE_WORDS, stripNikud } from '../../content/bareWords';
import { hardWords } from '../../domain/hardWords';
import type { Purchase } from '../../domain/shop';
import { needsBackup, summarizeWeek } from '../../domain/week';
import { endingKeys, type Adventure } from '../../content/adventures';
import { knownWords } from '../../domain/wordProgress';
import { InstallCard } from './InstallCard';
import { SettingsPanel } from './SettingsPanel';
import { formatPetText } from '../../content';
import { Bar } from '../../ui/widgets';
import { Icon } from '../../ui/Icon';
import { downloadFile } from '../../ui/files';
import type { Notify } from '../../ui/Notice';
import { exportGameStateJson } from '../../storage/storage';
import type { Cloud } from '../../storage/useCloud';
import { BackupPanel } from './BackupPanel';
import { CloudPanel } from './CloudPanel';
import { PatternPanel } from './PatternPanel';
import { MODE_LABELS, SKILL_LABELS } from './labels';
import { NO_FILTER, type QuestionFilter } from './questionFilter';
import { WalletPanel } from './WalletPanel';
import { QuestionsPanel } from './QuestionsPanel';

interface ParentDashboardProps {
  state: GameState;
  allItems: ContentItem[];
  adventures: Adventure[];
  onBonus: (amount: number) => void;
  onUndoBonus: (txId: string) => void;
  onRefund: (purchase: Purchase) => void;
  onBackedUp: (at: string) => void;
  onAddCustom: (item: ContentItem) => void;
  onDeleteCustom: (id: string) => void;
  storageWarning: string | null;
  notify: Notify;
  onUpdateSettings: (change: (prev: ParentSettings) => ParentSettings) => void;
  onCharacterGender: (character: CharacterDef, gender: GenderAddressing) => void;
  onRename: (name: string) => void;
  onImportState: (nextState: GameState) => void;
  onReset: () => void;
  onClose: () => void;
  cloud: Cloud;
}

const LOG_PAGE = 50;

export function ParentDashboard({
  state,
  allItems,
  adventures,
  onBonus,
  onUndoBonus,
  onRefund,
  onBackedUp,
  onAddCustom,
  onDeleteCustom,
  storageWarning,
  notify,
  onUpdateSettings,
  onCharacterGender,
  onRename,
  onImportState,
  onReset,
  onClose,
  cloud,
}: ParentDashboardProps) {
  const fill = (text: string) => formatPetText(text, state.pet.name);
  const [tab, setTab] = useState<'overview' | 'log' | 'settings' | 'questions' | 'wallet' | 'backup'>('overview');
  const [logLimit, setLogLimit] = useState(LOG_PAGE);
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [onlyGuesses, setOnlyGuesses] = useState(false);
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>({ ...NO_FILTER, status: 'unreviewed' });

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

  const lastSafe = [state.lastBackupAt, cloud.syncedAt].filter((at) => at !== null).sort().at(-1) ?? null;
  const known = knownWords(state.progress.words);
  const practising = useMemo(() => hardWords(state.attempts, allItems, state.progress.adventureHelp), [state.attempts, allItems, state.progress.adventureHelp]);

  const endings = adventures.map((a) => {
    const keys = endingKeys(a);
    return { id: a.id, title: stripNikud(a.title), total: keys.length, found: keys.filter((k) => state.inventory.foundEndings.includes(k)).length };
  });
  const endingsTotal = endings.reduce((sum, a) => sum + a.total, 0);
  const endingsFound = endings.reduce((sum, a) => sum + a.found, 0);

  const weeks = useMemo(
    () => ([['7 הימים האחרונים', 0], ['השבוע שלפניהם', 1]] as const).map(([label, back]) => ({ label, ...summarizeWeek(state.attempts, back) })),
    [state.attempts],
  );

  const patchSettings = (part: Partial<ParentSettings>) => onUpdateSettings((prev) => ({ ...prev, ...part }));

  /** Adds a question to a list or takes it out, and offers to take that back. */
  function toggleIn(list: 'hiddenQuestionIds' | 'reviewedQuestionIds', id: string, added: string, removed: string) {
    const has = state.settings[list].includes(id);
    const put = (on: boolean) =>
      onUpdateSettings((prev) => {
        const others = prev[list].filter((q) => q !== id);
        return { ...prev, [list]: on ? [...others, id] : others };
      });
    put(!has);
    notify(has ? removed : added, () => put(has));
  }
  const toggleHidden = (id: string) => toggleIn('hiddenQuestionIds', id, 'השאלה הוסתרה מהמשחק', 'השאלה חזרה למשחק');
  const toggleReviewed = (id: string) => toggleIn('reviewedQuestionIds', id, 'השאלה אושרה', 'האישור הוסר');

  function rename(name: string) {
    if (name === state.pet.name) return;
    onRename(name);
    notify('השם נשמר');
  }

  function exportCsv() {
    const header = 'date,questionId,skill,difficulty,durationSec,firstTry,suspectedGuess,decodedWords\n';
    const rows = state.attempts.map((a) =>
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
    );
    // Excel reads Hebrew correctly only with this mark at the start.
    downloadFile('rabbit-reading-log.csv', 'text/csv;charset=utf-8', `\uFEFF${header}${rows.join('\n')}`);
    notify('קובץ היומן נשלח להורדה');
  }

  function downloadBackup() {
    const now = new Date().toISOString();
    downloadFile(`rabbit-backup-${dayOf()}.json`, 'application/json', exportGameStateJson({ ...state, lastBackupAt: now }));
    onBackedUp(now);
    notify('קובץ הגיבוי נשלח להורדה');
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
            ['wallet', 'ארנק'],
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
          {(cloud.status === 'conflict' || cloud.status === 'denied') && (
            <section className="panel">
              <h2>הסנכרון ממתין לכם</h2>
              <button type="button" className="soft-btn" onClick={() => setTab('backup')}>לפרטים</button>
            </section>
          )}
          {needsBackup(state.attempts, lastSafe) && (
            <section className="panel">
              <h2>כדאי לשמור גיבוי</h2>
              <p className="muted-text">ההתקדמות נשמרת רק במכשיר הזה. קובץ גיבוי ישמור עליה גם אם המכשיר יוחלף או שהדפדפן ינוקה.</p>
              <button type="button" className="soft-btn" onClick={downloadBackup}>הורדת קובץ גיבוי</button>
            </section>
          )}
          {state.attempts.length > 0 && (
            <section className="panel">
              <h2>השבוע</h2>
              {weeks.map((w) => (
                <span key={w.label} className="set-split">
                  {w.label}
                  <span className="muted-text">
                    {w.firstTryPct === null
                      ? 'בלי שאלות'
                      : `${w.questions === 1 ? 'שאלה אחת' : `${w.questions} שאלות`}, ${w.days === 1 ? 'יום אחד' : `${w.days} ימים`}, ${w.firstTryPct}% הצלחה`}
                  </span>
                </span>
              ))}
            </section>
          )}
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
          <section className="panel">
            <h2>הרפתקאות</h2>
            <div className="skill">
              <span className="set-split">
                סופים שהתגלו
                <span className="muted-text">{endingsFound} מתוך {endingsTotal}</span>
              </span>
              <Bar value={endingsFound / endingsTotal} label="סופים שהתגלו" />
            </div>
            {endings.map((a) => (
              <span key={a.id} className="set-split">
                {a.title}
                <span className="muted-text">
                  {state.progress.bookmarks[a.id] && 'באמצע, '}{a.found} מתוך {a.total}
                </span>
              </span>
            ))}
            {state.settings.reviewedOnly && <p className="muted-text">ההרפתקאות סגורות כל עוד מוצגות רק שאלות שאישרתם.</p>}
          </section>
          {practising.length > 0 && (
            <section className="panel">
              <h2>מילים לחיזוק</h2>
              <p>{practising.join(', ')}</p>
              <p className="muted-text">מילים שהתבקשה בהן עזרה. הן יופיעו יותר בשאלות חדשות, עד שייקראו פעמיים בלי עזרה.</p>
            </section>
          )}
          <PatternPanel state={state} items={allItems} />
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
            <button type="button" className="soft-btn" disabled={state.attempts.length === 0} onClick={exportCsv}>
              ייצוא CSV
            </button>
          </div>

          {filteredAttempts.length === 0 && (
            <p className="muted-text">{state.attempts.length === 0 ? 'היומן יתמלא אחרי השאלה הראשונה.' : 'אין תשובות שמתאימות לסינון.'}</p>
          )}
          <div className="log-list">
            {filteredAttempts.slice(0, logLimit).map((a) => (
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
                  onClick={() => toggleHidden(a.questionId)}
                >
                  {state.settings.hiddenQuestionIds.includes(a.questionId)
                    ? 'החזר שאלה'
                    : 'הסתר שאלה'}
                </button>
              </div>
            ))}
          </div>
          {filteredAttempts.length > logLimit && (
            <button type="button" className="soft-btn" onClick={() => setLogLimit((n) => n + LOG_PAGE)}>
              הצגת עוד (נשארו {filteredAttempts.length - logLimit})
            </button>
          )}
        </div>
      )}

      {tab === 'settings' && (
        <SettingsPanel
          state={state}
          petKind={characterOf(state).words.plain}
          onBackup={downloadBackup}
          onReset={onReset}
          settings={state.settings}
          petName={state.pet.name}
          onChange={patchSettings}
          onCharacterGender={onCharacterGender}
          onRename={rename}
        />
      )}

      {tab === 'questions' && (
        <QuestionsPanel
          state={state}
          items={allItems}
          filter={questionFilter}
          fill={fill}
          onFilter={setQuestionFilter}
          onToggleReviewed={toggleReviewed}
          onToggleHidden={toggleHidden}
          onAddCustom={onAddCustom}
          onDeleteCustom={onDeleteCustom}
        />
      )}

      {tab === 'wallet' && <WalletPanel state={state} onBonus={onBonus} onUndoBonus={onUndoBonus} onRefund={onRefund} />}

      {tab === 'backup' && (
        <>
          <CloudPanel cloud={cloud} state={state} />
          <BackupPanel state={state} notify={notify} onBackedUp={onBackedUp} onDownload={downloadBackup} onImport={onImportState} />
        </>
      )}
    </div>
  );
}
