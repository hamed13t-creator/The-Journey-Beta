/**
 * The sound of a scene: beds that swell and fade (rain, wind, sea, a storm, fire, morning birds, a harbour) and single sounds (drops on wood,
 * tin or water, a creaking door, steps, the dog, the howl of a tower). Some are recordings (public/sound), the others are made in code.
 * Everything is quiet and follows the player's sound switch.
 */
import { audio, bus } from '../island/sfx';

export type Bed = 'rain' | 'wind' | 'sea' | 'fire' | 'birds' | 'harbour' | 'storm';
export type Ground = 'wood' | 'sand' | 'grass' | 'stone';
interface Voice { gain: GainNode; stop: () => void }
const some = (from: number, to: number) => from + Math.random() * (to - from);
let NOISE: AudioBuffer | null = null;
function noiseLoop(a: AudioContext): AudioBufferSourceNode {
  if (!NOISE || NOISE.sampleRate !== a.sampleRate) { const n = a.sampleRate * 11; NOISE = a.createBuffer(1, n, a.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(); s.buffer = NOISE; s.loop = true; s.start(0, Math.random() * 10); return s;
}
/** The sea is made here. `next` tells how the coming seconds go: [seconds, loudness, hertz]; never twice the same. */
const AIR: Record<'sea', { q: number; loud: number; next: (up: boolean) => [number, number, number] }> = {
  sea: { q: 0.4, loud: 0.17, next: (up) => (up ? [some(1.6, 2.8), some(0.65, 1), some(520, 760)] : [some(3, 6.5), some(0.18, 0.34), some(260, 360)]) },   // a wave comes quickly and goes slowly
};
/** Recordings are never played round and round: pieces of them, each from another place and a little slower or faster, melt into each other. `gap` = up to so many seconds of quiet between two pieces. */
const GAP: Record<Exclude<Bed, 'sea'>, number> = { rain: 0, wind: 0, fire: 0, storm: 0, birds: 9, harbour: 5 }, MELT = 2.8;
const files = new Map<string, Promise<AudioBuffer>>();
/** A recording, fetched once. */
function recording(a: AudioContext, name: string): Promise<AudioBuffer> {
  let f = files.get(name); if (!f) { f = fetch(`${import.meta.env.BASE_URL}sound/${name}.mp3`).then((r) => { if (!r.ok) throw new Error(`sound ${name}`); return r.arrayBuffer(); }).then((b) => a.decodeAudioData(b)); f.catch(() => files.delete(name)); files.set(name, f); } return f;
}

export class Ambience {
  private beds = new Map<Bed, Voice>(); private want: Partial<Record<Bed, number>> = {}; private timers = new Set<number>(); private dead = false;
  /** How loud each bed is now (0..1); beds that are not named fade out. `soft` = how many seconds the change takes, about. */
  set(want: Partial<Record<Bed, number>>, soft = 3) {
    this.want = want; const a = audio(); if (!a || this.dead) return;
    for (const k of Object.keys(want) as Bed[]) if (!this.beds.has(k) && want[k]) this.beds.set(k, this.start(a, k));
    for (const [k, v] of this.beds) { const to = want[k] ?? 0; v.gain.gain.cancelScheduledValues(a.currentTime); v.gain.gain.setTargetAtTime(to, a.currentTime, soft / 3); if (!to) { this.beds.delete(k); this.later(soft * 1000 + 500, v.stop); } }
  }
  /** After the player switched the sound on. */
  again() { this.set(this.want); }
  /** After the player switched the sound off: what was playing stops, and `again` brings it back. */
  hush() { this.stopAll(0.15, 700); }
  private stopAll(fade: number, ms: number) { const a = audio(true); for (const v of this.beds.values()) { if (a) { v.gain.gain.cancelScheduledValues(a.currentTime); v.gain.gain.setTargetAtTime(0, a.currentTime, fade); } setTimeout(v.stop, ms); } this.beds.clear(); }
  private later(ms: number, f: () => void) { const id = window.setTimeout(() => { this.timers.delete(id); f(); }, ms); this.timers.add(id); }
  private start(a: AudioContext, k: Bed): Voice {
    const gain = a.createGain(); gain.gain.value = 0; gain.connect(bus(a, 'bed')); let next = 0, up = false, tick: () => void, end = () => {};
    if (k !== 'sea') {
      let b: AudioBuffer | null = null; const on = new Set<AudioBufferSourceNode>(); void recording(a, k).then((x) => { b = x; }).catch(() => { /* offline: the scene is a little quieter */ });
      tick = () => {
        if (!b || a.currentTime < next - 1) return; const t = Math.max(a.currentTime + 0.05, next), rate = some(0.95, 1.04), long = Math.min(some(8, 13), b.duration - 0.6), s = a.createBufferSource(), g = a.createGain(), body = long / rate;
        s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + MELT); g.gain.setValueAtTime(1, t + body - MELT); g.gain.linearRampToValueAtTime(0.0001, t + body);
        s.connect(g).connect(gain); s.start(t, some(0.2, b.duration - long - 0.2), long); on.add(s); s.onended = () => { on.delete(s); g.disconnect(); }; next = t + body - MELT + Math.random() * GAP[k];
      }; end = () => { for (const s of on) s.stop(); };
    } else {
      const { q, loud, next: more } = AIR[k], src = noiseLoop(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = q; g.gain.value = loud * 0.3; src.connect(f).connect(g).connect(gain);
      tick = () => { if (a.currentTime < next) return; up = !up; const [long, vol, hz] = more(up), t = a.currentTime; g.gain.setTargetAtTime(vol * loud, t, long / 3); f.frequency.setTargetAtTime(hz, t, long / 2.5); next = t + long; }; end = () => src.stop();
    }
    tick(); const id = window.setInterval(tick, 250); return { gain, stop: () => { clearInterval(id); end(); gain.disconnect(); } };
  }
  destroy() { this.dead = true; for (const t of this.timers) clearTimeout(t); this.stopAll(0.2, 900); }
}

/** A sound that bends through some pitches: [seconds, hertz]. */
function bend(points: [number, number][], type: OscillatorType, vol: number, cut = 6000, attack = 0.02) {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(), end = points[points.length - 1][0];
  o.type = type; f.type = 'lowpass'; f.frequency.value = cut; o.frequency.setValueAtTime(points[0][1], t); for (const [s, hz] of points.slice(1)) o.frequency.exponentialRampToValueAtTime(hz, t + s);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, end * 0.55)); g.gain.exponentialRampToValueAtTime(0.0001, t + end);
  o.connect(f).connect(g).connect(bus(a, 'once')); o.start(t); o.stop(t + end + 0.05);
}
function burst(start: number, dur: number, freq: number, vol: number, q = 0.8) {
  const a = audio(); if (!a) return; const t = a.currentTime + start, s = noiseLoop(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(bus(a, 'once')); s.stop(t + dur + 0.05);
}

/** Real dogs, doors and thunder. The files are fetched at the first sound of their kind, which is still the one made in code, like every sound for a player without the files. */
const KINDS = { bark: 4, whine: 2, growl: 2, creak: 1, gate: 1, thunder: 1, wood: 6, sand: 6, grass: 6, stone: 6, oar: 6, bowl: 3, spoon: 3, breath: 5, drag: 3, cold: 1, wave: 1, sail: 1, howl: 3, under: 1, dolphin: 1, splash: 1 }, last = new Map<string, AudioBuffer>(), clips = new Map<string, AudioBuffer[]>();
/** Fetch what the scene will need, so that its first sound is not late. */
export function ready(...kinds: (keyof typeof KINDS)[]): void { const a = audio(); if (a) for (const k of kinds) all(a, k); }
function all(a: AudioContext, kind: keyof typeof KINDS): AudioBuffer[] {
  let list = clips.get(kind); if (!list) { const l: AudioBuffer[] = (list = []); clips.set(kind, l); for (let n = 1; n <= KINDS[kind]; n++) void recording(a, `${kind}-${n}`).then((c) => l.push(c)).catch(() => { /* the others and the sound made in code are enough */ }); } return list;
}
/** One of the recordings of this kind, never the same one twice in a row, each time a little different. */
function recorded(kind: keyof typeof KINDS, vol: number, wild = 0.1): boolean {
  const a = audio(); if (!a) return false; const list = all(a, kind); if (!list.length) return false; const other = list.length > 1 ? list.filter((c) => c !== last.get(kind)) : list, one = other[Math.floor(Math.random() * other.length)]; last.set(kind, one);
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = one; s.playbackRate.value = 1 - wild / 2 + Math.random() * wild; g.gain.value = vol; s.connect(g).connect(bus(a, 'once')); s.start(); return true;
}

export const hear = {
  /** A drop: a dull tock on wood, a clear ping on tin, a plop in water (0 = empty, 1 = full: the note climbs). */
  drop: (on: 'wood' | 'tin' | 'water', size = 0.5, full = 0, vol = 1) => { if (on === 'wood') { bend([[0, 210], [0.05, 150]], 'sine', 0.05 * vol); burst(0, 0.03, 900, 0.025 * vol); } else if (on === 'tin') bend([[0, 1900 - size * 1000], [0.16, 1780 - size * 940]], 'triangle', 0.045 * vol, 5000, 0.004); else bend([[0, 420 + full * 380 - size * 120], [0.03, 360 + full * 340 - size * 100], [0.09, 860 + full * 420 - size * 200]], 'sine', 0.05 * vol, 4000, 0.006); },
  /** One foot. The harder it comes down, the louder (0..1); every one is another recording. */
  step: (on: Ground = 'wood', hard = 0.5) => { if (recorded(on, (0.3 + hard * 0.4) * (on === 'wood' ? 0.9 : 0.75), 0.16)) return; if (on === 'wood') { bend([[0, 118 + Math.random() * 20], [0.07, 70]], 'sine', 0.06); burst(0, 0.04, 500, 0.02); } else burst(0, 0.09, 1500, 0.02); },
  /** Both oars go into the water and pull. */
  oar: (vol = 1) => { if (!recorded('oar', 0.8 * vol, 0.12)) hear.splash(); },
  /** A bowl comes down on a table; a spoon goes round in a pot. */
  bowl: () => { if (!recorded('bowl', 0.6)) burst(0, 0.05, 1700, 0.06); },
  spoon: () => { if (!recorded('spoon', 0.4, 0.2)) burst(0, 0.12, 2400, 0.02); },
  /** Somebody breathes, close to us. */
  puff: (vol = 1) => { if (!recorded('breath', 0.55 * vol, 0.12)) burst(0, 0.6, 1300, 0.02 * vol, 0.7); },
  cold: () => void recorded('cold', 0.4),
  /** A big wave comes over the side; cloth that beats in the wind. */
  wave: (vol = 1) => { recorded('wave', 1.3 * vol, 0.2); burst(0, 1.6, 140, 0.16 * vol, 0.5); burst(0.5, 1.3, 900, 0.07 * vol, 0.5); },
  /** It comes, and one only hears it yet. */
  swell: () => { burst(0, 4.5, 105, 0.15, 0.6); burst(1.5, 3.5, 210, 0.05, 0.6); },
  sail: (vol = 1) => { if (!recorded('sail', 0.6 * vol, 0.2)) burst(0, 0.5, 600, 0.03 * vol); },
  /** Far away and alone. */
  gull: (vol = 1) => { const f = some(1050, 1250), n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) setTimeout(() => bend([[0, f], [0.08, f * 1.45], [0.34, f * 0.82]], 'triangle', 0.012 * vol * (1 - i * 0.15), 3200, 0.05), i * some(330, 460)); },
  /** An old door or a window in the wind. */
  creak: (vol = 1) => { if (vol >= 0.7 && recorded('creak', 0.7 * vol)) return; const a = audio(); if (!a) return; const pts: [number, number][] = [[0, 190]]; for (let i = 1; i < 14; i++) pts.push([i * 0.07, 190 + Math.sin(i * 1.3) * 46 + i * 9]); bend(pts, 'sawtooth', 0.022 * vol, 1500, 0.05); burst(0, 0.8, 1100, 0.008 * vol, 6); },
  /** A loose door that the wind plays on. */
  gate: () => { if (!recorded('gate', 0.9)) hear.creak(1); },
  /** An old clock. */
  tick: () => burst(0, 0.02, 3100, 0.02, 3),
  thud: () => { bend([[0, 95], [0.2, 45]], 'sine', 0.2); burst(0, 0.09, 280, 0.07); },
  drag: () => { if (!recorded('drag', 0.5)) burst(0, 0.5, 420, 0.03, 1.2); },
  match: () => { burst(0, 0.12, 4200, 0.05); burst(0.1, 0.5, 1800, 0.04); },
  hiss: () => burst(0, 0.9, 3800, 0.03),
  bark: (n = 1) => { for (let i = 0; i < n; i++) setTimeout(() => { if (recorded('bark', 0.32)) return; bend([[0, 430], [0.05, 640], [0.15, 300]], 'sawtooth', 0.09, 1700, 0.008); burst(0, 0.09, 900, 0.04); }, i * 260); },
  /** Thunder, and the dog is afraid: one small bark, half swallowed, and a whine. */
  fright: () => { if (!recorded('bark', 0.13, 0.06)) burst(0, 0.09, 900, 0.02); setTimeout(() => { if (!recorded('whine', 0.16)) bend([[0, 760], [0.22, 1020], [0.55, 690]], 'sine', 0.03, 2400, 0.06); }, 420); },
  whine: () => { if (!recorded('whine', 0.2)) bend([[0, 760], [0.22, 1020], [0.55, 690]], 'sine', 0.035, 2400, 0.06); },
  scratch: () => { for (let i = 0; i < 4; i++) burst(i * 0.13, 0.09, 1900, 0.05, 1.4); },
  /** The tower on the hill: high and wild. It climbs and falls with the gusts, and no two are the same. */
  howl: (vol = 1) => { if (recorded('howl', 0.95 * vol, 0.16)) return; const f = some(205, 265), n = 6 + Math.floor(Math.random() * 4), pts: [number, number][] = [[0, f * 0.7]]; let t = 0; for (let i = 0; i < n; i++) { t += some(0.25, 0.75); pts.push([t, f * some(0.85, 1.75)]); } pts.push([t + some(0.6, 1.1), f * 0.6]); for (const [k, v] of [[1, 0.075], [1.51, 0.03], [2.03, 0.02]]) bend(pts.map(([s, hz]) => [s, hz * k]), 'sine', v * vol, 1700, 0.5); burst(0.1, t + 0.5, 620, 0.05 * vol, 4); },
  /** Under the floor: low and even, and exactly the same every time. */
  under: (vol = 1) => { if (recorded('under', 0.8 * vol, 0)) return; for (const [k, v] of [[1, 0.17], [1.5, 0.05], [2, 0.03]]) bend([[0, 74 * k], [0.9, 87 * k], [2.6, 87 * k], [3.6, 74 * k]], 'sine', v * vol, 420, 0.8); },
  /** Something very big breathes, far behind stone. */
  breath: (inwards = true) => burst(0, 1.4, inwards ? 330 : 210, 0.09, 1.2),
  growl: () => { if (recorded('growl', 0.32)) return; bend([[0, 82], [0.3, 96], [1.1, 78]], 'sawtooth', 0.07, 420, 0.1); burst(0, 1, 240, 0.04, 2); },
  /** Breath over a bottle: 1 = big and empty (deep), 2 = little air (high). */
  bottle: (tone = 1) => { const f = 104 * tone; bend([[0, f * 0.97], [0.25, f], [1.5, f * 1.01], [1.9, f * 0.98]], 'sine', 0.13, 900, 0.18); bend([[0, f * 2], [1.7, f * 2]], 'sine', 0.018, 1200, 0.3); burst(0, 1.7, 700 * tone, 0.02, 0.9); },
  zap: () => { for (let i = 0; i < 6; i++) burst(i * 0.045, 0.04, 2600 + Math.random() * 3000, 0.09); bend([[0, 120], [0.3, 60]], 'sawtooth', 0.07, 900, 0.005); },
  click: () => { burst(0, 0.03, 2300, 0.13); bend([[0, 320], [0.05, 160]], 'square', 0.03, 1500, 0.003); },
  /** A big lamp wakes up. */
  hum: () => { bend([[0, 60], [1.6, 98], [3.6, 98]], 'sawtooth', 0.03, 380, 0.7); bend([[0, 262], [2.2, 523]], 'sine', 0.03, 2600, 0.8); },
  thunder: (vol = 1) => { if (recorded('thunder', 0.9 * vol, 0.2)) return; burst(0, 2.4, 90, 0.16 * vol, 0.5); burst(0.3, 1.8, 60, 0.12 * vol, 0.5); },
  /** Something big falls back into the water, and the one that jumped. */
  dive: (vol = 1) => { if (!recorded('splash', 0.7 * vol, 0.2)) hear.splash(); },
  dolphin: (vol = 1) => { recorded('dolphin', 0.4 * vol, 0.15); },
  splash: () => { burst(0, 0.3, 1300, 0.06); burst(0.08, 0.35, 700, 0.04); },
  pour: () => { for (let i = 0; i < 5; i++) burst(i * 0.1, 0.16, 800 + i * 130, 0.035); },
  bubble: () => bend([[0, 260 + Math.random() * 200], [0.06, 560 + Math.random() * 200]], 'sine', 0.03, 3000, 0.008),
  paper: () => { burst(0, 0.14, 5200, 0.022); burst(0.16, 0.2, 4300, 0.018); },
  /** A child who cries, and the same child when it laughs. */
  sob: () => { for (const at of [0, 0.42, 0.8]) setTimeout(() => { bend([[0, 520], [0.1, 640], [0.3, 430]], 'triangle', 0.035, 1800, 0.05); burst(0, 0.12, 2400, 0.012); }, at * 1000); },
  /** Somebody clears their throat, a little too late. */
  cough: () => { for (const t of [0, 0.32]) { burst(t, 0.16, 620, 0.11, 1.4); bend([[t, 190], [t + 0.05, 150], [t + 0.15, 110]], 'sawtooth', 0.035, 700, 0.01); } },
  laugh: () => { for (let i = 0; i < 5; i++) setTimeout(() => bend([[0, 560 + i * 30], [0.05, 820 + i * 25], [0.12, 600]], 'triangle', 0.045, 2600, 0.008), i * 125); },
  /** One star that passes: soft notes that always sound well together. */
  star: (n: number, vol = 1) => { const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][((n % 8) + 8) % 8] / 12); bend([[0, f], [0.9, f]], 'sine', 0.03 * vol, 6000, 0.012); bend([[0, f * 2.01], [0.5, f * 2.01]], 'sine', 0.01 * vol, 8000, 0.008); },
  /** The melody of the stars: always the same nine notes. */
  melody: () => { [0, 2, 4, 5, 7, 4, 5, 6, 7].forEach((n, i) => setTimeout(() => hear.star(n, 1 - i * 0.05), i * 300)); },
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

/** What a player reads who cannot hear it, as in a film: only the sounds that matter, and never the same line again and again. */
const READ: { [K in keyof typeof hear]?: string } = { under: 'Something howls', howl: 'A wild howl, far away', thunder: 'Thunder', bark: 'The dog barks', whine: 'The dog whines', fright: 'The dog is afraid', gate: 'A door bangs', crack: 'Wood breaks', swell: 'A big wave comes', dolphin: 'A dolphin calls', horn: 'A ship\'s horn', growl: 'The dog growls' };
const told = new Map<string, number>(); let show: ((text: string) => void) | null = null;
/** Who shows the lines (null = nobody). */
export function subtitles(to: ((text: string) => void) | null): void { show = to; told.clear(); }
/** Say in words what can be heard now. */
export function caption(text: string): void { const now = performance.now(); if (!show || now - (told.get(text) ?? -1e9) < 25000) return; told.set(text, now); show(text); }
for (const k of Object.keys(READ) as (keyof typeof hear)[]) { const f = hear[k] as (...a: unknown[]) => void; (hear as Record<string, unknown>)[k] = (...a: unknown[]) => { caption(READ[k]!); f(...a); }; }
