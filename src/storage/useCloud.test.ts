import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createDefaultGameState } from '../domain/defaults';
import type { GameState } from '../domain/types';
import { loadCloud } from './cloud';
import { useCloud } from './useCloud';

/** A tiny GitHub with one file. */
let remote: { sha: string; text: string } | null;
let isPrivate: boolean;
let writes: number;

const reply = (status: number, body: unknown) => ({ ok: status < 300, status, json: async () => body, text: async () => body }) as unknown as Response;
const named = (name: string): GameState => {
  const state = createDefaultGameState();
  state.pet.name = name;
  return state;
};

beforeEach(() => {
  // Node has no storage of its own here.
  const kept = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
  remote = null;
  isPrivate = true;
  writes = 0;
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    if (init.method === 'PUT') {
      const body = JSON.parse(String(init.body)) as { content: string; sha?: string };
      if ((body.sha ?? null) !== (remote?.sha ?? null)) return reply(409, {});
      writes += 1;
      const text = new TextDecoder().decode(Uint8Array.from(atob(body.content), (c) => c.charCodeAt(0)));
      remote = { sha: `v${writes}`, text };
      return reply(200, { content: { sha: remote.sha } });
    }
    if (url.includes('/git/blobs/')) return reply(200, remote!.text);
    if (url.includes('/contents/')) return remote ? reply(200, { sha: remote.sha }) : reply(404, {});
    return reply(200, { private: isPrivate });
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function device(name: string) {
  const stateRef = { current: named(name) };
  const adopt = vi.fn((s: GameState) => void (stateRef.current = s));
  const hook = renderHook(() => useCloud({ ready: true, stateRef, canAdopt: () => true, adopt }));
  return { stateRef, adopt, cloud: () => hook.result.current };
}

it('saves Hebrew to a private repository, and refuses a public one', async () => {
  const d = device('נִיצוֹץ');
  isPrivate = false;
  await act(async () => expect(await d.cloud().connect('me/save', 't')).toContain('ציבורי'));
  expect(loadCloud()).toBeNull();
  isPrivate = true;
  await act(async () => expect(await d.cloud().connect('me/save', 't')).toBeNull());
  expect(d.cloud().status).toBe('saved');
  expect((JSON.parse(remote!.text) as GameState).pet.name).toBe('נִיצוֹץ');
  expect(remote!.text).not.toContain('"token"');
});

it('takes what another device saved when nothing changed here', async () => {
  const d = device('א');
  await act(async () => void (await d.cloud().connect('me/save', 't')));
  remote = { sha: 'other', text: JSON.stringify(named('ב')) };
  await act(async () => d.cloud().sync());
  expect(d.stateRef.current.pet.name).toBe('ב');
  await act(async () => d.cloud().sync());
  expect(d.adopt).toHaveBeenCalledTimes(1);
  expect(writes).toBe(1);
});

it('never overwrites when both moved on, until a parent chooses', async () => {
  const d = device('א');
  await act(async () => void (await d.cloud().connect('me/save', 't')));
  remote = { sha: 'other', text: JSON.stringify(named('ב')) };
  act(() => d.cloud().changed());
  await act(async () => d.cloud().sync());
  expect(d.cloud()).toMatchObject({ status: 'conflict', other: { pet: { name: 'ב' } } });
  expect(d.adopt).not.toHaveBeenCalled();
  expect(remote.sha).toBe('other');
  await act(async () => d.cloud().keep('device'));
  expect((JSON.parse(remote!.text) as GameState).pet.name).toBe('א');
  expect(d.cloud().status).toBe('saved');
});
