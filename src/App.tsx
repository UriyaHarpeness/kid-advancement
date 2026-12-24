import { useEffect, useState } from 'react';
import type { GameState } from './domain/types';
import { createDefaultGameState } from './domain/defaults';
import { loadGameState } from './storage/storage';

export function App() {
  const [state, setState] = useState<GameState>(() => createDefaultGameState());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadGameState().then(({ state: loaded }) => {
      if (active) {
        setState(loaded);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="app-shell">
        <section className="card">
          <h1>אַרְנַב הַקְּרִיאָה</h1>
          <p>טוֹעֵן...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="card">
        <h1>אַרְנַב הַקְּרִיאָה</h1>
        <p>שָׁלוֹם! זֶה {state.pet.name}.</p>
        <p>מַטְבְּעוֹת: {state.wallet.balance}</p>
      </section>
    </main>
  );
}
