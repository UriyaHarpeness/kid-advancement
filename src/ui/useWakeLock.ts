import { useEffect } from 'react';

interface WakeLockSentinel {
  release: () => Promise<void>;
}

/** Keeps the screen from dimming while the child is reading, where the browser allows it. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinel> } }).wakeLock;
    if (!wakeLock) return;

    let cancelled = false;
    let sentinel: WakeLockSentinel | null = null;

    async function acquire() {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        sentinel = await wakeLock!.request('screen');
        if (cancelled) {
          void sentinel.release().catch(() => undefined);
          sentinel = null;
        }
      } catch {
        // Low battery, unsupported context, or user settings: fail quietly.
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinel) void acquire();
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (sentinel) void sentinel.release().catch(() => undefined);
    };
  }, [active]);
}
