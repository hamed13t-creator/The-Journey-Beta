/**
 * Four rows in the old field, as rules. Pure.
 *
 * Real numbers (Royal Horticultural Society, "How to grow ..."): salad radishes stand 2.5 to 5 cm apart and are ready after
 * about four weeks; loose-leaf lettuces 15 cm, four to six weeks; strawberries 35 to 40 cm, and planted runners fruit after about
 * 60 days; tomatoes 45 to 60 cm. French beans about 15 cm. Beans take nitrogen from the air with the help of bacteria in their roots.
 * Two weeks lie between two days of play. A square metre needs about 25 litres of water a week (University of Minnesota Extension).
 */
export type Crop = 'radish' | 'lettuce' | 'bean' | 'tomato' | 'strawberry';
export interface Sort { id: Crop; icon: string; name: string; many: string; /** Room that one plant wants (centimetres). */ apart: number; /** Nights until it is ripe (two weeks each). */ nights: number; /** Pieces from one plant that has room. */ gives: number; /** What it takes from the earth, or brings to it. */ eats: number; max: number }
export const SORTS: Sort[] = [
  { id: 'radish', icon: '🔴', name: 'Radishes', many: 'radishes', apart: 5, nights: 2, gives: 1, eats: 0.08, max: 96 },
  { id: 'lettuce', icon: '🥬', name: 'Lettuce', many: 'heads of lettuce', apart: 15, nights: 3, gives: 1, eats: 0.15, max: 40 },
  { id: 'bean', icon: '🫘', name: 'Beans', many: 'bean pods', apart: 15, nights: 5, gives: 12, eats: -0.3, max: 40 },
  { id: 'tomato', icon: '🍅', name: 'Tomatoes', many: 'tomatoes', apart: 48, nights: 5, gives: 20, eats: 0.35, max: 16 },
  { id: 'strawberry', icon: '🍓', name: 'Strawberries', many: 'strawberries', apart: 36, nights: 4, gives: 15, eats: 0.15, max: 20 },
];
export const sort = (id: Crop) => SORTS.find((s) => s.id === id)!;
/** Length of a row (metres), and how many rows there are. */
export const ROW = 2.4, ROWS = 4;
export const apart = (n: number) => (ROW * 100) / n;
/** The best number of plants in one row. */
export const best = (c: Crop) => Math.floor((ROW * 100) / sort(c).apart);

export interface Row { crop: Crop | null; n: number; /** Nights that it has grown, less when it was thirsty. */ grown: number; /** What the earth still has to give (0..1). */ food: number; /** Water in the earth (0 = dust, 1 = a puddle). */ wet: number; watered: boolean }
export const newRow = (): Row => ({ crop: null, n: 0, grown: 0, food: 0.8, wet: 0.3, watered: false });
export type Feel = 'dry' | 'good' | 'flood';
export const FINE = { from: 0.5, to: 0.8 };
export const feel = (wet: number): Feel => (wet < FINE.from ? 'dry' : wet > FINE.to ? 'flood' : 'good');
export const plant = (r: Row, crop: Crop, n: number): Row => ({ ...r, crop, n, grown: 0 });
export const ripe = (r: Row) => !!r.crop && r.grown >= sort(r.crop).nights - 0.01;
/** How big one plant can become: 1 with enough room, less when they stand on each other's feet. */
export const size = (r: Row) => (r.crop ? Math.min(1, (apart(r.n) / sort(r.crop).apart) ** 1.6) : 0);
/** What the row gives. More plants do not always give more. */
export const yields = (r: Row) => (r.crop ? Math.round(r.n * sort(r.crop).gives * size(r) * (0.45 + 0.55 * Math.min(1, r.food / 0.6))) : 0);
/** Two weeks go by: a row that had the right water grows a whole step. `rain` (0..1) falls on every row, or the sun dries it. */
export function night(r: Row, rain: number): Row {
  const f = feel(r.wet), step = !r.crop || ripe(r) ? 0 : f === 'good' ? 1 : 0.5; return { ...r, grown: Math.min(r.crop ? sort(r.crop).nights : 0, r.grown + step), wet: Math.round((0.12 + rain * 0.5) * 100) / 100, watered: false, food: r.crop ? r.food : Math.min(1, r.food + 0.06) };
}
export function harvest(r: Row): { row: Row; got: number } { const got = yields(r), s = sort(r.crop!); return { got, row: { ...r, crop: null, n: 0, grown: 0, food: Math.min(1, Math.max(0.05, r.food - s.eats)) } }; }
