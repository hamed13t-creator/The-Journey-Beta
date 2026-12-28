/**
 * The first night in the old house, as rules: what has to be done, one thing after the other (the window, the drops, a
 * fire, water and food, a dry bed), what the hero can do about it, and what happens. Pure: every action gives the next state and an answer; the rooms show it.
 *
 * Real numbers: water is safe after 1 minute at a rolling boil (3 minutes above 2,000 m; cdc.gov/water-emergency).
 * 1 cup of lentils needs 3 cups of water and 15 to 20 minutes (lentils.org/how-to-cook-lentils). Dry beans and
 * lentils sealed without air keep 10 years or more (extension.usu.edu). A swollen lid means: throw it away (cdc.gov/botulism).
 */
import type { Stage } from '../island/placement';
import { blocks, type Block, type Hold } from './gale';
import { FURNITURE, type Room } from './plan';
import { allCaught, DRIPS, type DripId, type Placed, type PotId } from './leaks';

export type Need = 'window' | 'drops' | 'warm' | 'food' | 'bed';
/** In the order of the evening. */
export const NEEDS: { id: Need; icon: string; name: string }[] = [
  { id: 'window', icon: '🪟', name: 'Door and window' }, { id: 'drops', icon: '🪣', name: 'The drops' }, { id: 'warm', icon: '🔥', name: 'A fire' }, { id: 'food', icon: '🍲', name: 'Water and food' }, { id: 'bed', icon: '🛏️', name: 'A dry bed' },
];
export type Fuel = 'grass' | 'sticks' | 'log' | 'wetlog' | 'shavings';
export const FUELS: { id: Fuel; name: string; icon: string }[] = [
  { id: 'log', name: 'Dry log', icon: '🪵' }, { id: 'wetlog', name: 'Wet log', icon: '💦' }, { id: 'sticks', name: 'Thin sticks', icon: '🥢' }, { id: 'grass', name: 'Dry grass', icon: '🌾' },
];
/** Who has a knife cuts thin curls from the dry log. They catch like grass and burn like sticks. */
export const CURLS: { id: Fuel; name: string; icon: string } = { id: 'shavings', name: 'Wood shavings', icon: '🔪' };
/** What the hero has in their hands. */
export type Hand = PotId | Hold | 'mattress' | 'kettle' | 'jug' | null;
export type Kettle = 'empty' | 'rain' | 'heating' | 'small' | 'rolling' | 'safe';
export type Beat = 'needs' | 'asleep';
/** The kitchen window: the storm opens it; something holds it. */
export type Pane = 'loose' | 'held';

export interface Night {
  window: Pane; /** What holds it now. */ by: Hold | null; /** What did not hold it. */ tried: Hold[]; /** The front door is blocked. */ door: boolean; /** What blocks it. */ block: Block | null; /** The hero knows that the catch of the window is broken. */ seen: boolean;
  pots: Placed; hand: Hand; bed: [number, number] | null;
  /** Where the mattress was put down although it is no good place to sleep: it waits there. */
  left: [number, number] | null;
  stove: Fuel[]; fire: boolean; kettle: Kettle; /** Boiled water for drinking, put aside in the cold. */ jug: 'hot' | 'cool' | null; drunk: boolean; /** The finger that the window has cut. */ cut: 'open' | 'clean' | null; /** The dog got its ball. */ ball: boolean; lentils: boolean; /** Bad food that was thrown away. */ bad: Food[]; cups: number; eaten: boolean;
  beat: Beat;
}
export const newNight = (): Night => ({ window: 'loose', by: null, tried: [], door: false, block: null, seen: false, pots: {}, hand: null, bed: null, left: null, stove: [], fire: false, kettle: 'empty', jug: null, drunk: false, cut: null, ball: false, lentils: false, bad: [], cups: 0, eaten: false, beat: 'needs' });

/** The wind is out of the house. */
export const calm = (n: Night) => n.window === 'held' && n.door;
export const met = (n: Night): Record<Need, boolean> => ({ window: calm(n), drops: allCaught(n.pots), warm: n.fire, food: n.drunk && n.eaten, bed: !!n.bed });
export const allMet = (n: Night) => Object.values(met(n)).every(Boolean);

/* ---- a dry corner ---- */
/** How far a drip splashes, and how far the warmth of the stove reaches (metres). */
export const SPLASH = 0.95, COSY = 2.9, /** The same with a dry blanket from the bag. */ WRAPPED = 4.3;
export type BedTrouble = 'wet' | 'cold' | 'narrow';
/** Is this a good place to sleep? */
export function bedAt(x: number, z: number, room: Room, isFree: (x: number, z: number) => boolean, cosy = COSY): BedTrouble | null {
  if (DRIPS.some((d) => Math.hypot(d.x - x, d.z - z) < SPLASH)) return 'wet';
  if (room !== 'kitchen' || Math.hypot(x - FURNITURE.stove.x, z - FURNITURE.stove.z) > cosy) return 'cold';
  return isFree(x, z) ? null : 'narrow';
}

/* ---- warmth ---- */
export type Flame = 'nothing' | 'flash' | 'short' | 'smoke' | 'burns';
/** A match under what lies in the stove: thin things catch, thick things need the heat of the thin ones. */
export function light(stove: Fuel[]): Flame {
  const has = (f: Fuel) => stove.includes(f);
  if (!has('grass') && !has('shavings')) return 'nothing';
  if (!has('sticks') && !has('shavings')) return 'flash';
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

/** The shelf in the kitchen after eleven years. A lid that bulges: throw it away (cdc.gov/botulism). Dry lentils and beans sealed without air keep 10 years or more (extension.usu.edu); beans need a night in water before they are cooked. */
export type Food = 'lentils' | 'jar' | 'flour' | 'beans';
export const FOODS: { id: Food; icon: string; name: string }[] = [{ id: 'jar', icon: '🥫', name: 'The tin with the round lid' }, { id: 'flour', icon: '🌾', name: 'The bag of flour' }, { id: 'lentils', icon: '🫙', name: 'The closed jar of lentils' }, { id: 'beans', icon: '🫘', name: 'The dry beans' }];

/** What helps most now. The player may do the things in another order, or leave them. */
export type Task = 'door' | 'window' | 'pots' | 'fire' | 'fill' | 'boil' | 'pour' | 'drink' | 'shelf' | 'cook' | 'mattress';
export function nextTask(n: Night): Task | null {
  if (!n.door) return 'door'; if (n.window !== 'held') return 'window';
  if (!allCaught(n.pots)) return 'pots';
  if (!n.fire) return 'fire';
  if (!n.drunk && n.kettle !== 'safe') return n.kettle === 'empty' ? 'fill' : 'boil';
  if (!n.drunk && !n.jug) return 'pour';
  if (!n.eaten) return n.lentils ? 'cook' : 'shelf';
  if (!n.drunk && n.jug === 'cool') return 'drink';
  return !n.bed ? 'mattress' : n.drunk ? null : 'drink';
}
/** Sleep with the storm in the kitchen or without a fire: that is a bad night. */
export const badNight = (n: Night) => !calm(n) || !n.fire;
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
  n.jug = o.jug === 'hot' || o.jug === 'cool' ? o.jug : null; n.cut = o.cut === 'open' || o.cut === 'clean' ? o.cut : null; n.ball = o.ball === true;
  n.drunk = o.drunk === true; n.eaten = o.eaten === true;
  n.window = o.window === 'held' || o.window === 'tied' ? 'held' : 'loose'; n.by = n.window === 'held' ? (['broom', 'rope', 'table', 'nails'] as Hold[]).find((x) => x === o.by) ?? 'rope' : null; n.door = o.door === true || o.window === 'tied'; n.seen = o.seen === true || n.window === 'held';
  if (n.door) n.block = typeof o.block === 'string' && blocks(o.block as Hold) && !(o.block === 'table' && n.by === 'table') ? (o.block as Block) : 'stool';
  n.lentils = n.eaten || o.lentils === true; if (n.bed && o.beat === 'asleep') n.beat = 'asleep';
  return n;
}
