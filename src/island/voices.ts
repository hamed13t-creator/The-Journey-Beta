/** The recorded voices of the characters: every sentence is a small piece of a file, and `voices/index.json` knows where it begins. A file is fetched when somebody first says something out of it. */
import { keyOf, sentences } from './lines';
import { engine } from './sfx';

/** The number of the file, where the sentence begins and how long it is (bytes). */
type Piece = [file: number, from: number, size: number];
/** So many bytes are one second (MP3, 32 kbit), and the breath between two sentences. */
const RATE = 4000, BREATH = 0.16;
const BASE = `${import.meta.env.BASE_URL}voices/`;
let index: Record<string, Piece> | null = null, asked: Promise<void> | null = null, listed = false, turn = 0, playing: AudioBufferSourceNode[] = [];
const files = new Map<number, Promise<ArrayBuffer>>();
/** Fetched once, when the game opens. Without it (offline, an old copy) the voice of the phone speaks. */
export function loadVoices(): Promise<void> { return (asked ??= fetch(`${BASE}index.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { index = j as typeof index; }).catch(() => { asked = null; }).finally(() => { listed = true; })); }
function file(n: number): Promise<ArrayBuffer> {
  let f = files.get(n); if (!f) { f = fetch(`${BASE}${n}.bin`).then((r) => { if (!r.ok) throw new Error(`voices ${n}`); return r.arrayBuffer(); }); f.catch(() => files.delete(n)); files.set(n, f); if (files.size > 12) files.delete(files.keys().next().value!); } return f;
}
export interface Spoken { /** The recorded sentences, one after the other. */ pieces: Piece[]; /** Sentences that nobody has recorded (a number that was only known now). */ missing: string[]; seconds: number }
/** What there is of this line in this voice. */
export function recorded(voice: string, text: string, dog: string, hero: string): Spoken {
  const pieces: Piece[] = [], missing: string[] = []; for (const s of sentences(voice, text, dog, hero)) { const p = index?.[keyOf(voice, s)]; if (p) pieces.push(p); else missing.push(s); }
  return { pieces, missing, seconds: pieces.reduce((t, p) => t + p[2] / RATE + BREATH, 0) };
}
/** Whether the list of recordings has come (or will not come). */
export const settled = () => listed;
export function silence(): void { turn++; for (const s of playing) { try { s.stop(); } catch { /* it has not begun */ } } playing = []; }
/** `far`: through the radio. Rejects when a file does not come. */
export async function play(pieces: Piece[], far: boolean): Promise<void> {
  silence(); const mine = turn, a = engine(); if (!a) return; for (const n of new Set(pieces.map((p) => p[0]))) void file(n).catch(() => { /* asked again below */ });
  let out: AudioNode = a.destination; if (far) { const low = a.createBiquadFilter(), high = a.createBiquadFilter(), loud = a.createGain(); low.type = 'highpass'; low.frequency.value = 320; high.type = 'lowpass'; high.frequency.value = 3300; loud.gain.value = 1.35; low.connect(high).connect(loud).connect(a.destination); out = low; }
  let at = 0; for (const [n, from, size] of pieces) {
    const all = await file(n), sound = await a.decodeAudioData(all.slice(from, from + size)); if (mine !== turn) return;
    const s = a.createBufferSource(); s.buffer = sound; s.connect(out); at = Math.max(at, a.currentTime + 0.03); s.start(at); at += sound.duration + BREATH; playing.push(s);
  }
}
