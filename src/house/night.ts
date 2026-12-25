/**
 * The first night in the old house, as rules: four needs (a dry corner, warmth, safe water, food), what the hero can
 * do about them, and what happens. Pure: every action gives the next state and an answer; the rooms show it.
 *
 * Real numbers: water is safe after 1 minute at a rolling boil (3 minutes above 2,000 m; cdc.gov/water-emergency).
 * 1 cup of lentils needs 3 cups of water and 15 to 20 minutes (lentils.org/how-to-cook-lentils). Dry beans and
 * lentils sealed without air keep 10 years or more (extension.usu.edu). A swollen lid means: throw it away (cdc.gov/botulism).
 */
import type { Stage } from '../island/placement';
import { FURNITURE, type Room } from './plan';
import { allCaught, DRIPS, type DripId, type Placed, type PotId } from './leaks';

export type Need = 'dry' | 'warm' | 'water' | 'food';
export const NEEDS: { id: Need; icon: string; name: string }[] = [
  { id: 'dry', icon: '🛏️', name: 'A dry corner' }, { id: 'warm', icon: '🔥', name: 'Warmth' }, { id: 'water', icon: '💧', name: 'Safe water' }, { id: 'food', icon: '🍲', name: 'Something to eat' },
];
export type Fuel = 'grass' | 'sticks' | 'log' | 'wetlog';
export const FUELS: { id: Fuel; name: string; icon: string }[] = [
  { id: 'log', name: 'Dry log', icon: '🪵' }, { id: 'wetlog', name: 'Wet log', icon: '💦' }, { id: 'sticks', name: 'Thin sticks', icon: '🥢' }, { id: 'grass', name: 'Dry grass', icon: '🌾' },
];
/** What the hero has in their hands. */
export type Hand = PotId | 'mattress' | 'kettle' | null;
export type Kettle = 'empty' | 'rain' | 'heating' | 'small' | 'rolling' | 'safe';
/** After supper: the howl of the tower, then the carpet, then sleep. */
export type Beat = 'needs' | 'howl' | 'carpet' | 'hatch' | 'bed' | 'asleep';

export interface Night {
  pots: Placed; hand: Hand; bed: [number, number] | null;
  /** Where the mattress was put down although it is no good place to sleep: it waits there. */
  left: [number, number] | null;
  stove: Fuel[]; fire: boolean; kettle: Kettle; drunk: boolean; lentils: boolean; cups: number; eaten: boolean;
  beat: Beat;
}
export const newNight = (): Night => ({ pots: {}, hand: null, bed: null, left: null, stove: [], fire: false, kettle: 'empty', drunk: false, lentils: false, cups: 0, eaten: false, beat: 'needs' });

export const met = (n: Night): Record<Need, boolean> => ({ dry: allCaught(n.pots) && !!n.bed, warm: n.fire, water: n.drunk, food: n.eaten });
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
export type Food = 'jar' | 'bread' | 'lentils';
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

/** What to do next, for the dog and the hints: the first need that can be helped now. */
export type Task = 'pots' | 'mattress' | 'fire' | 'fill' | 'boil' | 'drink' | 'cook';
export function nextTask(n: Night): Task | null {
  if (!allCaught(n.pots)) return 'pots';
  if (!n.fire) return 'fire';
  if (!n.bed) return 'mattress';
  if (!n.drunk) return n.kettle === 'empty' ? 'fill' : n.kettle === 'safe' ? 'drink' : 'boil';
  return n.eaten ? null : 'cook';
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
  n.drunk = o.drunk === true; n.eaten = o.eaten === true; n.lentils = n.eaten;
  if (allMet(n) && ['howl', 'carpet', 'hatch', 'bed', 'asleep'].includes(o.beat as string)) n.beat = o.beat as Beat; else if (allMet(n)) n.beat = 'howl';
  return n;
}
