/**
 * Phase 1, M5: small sound effects made in code with the Web Audio API (no sound files, so they work offline
 * and add nothing to the download). Quiet, short and friendly: a wrong answer gets a soft "hmm", never a buzzer.
 */
let ctx: AudioContext | null = null;
/** Why everything is silent now: the page is in the background, or the play time is over. */
const quiet = new Set<string>();
export function hush(why: 'hidden' | 'rest', on: boolean): void {
  if (on) quiet.add(why); else quiet.delete(why);
  if (ctx) void (quiet.size ? ctx.suspend() : ctx.resume()).catch(() => { /* no sound on this phone */ });
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => hush('hidden', document.hidden));
export const sound = { on: true };

/** The one audio engine of the game, or null when the sound is off (`anyway` = to fade something out). */
export const audio = (anyway = false): AudioContext | null => (anyway ? ctx : ac());
/** The same engine for the voices, which have their own switch. */
export const engine = (): AudioContext | null => ac(true);
function ac(always = false): AudioContext | null {
  if (!sound.on && !always) return null;
  try {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) return null;
    ctx ??= new A();
    if (ctx.state === 'suspended' && !quiet.size) void ctx.resume();
    return ctx;
  } catch { return null; }
}

/**
 * Everything that is not a voice goes through one of two knobs: what lies under a scene (beds), and what happens once.
 * While somebody speaks both go down, so that a word never fights with the rain.
 */
const LEVEL = { bed: 0.5, once: 0.6 }, UNDER = { bed: 0.4, once: 0.55 }, knobs: Partial<Record<keyof typeof LEVEL, GainNode>> = {}; let spoken = false;
export function bus(a: AudioContext, kind: keyof typeof LEVEL): GainNode {
  let g = knobs[kind]; if (!g) { g = knobs[kind] = a.createGain(); g.gain.value = LEVEL[kind] * (spoken ? UNDER[kind] : 1); g.connect(a.destination); } return g;
}
export function duck(on: boolean): void {
  spoken = on; const a = ctx; if (a) for (const k of ['bed', 'once'] as const) knobs[k]?.gain.cancelScheduledValues(a.currentTime).setTargetAtTime(LEVEL[k] * (on ? UNDER[k] : 1), a.currentTime, on ? 0.12 : 0.6);
}
/** The world holds its breath: what lies under the scene is gone for some seconds, and comes back softly. */
export function stillness(seconds: number, fade = 0.12): void {
  const a = ctx, g = knobs.bed; if (!a || !g) return; const t = a.currentTime; g.gain.cancelScheduledValues(t).setTargetAtTime(0, t, fade).setTargetAtTime(LEVEL.bed * (spoken ? UNDER.bed : 1), t + seconds, 0.9);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12, slideTo?: number) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + start, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus(a, 'once')); o.start(t); o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, freq: number, vol = 0.08) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + start, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8; g.gain.value = vol;
  src.connect(f).connect(g).connect(bus(a, 'once')); src.start(t);
}

export const sfx = {
  tap: () => tone(660, 0, 0.06, 'triangle', 0.05),
  place: () => { tone(140, 0, 0.18, 'sine', 0.2, 70); noise(0, 0.12, 400, 0.06); },
  right: () => { tone(660, 0, 0.12, 'triangle', 0.1); tone(880, 0.1, 0.18, 'triangle', 0.1); },
  hmm: () => tone(330, 0, 0.25, 'sine', 0.07, 280),
  pour: () => { for (let i = 0; i < 6; i++) noise(i * 0.12, 0.2, 900 + i * 120, 0.05); },
  /** One bamboo pipe: soft, with a little breath. */
  note: (freq: number) => { tone(freq, 0, 0.7, 'sine', 0.14); tone(freq * 3, 0, 0.35, 'sine', 0.02); noise(0, 0.12, 1800, 0.02); },
  creak: () => tone(110, 0, 0.6, 'sawtooth', 0.03, 90),
  badge: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.09)),
  /** Somebody answers on the radio. */
  radio: () => { noise(0, 0.09, 2600, 0.05); noise(0.13, 0.16, 1500, 0.04); },
  rain: () => { for (let i = 0; i < 10; i++) noise(i * 0.08, 0.1, 2500, 0.03); },
};
