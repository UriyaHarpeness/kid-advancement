import { openDB, type IDBPDatabase } from 'idb';
import type { ActiveSession, GameState } from '../domain/types';
import { createDefaultGameState, CURRENT_SCHEMA_VERSION, mergeWithDefaults } from '../domain/defaults';
import { computeBalance } from '../domain/wallet';
import { migrate, schemaVersionOf } from './migrations';

const DB_NAME = 'rabbit_reading_game_db_v1';
const STORE_NAME = 'state';
const STATE_KEY = 'game_state';
const ACTIVE_SESSION_KEY = 'rabbit_reading_game_active_session_v1';
const ACTIVE_ADVENTURE_KEY = 'rabbit_reading_game_active_adventure_v1';

export interface ActiveAdventure {
  adventureId: string;
  pageId: string;
}

let memoryStateFallback: GameState | null = null;
let memorySessionFallback: ActiveSession | null = null;
let memoryAdventureFallback: ActiveAdventure | null = null;

/** The save on the device could not be read, so it must not be overwritten without a copy. */
let unreadSave = false;

let connection: Promise<IDBPDatabase> | null = null;

/** One connection for the whole game, so saves reach the disk in order. A lost one is opened again. */
function getDb(): Promise<IDBPDatabase> {
  connection ??= openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
    terminated: forgetDb,
  });
  return connection;
}

function forgetDb() {
  connection = null;
}

/** Browsers sometimes fail the first read after waking up, so it tries twice. */
async function readStored(): Promise<unknown> {
  try {
    return await (await getDb()).get(STORE_NAME, STATE_KEY);
  } catch {
    forgetDb();
    return (await getDb()).get(STORE_NAME, STATE_KEY);
  }
}

export async function loadGameState(): Promise<{
  state: GameState;
  storageWarning: string | null;
}> {
  try {
    const stored = await readStored();
    const db = await getDb();
    unreadSave = false;
    if (!stored) {
      return { state: createDefaultGameState(), storageWarning: null };
    }
    const version = schemaVersionOf(stored);
    if (version < CURRENT_SCHEMA_VERSION) {
      // The save as it was, in case an upgrade ever goes wrong.
      await db.put(STORE_NAME, stored, `${STATE_KEY}_v${version}`);
    }
    const merged = mergeWithDefaults(migrate(stored));
    merged.wallet.balance = computeBalance(merged.wallet.ledger);
    return { state: merged, storageWarning: null };
  } catch {
    forgetDb();
    unreadSave = true;
    return {
      state: memoryStateFallback ?? createDefaultGameState(),
      storageWarning: 'לא ניתן לגשת לאחסון המקומי; הנתונים נשמרים בזיכרון זמני בלבד.',
    };
  }
}

export async function saveGameState(state: GameState): Promise<{
  ok: boolean;
  storageWarning: string | null;
}> {
  const normalized: GameState = {
    ...state,
    wallet: {
      ...state.wallet,
      balance: computeBalance(state.wallet.ledger),
    },
  };
  memoryStateFallback = normalized;

  try {
    const db = await getDb();
    if (unreadSave) {
      const old = await db.get(STORE_NAME, STATE_KEY);
      if (old) await db.put(STORE_NAME, old, `${STATE_KEY}_unread_${Date.now()}`);
      unreadSave = false;
    }
    await db.put(STORE_NAME, normalized, STATE_KEY);
    return { ok: true, storageWarning: null };
  } catch {
    forgetDb();
    return {
      ok: false,
      storageWarning: 'שמירה לאחסון המקומי נכשלה; מומלץ לייצא גיבוי.',
    };
  }
}

export function loadActiveSession(): ActiveSession | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return memorySessionFallback;
    return JSON.parse(raw) as ActiveSession;
  } catch {
    return memorySessionFallback;
  }
}

export function saveActiveSession(session: ActiveSession | null): void {
  memorySessionFallback = session;
  try {
    if (session === null) {
      window.localStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Fallback already stored in memorySessionFallback
  }
}

export function loadActiveAdventure(): ActiveAdventure | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_ADVENTURE_KEY);
    if (!raw) return memoryAdventureFallback;
    return JSON.parse(raw) as ActiveAdventure;
  } catch {
    return memoryAdventureFallback;
  }
}

export function saveActiveAdventure(adventure: ActiveAdventure | null): void {
  memoryAdventureFallback = adventure;
  try {
    if (adventure === null) {
      window.localStorage.removeItem(ACTIVE_ADVENTURE_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_ADVENTURE_KEY, JSON.stringify(adventure));
    }
  } catch {
    // Fallback already stored in memoryAdventureFallback
  }
}

export function exportGameStateJson(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function parseImportedGameState(jsonText: string): {
  state: GameState | null;
  error: string | null;
} {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !('pet' in parsed)) {
      return { state: null, error: 'קובץ הגיבוי אינו תקין.' };
    }
    if (schemaVersionOf(parsed) > CURRENT_SCHEMA_VERSION) {
      return { state: null, error: 'הגיבוי נוצר בגרסה חדשה יותר. יש לעדכן את המשחק ולנסות שוב.' };
    }
    const merged = mergeWithDefaults(migrate(parsed));
    merged.wallet.balance = computeBalance(merged.wallet.ledger);
    return { state: merged, error: null };
  } catch {
    return { state: null, error: 'לא ניתן לקרוא את קוד הגיבוי (JSON לא תקין).' };
  }
}
