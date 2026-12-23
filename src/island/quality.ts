/** How rich the picture is: full, or light (fewer pixels, no shadows) for a phone that cannot keep up. Used by the island and by the stage. */
import { look } from './kit';

type Pref = 'auto' | 'light' | 'full';
const KEY = 'journey.look', ORDER: Pref[] = ['auto', 'light', 'full'], NAME: Record<Pref, string> = { auto: 'Auto', light: 'Light (smoother)', full: 'Full' };
/** Pictures that take longer than this are slow (fewer than 24 in a second). */
const SLOW_MS = 42;

/** Watches how long pictures take; says true once, when the middle one of 25 is slow. The first five do not count: a scene is still loading. */
export class Pace {
  private ms: number[] = []; private done = false;
  add(ms: number): boolean {
    if (this.done || this.ms.push(ms) < 30) return false;
    this.done = true; return this.ms.slice(5).sort((a, b) => a - b)[12] > SLOW_MS;
  }
}

let found = false;           // this visit, a scene was too slow
const pref = (): Pref => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'full' ? v : 'auto'; } catch { return 'auto'; } };
const weak = () => { const n = navigator as Navigator & { deviceMemory?: number }; return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || (n.hardwareConcurrency > 0 && n.hardwareConcurrency <= 2); };

/** Decide before models are built: they are simpler in the light look. */
export function chooseLook(): boolean { const p = pref(); return look.light = p === 'light' || (p === 'auto' && (found || weak())); }
/** A scene was slow. True when the game may choose, and has not chosen the light look yet. */
export function tooSlow(): boolean { if (pref() !== 'auto' || found) return false; found = true; return true; }
/** The player's button: auto, light, full. Returns the name of the new look. */
export function nextLook(): string { const p = ORDER[(ORDER.indexOf(pref()) + 1) % 3]; found = false; try { localStorage.setItem(KEY, p); } catch { /* storage blocked: the look stays as it is */ } return NAME[pref()]; }
export const lookName = () => { const p = pref(); return p === 'auto' ? `Auto (${look.light ? 'light' : 'full'})` : NAME[p]; };
