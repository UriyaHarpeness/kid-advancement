import { useMemo, useState } from 'react';

interface ParentGateProps {
  onUnlock: () => void;
  onCancel: () => void;
}

export function ParentGate({ onUnlock, onCancel }: ParentGateProps) {
  const challenge = useMemo(() => {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 6 + Math.floor(Math.random() * 4);
    return { a, b, answer: a * b };
  }, []);

  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (Number(value.trim()) === challenge.answer) {
      onUnlock();
    } else {
      setError(true);
    }
  }

  return (
    <section className="card parent-area">
      <h2>אזור הורים</h2>
      <p>לכניסה להגדרות וליומן המעקב, פתרו את התרגיל:</p>
      <form onSubmit={handleSubmit} className="gate-form">
        <label htmlFor="gate-input" className="gate-problem">
          {challenge.a} × {challenge.b} = ?
        </label>
        <input
          id="gate-input"
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          className="text-input"
          autoFocus
        />
        {error && <p className="error-text">תשובה לא נכונה, נסו שוב.</p>}
        <div className="btn-row">
          <button type="submit" className="btn-primary">
            כניסה
          </button>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            ביטול
          </button>
        </div>
      </form>
    </section>
  );
}
