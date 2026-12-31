import type { GameState } from '../domain/types';

const CLOUD_KEY = 'rabbit_reading_game_cloud_v1';
const FILE = 'rabbit-save.json';

/** Kept only on this device, never inside the save or a backup. */
export interface CloudConfig {
  /** `owner/name` of a private GitHub repository. */
  repo: string;
  token: string;
  /** Version of the file that this device last wrote or took. */
  sha: string | null;
  /** This device has changes that are not in the cloud yet. */
  dirty: boolean;
  syncedAt: string | null;
}

/** GitHub refused: a wrong token or name, or a repository that is not private. */
export class CloudDenied extends Error {}

export function loadCloud(): CloudConfig | null {
  try {
    return JSON.parse(window.localStorage.getItem(CLOUD_KEY) ?? 'null') as CloudConfig | null;
  } catch {
    return null;
  }
}

export function saveCloud(config: CloudConfig | null): void {
  try {
    if (config) window.localStorage.setItem(CLOUD_KEY, JSON.stringify(config));
    else window.localStorage.removeItem(CLOUD_KEY);
  } catch {
    // Without localStorage there is no sync, and the game itself goes on.
  }
}

type Access = Pick<CloudConfig, 'repo' | 'token'>;

async function call({ repo, token }: Access, path: string, init: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<Response> {
  const res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
    ...init,
    cache: 'no-store',
    headers: { Accept: accept, Authorization: `Bearer ${token}` },
  });
  if (res.status === 401 || res.status === 403) throw new CloudDenied('אין הרשאה');
  return res;
}

export async function checkCloud(access: Access): Promise<void> {
  const res = await call(access, '');
  if (!res.ok) throw new CloudDenied('המאגר לא נמצא, או שלמפתח אין גישה אליו.');
  if (((await res.json()) as { private?: boolean }).private !== true) {
    throw new CloudDenied('המאגר הזה ציבורי. צריך מאגר פרטי, כדי שההתקדמות לא תהיה גלויה לכולם.');
  }
}

/** Null when nothing was saved there yet. */
export async function readCloud(access: Access): Promise<{ sha: string; text: string } | null> {
  const res = await call(access, `/contents/${FILE}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const { sha } = (await res.json()) as { sha: string };
  // The usual answer leaves out the content of a file over 1MB, so it is asked for by its version.
  const file = await call(access, `/git/blobs/${sha}`, {}, 'application/vnd.github.raw+json');
  if (!file.ok) throw new Error(`GitHub ${file.status}`);
  return { sha, text: await file.text() };
}

function toBase64(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Writes over version `sha` only. GitHub refuses when another device wrote in between. */
export async function writeCloud(access: Access, state: GameState, sha: string | null): Promise<string> {
  const res = await call(access, `/contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({ message: 'שמירת התקדמות', content: toBase64(JSON.stringify(state)), ...(sha && { sha }) }),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return ((await res.json()) as { content: { sha: string } }).content.sha;
}
