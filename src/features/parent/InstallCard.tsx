import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<unknown>;
}

let savedPrompt: InstallPromptEvent | null = null;
// Fires once, long before the parent area is opened.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    savedPrompt = e as InstallPromptEvent;
  });
}

/** Hidden once the game runs from the home screen. */
export function InstallCard() {
  const [prompt, setPrompt] = useState(savedPrompt);
  const [installed, setInstalled] = useState(() => window.matchMedia?.('(display-mode: standalone)').matches ?? false);

  useEffect(() => {
    const done = () => setInstalled(true);
    window.addEventListener('appinstalled', done);
    return () => window.removeEventListener('appinstalled', done);
  }, []);

  if (installed) return null;
  return (
    <section className="panel">
      <h3>התקנה על המסך</h3>
      {prompt ? (
        <button
          type="button"
          className="soft-btn"
          onClick={() => {
            void prompt.prompt();
            savedPrompt = null;
            setPrompt(null);
          }}
        >
          להתקין כאפליקציה
        </button>
      ) : (
        <p>באייפון: כפתור השיתוף ב־Safari, ואז "הוספה למסך הבית". באנדרואיד: תפריט Chrome, ואז "הוספה למסך הבית".</p>
      )}
      <p className="muted-text">ההתקדמות נשמרת בכל מכשיר בנפרד. להעברה בין מכשירים משתמשים בלשונית גיבוי.</p>
    </section>
  );
}
