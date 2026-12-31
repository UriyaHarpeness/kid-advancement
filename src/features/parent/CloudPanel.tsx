import { useState } from 'react';
import type { GameState } from '../../domain/types';
import type { Cloud, CloudStatus } from '../../storage/useCloud';

const STATUS: Record<CloudStatus, string> = {
  off: '',
  working: 'מסתנכרן...',
  saved: 'הסנכרון פועל.',
  offline: 'אין חיבור כרגע. ההתקדמות שמורה במכשיר ותעלה כשהחיבור יחזור.',
  denied: 'GitHub לא אישר את הגישה. ייתכן שתוקף המפתח נגמר. אפשר לנתק ולחבר עם מפתח חדש.',
  unreadable: 'השמירה בענן נוצרה בגרסה חדשה יותר או שאינה תקינה, ולכן לא נגעתי בה.',
  conflict: 'שיחקו בשני מכשירים בלי שהסתנכרנו. יש לבחור איזו התקדמות תישאר.',
};
const summary = (s: GameState) => `${s.pet.name}, ${s.wallet.balance} מטבעות, ${s.attempts.length} תשובות`;

export function CloudPanel({ cloud, state }: { cloud: Cloud; state: GameState }) {
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (cloud.repo) {
    return (
      <section className="panel">
        <h3>סנכרון בין מכשירים</h3>
        <p role="status">{STATUS[cloud.status]}</p>
        <p className="muted-text">
          {cloud.repo}{cloud.syncedAt && `, שמירה אחרונה: ${new Date(cloud.syncedAt).toLocaleString('he-IL')}`}
        </p>
        {cloud.other && (
          <div className="warning-box" role="alert">
            <p>במכשיר הזה: {summary(state)}</p>
            <p>בענן: {summary(cloud.other)}</p>
            <div className="row-actions">
              <button type="button" className="soft-btn" onClick={() => void cloud.keep('device')}>להשאיר את המכשיר הזה</button>
              <button type="button" className="soft-btn" onClick={() => void cloud.keep('cloud')}>לקחת מהענן</button>
            </div>
          </div>
        )}
        <div className="row-actions">
          <button type="button" className="soft-btn" onClick={() => void cloud.sync()}>סנכרון עכשיו</button>
          <button type="button" className="soft-btn" onClick={cloud.disconnect}>ניתוק</button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel">
      <h3>סנכרון בין מכשירים</h3>
      <p className="muted-text">ההתקדמות תישמר לבד במאגר GitHub פרטי שלכם, ותעבור בין המכשירים.</p>
      <ol className="cloud-steps">
        <li><a href="https://github.com/new" target="_blank" rel="noreferrer">יוצרים מאגר חדש</a>, ובוחרים Private.</li>
        <li>
          <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">יוצרים מפתח</a> רק למאגר הזה
          (Only select repositories), עם הרשאת Contents: Read and write.
        </li>
        <li>מדביקים כאן, בכל מכשיר.</li>
      </ol>
      <form
        className="cloud-form"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          setError(null);
          const name = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, '');
          void cloud.connect(name, token.trim()).then((problem) => {
            setError(problem);
            setBusy(false);
            if (!problem) setToken('');
          });
        }}
      >
        <input className="set-input" dir="ltr" aria-label="שם המאגר" placeholder="user/rabbit-save" autoCapitalize="none" value={repo} onChange={(e) => setRepo(e.target.value)} />
        <input className="set-input" dir="ltr" type="password" autoComplete="off" aria-label="מפתח גישה" placeholder="github_pat_..." value={token} onChange={(e) => setToken(e.target.value)} />
        <button type="submit" className="soft-btn" disabled={busy || !/^[^/\s]+\/[^/\s]+$/.test(repo.trim().replace(/^https:\/\/github\.com\//, '')) || !token.trim()}>חיבור</button>
      </form>
      {error && <p className="error-text" role="alert">{error}</p>}
      <p className="muted-text">המפתח נשמר רק במכשיר הזה, ולא נכנס לקובצי הגיבוי.</p>
    </section>
  );
}
