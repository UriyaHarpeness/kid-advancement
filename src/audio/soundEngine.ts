export type SoundKind =
  | 'success' | 'wrong' | 'click' | 'eat' | 'sneeze' | 'levelUp' | 'giggle' | 'guitar' | 'drum' | 'bubble' | 'whoosh' | 'bounce';

/** Start (s), frequency, end frequency, length (s), volume. */
type Note = [at: number, from: number, to: number, length: number, volume: number];

const SOUNDS: Record<SoundKind, Note[]> = {
  success: [[0, 523, 523, 0.35, 0.1], [0.1, 659, 659, 0.35, 0.1], [0.2, 784, 784, 0.55, 0.1]],
  levelUp: [[0, 523, 523, 0.3, 0.1], [0.12, 659, 659, 0.3, 0.1], [0.24, 784, 784, 0.3, 0.1], [0.36, 1047, 1047, 0.8, 0.11], [0.36, 659, 659, 0.8, 0.06]],
  wrong: [[0, 330, 311, 0.2, 0.06], [0.14, 277, 262, 0.28, 0.06]],
  click: [[0, 620, 560, 0.09, 0.05]],
  eat: [[0, 260, 190, 0.09, 0.1], [0.17, 280, 200, 0.09, 0.1], [0.34, 250, 180, 0.09, 0.1]],
  sneeze: [[0, 420, 700, 0.18, 0.07], [0.22, 900, 260, 0.16, 0.09]],
  guitar: [[0, 196, 194, 0.5, 0.09], [0.07, 247, 245, 0.5, 0.08], [0.14, 294, 292, 0.5, 0.08], [0.21, 392, 390, 0.6, 0.08]],
  giggle: [[0, 700, 840, 0.09, 0.07], [0.11, 780, 940, 0.09, 0.07], [0.22, 860, 1040, 0.12, 0.07]],
  drum: [[0, 170, 60, 0.25, 0.25], [0.2, 170, 60, 0.2, 0.2], [0.32, 240, 90, 0.25, 0.22]],
  bubble: [[0, 400, 900, 0.1, 0.06], [0.13, 500, 1100, 0.1, 0.06], [0.28, 450, 1000, 0.1, 0.05]],
  whoosh: [[0, 140, 720, 0.9, 0.08]],
  bounce: [[0, 220, 420, 0.14, 0.12], [0.35, 220, 380, 0.12, 0.09], [0.6, 220, 340, 0.1, 0.06]],
};

let audioCtx: AudioContext | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  audioCtx ??= new Ctx();
  // An iPhone uses its own 'interrupted' state after a call or a visit to another app.
  if (audioCtx.state !== 'running') void audioCtx.resume().catch(() => undefined);
  return audioCtx;
}

export function playSound(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = ensureContext();
  if (!ctx) return;
  for (const [at, from, to, length, volume] of SOUNDS[kind]) {
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    // A short fade-in avoids the harsh click at the start of each note.
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }
}
