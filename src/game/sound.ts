/** Tiny generated sounds (no audio files to download). */
import { load } from './store';

let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.15) {
  if (!load().settings.sound) return;
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    const t0 = ctx.currentTime + start;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  } catch { /* no audio */ }
}

export const sfx = {
  pop: () => tone(660, 0, 0.08, 'triangle'),
  unpop: () => tone(330, 0, 0.08, 'triangle'),
  bundle: () => { tone(523, 0, 0.1); tone(784, 0.08, 0.15); },
  tap: () => tone(880, 0, 0.05, 'square', 0.05),
  correct: () => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.25); },
  hmm: () => { tone(392, 0, 0.15, 'triangle'); tone(349, 0.15, 0.2, 'triangle'); },
  grow: () => { [523, 587, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.15, 'triangle')); },
};
