/**
 * The first night in the old house, as rules: what has to be done, one thing after the other (the window, the drops, a
 * fire, water and food, a dry bed), what the hero can do about it, and what happens. Pure: every action gives the next state and an answer; the rooms show it.
 *
 * Real numbers: water is safe after 1 minute at a rolling boil (3 minutes above 2,000 m; cdc.gov/water-emergency).
 * 1 cup of lentils needs 3 cups of water and 15 to 20 minutes (lentils.org/how-to-cook-lentils). Dry beans and
 * lentils sealed without air keep 10 years or more (extension.usu.edu). A swollen lid means: throw it away (cdc.gov/botulism).
 */
import type { Stage } from '../island/placement';
import type { Hold } from './gale';
import { FURNITURE, type Room } from './plan';
import { allCaught, DRIPS, type DripId, type Placed, type PotId } from './leaks';

export type Need = 'window' | 'drops' | 'warm' | 'food' | 'bed';
/** In the order of the evening. */
export const NEEDS: { id: Need; icon: string; name: string }[] = [
  { id: 'window', icon: '🪟', name: 'The window' }, { id: 'drops', icon: '🪣', name: 'The drops' }, { id: 'warm', icon: '🔥', name: 'A fire' }, { id: 'food', icon: '🍲', name: 'Water and food' }, { id: 'bed', icon: '🛏️', name: 'A dry bed' },
];
export type Fuel = 'grass' | 'sticks' | 'log' | 'wetlog';
export const FUELS: { id: Fuel; name: string; icon: string }[] = [
  { id: 'log', name: 'Dry log', icon: '🪵' }, { id: 'wetlog', name: 'Wet log', icon: '💦' }, { id: 'sticks', name: 'Thin sticks', icon: '🥢' }, { id: 'grass', name: 'Dry grass', icon: '🌾' },
];
/** What the hero has in their hands. */
export type Hand = PotId | Hold | 'mattress' | 'kettle' | null;
export type Kettle = 'empty' | 'rain' | 'heating' | 'small' | 'rolling' | 'safe';
export type Beat = 'needs' | 'asleep';
/** The kitchen window: the storm opens it; the hero saw that it does not stay shut; a rope holds it. */
export type Pane = 'loose' | 'stuck' | 'tied';
/** The way down to the store: a carpet lies on it; the hatch can be seen; it was opened. */
export type Below = 'carpet' | 'hatch' | 'open';

export interface Night {
  window: Pane; /** What did not hold it. */ tried: Hold[]; below: Below; /** The locked door in the store was found. */ door: boolean;
  pots: Placed; hand: Hand; bed: [number, number] | null;
  /** Where the mattress was put down although it is no good place to sleep: it waits there. */
  left: [number, number] | null;
  stove: Fuel[]; fire: boolean; kettle: Kettle; drunk: boolean; lentils: boolean; cups: number; eaten: boolean;
  beat: Beat;
}
export const newNight = (): Night => ({ window: 'loose', tried: [], below: 'carpet', door: false, pots: {}, hand: null, bed: null, left: null, stove: [], fire: false, kettle: 'empty', drunk: false, lentils: false, cups: 0, eaten: false, beat: 'needs' });

export const met = (n: Night): Record<Need, boolean> => ({ window: n.window === 'tied', drops: allCaught(n.pots), warm: n.fire, food: n.drunk && n.eaten, bed: !!n.bed });
export const allMet = (n: Night) => Object.values(met(n)).every(Boolean);

/* ---- a dry corner ---- */
/** How far a drip splashes, and how far the warmth of the stove reaches (metres). */
export const SPLASH = 0.95, COSY = 2.9;
export type BedTrouble = 'wet' | 'cold' | 'narrow';
/** Is this a good place to sleep? */
export function bedAt(x: number, z: number, room: Room, isFree: (x: number, z: number) => boolean): BedTrouble | null {
  if (DRIPS.some((d) => Math.hypot(d.x - x, d.z - z) < SPLASH)) return 'wet';
  if (room !== 'kitchen' || Math.hypot(x - FURNITURE.stove.x, z - FURNITURE.stove.z) > COSY) return 'cold';
  return isFree(x, z) ? null : 'narrow';
}

/* ---- warmth ---- */
export type Flame = 'nothing' | 'flash' | 'short' | 'smoke' | 'burns';
/** A match under what lies in the stove: thin things catch, thick things need the heat of the thin ones. */
export function light(stove: Fuel[]): Flame {
  const has = (f: Fuel) => stove.includes(f);
  if (!has('grass')) return 'nothing';
  if (!has('sticks')) return 'flash';
  if (has('wetlog') && !has('log')) return 'smoke';
  return has('log') ? 'burns' : 'short';
}

/* ---- something to eat ---- */
/** How many cups of dry lentils go into the pot, by age; every cup drinks three cups of water. */
export const LENTILS: Record<Stage, number> = { helper: 1, builder: 2, engineer: 1.5, planner: 2.5 };
export const WATER_PER_CUP = 3;
/** The step of the water jug (cups). */
export const POUR: Record<Stage, number> = { helper: 1, builder: 1, engineer: 0.5, planner: 0.5 };
export type Soup = 'dry' | 'thick' | 'good' | 'thin';
export function soup(stage: Stage, cups: number): Soup {
  const need = LENTILS[stage] * WATER_PER_CUP, k = cups / need;
  return k < 0.5 ? 'dry' : k < 0.9 ? 'thick' : k <= 1.15 ? 'good' : 'thin';
}

/** What to do next: one thing after the other, because each makes the next one possible (no fire burns in the wind). */
export type Task = 'window' | 'pots' | 'fire' | 'fill' | 'boil' | 'drink' | 'store' | 'cook' | 'mattress';
export function nextTask(n: Night): Task | null {
  if (n.window !== 'tied') return 'window';
  if (!allCaught(n.pots)) return 'pots';
  if (!n.fire) return 'fire';
  if (!n.drunk) return n.kettle === 'empty' ? 'fill' : n.kettle === 'safe' ? 'drink' : 'boil';
  if (!n.eaten) return n.lentils && n.door ? 'cook' : 'store';
  return n.bed ? null : 'mattress';
}
/** The drip that has no pot yet. */
export const openDrip = (n: Night): DripId | null => DRIPS.find((d) => !Object.values(n.pots).includes(d.id))?.id ?? null;

/** A saved night that may be damaged or from another version: keep what makes sense. */
export function cleanNight(raw: unknown): Night {
  const n = newNight(), o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pots = (o.pots ?? {}) as Record<string, unknown>;
  for (const p of ['saucepan', 'stewpot', 'bucket'] as PotId[]) if (DRIPS.some((d) => d.id === pots[p]) && !Object.values(n.pots).includes(pots[p] as DripId)) n.pots[p] = pots[p] as DripId;
  const spot = (v: unknown): [number, number] | null => (Array.isArray(v) && v.length === 2 && v.every((q) => typeof q === 'number' && Number.isFinite(q)) ? [v[0], v[1]] : null);
  n.bed = spot(o.bed); n.left = n.bed ? null : spot(o.left);
  n.fire = o.fire === true; if (n.fire) n.stove = ['grass', 'sticks', 'log'];
  if (o.kettle === 'safe' || o.drunk === true) n.kettle = 'safe'; else if (typeof o.kettle === 'string' && o.kettle !== 'empty') n.kettle = 'rain';
  n.drunk = o.drunk === true; n.eaten = o.eaten === true;
  // an earlier version had no window and no store: whoever was already further has them behind them
  n.window = o.window === 'tied' || (o.window === undefined && (Object.keys(n.pots).length > 0 || n.fire)) ? 'tied' : o.window === 'stuck' ? 'stuck' : 'loose';
  n.below = n.eaten || o.below === 'open' ? 'open' : o.below === 'hatch' ? 'hatch' : 'carpet'; n.lentils = n.eaten || (n.below === 'open' && o.lentils === true); n.door = n.below === 'open' && (o.door === true || n.eaten);
  if (allMet(n) && o.beat === 'asleep') n.beat = 'asleep';
  return n;
}
