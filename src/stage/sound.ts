/**
 * The sound of a scene, made in code (Web Audio, no files but the voice of the dog): beds of sound that swell and fade (rain, wind, sea, fire,
 * morning birds) and single sounds (drops on wood, tin or water, a creaking door, steps, the dog, the howl of a tower).
 * Everything is quiet and follows the player's sound switch.
 */
import { audio } from '../island/sfx';

export type Bed = 'rain' | 'wind' | 'sea' | 'fire' | 'birds';
interface Voice { gain: GainNode; stop: () => void }
let NOISE: AudioBuffer | null = null;
function noiseLoop(a: AudioContext): AudioBufferSourceNode {
  if (!NOISE || NOISE.sampleRate !== a.sampleRate) { const n = a.sampleRate * 3; NOISE = a.createBuffer(1, n, a.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(); s.buffer = NOISE; s.loop = true; s.start(0, Math.random() * 2); return s;
}
const FILTER: Record<Exclude<Bed, 'birds'>, [BiquadFilterType, number, number, number, number, number]> = {   // type, frequency, Q, loudness, how fast and how far it swells
  rain: ['bandpass', 3200, 0.4, 0.05, 0.11, 0.2], wind: ['bandpass', 420, 2.2, 0.16, 0.17, 0.75], sea: ['lowpass', 520, 0.5, 0.16, 0.13, 0.7], fire: ['bandpass', 900, 0.7, 0.03, 0.9, 0.5],
};

export class Ambience {
  private beds = new Map<Bed, Voice>(); private want: Partial<Record<Bed, number>> = {}; private timers = new Set<number>(); private dead = false;
  /** How loud each bed is now (0..1); beds that are not named fade out. */
  set(want: Partial<Record<Bed, number>>) {
    this.want = want; const a = audio(); if (!a || this.dead) return;
    for (const k of Object.keys(want) as Bed[]) if (!this.beds.has(k) && want[k]) this.beds.set(k, this.start(a, k));
    for (const [k, v] of this.beds) { const to = want[k] ?? 0; v.gain.gain.cancelScheduledValues(a.currentTime); v.gain.gain.setTargetAtTime(to, a.currentTime, 0.8); if (!to) { this.beds.delete(k); this.later(3500, v.stop); } }
  }
  /** After the player switched the sound on. */
  again() { this.set(this.want); }
  /** After the player switched the sound off: what was playing stops, and `again` brings it back. */
  hush() { this.stopAll(0.15, 700); }
  private stopAll(fade: number, ms: number) { const a = audio(true); for (const v of this.beds.values()) { if (a) { v.gain.gain.cancelScheduledValues(a.currentTime); v.gain.gain.setTargetAtTime(0, a.currentTime, fade); } setTimeout(v.stop, ms); } this.beds.clear(); }
  private later(ms: number, f: () => void) { const id = window.setTimeout(() => { this.timers.delete(id); f(); }, ms); this.timers.add(id); }
  private start(a: AudioContext, k: Bed): Voice {
    const gain = a.createGain(); gain.gain.value = 0; gain.connect(a.destination);
    if (k === 'birds') { let on = true; const sing = () => { if (!on || this.dead) return; const n = 2 + Math.floor(Math.random() * 4), f = 2300 + Math.random() * 1700; for (let i = 0; i < n; i++) chirp(a, gain, i * 0.14, f * (1 + 0.12 * Math.sin(i * 2)), 0.018); this.later(1200 + Math.random() * 2600, sing); }; sing(); return { gain, stop: () => { on = false; gain.disconnect(); } }; }
    const [type, freq, q, loud, rate, depth] = FILTER[k], src = noiseLoop(a), f = a.createBiquadFilter(), g = a.createGain(), lfo = a.createOscillator(), dep = a.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = loud; lfo.frequency.value = rate; dep.gain.value = loud * depth * 0.9; lfo.connect(dep).connect(g.gain); lfo.start(); src.connect(f).connect(g).connect(gain);
    if (k === 'wind') { const l2 = a.createOscillator(), d2 = a.createGain(); l2.frequency.value = 0.09; d2.gain.value = 190; l2.connect(d2).connect(f.frequency); l2.start(); }
    if (k === 'fire') { const crack = () => { if (this.dead || !this.beds.has('fire')) return; burst(0, 0.025, 1500 + Math.random() * 2500, 0.05); this.later(180 + Math.random() * 1100, crack); }; this.later(600, crack); }
    return { gain, stop: () => { src.stop(); lfo.stop(); gain.disconnect(); } };
  }
  destroy() { this.dead = true; for (const t of this.timers) clearTimeout(t); this.stopAll(0.2, 900); }
}

function chirp(a: AudioContext, to: AudioNode, at: number, f: number, vol: number) {
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.11);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(g).connect(to); o.start(t); o.stop(t + 0.14);
}
/** A sound that bends through some pitches: [seconds, hertz]. */
function bend(points: [number, number][], type: OscillatorType, vol: number, cut = 6000, attack = 0.02) {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(), end = points[points.length - 1][0];
  o.type = type; f.type = 'lowpass'; f.frequency.value = cut; o.frequency.setValueAtTime(points[0][1], t); for (const [s, hz] of points.slice(1)) o.frequency.exponentialRampToValueAtTime(hz, t + s);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, end * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
  o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + end + 0.05);
}
function burst(start: number, dur: number, freq: number, vol: number, q = 0.8) {
  const a = audio(); if (!a) return; const t = a.currentTime + start, s = noiseLoop(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(a.destination); s.stop(t + dur + 0.05);
}

/** Real dogs (public/sound). The files are fetched at the first sound of the dog, which is still the one made in code, like every sound for a player without the files. */
const DOG = { bark: 4, whine: 2, growl: 2 }, clips: Record<keyof typeof DOG, AudioBuffer[]> = { bark: [], whine: [], growl: [] }; let asked = false;
function recorded(kind: keyof typeof DOG, vol: number): boolean {
  const a = audio(); if (!a) return false;
  if (!asked) { asked = true; for (const k of Object.keys(DOG) as (keyof typeof DOG)[]) for (let n = 1; n <= DOG[k]; n++) void fetch(`${import.meta.env.BASE_URL}sound/${k}-${n}.mp3`).then((r) => { if (!r.ok) throw new Error(`${k} ${n}`); return r.arrayBuffer(); }).then((b) => a.decodeAudioData(b)).then((c) => { clips[k].push(c); }).catch(() => { /* the others and the sound made in code are enough */ }); }
  const list = clips[kind]; if (!list.length) return false;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = list[Math.floor(Math.random() * list.length)]; s.playbackRate.value = 0.96 + Math.random() * 0.1; g.gain.value = vol; s.connect(g).connect(a.destination); s.start(); return true;
}

export const hear = {
  /** A drop: a dull tock on wood, a clear ping on tin, a plop in water (0 = empty, 1 = full: the note climbs). */
  drop: (on: 'wood' | 'tin' | 'water', size = 0.5, full = 0, vol = 1) => { if (on === 'wood') { bend([[0, 210], [0.05, 150]], 'sine', 0.05 * vol); burst(0, 0.03, 900, 0.025 * vol); } else if (on === 'tin') bend([[0, 1900 - size * 1000], [0.16, 1780 - size * 940]], 'triangle', 0.045 * vol, 5000, 0.004); else bend([[0, 420 + full * 380 - size * 120], [0.03, 360 + full * 340 - size * 100], [0.09, 860 + full * 420 - size * 200]], 'sine', 0.05 * vol, 4000, 0.006); },
  step: (on: 'wood' | 'sand' = 'wood') => { if (on === 'wood') { bend([[0, 118 + Math.random() * 20], [0.07, 70]], 'sine', 0.07); burst(0, 0.04, 500, 0.02); } else burst(0, 0.09, 1500, 0.02); },
  /** An old door or a window in the wind. */
  creak: (vol = 1) => { const a = audio(); if (!a) return; const pts: [number, number][] = [[0, 190]]; for (let i = 1; i < 14; i++) pts.push([i * 0.07, 190 + Math.sin(i * 1.3) * 46 + i * 9]); bend(pts, 'sawtooth', 0.022 * vol, 1500, 0.05); burst(0, 0.8, 1100, 0.008 * vol, 6); },
  thud: () => { bend([[0, 95], [0.2, 45]], 'sine', 0.2); burst(0, 0.09, 280, 0.07); },
  drag: () => burst(0, 0.5, 420, 0.03, 1.2),
  match: () => { burst(0, 0.12, 4200, 0.05); burst(0.1, 0.5, 1800, 0.04); },
  hiss: () => burst(0, 0.9, 3800, 0.03),
  bark: (n = 1) => { for (let i = 0; i < n; i++) setTimeout(() => { if (recorded('bark', 0.32)) return; bend([[0, 430], [0.05, 640], [0.15, 300]], 'sawtooth', 0.09, 1700, 0.008); burst(0, 0.09, 900, 0.04); }, i * 260); },
  whine: () => { if (!recorded('whine', 0.2)) bend([[0, 760], [0.22, 1020], [0.55, 690]], 'sine', 0.035, 2400, 0.06); },
  scratch: () => { for (let i = 0; i < 4; i++) burst(i * 0.13, 0.09, 1900, 0.05, 1.4); },
  /** The far tower in the wind: a long, low howl that bends with the gusts. */
  howl: (vol = 1) => { for (const [k, v] of [[1, 0.11], [1.505, 0.045], [2.01, 0.025]]) bend([[0, 118 * k], [0.9, 164 * k], [1.7, 196 * k], [2.5, 176 * k], [3.4, 186 * k], [4.6, 104 * k]], 'sine', v * vol, 900, 0.7); burst(0.2, 3.8, 210, 0.07 * vol, 5); },
  /** Something very big breathes, far behind stone. */
  breath: (inwards = true) => burst(0, 1.4, inwards ? 330 : 210, 0.09, 1.2),
  growl: () => { if (recorded('growl', 0.32)) return; bend([[0, 82], [0.3, 96], [1.1, 78]], 'sawtooth', 0.07, 420, 0.1); burst(0, 1, 240, 0.04, 2); },
  /** Breath over a bottle: 1 = big and empty (deep), 2 = little air (high). */
  bottle: (tone = 1) => { const f = 104 * tone; bend([[0, f * 0.97], [0.25, f], [1.5, f * 1.01], [1.9, f * 0.98]], 'sine', 0.13, 900, 0.18); bend([[0, f * 2], [1.7, f * 2]], 'sine', 0.018, 1200, 0.3); burst(0, 1.7, 700 * tone, 0.02, 0.9); },
  zap: () => { for (let i = 0; i < 6; i++) burst(i * 0.045, 0.04, 2600 + Math.random() * 3000, 0.09); bend([[0, 120], [0.3, 60]], 'sawtooth', 0.07, 900, 0.005); },
  click: () => { burst(0, 0.03, 2300, 0.13); bend([[0, 320], [0.05, 160]], 'square', 0.03, 1500, 0.003); },
  /** A big lamp wakes up. */
  hum: () => { bend([[0, 60], [1.6, 98], [3.6, 98]], 'sawtooth', 0.03, 380, 0.7); bend([[0, 262], [2.2, 523]], 'sine', 0.03, 2600, 0.8); },
  thunder: () => { burst(0, 2.4, 90, 0.16, 0.5); burst(0.3, 1.8, 60, 0.12, 0.5); },
  splash: () => { burst(0, 0.3, 1300, 0.06); burst(0.08, 0.35, 700, 0.04); },
  pour: () => { for (let i = 0; i < 5; i++) burst(i * 0.1, 0.16, 800 + i * 130, 0.035); },
  bubble: () => bend([[0, 260 + Math.random() * 200], [0.06, 560 + Math.random() * 200]], 'sine', 0.03, 3000, 0.008),
  paper: () => { burst(0, 0.14, 5200, 0.022); burst(0.16, 0.2, 4300, 0.018); },
  /** A child who cries, and the same child when it laughs. */
  sob: () => { for (const at of [0, 0.42, 0.8]) setTimeout(() => { bend([[0, 520], [0.1, 640], [0.3, 430]], 'triangle', 0.035, 1800, 0.05); burst(0, 0.12, 2400, 0.012); }, at * 1000); },
  laugh: () => { for (let i = 0; i < 5; i++) setTimeout(() => bend([[0, 560 + i * 30], [0.05, 820 + i * 25], [0.12, 600]], 'triangle', 0.045, 2600, 0.008), i * 125); },
  /** One star that passes: soft notes that always sound well together. */
  star: (n: number, vol = 1) => { const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][((n % 8) + 8) % 8] / 12); bend([[0, f], [0.9, f]], 'sine', 0.03 * vol, 6000, 0.012); bend([[0, f * 2.01], [0.5, f * 2.01]], 'sine', 0.01 * vol, 8000, 0.008); },
  bleat: (small = false, vol = 1) => { const f = small ? 640 : 400, pts: [number, number][] = []; for (let i = 0; i < 14; i++) pts.push([i * 0.045, f * (1 + (i % 2 ? 0.07 : -0.05) - i * 0.008)]); bend(pts, 'sawtooth', 0.05 * vol, small ? 2200 : 1500, 0.03); },
  cluck: (n = 3, vol = 1) => { for (let i = 0; i < n; i++) setTimeout(() => bend([[0, 520 + Math.random() * 90], [0.03, 760], [0.08, 420]], 'square', 0.016 * vol, 1500, 0.006), i * (130 + Math.random() * 70)); },
  munch: () => { for (let i = 0; i < 3; i++) burst(i * 0.19, 0.07, 1500 + (i % 2) * 500, 0.035, 1.5); },
  /** One stroke of a saw, forth (deep) or back (light). */
  saw: (forth: boolean) => burst(0, forth ? 0.3 : 0.22, forth ? 1500 : 2300, forth ? 0.05 : 0.026, 1.6),
  /** The horn of a ship. */
  horn: () => { for (const k of [1, 1.26]) bend([[0, 148 * k], [0.12, 156 * k], [1.3, 152 * k]], 'sawtooth', 0.05, 620, 0.08); },
  /** Wood that gives way. */
  crack: () => { burst(0, 0.05, 2600, 0.12); burst(0.06, 0.12, 900, 0.1); bend([[0, 210], [0.25, 60]], 'triangle', 0.12); },
  milk: () => burst(0, 0.2, 2600, 0.035, 1.1),
  rope: () => burst(0, 0.25, 700, 0.03, 3),
  lock: () => { bend([[0, 900], [0.04, 700]], 'square', 0.02, 2500, 0.004); burst(0, 0.08, 2600, 0.05); setTimeout(() => { bend([[0, 800], [0.04, 640]], 'square', 0.02, 2500, 0.004); burst(0, 0.08, 2400, 0.05); }, 170); },
};
