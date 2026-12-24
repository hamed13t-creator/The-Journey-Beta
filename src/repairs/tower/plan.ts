/** Where everything is in the tower: three round floors, two turning stairs between them, walls that people walk along. Pure. */
import type { Rect } from '../../stage/walk';
import { GOING, RISE, STEP } from '../workshop/rules';
import { CRACK, GOOD, RISES } from './rules';

const RAD = Math.PI / 180;
/** Inside of the wall, and the height from floor to floor (metres). */
export const R = 2.2, STOREY = (RISES * RISE) / 100, FLOORS = [0, STOREY, STOREY * 2];
/** Everything is placed by its angle around the middle (0 = south, where the player looks in; 90 = east) and its way out. */
export const spot = (deg: number, r: number): [number, number] => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];
export const degOf = (x: number, z: number) => ((Math.atan2(x, z) / RAD) + 360) % 360;
/** The stairs: where they begin, the line on which people walk, how wide they are, and how far one step turns. */
export const STAIR = { from: 110, r: 1.68, wide: STEP / 100, turn: GOING / 100 / 1.68 / RAD };
export const TOP = STAIR.from + RISES * STAIR.turn;
/** On the stairs, `u` rises above the floor where they begin. */
export function onStairs(u: number, storey: number): { x: number; y: number; z: number; heading: number } {
  const deg = STAIR.from + u * STAIR.turn, [x, z] = spot(deg, STAIR.r); return { x, y: FLOORS[storey] + (u * RISE) / 100, z, heading: (deg + 90) * RAD };
}
/** The floors above have a hole where the stairs come up. */
export const HOLE = { from: 168, to: TOP - STAIR.turn / 2, in: 1.36, out: R };
export const inHole = (x: number, z: number) => { const r = Math.hypot(x, z), d = degOf(x, z); return r > HOLE.in && r < HOLE.out + 0.1 && d > HOLE.from && d < HOLE.to; };
/** The gallery around the lamp room, and the opening that leads out to it (degrees to each side of the south). */
export const GALLERY = 3.05, DOOR = 20;
/** Where things stand: angle and way out. */
export const AT = { boards: [322, 1.25], part: [38, 1.35], trunk: [92, 1.62], coat: [CRACK, 2.1], bucket: [285, 1.55], battery: [112, 1.5], glass: [45, 1.55], rail: [0, 2.62], dog: [22, 2.6], south: [350, 1.5] } as const satisfies Record<string, readonly [number, number]>;
export const at = (k: keyof typeof AT): [number, number] => spot(AT[k][0], AT[k][1]);
/** The step on which the hero stands to work on the gap. */
export const LAST = onStairs(GOOD, 0);

/** Small boxes along a part of a circle. */
function ring(r: number, from: number, to: number, size: number): Rect[] {
  const n = Math.max(1, Math.ceil(((to - from) * RAD * r) / (size * 0.8))), out: Rect[] = []; for (let i = 0; i <= n; i++) { const [x, z] = spot(from + ((to - from) * i) / n, r); out.push({ x, z, w: size, d: size }); } return out;
}
const thing = (k: keyof typeof AT, size: number): Rect => { const [x, z] = at(k); return { x, z, w: size, d: size }; };
/** What nobody can walk through on each floor. */
export function solids(floor: number, done: { boards: boolean; part: boolean }): Rect[] {
  if (floor === 0) return [...ring(R + 0.12, 0, 360, 0.3), ...ring(STAIR.r, STAIR.from + 12, 190, 0.5), ...(done.boards ? [] : [thing('boards', 0.5)]), ...(done.part ? [] : [thing('part', 0.6)])];
  if (floor === 1) return [...ring(R + 0.12, 0, 360, 0.3), ...ring((HOLE.in + R) / 2, HOLE.from + 6, HOLE.to - 6, 0.62), ...ring(STAIR.r, STAIR.from + 14, HOLE.from, 0.5), thing('trunk', 0.6), thing('bucket', 0.3)];
  return [...ring(R - 0.1, DOOR + 6, 354 - DOOR, 0.22), ...ring(GALLERY + 0.1, 0, 360, 0.3), ...ring((HOLE.in + R) / 2, HOLE.from + 6, HOLE.to - 6, 0.62), { x: 0, z: 0, w: 0.95, d: 0.95 }, thing('battery', 0.5)];
}
