/** Where everything is in the lighthouse: the long house on the ground, a round landing and the glass room above it, turning stairs between them, walls that people walk along. The building is made with the same numbers (scripts/art/lighthouse.py). Pure. */
import type { Rect } from '../../stage/walk';
import { GOING, RISE, STEP } from '../workshop/rules';
import { GOOD, RISES } from './rules';

const RAD = Math.PI / 180;
/** Steps from the ground to the landing, and from there three times as high to the lamp. */
export const STEPS = [RISES, RISES * 3];
/** Inside of the wall, and how high the floors lie (metres). */
export const R = 2.2, FLOORS = [0, (STEPS[0] * RISE) / 100, ((STEPS[0] + STEPS[1]) * RISE) / 100];
/** Everything is placed by its angle around the middle (0 = south, where the player looks in; 90 = east) and its way out. */
export const spot = (deg: number, r: number): [number, number] => [Math.sin(deg * RAD) * r, Math.cos(deg * RAD) * r];
export const degOf = (x: number, z: number) => ((Math.atan2(x, z) / RAD) + 360) % 360;
/** The stairs: where they begin, the line on which people walk, how wide they are, and how far one step turns. */
export const STAIR = { from: 110, r: 1.68, wide: STEP / 100, turn: GOING / 100 / 1.68 / RAD };
export const TOP = STAIR.from + RISES * STAIR.turn;
/** The long stairs go around once more and end above the end of the first ones: that makes their steps a little deeper. */
export const turnOf = (storey: number) => (storey ? (TOP - STAIR.from + 360) / STEPS[1] : STAIR.turn);
/** On the stairs, `u` rises above the floor where they begin. */
export function onStairs(u: number, storey: number): { x: number; y: number; z: number; heading: number } {
  const deg = STAIR.from + u * turnOf(storey), [x, z] = spot(deg, STAIR.r); return { x, y: FLOORS[storey] + (u * RISE) / 100, z, heading: (deg + 90) * RAD };
}
/** The notebook lies on the third step of the upper stairs. */
export const BOOK = onStairs(3, 1);
/** The floors above have a hole where the stairs come up. */
export const HOLE = { from: 168, to: TOP - STAIR.turn / 2, in: 1.36, out: R };
export const inHole = (x: number, z: number) => { const r = Math.hypot(x, z), d = degOf(x, z); return r > HOLE.in && r < HOLE.out + 0.1 && d > HOLE.from && d < HOLE.to; };
/** Half of the square gallery around the lamp room, and the opening that leads out to it (degrees to each side of the south). */
export const GALLERY = 3.81, DOOR = 20;
/** Half of the ground that can be walked on, on every floor. */
export const HALF = [{ w: 10, d: 4.4 }, { w: 10.3, d: 4.6 }, { w: 3.6, d: 3.6 }];
/** The door from the landing to the roof of the long house: in the west wall, half as wide as `half`, as high as `high`. It is hung on its north side and opens outwards. */
export const GATE = { half: 0.5, high: 2.02, out: 2.55 };
/** Is somebody out on the roof? */
export const outside = (x: number, z: number) => Math.max(Math.abs(x), Math.abs(z)) > 2.42;
/** Where things stand: angle and way out. */
export const AT = { boards: [322, 1.25], wheel: [68, 3.62], bucket: [326, 1.62], gate: [270, 1.5], battery: [100, 1.66], glass: [45, 1.55], rail: [0, 2.62], dog: [22, 2.6], south: [350, 1.5] } as const satisfies Record<string, readonly [number, number]>;
export const at = (k: keyof typeof AT): [number, number] => spot(AT[k][0], AT[k][1]);
/** Where the wind wheel looks: out over the eastern railing. */
export const WINDWARD = Math.PI / 2;
/** The step on which the hero stands to work on the gap. */
export const LAST = onStairs(GOOD, 0);

/** Small boxes along a part of a circle. */
function ring(r: number, from: number, to: number, size: number): Rect[] {
  const n = Math.max(1, Math.ceil(((to - from) * RAD * r) / (size * 0.8))), out: Rect[] = []; for (let i = 0; i <= n; i++) { const [x, z] = spot(from + ((to - from) * i) / n, r); out.push({ x, z, w: size, d: size }); } return out;
}
const thing = (k: keyof typeof AT, size: number): Rect => { const [x, z] = at(k); return { x, z, w: size, d: size }; };
/** The four sides of a square. */
const edge = (r: number): Rect[] => [-1, 1].flatMap((s) => [{ x: 0, z: s * r, w: r * 2, d: 0.3 }, { x: s * r, z: 0, w: 0.3, d: r * 2 }]);
/** The long house: its walls, the pillars of the tower, and what stands around in the oil room (west) and the room of the watch (east). */
const HOUSE: Rect[] = [[0, -4.6, 20.5, 0.3], [0, 2.35, 20.5, 0.3], [-10.25, -1, 0.3, 7], [10.25, -1, 0.3, 7], [0, -2.6, 5, 0.7], [-2.27, -1.6, 0.6, 1.9], [2.27, -1.6, 0.6, 1.9], [0, -3.7, 4.6, 1.6],
  [-7.7, -4.2, 1.5, 0.7], [-9.5, -2.35, 1, 1.9], [-9.4, -0.3, 1.3, 1.3], [-6, -1.25, 3, 1.6], [-5.85, 0, 1.8, 0.4], [-4.3, -4.1, 0.9, 0.7], [-3.3, -3.9, 1, 0.8], [5.45, -1.6, 1.9, 1.3], [5.2, -0.85, 0.5, 0.5], [8.55, -2.6, 0.55, 0.55], [9.45, -3.9, 1.2, 1.2], [9.62, -0.75, 1, 2.2], [7.7, -4.35, 1.6, 0.4], [4.65, -4.2, 0.5, 0.5], [3.5, -4.15, 1, 0.7], [6.95, -1.6, 0.6, 0.45]].map(([x, z, w, d]) => ({ x, z, w, d }));
/** The walls of the ground floor alone: they reach up to the ceiling. */
export const WALLS = HOUSE.slice(0, 8);
/** The three bottles stand on a crate beside the desk. */
export const BOTTLES = { x: 6.95, y: 0.43, z: -1.6 };
/** On the roof: the outside of the tower, the balustrades and the pipe of the stove. */
const ROOF: Rect[] = [[-2.36, -1.5, 0.3, 2.1], [-2.36, 1.5, 0.3, 2.1], [2.36, 0, 0.3, 5], [0, -2.36, 5, 0.3], [0, 2.36, 5, 0.3], [6.4, 2.13, 8.2, 0.36], [-6.4, 2.13, 8.2, 0.36], [0, -4.7, 20.6, 0.36], [-10.3, -1.3, 0.36, 7], [10.3, -1.3, 0.36, 7], [9.45, -4.05, 0.3, 0.3]].map(([x, z, w, d]) => ({ x, z, w, d }));
/** What nobody can walk through on each floor; `gate` = the door to the roof can be used. */
export function solids(floor: number, done: { boards: boolean; gate?: boolean }): Rect[] {
  if (floor === 0) return [...ring(R + 0.12, 108, 252, 0.3), ...ring(STAIR.r, STAIR.from + 12, 190, 0.5), ...HOUSE, ...(done.boards ? [] : [thing('boards', 0.5)])];
  if (floor === 1) return [...ring(R + 0.12, done.gate ? 290 : 270, done.gate ? 610 : 630, 0.3), ...ROOF, ...ring((HOLE.in + R) / 2, HOLE.from + 6, HOLE.to - 6, 0.62), ...ring(STAIR.r, STAIR.from + 14, HOLE.from, 0.5), thing('bucket', 0.3)];
  return [...ring(R - 0.1, DOOR + 6, 354 - DOOR, 0.22), ...edge(GALLERY + 0.05), ...ring((HOLE.in + R) / 2, HOLE.from + 6, HOLE.to - 6, 0.62), { x: 0, z: 0, w: 0.95, d: 0.95 }, thing('battery', 0.62)];
}
