/**
 * Story beta S2: shelter. Night 1 is a lean-to; then the child draws a hut on a 1 m grid, works out its
 * materials, gathers them over one or more days and watches it go up in stages. A roof that is too flat
 * or too thin leaks in the first storm, and gets fixed.
 *
 * Real figures (checked 2026-12-09):
 * - Grass thatch needs a roof slope of at least 45° (palm leaf about 34°); finished thatch has 2 to 3 layers of
 *   bundles, 15 to 20 cm thick. FAO, Farm structures, roofing materials: https://www.fao.org/4/S1250E/S1250E0l.htm
 * - A pitched roof's surface = floor area ÷ cos(slope) (geometry): at 45° that is about 1.41 × the floor.
 * Our hut: log walls 2 m high of logs 20 cm thick, so 10 rows of logs, each row as long as the walls (the perimeter).
 * Game rates (not facts, chosen so a hut takes 3 to 6 days): one trip to the woods brings 8 m of log (Tamo and the
 * child carry 2 poles of 2 m each), one trip to the stream bank brings reeds for 4 m² of one layer; 8 trips a day.
 */
import type { Stage } from './placement';
import { cellsOf, edgesOf, type Shape } from './shape';

export const WALL_M = 2, LOG_CM = 20, ROWS = (WALL_M * 100) / LOG_CM;   // 10 rows of logs
export const LOG_TRIP_M = 8, REED_TRIP_M2 = 4, TRIPS_PER_DAY = 8;
export const PITCHES = [30, 45, 60] as const;
export type Pitch = (typeof PITCHES)[number];
export const MIN_PITCH = 45, MIN_LAYERS = 2;

/** The child's design: a floor of any joined shape, a door, windows, the roof slope and its layers. */
export interface Plan extends Shape { pitch: Pitch; layers: number; door?: string; wins?: string[] }
export interface House extends Plan {
  logs: number;         // metres of log delivered
  thatch: number;       // m² of thatch delivered (one layer)
  leaked: boolean;      // the roof let rain in once
  fixed: boolean;       // ...and the child fixed it
  tested: boolean;      // it came through a storm dry: the hut is finished
  day: number;          // the farm day of the last gathering (one gathering a day)
  id?: string;          // the hut item on the island
}

export const area = (p: Shape) => cellsOf(p).length;
export const perimeter = (p: Shape) => edgesOf(p).length;
export const logsNeeded = (p: Shape) => perimeter(p) * ROWS;
/** Roof surface in m² (rounded up to a whole m²): floor ÷ cos(slope). */
export const roofArea = (p: Shape & Pick<Plan, 'pitch'>) => Math.ceil(area(p) / Math.cos((p.pitch * Math.PI) / 180) - 1e-9);
export const thatchNeeded = (p: Plan) => roofArea(p) * p.layers;
export const tripsFor = (need: number, perTrip: number) => Math.ceil(need / perTrip);
/** Will the roof let rain in? Too flat for grass thatch, or fewer than 2 layers. */
export const leaks = (p: Plan) => p.pitch < MIN_PITCH || p.layers < MIN_LAYERS;

/** How far the build has come: walls and roof each 0..1, from the materials delivered. */
export function progress(h: House): { walls: number; roof: number; done: boolean } {
  const walls = Math.min(1, h.logs / logsNeeded(h)), roof = walls < 1 ? 0 : Math.min(1, h.thatch / thatchNeeded(h));
  return { walls, roof, done: walls >= 1 && roof >= 1 };
}
/** What one trip brings (m of log, m² of reeds); better tools and the donkey raise it (see tools.ts). */
export interface Rates { logM: number; reedM2: number }
export const BASE_RATES: Rates = { logM: LOG_TRIP_M, reedM2: REED_TRIP_M2 };
export const newHouse = (p: Plan): House => ({ ...p, logs: 0, thatch: 0, leaked: false, fixed: false, tested: false, day: 0 });
/** Days of gathering left for this hut (one gathering = TRIPS_PER_DAY trips). */
export function daysLeft(h: House, r: Rates = BASE_RATES): number {
  const logTrips = tripsFor(Math.max(0, logsNeeded(h) - h.logs), r.logM), reedTrips = tripsFor(Math.max(0, thatchNeeded(h) - h.thatch), r.reedM2);
  return Math.ceil(logTrips / TRIPS_PER_DAY) + Math.ceil(reedTrips / TRIPS_PER_DAY);
}
/** What the mentor says when the roof leaks, and how it is fixed (real reasons). */
export function leakWhy(p: Plan, stage: Stage): string {
  if (stage === 'helper') return 'Drip, drip! The rain found a thin spot at the top of the roof. More reeds there will stop it.';
  const why: string[] = [];
  if (p.pitch < MIN_PITCH) why.push(`the roof is too flat (${p.pitch}°): grass thatch needs at least ${MIN_PITCH}° so the rain runs off before it soaks in`);
  if (p.layers < MIN_LAYERS) why.push(`one layer of reeds is too thin: thatchers lay 2 to 3 layers, about 15 to 20 cm thick`);
  return `Drip, drip! Water is coming through. Why? ${why.join(', and ')}.`;
}
/** The fix: a steeper roof (if it was too flat) and enough layers. More thatch is needed; the walls stay. */
export function fixPlan(p: Plan): Plan {
  return { ...p, pitch: p.pitch < MIN_PITCH ? 45 : p.pitch, layers: Math.max(p.layers, MIN_LAYERS) };
}


/**
 * Act first, maths after (Ak, 2026-12-22): every morning the child decides how much to load on each trip and how
 * many trips to make; the walls show the result, and only then Tamo explains the numbers.
 * One pole is 2 m long; one reed bundle covers 1 m² of one layer.
 */
export const POLE_M = 2;
export type Haul = 'logs' | 'reeds';
export const haulNow = (h: House): Haul => (h.logs < logsNeeded(h) ? 'logs' : 'reeds');
export const leftNow = (h: House): number => (haulNow(h) === 'logs' ? logsNeeded(h) - h.logs : thatchNeeded(h) - h.thatch);
/** What one piece brings: 2 m of log, or 1 m² of reeds. */
export const pieceOf = (what: Haul) => (what === 'logs' ? POLE_M : 1);
/** A fair load for one trip (pieces), from the tools and the donkey. */
export const fairLoad = (what: Haul, r: Rates) => (what === 'logs' ? r.logM / POLE_M : r.reedM2);

export interface HaulResult { house: House; what: Haul; got: number; brought: number; over: number; short: number; tired: boolean; trips: number }
/** The day's work with the child's own numbers. Too heavy a load: everyone is worn out after half the trips. */
export function haul(h: House, pieces: number, trips: number, r: Rates = BASE_RATES): HaulResult {
  const what = haulNow(h), left = leftNow(h), fair = fairLoad(what, r), tired = pieces > fair;
  const done = tired ? Math.max(1, Math.floor(trips / 2)) : trips, brought = Math.min(pieces, fair) * pieceOf(what) * done, got = Math.min(left, brought);
  const house = what === 'logs' ? { ...h, logs: h.logs + got } : { ...h, thatch: h.thatch + got };
  return { house, what, got, brought, over: Math.max(0, brought - left), short: Math.max(0, left - brought), tired, trips: done };
}
