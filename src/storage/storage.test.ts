import { describe, expect, it, vi } from 'vitest';
import { openDB } from 'idb';
import { CHARACTERS } from '../characters';
import { createDefaultGameState, switchCharacter } from '../domain/defaults';
import { recordTransaction } from '../domain/wallet';
import {
  exportGameStateJson,
  loadActiveSession,
  loadGameState,
  parseImportedGameState,
  saveActiveSession,
  saveGameState,
} from './storage';
import type { ActiveSession } from '../domain/types';

describe('storage', () => {
  it('saves and loads game state in IndexedDB', async () => {
    const state = createDefaultGameState();
    state.pet.name = 'בֶּלָּה';
    state.wallet = recordTransaction(state.wallet, {
      id: 'tx_1',
      ts: '2026-12-24T10:00:00Z',
      amount: 25,
      reason: 'שאלה הושלמה',
    });

    const saveResult = await saveGameState(state);
    expect(saveResult.ok).toBe(true);

    const { state: loaded, storageWarning } = await loadGameState();
    expect(storageWarning).toBeNull();
    expect(loaded.pet.name).toBe('בֶּלָּה');
    expect(loaded.wallet.balance).toBe(25);
  });

  it('persists activeSession synchronously in localStorage', () => {
    const session: ActiveSession = {
      questionId: 'q_01',
      optionsOrder: ['opt_b', 'opt_a', 'opt_c'],
      wrongClicks: ['opt_b'],
      startedAt: 1000,
      activeElapsedMs: 3200,
      delayDurationMs: 5000,
      delayCompleted: false,
      decodedWords: [],
      clickSequence: [],
    };

    saveActiveSession(session);
    expect(loadActiveSession()).toEqual(session);

    saveActiveSession(null);
    expect(loadActiveSession()).toBeNull();
  });

  it('exports and imports game state JSON safely', () => {
    const state = createDefaultGameState();
    state.pet.name = 'קְפִיצִי';
    const json = exportGameStateJson(state);

    const { state: imported, error } = parseImportedGameState(json);
    expect(error).toBeNull();
    expect(imported?.pet.name).toBe('קְפִיצִי');

    const bad = parseImportedGameState('not json');
    expect(bad.state).toBeNull();
    expect(bad.error).toBeTruthy();
  });

  it('upgrades a version 1 save without losing anything, and keeps a copy of it', async () => {
    const { activeCharacter: _a, parkedCharacters: _p, ...current } = createDefaultGameState();
    const old = {
      ...current,
      schemaVersion: 1,
      pet: { ...current.pet, name: 'פִּיצִי', xp: 95 },
      inventory: { ...current.inventory, pantry: {} },
      progress: { shuffleBags: { easy: [], medium: [], hard: [] }, streak: 3 },
      attempts: [{ questionId: 'q_1', ts: 'a' }, { questionId: 'q_2', ts: 'b' }, { questionId: 'q_1', ts: 'c' }],
    };
    const db = await openDB('rabbit_reading_game_db_v1', 1);
    await db.put('state', old, 'game_state');

    const { state } = await loadGameState();
    expect(state).toMatchObject({ schemaVersion: 2, activeCharacter: 'rabbit', pet: { name: 'פִּיצִי', xp: 95 } });
    expect(state.progress.done).toEqual({ q_1: { times: 2, lastAt: 'c' }, q_2: { times: 1, lastAt: 'b' } });
    expect(state.progress.streak).toBe(3);
    expect(state.attempts).toHaveLength(3);
    // The starting carrots were eaten and do not come back.
    expect(state.inventory.pantry).toEqual({});
    expect(await db.get('state', 'game_state_v1')).toEqual(old);
    db.close();
    // An old backup file goes through the same upgrade.
    expect(parseImportedGameState(JSON.stringify(old)).state?.progress.done.q_1?.times).toBe(2);
  });

  it('keeps a copy of a save it could not read, before writing over it', async () => {
    const real = createDefaultGameState();
    real.pet.name = 'שָׁמוּר';
    await saveGameState(real);

    const broken = vi.spyOn(IDBObjectStore.prototype, 'get').mockImplementation(() => {
      throw new Error('read failed');
    });
    const { state, storageWarning } = await loadGameState();
    expect(storageWarning).not.toBeNull();
    broken.mockRestore();

    await saveGameState({ ...state, pet: { ...state.pet, name: 'חָדָשׁ' } });
    const db = await openDB('rabbit_reading_game_db_v1', 1);
    const copies = (await db.getAllKeys('state')).filter((k) => String(k).startsWith('game_state_unread_'));
    expect(copies).toHaveLength(1);
    expect((await db.get('state', copies[0]!)).pet.name).toBe('שָׁמוּר');
    db.close();
  });

  it('refuses a backup from a newer version, and keeps fields it does not know', () => {
    const state = createDefaultGameState();
    expect(parseImportedGameState(JSON.stringify({ ...state, schemaVersion: 99 })).error).toContain('חדשה יותר');
    expect(parseImportedGameState(JSON.stringify({ ...state, future: { a: 1 } })).state).toMatchObject({ future: { a: 1 } });
  });

  it('gives every companion its own growth, and shares what was read', () => {
    const cat = { ...CHARACTERS[0]!, id: 'cat', defaultName: 'מִיצִי' };
    const state = createDefaultGameState();
    state.pet.xp = 200;
    state.progress.done = { q_1: { times: 1, lastAt: 'a' } };
    const withCat = switchCharacter(state, cat);
    expect(withCat.pet).toMatchObject({ name: 'מִיצִי', xp: 0 });
    expect(withCat.progress.done).toEqual(state.progress.done);
    withCat.pet.xp = 50;
    const back = switchCharacter(withCat, CHARACTERS[0]!);
    expect(back.pet.xp).toBe(200);
    expect(switchCharacter(back, cat).pet.xp).toBe(50);
  });
});
