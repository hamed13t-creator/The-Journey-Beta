/**
 * Fishing from the pier, as rules. Pure.
 *
 * Real numbers: the smallest size at which a fish of the Mediterranean may be kept (Council Regulation (EC) No 1967/2006,
 * Annex III): red mullet 11 cm, two-banded sea bream 18 cm, gilt-head sea bream 20 cm, white sea bream 23 cm, sea bass 25 cm.
 * The sizes stand for fish that had time to have young ones of their own.
 */
export type FishId = 'mullet' | 'banded' | 'gilthead' | 'white' | 'bass';
export interface Kind { id: FishId; name: string; /** Smallest size to keep, and the biggest that comes to the pier (centimetres). */ keep: number; top: number; /** How strongly it pulls (1 = a mullet). */ pull: number; /** How far from the pier it eats (metres). */ from: number; to: number; back: string; belly: string; bands: number }
export const KINDS: Kind[] = [
  { id: 'mullet', name: 'Red mullet', keep: 11, top: 24, pull: 1, from: 4, to: 9, back: '#C8583F', belly: '#F0C6AE', bands: 0 },
  { id: 'banded', name: 'Two-banded sea bream', keep: 18, top: 30, pull: 1.3, from: 5, to: 13, back: '#8D958A', belly: '#E4E1CF', bands: 2 },
  { id: 'gilthead', name: 'Gilt-head sea bream', keep: 20, top: 46, pull: 1.7, from: 9, to: 17, back: '#6F8796', belly: '#E6E8E2', bands: 0 },
  { id: 'white', name: 'White sea bream', keep: 23, top: 38, pull: 1.6, from: 7, to: 15, back: '#8C9AA0', belly: '#ECEBE3', bands: 7 },
  { id: 'bass', name: 'Sea bass', keep: 25, top: 62, pull: 2.2, from: 12, to: 20, back: '#5F7480', belly: '#DDE2E0', bands: 0 },
];
export const kind = (id: FishId) => KINDS.find((k) => k.id === id)!;
export const REACH = { min: 3, max: 20 };
/** A shoal shows itself by rings on the water: so far out. The line falls near it, or not. */
export const NEAR_SHOAL = 2.2;
/** How far a throw goes when the rod is let go at `k` (0..1). */
export const thrown = (k: number) => REACH.min + (REACH.max - REACH.min) * Math.min(1, Math.max(0, k));
/** The rod swings up and down while the button is held (0..1..0). */
export const swing = (s: number, period: number) => 0.5 - 0.5 * Math.cos((s / period) * Math.PI * 2);
/** Seconds until something bites; near a shoal, early in the day and in a sea with many fish it goes faster. */
export const patience = (off: number, time: number, stock: number, r: number) => (3 + r * 4) * (off <= NEAR_SHOAL ? 0.6 : 1.9) * (time < 0.35 || time > 0.8 ? 0.8 : 1.25) * (1.5 - stock * 0.6);

export interface Fish { id: FishId; /** Centimetres, to one place. */ cm: number; /** The one with the white spot. */ spot?: boolean }
/** Which fish is there: `a`, `b` = two rolls (0..1). Where small ones were kept again and again, big ones become rare. */
export function bite(metres: number, stock: number, a: number, b: number): Fish {
  const here = KINDS.filter((k) => metres >= k.from && metres <= k.to), list = here.length ? here : [metres < 6 ? KINDS[0] : KINDS[4]], k = list[Math.min(list.length - 1, Math.floor(a * list.length))], low = k.keep * 0.6, size = low + (k.top - low) * b ** (2.1 - stock * 0.9); return { id: k.id, cm: Math.round(size * 10) / 10 };
}
export const small = (f: Fish) => f.cm < kind(f.id).keep;

/* ---- the fish on the line ---- */
export interface Fight { /** Metres of line that are out, and how tight it is (1 = it breaks). */ out: number; tight: number; /** Does the fish pull now, and how long still. */ wild: boolean; left: number; turns: number; over: 'landed' | 'broken' | null }
export const startFight = (metres: number): Fight => ({ out: metres, tight: 0.35, wild: true, left: 1.1, turns: 0, over: null });
/** One step in time. `hold` = the player winds the line in. Wind while the fish pulls, and the line gets tighter and tighter. */
export function fight(f: Fight, k: Kind, cm: number, hold: boolean, dt: number, easy: boolean): Fight {
  if (f.over) return f; const force = k.pull * (0.6 + cm / 50), soft = easy ? 0.6 : 1; let { out, tight, wild, left, turns } = f; left -= dt;
  if (wild) { tight += hold ? dt * 0.62 * force * soft : -dt * 0.35; out += hold ? 0 : dt * 0.75 * force; } else { tight += (0.42 - tight) * Math.min(1, dt * 3); if (hold) out -= dt * (easy ? 4.4 : 3.6); }
  if (left <= 0) { wild = !wild; turns++; left = wild ? 0.9 + (turns % 3) * 0.35 : easy ? 2.3 : 1.7; }
  tight = Math.max(0.05, tight); out = Math.min(out, REACH.max + 6); return { out, tight, wild, left, turns, over: tight >= 1 ? 'broken' : out <= 1 ? 'landed' : null };
}

/* ---- the sea remembers ---- */
/** How full the bay is (0..1) after this fish was kept or set free, and after two weeks. */
export const after = (stock: number, f: Fish, kept: boolean) => Math.min(1, Math.max(0.1, stock + (small(f) ? (kept ? -0.12 : 0.05) : kept ? -0.02 : 0.01)));
export const rested = (stock: number) => stock + (1 - stock) * 0.3;
/** Centimetres that the fish with the white spot has grown since it was set free (one for each night: a number of the game, not a measured one). */
export const grown = (cm: number, nights: number) => Math.min(kind('gilthead').top, Math.round((cm + nights) * 10) / 10);
