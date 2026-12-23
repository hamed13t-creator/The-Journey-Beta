/**
 * The leaking roof: three drips and three pots, with real water. Pure numbers.
 * A drop is 0.05 millilitres (the metric drop used in medicine: 20 drops = 1 millilitre; en.wikipedia.org/wiki/Drop_(unit)).
 */
import type { Room } from './plan';

export const DROP_ML = 0.05;
/** How long it rains that night (hours). */
export const NIGHT_HOURS = 8;
export type DripId = 'slow' | 'steady' | 'fast';
export type PotId = 'saucepan' | 'stewpot' | 'bucket';
export interface Drip { id: DripId; room: Room; x: number; z: number; perMin: number }
export interface Pot { id: PotId; name: string; litres: number; x: number; z: number }
/** Where the rain comes through, and how many drops fall in a minute. */
export const DRIPS: Drip[] = [
  { id: 'steady', room: 'kitchen', x: -2.65, z: -2.55, perMin: 60 },
  { id: 'fast', room: 'children', x: 3.2, z: -1.35, perMin: 120 },
  { id: 'slow', room: 'grandparents', x: 1.75, z: 2.1, perMin: 30 },
];
/** The pots, where they stand when the hero comes in. */
export const POTS: Pot[] = [
  { id: 'saucepan', name: 'little pan', litres: 1, x: -1.95, z: -0.75 },
  { id: 'stewpot', name: 'stew pot', litres: 2, x: -3.55, z: -3.05 },
  { id: 'bucket', name: 'big bucket', litres: 10, x: -4.35, z: 3.3 },
];
export const drip = (id: DripId) => DRIPS.find((d) => d.id === id)!;
export const pot = (id: PotId) => POTS.find((p) => p.id === id)!;

/** Litres that fall from a drip in some hours. */
export const litres = (perMin: number, hours: number) => (perMin * 60 * hours * DROP_ML) / 1000;
/** Hours until a pot under a drip is full. */
export const hoursToFill = (p: Pot, d: Drip) => p.litres / litres(d.perMin, 1);
/** What the morning finds under a drip: the water in the pot, and what ran over. */
export function byMorning(p: Pot, d: Drip, hours = NIGHT_HOURS): { water: number; over: number } {
  const all = litres(d.perMin, hours); return { water: Math.min(all, p.litres), over: Math.max(0, all - p.litres) };
}
/** Which pot stands under which drip. */
export type Placed = Partial<Record<PotId, DripId>>;
/** Every drip has a pot. */
export const allCaught = (p: Placed) => DRIPS.every((d) => Object.values(p).includes(d.id));
/** Nothing runs over: the way to put the pots that a careful look (or some counting) finds. */
export const holdsAllNight = (p: Placed) => allCaught(p) && (Object.entries(p) as [PotId, DripId][]).every(([a, b]) => byMorning(pot(a), drip(b)).over === 0);
/** How the hero says an amount: "1.4 litres", "700 millilitres". */
export const say = (l: number) => (l < 1 ? `${Math.round(l * 100) * 10} millilitres` : `${(Math.round(l * 10) / 10).toString()} litres`);
