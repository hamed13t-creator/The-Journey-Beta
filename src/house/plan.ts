/**
 * The old house as data (metres; x = east, z = south, the middle of the house is 0, 0). One floor, three rooms:
 * the kitchen in the west, the children's room in the north-east, the grandparents' room in the south-east.
 * The 3D rooms, the outside of the house and the walking rules are all made from this one plan.
 */
import type { Rect } from '../stage/walk';

export type Room = 'kitchen' | 'children' | 'grandparents';
export interface Opening { at: number; w: number; kind: 'door' | 'window'; sill: number; top: number; id: string }
/** A wall from (ax, az) to (bx, bz); openings are measured from its start. `low` walls are cut so that we can look in. */
export interface Wall { id: string; ax: number; az: number; bx: number; bz: number; low?: number; openings: Opening[] }

export const HOUSE = { w: 10, d: 8, wall: 2.7, thick: 0.24 };
const W = HOUSE.w / 2, D = HOUSE.d / 2, SPLIT = 0.3;
export const WALLS: Wall[] = [
  { id: 'north', ax: -W, az: -D, bx: W, bz: -D, openings: [
    { id: 'kitchen-window', kind: 'window', at: 3.1, w: 1.5, sill: 0.55, top: 1.95 }, { id: 'children-window', kind: 'window', at: 7.3, w: 1.2, sill: 0.95, top: 2.05 }] },
  { id: 'west', ax: -W, az: D, bx: -W, bz: -D, openings: [] },
  { id: 'south', ax: -W, az: D, bx: W, bz: D, low: 0.42, openings: [{ id: 'front-door', kind: 'door', at: 1.4, w: 1.05, sill: 0, top: 2.15 }, { id: 'bench-window', kind: 'window', at: 3.35, w: 1.2, sill: 0.95, top: 2.05 }, { id: 'desk-window', kind: 'window', at: 6.05, w: 1.4, sill: 0.95, top: 2.05 }] },
  { id: 'east', ax: W, az: D, bx: W, bz: -D, low: 0.42, openings: [{ id: 'east-window', kind: 'window', at: 2, w: 1.3, sill: 0.95, top: 2.05 }] },
  { id: 'split', ax: SPLIT, az: -D, bx: SPLIT, bz: D, low: 1.05, openings: [{ id: 'children-door', kind: 'door', at: 2.5, w: 1, sill: 0, top: 2.1 }, { id: 'grand-door', kind: 'door', at: 4.7, w: 1, sill: 0, top: 2.1 }] },
  { id: 'cross', ax: SPLIT, az: 0.25, bx: W, bz: 0.25, low: 1.05, openings: [] },
];
export const ROOMS: Record<Room, Rect> = {
  kitchen: { x: (-W + SPLIT) / 2, z: 0, w: W + SPLIT, d: 2 * D },
  children: { x: (W + SPLIT) / 2, z: (-D + 0.25) / 2, w: W - SPLIT, d: D + 0.25 },
  grandparents: { x: (W + SPLIT) / 2, z: (D + 0.25) / 2, w: W - SPLIT, d: D - 0.25 },
};
export const roomAt = (x: number, z: number): Room => (x < SPLIT ? 'kitchen' : z < 0.25 ? 'children' : 'grandparents');

/** Furniture that stands in the way, by its middle and size. */
export const FURNITURE = {
  stove: { x: -4.4, z: -1.1, w: 0.95, d: 1.5 },
  woodbox: { x: -4.24, z: 0.42, w: 1.16, d: 1.14 },
  shelf: { x: -4.15, z: -3.6, w: 1.4, d: 0.5 },
  table: { x: -1.55, z: -0.75, w: 1.5, d: 0.85 },
  bench: { x: -1.55, z: 0.02, w: 1.3, d: 0.32 },
  bedA: { x: 4.3, z: -2.75, w: 1, d: 1.95 },
  bedB: { x: 1.05, z: -3.0, w: 1, d: 1.75 },
  chest: { x: 2.7, z: -3.6, w: 0.95, d: 0.5 },
  bigbed: { x: 3.75, z: 1.45, w: 2.1, d: 1.75 },
  desk: { x: 1.75, z: 3.55, w: 1.5, d: 0.62 },
  wardrobe: { x: 1.55, z: 0.68, w: 1.1, d: 0.55 },
  bookcase: { x: 0.025, z: 0.1, w: 0.29, d: 1 },
} satisfies Record<string, Rect>;
export type Piece = keyof typeof FURNITURE;
/** Where the table stands when it holds the window or the door, and where the wood box rolls to: under it lies the way down. */
export const TABLE_AT_PANE: Rect = { x: -1.15, z: -3.36, w: 1.5, d: 0.85 }, /** ... and the front door. */ TABLE_AT_DOOR: Rect = { x: -3.08, z: 3.42, w: 1.5, d: 0.85 }, BOX_AWAY: Rect = { ...FURNITURE.woodbox, z: 1.72 };
/** Where the hero opens the wardrobe to change clothes. */
export const CLOTHES = { x: FURNITURE.wardrobe.x + 0.2, y: 1.35, z: FURNITURE.wardrobe.z + 0.3, stand: [FURNITURE.wardrobe.x + 0.3, FURNITURE.wardrobe.z + 0.72] as [number, number] };
/** The carpet in the kitchen (somebody rolled it up). */
export const CARPET: Rect = { x: -2.35, z: 2.05, w: 2.3, d: 1.55 };
export const HATCH: Rect = { x: -4.24, z: 0.42, w: 1.06, d: 1.06 };
/** Somebody counted the floorboards: a chalk cross on every second one. The carpet lies over them again; nobody should see it. */
export const CHALK: [number, number][] = Array.from({ length: 12 }, (_, k): [number, number] => [CARPET.x + 0.72 - (k % 4) * 0.46 + ((k * 7) % 5 - 2) * 0.03, 1.535 + Math.floor(k / 4) * 0.54]);
/** Where the things on the list always were. Somebody took them. What is left is easy to miss: a gap, a pale spot, a scratch. */
export const PLACES = {
  recipes: { x: -3.75, y: 1.16, z: -3.5, turn: 0.3, w: 0.19, d: 0.25, stand: [-4.35, -2.95] }, plants: { x: 1.5, y: 1.14, z: 0.72, turn: 0.5, w: 0.19, d: 0.25, stand: [0.92, 1.3] },
  engine: { x: 1.35, y: 0.74, z: 3.48, turn: -0.25, w: 0.26, d: 0.32, stand: [1.4, 2.95] }, photos: { x: 2.72, y: 0.51, z: -3.55, turn: 0.15, w: 0.26, d: 0.32, stand: [2.1, -2.95] },
  box: { x: 3.4, y: 0.004, z: 2.72, turn: 0.1, w: 0.42, d: 0.3, stand: [2.75, 2.8] },
} satisfies Record<string, { x: number; y: number; z: number; turn: number; w: number; d: number; /** Where the hero looks from, beside it. */ stand: [number, number] }>;
/** Small things that are only seen by those who look: the family on the kitchen wall, the silver clock, a drawing, a marble under a bed. */
export const SEEN = {
  picture: { x: -2.75, y: 1.55, z: -3.86, stand: [-2.75, -3.2] }, clock: { x: -4.45, y: 2.05, z: -3.62, stand: [-3.95, -2.95] }, drawing: { x: 1.91, y: 1.89, z: -3.86, stand: [1.9, -3.1] }, marble: { x: 1.66, y: 0.02, z: -2.35, stand: [2.05, -2.1] },
} satisfies Record<string, { x: number; y: number; z: number; stand: [number, number] }>;
/** The middle of the kitchen window. */
export const PANE = { x: -1.15, z: -HOUSE.d / 2 + 0.1 };
/** Beside it, so that it can be seen past the hero. */
export const BY_PANE: [number, number] = [PANE.x - 0.62, PANE.z + 0.62];
/** Where the hero comes in, and which way is into the room (radians, 0 = south). */
export const DOORSTEP = { x: -3.08, z: 3.35, heading: Math.PI };

/** Everything nobody can walk through: the furniture (some of it may stand somewhere else) and the solid parts of the walls. */
export function solids(moved: Partial<Record<Piece, Rect>> = {}): Rect[] {
  const out: Rect[] = Object.values({ ...FURNITURE, ...moved }).map((r) => ({ ...r }));
  for (const w of WALLS) {
    const alongX = w.az === w.bz, len = Math.hypot(w.bx - w.ax, w.bz - w.az), sx = Math.sign(w.bx - w.ax), sz = Math.sign(w.bz - w.az), t = HOUSE.thick;
    let from = 0;
    const put = (a: number, b: number) => { if (b - a < 0.01) return; const m = (a + b) / 2, x = w.ax + sx * m, z = w.az + sz * m; out.push(alongX ? { x, z, w: b - a, d: t } : { x, z, w: t, d: b - a }); };
    // the front door is shut at night: only the doors between the rooms can be walked through
    for (const o of w.openings.filter((q) => q.kind === 'door' && q.id !== 'front-door')) { put(from, o.at); from = o.at + o.w; }
    put(from, len);
  }
  return out;
}
