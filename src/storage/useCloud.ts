import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { GameState } from '../domain/types';
import { checkCloud, CloudDenied, loadCloud, readCloud, saveCloud, writeCloud, type CloudConfig } from './cloud';
import { parseImportedGameState } from './storage';

/** Often enough to lose little, rare enough not to fill the history. */
const SAVE_EVERY_MS = 60_000;

export type CloudStatus = 'off' | 'working' | 'saved' | 'offline' | 'denied' | 'unreadable' | 'conflict';

export interface Cloud {
  status: CloudStatus;
  repo: string | null;
  syncedAt: string | null;
  /** The save in the cloud, when both it and this device moved on. */
  other: GameState | null;
  connect: (repo: string, token: string) => Promise<string | null>;
  disconnect: () => void;
  sync: () => Promise<void>;
  keep: (which: 'device' | 'cloud') => Promise<void>;
  /** Tells that the game changed. */
  changed: () => void;
}

interface CloudOptions {
  /** The save was loaded from the device. */
  ready: boolean;
  stateRef: RefObject<GameState>;
  /** False in the middle of reading, when the game must not be replaced. */
  canAdopt: () => boolean;
  adopt: (state: GameState) => void;
}

/**
 * Keeps one file in a private repository. Nothing is ever overwritten blindly:
 * when two devices both moved on, a parent chooses which one stays.
 */
export function useCloud({ ready, stateRef, canAdopt, adopt }: CloudOptions): Cloud {
  const [config, setConfig] = useState<CloudConfig | null>(loadCloud);
  const [status, setStatus] = useState<CloudStatus>(config ? 'working' : 'off');
  const [conflict, setConflict] = useState<{ state: GameState; sha: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const busy = useRef(false);
  const options = useRef({ canAdopt, adopt });
  options.current = { canAdopt, adopt };

  const store = useCallback((next: CloudConfig | null) => {
    saveCloud(next);
    setConfig(next);
  }, []);

  const later = useCallback((run: () => void) => {
    if (timer.current !== undefined) return;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      run();
    }, SAVE_EVERY_MS);
  }, []);

  const upload = useCallback(async (from: CloudConfig, sha: string | null) => {
    const sent = stateRef.current;
    const written = await writeCloud(from, sent, sha);
    // Disconnected or changed while it was on its way.
    if (loadCloud()?.repo !== from.repo) return;
    store({ ...from, sha: written, dirty: stateRef.current !== sent, syncedAt: new Date().toISOString() });
  }, [stateRef, store]);

  const sync = useCallback(async () => {
    const now = loadCloud();
    if (!now || busy.current) return;
    busy.current = true;
    try {
      const remote = await readCloud(now);
      // The child may have gone on playing while the answer was on its way.
      const fresh = loadCloud();
      if (!fresh || fresh.repo !== now.repo) return;
      if (remote && remote.sha !== fresh.sha) {
        const { state } = parseImportedGameState(remote.text);
        if (!state) return setStatus('unreadable');
        if (fresh.dirty) {
          setConflict({ state, sha: remote.sha });
          return setStatus('conflict');
        }
        if (!options.current.canAdopt()) return;
        options.current.adopt(state);
        store({ ...fresh, sha: remote.sha, syncedAt: new Date().toISOString() });
      } else if (fresh.dirty || !remote) {
        await upload(fresh, remote?.sha ?? null);
      }
      setConflict(null);
      setStatus('saved');
      if (loadCloud()?.dirty) later(() => void sync());
    } catch (error) {
      setStatus(error instanceof CloudDenied ? 'denied' : 'offline');
    } finally {
      busy.current = false;
    }
  }, [later, store, upload]);

  useEffect(() => {
    if (!ready) return;
    const run = () => void sync();
    run();
    window.addEventListener('online', run);
    // On leaving it saves, and on return it takes what another device saved.
    document.addEventListener('visibilitychange', run);
    return () => {
      window.removeEventListener('online', run);
      document.removeEventListener('visibilitychange', run);
      window.clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, [ready, sync]);

  const changed = useCallback(() => {
    const now = loadCloud();
    if (!now) return;
    if (!now.dirty) store({ ...now, dirty: true });
    later(() => void sync());
  }, [later, store, sync]);

  return useMemo(() => ({
    status,
    repo: config?.repo ?? null,
    syncedAt: config?.syncedAt ?? null,
    other: conflict?.state ?? null,
    changed,
    sync,
    connect: async (repo, token) => {
      try {
        await checkCloud({ repo, token });
      } catch (error) {
        return error instanceof CloudDenied ? error.message : 'אין חיבור ל־GitHub כרגע.';
      }
      setStatus('working');
      store({ repo, token, sha: null, dirty: true, syncedAt: null });
      await sync();
      return null;
    },
    disconnect: () => {
      store(null);
      setConflict(null);
      setStatus('off');
    },
    keep: async (which) => {
      const now = loadCloud();
      if (!now || !conflict) return;
      try {
        if (which === 'device') await upload(now, conflict.sha);
        else {
          options.current.adopt(conflict.state);
          store({ ...now, sha: conflict.sha, dirty: false, syncedAt: new Date().toISOString() });
        }
        setConflict(null);
        setStatus('saved');
      } catch (error) {
        setStatus(error instanceof CloudDenied ? 'denied' : 'offline');
      }
    },
  }), [changed, config, conflict, status, store, sync, upload]);
}
