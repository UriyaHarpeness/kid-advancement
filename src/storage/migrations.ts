import { CURRENT_SCHEMA_VERSION } from '../domain/defaults';
import type { DoneRecord } from '../domain/types';

/** Old shapes are not described by today's types. */
type Save = Record<string, any>;

/**
 * One step per version: `MIGRATIONS[n]` turns a version n save into n + 1.
 * Released steps never change. A new field with a default needs no step at all,
 * because `mergeWithDefaults` fills it in.
 */
const MIGRATIONS: Record<number, (save: Save) => Save> = {
  // What the child has done moves out of the answer log, into its own record.
  1: (save) => {
    const done: Record<string, DoneRecord> = {};
    for (const a of Array.isArray(save.attempts) ? save.attempts : []) {
      done[a.questionId] = { times: (done[a.questionId]?.times ?? 0) + 1, lastAt: a.ts };
    }
    const { shuffleBags: _unused, ...progress } = save.progress ?? {};
    return { ...save, progress: { ...progress, done }, activeCharacter: 'rabbit', parkedCharacters: {} };
  },
};

export function schemaVersionOf(save: unknown): number {
  const version = (save as Save | null)?.schemaVersion;
  return typeof version === 'number' ? version : 1;
}

export function migrate(save: unknown): unknown {
  if (!save || typeof save !== 'object') return save;
  let current = save as Save;
  for (let v = schemaVersionOf(save); v < CURRENT_SCHEMA_VERSION; v++) {
    current = { ...MIGRATIONS[v]!(current), schemaVersion: v + 1 };
  }
  return current;
}
