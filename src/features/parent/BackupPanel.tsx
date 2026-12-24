import { useState } from 'react';
import type { GameState } from '../../domain/types';
import { getWalletSummary } from '../../domain/wallet';
import { exportGameStateJson, parseImportedGameState } from '../../storage/storage';
import { copyText } from '../../ui/files';
import type { Notify } from '../../ui/Notice';

interface BackupPanelProps {
  state: GameState;
  notify: Notify;
  onDownload: () => void;
  onImport: (next: GameState) => void;
}

export function BackupPanel({ state, notify, onDownload, onImport }: BackupPanelProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<GameState | null>(null);
  const wallet = getWalletSummary(state.wallet);

  function check(text: string) {
    const parsed = parseImportedGameState(text);
    setFound(parsed.state);
    setError(parsed.state ? null : (parsed.error ?? 'שגיאה בייבוא'));
  }

  async function copy() {
    const copied = await copyText(exportGameStateJson(state));
    notify(copied ? 'קוד הגיבוי הועתק' : 'הדפדפן לא אפשר להעתיק. אפשר להוריד קובץ גיבוי במקום.');
  }

  return (
    <>
      <section className="panel">
        <h3>שמירת גיבוי</h3>
        <div className="row-actions">
          <button type="button" className="soft-btn" onClick={onDownload}>הורדת קובץ גיבוי</button>
          <button type="button" className="soft-btn" onClick={() => void copy()}>העתקת קוד גיבוי</button>
        </div>
      </section>

      <section className="panel">
        <h3>שחזור מגיבוי</h3>
        <label className="soft-btn file-btn">
          בחירת קובץ גיבוי
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // The same file can be chosen again after a mistake.
              e.target.value = '';
              if (file) file.text().then(check, () => setError('לא ניתן לקרוא את הקובץ.'));
            }}
          />
        </label>
        <textarea
          rows={3}
          aria-label="קוד גיבוי"
          placeholder="או הדבקה של קוד גיבוי"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setFound(null);
            setError(null);
          }}
        />
        <button type="button" className="soft-btn" disabled={!code.trim()} onClick={() => check(code)}>בדיקת הקוד</button>
        {error && <p className="error-text" role="alert">{error}</p>}
        {found && (
          <div className="warning-box" role="alert">
            <p>
              נמצא גיבוי תקין: {found.pet.name}, {found.wallet.balance} מטבעות, {found.attempts.length} תשובות ביומן.
              השחזור מחליף את המצב הנוכחי.
            </p>
            <button type="button" className="soft-btn" onClick={() => onImport(found)}>שחזור הגיבוי</button>
          </div>
        )}
      </section>

      <section className="panel">
        <h3>ארנק</h3>
        <p>
          הכנסות {wallet.totalEarned}, הוצאות {wallet.totalSpent}, יתרה {wallet.balance}{' '}
          ({wallet.isConsistent ? 'תקין' : 'אי־התאמה'})
        </p>
      </section>
    </>
  );
}
