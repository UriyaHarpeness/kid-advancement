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
    <div className="parent gate">
      <h1>אזור הורים</h1>
      <form onSubmit={handleSubmit}>
        <label htmlFor="gate-input" className="gate-sum">
          {challenge.a} × {challenge.b}
        </label>
        <input
          id="gate-input"
          className="name-input"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(false);
          }}
          autoFocus
        />
        {error && <p className="error-text" role="alert">לא מדויק, נסו שוב</p>}
        <button type="submit" className="big-btn">כניסה</button>
        <button type="button" className="soft-btn" onClick={onCancel}>חזרה למשחק</button>
      </form>
    </div>
  );
}
