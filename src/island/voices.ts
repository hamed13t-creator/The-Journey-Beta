/** The recorded voices of the characters: one small file for every line of the script (story/script.ts). */
import { duck, engine } from './sfx';

let turn = 0, stop: (() => void) | null = null, ear: AnalyserNode | null = null; const wave = new Uint8Array(256);
/** How loud the voice is at this moment (0..1), or null when no recording plays: the lips follow it. */
export function level(): number | null { if (!ear) return null; ear.getByteTimeDomainData(wave); let n = 0; for (const v of wave) n += (v - 128) ** 2; return Math.min(1, Math.sqrt(n / wave.length) / 22); }
const file = (key: string) => fetch(`${import.meta.env.BASE_URL}voices/${key}.mp3`).then((r) => { if (!r.ok) throw new Error(`voice ${key}`); return r.arrayBuffer(); });
export function silence(): void { turn++; stop?.(); stop = null; ear = null; duck(false); }
/** `far`: through the radio. Resolves when the line is over (or was cut off), rejects when there is no recording. */
export async function play(key: string, far: boolean): Promise<void> {
  silence(); const mine = turn, a = engine(); if (!a) throw new Error('no sound'); const sound = await a.decodeAudioData(await file(key)); if (mine !== turn) return;
  let out: AudioNode = a.destination; if (far) { const low = a.createBiquadFilter(), high = a.createBiquadFilter(), loud = a.createGain(); low.type = 'highpass'; low.frequency.value = 320; high.type = 'lowpass'; high.frequency.value = 3300; loud.gain.value = 1.35; low.connect(high).connect(loud).connect(a.destination); out = low; }
  const s = a.createBufferSource(); s.buffer = sound; s.connect(out); ear = a.createAnalyser(); ear.fftSize = 256; s.connect(ear); await new Promise<void>((done) => { s.onended = () => done(); setTimeout(done, sound.duration * 1000 + 800); /* a phone that puts its sound to sleep never says that the line is over */ stop = () => { try { s.stop(); } catch { /* it has not begun */ } done(); }; duck(true); s.start(); }); if (mine === turn) { ear = null; duck(false); }
}
