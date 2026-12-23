/**
 * The far parts of the island: what can be gathered there and what it is good for (Ak, 2026-12-22: "bigger, so we have
 * more to explore and more resources"). Each place gives something once a day, as much as the basket holds. The child
 * decides how much to load; a torn basket loses half. Pure rules (no 3D).
 * Weights are typical and rounded; how much a place gives and what a thing costs are game rates.
 */
import type { Quest, SiteId } from './explore';

export type Res = 'bamboo' | 'olives' | 'stone' | 'clay' | 'salt' | 'wax' | 'dates' | 'cloth';
export const RES: Record<Res, { emoji: string; name: string; one: string; kg: number }> = {
  bamboo: { emoji: '🎋', name: 'bamboo', one: 'pole of bamboo', kg: 1 },
  olives: { emoji: '🫒', name: 'olives', one: 'bag of olives', kg: 2 },
  stone: { emoji: '⬜', name: 'stone', one: 'flat stone', kg: 4 },
  clay: { emoji: '🟠', name: 'clay', one: 'lump of clay', kg: 2 },
  salt: { emoji: '🧂', name: 'salt', one: 'bag of salt', kg: 1 },
  wax: { emoji: '🍯', name: 'honey and wax', one: 'comb of honey', kg: 1 },
  dates: { emoji: '🌴', name: 'dates', one: 'bunch of dates', kg: 2 },
  cloth: { emoji: '⛵', name: 'sailcloth', one: 'roll of cloth', kg: 3 },
};
export const SITE: Record<SiteId, Res> = { bamboo: 'bamboo', olives: 'olives', quarry: 'stone', clay: 'clay', salt: 'salt', bees: 'wax', dates: 'dates', wreck: 'cloth' };
export const SITES = Object.keys(SITE) as SiteId[];

/** What the carrier holds before it tears: a first small bag, then the bamboo basket. */
export const bagKg = (q: Pick<Quest, 'made' | 'donkey'>) => (q.made?.includes('basket') ? 16 : 8) + (q.donkey ? 8 : 0);
export const fairTake = (r: Res, kg: number) => Math.min(8, Math.floor(kg / RES[r].kg));
export function take(r: Res, n: number, kg: number): { got: number; torn: boolean } {
  const torn = n * RES[r].kg > kg;
  return { got: torn ? Math.floor(Math.min(n, Math.floor(kg / RES[r].kg)) / 2) : n, torn };
}
export const canGather = (q: Quest, s: SiteId, day: number) => q.finds.includes(s) && q.gathered?.[s] !== day;

export type MadeId = 'basket' | 'pot' | 'store' | 'candles' | 'oil' | 'stonehouse';
export interface Recipe { id: MadeId; emoji: string; name: string; cost: Partial<Record<Res, number>>; what: string; done: string; needs?: 'hut' }
export const RECIPES: Recipe[] = [
  { id: 'basket', emoji: '🧺', name: 'Big basket', cost: { bamboo: 4 }, what: 'Carries twice as much from every place.', done: 'Split, soak, weave: over, under, over, under. Every strip holds its neighbours, so the load is shared.' },
  { id: 'pot', emoji: '🏺', name: 'Water pots', cost: { clay: 4 }, what: 'Cool, clean water, even at noon.', done: 'A little water sweats through the clay and dries in the wind. That takes heat away, so the water inside stays cool.' },
  { id: 'store', emoji: '🫙', name: 'Food store', cost: { salt: 3, dates: 3 }, what: 'Food for the days when we find none.', done: 'Salt pulls the water out of the fish, and the tiny things that spoil food cannot live without water.' },
  { id: 'candles', emoji: '🕯️', name: 'Candles', cost: { wax: 3 }, what: 'Light for long evenings.', done: 'The flame melts the wax, the wick drinks it up, and that is what really burns.' },
  { id: 'oil', emoji: '🫗', name: 'Olive oil', cost: { olives: 6 }, what: 'For the kitchen. The windmill turns the press.', done: 'The mill turns the stone, the stone crushes the olives, and the oil swims on top of the water: oil is lighter.' },
  { id: 'stonehouse', emoji: '🏠', name: 'Stone house', cost: { stone: 8, clay: 6, bamboo: 4, cloth: 2 }, what: 'Your hut gets a stone base, a clay chimney and sailcloth curtains.', done: 'Stone at the bottom, because wood that stands in wet earth rots. Now this house can grow old with us.', needs: 'hut' },
];
export const missing = (q: Pick<Quest, 'res'>, r: Recipe): [Res, number][] =>
  (Object.entries(r.cost) as [Res, number][]).map(([k, n]) => [k, n - (q.res?.[k] ?? 0)] as [Res, number]).filter(([, n]) => n > 0);
/** Can it be made now? Oil needs the turning mill, the stone house a finished hut. */
export function canMake(q: Quest, r: Recipe): 'made' | 'mill' | 'hut' | 'short' | null {
  if (q.made?.includes(r.id)) return 'made';
  if (r.id === 'oil' && !q.mill) return 'mill';
  if (r.needs === 'hut' && !q.house?.tested) return 'hut';
  return missing(q, r).length ? 'short' : null;
}
export function make(q: Quest, r: Recipe): Quest {
  const res = { ...q.res };
  for (const [k, n] of Object.entries(r.cost) as [Res, number][]) res[k] = (res[k] ?? 0) - n;
  return { ...q, res, made: [...(q.made ?? []), r.id], ...(r.id === 'stonehouse' ? { shelter: 3 as const } : {}), ...(r.id === 'store' ? { food: 2 } : {}) };
}
