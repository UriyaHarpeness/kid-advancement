import { useEffect } from 'react';

/** Keeps the screen from dimming while the child is reading, where the browser allows it. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let ended = false;
    let lock: WakeLockSentinel | null = null;

    async function acquire() {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (ended) await next.release();
        else lock = next;
      } catch {
        // A low battery or the user's settings may refuse. Reading goes on without it.
      }
    }

    void acquire();
    // The browser drops the lock whenever the game is hidden, so it is asked for again on return.
    document.addEventListener('visibilitychange', acquire);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', acquire);
      lock?.release().catch(() => undefined);
    };
  }, [active]);
}
