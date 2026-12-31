import { useRef, useState, type ReactNode } from 'react';
import type { GameState, GenderAddressing, ParentSettings, ReadingSkill, LetterPattern } from '../../domain/types';
import { CHARACTERS } from '../../characters';
import type { CharacterDef } from '../../characters/types';
import { inGender } from '../../content/personalize';
import { characterGender } from '../../domain/defaults';
import { NikudBar } from '../../ui/NikudBar';
import { Sheet } from '../../ui/widgets';
import { PATTERN_LABELS, SKILL_LABELS } from './labels';

interface SettingsPanelProps {
  state: GameState;
  settings: ParentSettings;
  petName: string;
  /** The kind of companion, such as "הארנב". */
  petKind: string;
  onChange: (part: Partial<ParentSettings>) => void;
  onCharacterGender: (character: CharacterDef, gender: GenderAddressing) => void;
  onRename: (name: string) => void;
  onBackup: () => void;
  onReset: () => void;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="set-group">
      <h3>{title}</h3>
      <div className="set-card">{children}</div>
    </section>
  );
}

function Toggle({ label, note, checked, onChange }: { label: string; note?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="set-row">
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="set-row stacked" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="segmented">
        {options.map(([id, text]) => (
          <button key={id} type="button" className={id === value ? 'active' : ''} aria-pressed={id === value} onClick={() => onChange(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Slider({ label, value, text, min, max, step, onChange }: { label: string; value: number; text: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <label className="set-row stacked">
      <span className="set-split">
        {label}
        <b>{text}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function SettingsPanel({ state, settings, petName, petKind, onChange, onCharacterGender, onRename, onBackup, onReset }: SettingsPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [name, setName] = useState(petName);
  const nameRef = useRef<HTMLInputElement>(null);
  const auto = settings.readingDelaySeconds === 'auto';

  function commitName(next: string) {
    setName(next);
    if (next.trim()) onRename(next.trim());
  }

  return (
    <div className="settings">
      <p className="muted-text">כל שינוי כאן נשמר מיד.</p>
      <Group title={`${petKind} והילד`}>
        <div className="set-row stacked">
          <label className="set-split">
            <span>שם {petKind}</span>
            <input
              ref={nameRef}
              className="set-input"
              value={name}
              maxLength={32}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => (name.trim() ? onRename(name.trim()) : setName(petName))}
            />
          </label>
          <NikudBar inputRef={nameRef} value={name} onChange={commitName} />
        </div>
        {CHARACTERS.map((c) => {
          const gender = characterGender(state, c.id);
          return (
            <Choice
              key={c.id}
              label={`מין ${inGender(c.words.plain, gender)}`}
              value={gender}
              options={[['male', 'זכר'], ['female', 'נקבה']]}
              onChange={(g) => onCharacterGender(c, g)}
            />
          );
        })}
        <Choice label="לשון פנייה לילד" value={settings.addressing} options={[['male', 'זכר'], ['female', 'נקבה']]} onChange={(addressing) => onChange({ addressing })} />
      </Group>

      <Group title="קושי">
        <Choice
          label="רמת השאלות"
          value={settings.difficulty}
          options={[['mixed', 'אוטומטי'], ['easy', 'קל'], ['medium', 'בינוני'], ['hard', 'מאתגר']]}
          onChange={(difficulty) => onChange({ difficulty })}
        />
        {settings.difficulty === 'mixed' && (
          <Toggle
            label="התאמה לפי הצלחה"
            note="מתחילים בבינוני. הרמה עולה אחרי 4 תשובות לפחות עם 80% הצלחה, ויורדת כשקשה."
            checked={settings.adaptiveDifficulty}
            onChange={(adaptiveDifficulty) => onChange({ adaptiveDifficulty })}
          />
        )}
        <label className="set-row">
          <span>
            מיקוד זמני במיומנות
            <small>יעדיף שאלות חדשות מהמיומנות שנבחרה, בלי לחזור על שאלות שכבר נפתרו.</small>
          </span>
          <select
            aria-label="מיקוד זמני במיומנות"
            value={settings.focusSkill ?? ''}
            onChange={(e) => onChange({ focusSkill: (e.target.value || null) as ReadingSkill | null })}
          >
            <option value="">ללא מיקוד</option>
            {Object.entries(SKILL_LABELS).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
        <label className="set-row">
          <span>
            חיזוק דפוס קריאה
            <small>שמעתם קושי שחוזר בקריאה בקול? בחרו אותו, ויופיעו יותר טקסטים מתאימים.</small>
          </span>
          <select
            aria-label="חיזוק דפוס קריאה"
            value={settings.focusPattern ?? ''}
            onChange={(e) => onChange({ focusPattern: (e.target.value || null) as LetterPattern | null })}
          >
            <option value="">אוטומטי</option>
            {Object.entries(PATTERN_LABELS).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </label>
      </Group>

      <Group title="קריאה">
        <Choice
          label="ניקוד בטקסטים"
          value={settings.nikud}
          options={[['full', 'מלא'], ['auto', 'אוטומטי'], ['advanced', 'מתקדם']]}
          onChange={(nikud) => onChange({ nikud })}
        />
        <p className="set-note">
          {settings.nikud === 'full'
            ? 'כל המילים מנוקדות תמיד.'
            : settings.nikud === 'auto'
              ? 'הניקוד יורד ממילה אחת בכל פעם, אחרי שפגש אותה ב־3 טקסטים לפחות, ביומיים שונים, בלי לבקש עזרה.'
              : 'כל המילים שברשימה מופיעות בלי ניקוד מיד. מתאים למי שכבר קורא בביטחון.'}
          {settings.nikud !== 'full' && ' לחיצה על מילה מחזירה את הניקוד. השאלות והתשובות נשארות מנוקדות.'}
        </p>
        <Toggle label="זמן קריאה לפי אורך הטקסט" note="התשובות נפתחות אחרי זמן קריאה קצר, ואחרי טעות יש עצירה קצרה לחזור לטקסט. לביטול שניהם: כיבוי, וזמן קריאה 0." checked={auto} onChange={(on) => onChange({ readingDelaySeconds: on ? 'auto' : 5 })} />
        {!auto && (
          <Slider label="זמן קריאה" value={Number(settings.readingDelaySeconds)} text={`${settings.readingDelaySeconds} שנ׳`} min={0} max={10} step={1} onChange={(readingDelaySeconds) => onChange({ readingDelaySeconds })} />
        )}
        <Toggle label="פירוק מילים ארוכות להברות" checked={settings.decodingHelperEnabled} onChange={(decodingHelperEnabled) => onChange({ decodingHelperEnabled })} />
        <Toggle label="הקראת מילה בלחיצה" note="בלחיצה על מילה בטקסט אפשר לשמוע אותה, אם במכשיר יש קול בעברית." checked={settings.wordAudioEnabled} onChange={(wordAudioEnabled) => onChange({ wordAudioEnabled })} />
        <Slider label="גודל טקסט" value={settings.fontScale} text={`${Math.round(settings.fontScale * 100)}%`} min={0.85} max={1.4} step={0.05} onChange={(fontScale) => onChange({ fontScale })} />
        <Slider label="מרווח שורות" value={settings.lineHeight} text={settings.lineHeight.toFixed(1)} min={1.8} max={2.4} step={0.1} onChange={(lineHeight) => onChange({ lineHeight })} />
        <p className="set-sample" style={{ fontSize: `${1.4 * settings.fontScale}rem`, lineHeight: settings.lineHeight }}>
          הָאַרְנָב קָפַץ אֶל הַגִּנָּה וּמָצָא שָׁם הַפְתָּעָה קְטַנָּה וּמְתוּקָה.
        </p>
      </Group>

      <Group title="כללי">
        <Toggle label="צלילים" checked={settings.soundEnabled} onChange={(soundEnabled) => onChange({ soundEnabled })} />
        <Toggle label="רק שאלות שאישרתי" note="שאלות מאשרים בלשונית השאלות. ההרפתקאות נסגרות." checked={settings.reviewedOnly} onChange={(reviewedOnly) => onChange({ reviewedOnly })} />
        <Toggle label="חזרה כשנגמרות השאלות" note="כבוי: שאלה שנפתרה לא חוזרת לעולם. דלוק: אחרי שהכול נפתר, מתחילים סיבוב נוסף." checked={settings.allowRepeats} onChange={(allowRepeats) => onChange({ allowRepeats })} />
      </Group>

      <Group title="התחלה מחדש">
        <div className="set-row">
          <span>
            איפוס המשחק
            <small>משחק חדש מההתחלה, וכל השאלות שוב חדשות. ההגדרות כאן נשמרות.</small>
          </span>
          <button type="button" className="danger-btn" onClick={() => setConfirmReset(true)}>איפוס</button>
        </div>
      </Group>

      {confirmReset && (
        <Sheet title="לאפס את המשחק?" onClose={() => setConfirmReset(false)}>
          <p>
            יימחקו {petKind}, המטבעות, הפריטים, המדבקות, הסופים ויומן התשובות. ההגדרות, השאלות האישיות, השאלות שאישרת
            והשאלות שהסתרת יישארו. אי אפשר לבטל, אלא אם יש גיבוי.
          </p>
          <div className="reset-actions">
            <button type="button" className="soft-btn" onClick={onBackup}>הורדת גיבוי קודם</button>
            <button type="button" className="danger-btn" onClick={onReset}>כן, לאפס</button>
            <button type="button" className="soft-btn" onClick={() => setConfirmReset(false)}>ביטול</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
