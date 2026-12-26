/**
 * The broken boat, as rules: logs under the keel, a board over the hole, water that finds its way out, and a mast that
 * stands between ropes. Pure.
 */
import type { Stage } from '../island/placement';
import { did, type BoatIs, type Tale } from '../story/tale';

/** What the storm has left for the player to do. */
export const NEEDS: Record<BoatIs, { turn?: boolean; haul?: boolean; hole?: boolean; mast?: boolean }> = { safe: {}, turned: { turn: true }, leak: { haul: true, hole: true }, pier: { haul: true, hole: true, mast: true }, sunk: { haul: true, hole: true, mast: true } };
/** A boat that was hurt and never filled with water lets the sea in, far from the beach. */
export const leaksAtSea = (t: Tale) => t.boat !== 'safe' && !did(t, 'tested');

/* ---- logs ---- */
/** Kilograms of an open wooden boat of five metres (a Wayfarer dinghy: 169), and what somebody of 60 kilograms can pull with their heels in the sand. */
export const BOAT_KG = 170, PULL_KG = 30;
/** How much of its weight has to be pulled: wood that slides over sand, wood that rolls on round logs; and what the beach adds, because it goes up. */
export const SLIDES = 0.6, ROLLS = 0.05, SLOPE = 0.12;
export const moves = (onLogs: boolean) => BOAT_KG * ((onLogs ? ROLLS : SLIDES) + SLOPE) <= PULL_KG;
/** She rolls over three logs. After each pull the last one lies free behind her, and she waits for it in front. */
export const LOGS = 3, PULLS = 4;
export interface Way { /** Pulls that brought her further. */ pulled: number; /** Does a log lie ready in front of the bow? */ ready: boolean }
export const START: Way = { pulled: 0, ready: false };
export const pull = (w: Way): Way => (w.ready ? { pulled: w.pulled + 1, ready: false } : w);
export const lay = (w: Way): Way => ({ ...w, ready: true });
export const ashore = (w: Way) => w.pulled >= PULLS;

/* ---- a board for the hole ---- */
/** The hole in centimetres, and how much sound wood a nail needs on every side. */
export const HOLE = { w: 52, h: 38 }, RIM = 5;
export interface Board { id: 'narrow' | 'small' | 'right'; w: number; h: number }
export const BOARDS: Board[] = [{ id: 'narrow', w: 90, h: 34 }, { id: 'small', w: 56, h: 42 }, { id: 'right', w: 66, h: 50 }];
export type Fit = 'gap' | 'thin' | 'good';
/** Does it cover the hole, and is there enough wood around it for the nails? */
export const covers = (b: Board): Fit => (b.w < HOLE.w || b.h < HOLE.h ? 'gap' : b.w < HOLE.w + 2 * RIM || b.h < HOLE.h + 2 * RIM ? 'thin' : 'good');

/* ---- water finds the leaks ---- */
/** Places that let water through: `u` from the stern to the bow, `v` from the keel to the edge (0..1). */
export interface Leak { id: string; u: number; v: number }
export const LEAKS: Leak[] = [{ id: 'low-back', u: 0.55, v: 0.35 }, { id: 'low-front', u: 0.65, v: 0.37 }, { id: 'keel', u: 0.4, v: 0.33 }, { id: 'top', u: 0.665, v: 0.8 }];
/** One bucket after the other: so high the water stands in the boat. */
export const LEVELS = [0.55, 0.86];
/** Water only runs out where it stands. */
export const drips = (level: number, shut: string[]) => LEAKS.filter((l) => l.v < level && !shut.includes(l.id));

/* ---- the mast ---- */
/** Rings on the edge of the boat, in degrees around the mast (0 = the bow, 90 = the right side). */
export const RINGS = [{ id: 'bow', at: 0 }, { id: 'right', at: 118 }, { id: 'stern', at: 180 }, { id: 'left', at: 242 }] as const;
export type Ring = (typeof RINGS)[number]['id'];
const angle = (id: Ring) => RINGS.find((r) => r.id === id)!.at;
/** A rope can pull, never push: the mast falls to the side where no rope holds against it. Null = nowhere, it stands. */
export function falls(tied: Ring[]): number | null {
  if (!tied.length) return 90; const a = tied.map(angle).sort((x, y) => x - y); let wide = 0, to = 0;
  a.forEach((x, i) => { const next = i + 1 < a.length ? a[i + 1] : a[0] + 360; if (next - x > wide) { wide = next - x; to = x + (next - x) / 2; } }); return wide >= 180 - 1e-6 ? to % 360 : null;
}
/** The fewest ropes that can hold it. */
export const ROPES = 3;
/** Numbers are only for those who like them. */
export const sizes = (s: Stage) => s !== 'helper';
