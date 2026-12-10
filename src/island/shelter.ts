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
import type { Problem } from './problems';
import { SeededRandom } from '../core/rng';

export const WALL_M = 2, LOG_CM = 20, ROWS = (WALL_M * 100) / LOG_CM;   // 10 rows of logs
export const LOG_TRIP_M = 8, REED_TRIP_M2 = 4, TRIPS_PER_DAY = 8;
export const MIN_SIDE = 2, MAX_SIDE = 4;
export const PITCHES = [30, 45, 60] as const;
export type Pitch = (typeof PITCHES)[number];
export const MIN_PITCH = 45, MIN_LAYERS = 2;

export interface Plan { w: number; d: number; pitch: Pitch; layers: number }
export interface House extends Plan {
  logs: number;         // metres of log delivered
  thatch: number;       // m² of thatch delivered (one layer)
  leaked: boolean;      // the roof let rain in once
  fixed: boolean;       // ...and the child fixed it
  tested: boolean;      // it came through a storm dry: the hut is finished
  day: number;          // the farm day of the last gathering (one gathering a day)
  id?: string;          // the hut item on the island
}

export const area = (p: Pick<Plan, 'w' | 'd'>) => p.w * p.d;
export const perimeter = (p: Pick<Plan, 'w' | 'd'>) => 2 * (p.w + p.d);
export const logsNeeded = (p: Pick<Plan, 'w' | 'd'>) => perimeter(p) * ROWS;
/** Roof surface in m² (rounded up to a whole m²): floor ÷ cos(slope). */
export const roofArea = (p: Pick<Plan, 'w' | 'd' | 'pitch'>) => Math.ceil(area(p) / Math.cos((p.pitch * Math.PI) / 180) - 1e-9);
export const thatchNeeded = (p: Plan) => roofArea(p) * p.layers;
export const tripsFor = (need: number, perTrip: number) => Math.ceil(need / perTrip);
/** Will the roof let rain in? Too flat for grass thatch, or fewer than 2 layers. */
export const leaks = (p: Plan) => p.pitch < MIN_PITCH || p.layers < MIN_LAYERS;
export const clampSide = (n: number) => Math.max(MIN_SIDE, Math.min(MAX_SIDE, Math.round(n)));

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
/** What today's gathering brings: logs until the walls are done, then reeds. Never more than still needed. */
export function gatherDay(h: House, r: Rates = BASE_RATES): { house: House; what: 'logs' | 'reeds'; got: number } {
  if (h.logs < logsNeeded(h)) { const got = Math.min(r.logM * TRIPS_PER_DAY, logsNeeded(h) - h.logs); return { house: { ...h, logs: h.logs + got }, what: 'logs', got }; }
  const got = Math.min(r.reedM2 * TRIPS_PER_DAY, Math.max(0, thatchNeeded(h) - h.thatch));
  return { house: { ...h, thatch: h.thatch + got }, what: 'reeds', got };
}

/**
 * The planning questions after the child draws the hut, by stage. Helpers (5-7) get none: they count by
 * carrying. Builders: perimeter and area. Engineers: metres of log and trips. Planners: the roof surface.
 */
export function planQuestions(stage: Stage, level: number, p: Plan, rng: SeededRandom): Problem[] {
  const near = (v: number, d: number[]) => { const s = [...new Set([v, ...d.filter((x) => x > 0 && x !== v)])].slice(0, 4); for (let i = s.length - 1; i > 0; i--) { const j = rng.range(0, i); [s[i], s[j]] = [s[j], s[i]]; } return { choices: s.map(String), answer: s.indexOf(v) }; };
  const P = perimeter(p), A = area(p), L = logsNeeded(p), R = roofArea(p);
  const out: Problem[] = [];
  if (stage === 'builder') {
    out.push({ family: 'house', level, input: level >= 3 ? 'pad' : 'choice', unit: 'm', ...(level >= 3 ? { answer: P } : near(P, [A, p.w + p.d, P + 2])),
      text: `Your hut is ${p.w} m wide and ${p.d} m deep. How many metres of wall go all the way round (the perimeter)?`,
      explain: `${p.w} + ${p.d} + ${p.w} + ${p.d} = ${P} m of wall.`, demo: 'short' });
    out.push({ family: 'house', level, input: level >= 3 ? 'pad' : 'choice', unit: 'm²', ...(level >= 3 ? { answer: A } : near(A, [P, A + p.w, p.w + p.d])),
      text: `And the floor: ${p.w} m by ${p.d} m. How many square metres is it (the area)?`,
      explain: `${p.w} × ${p.d} = ${A} m². Each 1 m square of the grid is 1 m².`, demo: 'short' });
  } else if (stage === 'engineer') {
    out.push({ family: 'house', level, input: 'pad', unit: 'm', answer: L,
      text: `The walls are ${WALL_M} m high and built of logs ${LOG_CM} cm thick, so there are ${ROWS} rows of logs. Each row goes all round the hut (${P} m). How many metres of log do we need?`,
      explain: `${ROWS} rows × ${P} m = ${L} m of log.`, demo: 'short' });
    const T = tripsFor(L, LOG_TRIP_M);
    out.push({ family: 'house', level, input: 'choice', unit: 'trips', ...near(T, [Math.floor(L / LOG_TRIP_M), T + 2, Math.round(L / 10)]),
      text: `One trip to the woods brings ${LOG_TRIP_M} m of logs. How many trips for ${L} m?`,
      explain: `${L} ÷ ${LOG_TRIP_M} = ${(L / LOG_TRIP_M).toFixed(1).replace(/\.0$/, '')}, so ${T} trips (the last one can be lighter).`, demo: 'short' });
  } else if (stage === 'planner') {
    out.push({ family: 'house', level, input: 'pad', unit: 'm²', answer: R,
      text: `The floor is ${A} m² and the roof slopes at ${p.pitch}°. A sloping roof is bigger than the floor: surface = floor ÷ cos(${p.pitch}°). How many m² of roof, rounded up?`,
      explain: `cos ${p.pitch}° ≈ ${Math.cos((p.pitch * Math.PI) / 180).toFixed(2)}, so ${A} ÷ ${Math.cos((p.pitch * Math.PI) / 180).toFixed(2)} ≈ ${R} m².`, demo: 'short' });
    out.push({ family: 'house', level, input: 'pad', unit: 'm²', answer: thatchNeeded(p),
      text: `Thatch goes on in ${p.layers} layer${p.layers > 1 ? 's' : ''}. How many m² of reed bundles do we cut for ${R} m² of roof?`,
      explain: `${R} m² × ${p.layers} = ${thatchNeeded(p)} m².`, demo: 'short' });
  }
  return out;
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
  return { w: p.w, d: p.d, pitch: p.pitch < MIN_PITCH ? 45 : p.pitch, layers: Math.max(p.layers, MIN_LAYERS) };
}

/**
 * The question before each day's gathering (Ak's "need 200 planks, have 120" idea), by stage.
 * Builders: how many more (subtraction), or today's load on the first day (multiplication).
 * Engineers: how many more trips (division, rounding up). Planners: how many more days.
 */
export function gatherQuestion(stage: Stage, level: number, h: House, rng: SeededRandom, r: Rates = BASE_RATES): Problem | null {
  if (stage === 'helper') return null;
  const logs = h.logs < logsNeeded(h), need = logs ? logsNeeded(h) : thatchNeeded(h), have = logs ? h.logs : h.thatch, left = need - have;
  const unit = logs ? 'm' : 'm²', what = logs ? 'logs' : 'reeds', per = logs ? r.logM : r.reedM2;
  const near = (v: number, d: number[]) => { const s = [...new Set([v, ...d.filter((x) => x > 0 && x !== v)])].slice(0, 4); for (let i = s.length - 1; i > 0; i--) { const j = rng.range(0, i); [s[i], s[j]] = [s[j], s[i]]; } return { choices: s.map(String), answer: s.indexOf(v) }; };
  if (stage === 'builder') {
    if (have === 0) {
      const v = per * TRIPS_PER_DAY;
      return { family: 'gather', level, input: level >= 3 ? 'pad' : 'choice', unit, ...(level >= 3 ? { answer: v } : near(v, [per + TRIPS_PER_DAY, v - per, v + per])),
        text: `Each trip brings ${per} ${unit} of ${what}, and we can make ${TRIPS_PER_DAY} trips a day. How many ${unit} do we bring today?`,
        explain: `${TRIPS_PER_DAY} × ${per} = ${v} ${unit}.`, demo: 'short' };
    }
    return { family: 'gather', level, input: level >= 3 ? 'pad' : 'choice', unit, ...(level >= 3 ? { answer: left } : near(left, [need + have, left + 10, left - 2])),
      text: `We need ${need} ${unit} of ${what}. We already have ${have} ${unit}. How many more ${unit} do we need?`,
      explain: `${need} − ${have} = ${left} ${unit} still to bring.`, demo: 'short' };
  }
  const trips = tripsFor(left, per);
  if (stage === 'engineer') return { family: 'gather', level, input: 'pad', unit: 'trips', answer: trips,
    text: `We need ${need} ${unit} of ${what} and have ${have} ${unit}. One trip brings ${per} ${unit}. How many more trips? (A part-load still needs a whole trip.)`,
    explain: `${need} − ${have} = ${left} ${unit}. ${left} ÷ ${per} = ${(left / per).toFixed(2).replace(/\.?0+$/, '')}, rounded up: ${trips} trips.`, demo: 'short' };
  const days = Math.ceil(trips / TRIPS_PER_DAY);
  return { family: 'gather', level, input: 'pad', unit: 'days', answer: days,
    text: `${left} ${unit} of ${what} still to bring, ${per} ${unit} a trip, ${TRIPS_PER_DAY} trips a day. How many more days of gathering ${what}?`,
    explain: `${left} ÷ ${per} → ${trips} trips; ${trips} ÷ ${TRIPS_PER_DAY} → ${days} day${days > 1 ? 's' : ''} (round up: a short day still counts).`, demo: 'short' };
}
