import { describe, expect, it } from 'vitest';
import { createDefaultGameState } from '../domain/defaults';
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
});
