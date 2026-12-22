/**
 * Inside the hut: furniture the child makes to measure, on a half-metre grid. Pure rules (no 3D).
 * The size is the lesson: a bed must be longer than the sleeper and still fit between the walls, and the door must
 * stay free. Nothing is ever "wrong": a piece that does not fit simply does not go there, and we see why.
 *
 * Real figures:
 * - Typical heights by age, middle of the WHO growth reference (5 to 19 years), rounded to 5 cm:
 *   https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/height-for-age
 * - A bed is usually made 10 to 20 cm longer than the sleeper.
 */
import { hasCell, cellsOf, parseEdge, defaultDoor, type Shape } from './shape';

export type PieceKind = 'bed' | 'table' | 'stool' | 'shelf' | 'rug' | 'lamp' | 'petbed';
/** l x w in half metres; x, z = the north-west half-metre square; r = turned a quarter. */
export interface Piece { kind: PieceKind; x: number; z: number; l: number; w: number; r?: 0 | 1 }
export interface PieceInfo { emoji: string; name: string; l: [number, number]; w: number; max: number; say: string }
export const PIECES: Record<PieceKind, PieceInfo> = {
  bed: { emoji: '🛏️', name: 'Bed', l: [2, 5], w: 2, max: 3, say: 'Long enough to sleep stretched out.' },
  table: { emoji: '🪵', name: 'Table', l: [1, 4], w: 1, max: 1, say: 'To eat, draw and plan.' },
  stool: { emoji: '🪑', name: 'Stool', l: [1, 1], w: 1, max: 4, say: 'One for each friend.' },
  shelf: { emoji: '📚', name: 'Shelf', l: [1, 4], w: 1, max: 2, say: 'Keeps food dry and off the floor. Stands against a wall.' },
  rug: { emoji: '🟥', name: 'Rug', l: [2, 4], w: 2, max: 1, say: 'Woven reeds. Warm feet, and you can put things on it.' },
  lamp: { emoji: '🪔', name: 'Lamp', l: [1, 1], w: 1, max: 1, say: 'Light for the evening, kept away from the reeds.' },
  petbed: { emoji: '🧺', name: 'Pet basket', l: [1, 1], w: 1, max: 1, say: 'A soft corner for your friend.' },
};
export const PIECE_ORDER: PieceKind[] = ['bed', 'table', 'stool', 'shelf', 'rug', 'lamp', 'petbed'];

const HEIGHT: [number, number][] = [[5, 110], [6, 115], [7, 120], [8, 125], [9, 135], [10, 140], [11, 145], [12, 150], [13, 155], [14, 160], [15, 165], [16, 170]];
export const heightCm = (age: number) => (HEIGHT.find(([a]) => a >= age) ?? HEIGHT[HEIGHT.length - 1])[1];
/** The shortest bed (half metres) the explorer can stretch out in. */
export const bedFor = (age: number) => Math.ceil((heightCm(age) + 10) / 50);

export const footOf = (p: Piece): [number, number][] => {
  const w = p.r ? p.w : p.l, d = p.r ? p.l : p.w, out: [number, number][] = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.push([p.x + i, p.z + j]);
  return out;
};
const halfIn = (s: Shape, x: number, z: number) => hasCell(s, Math.floor(x / 2), Math.floor(z / 2));
/** The two half squares just inside the door: they stay free. */
export function doorway(s: Shape, door?: string): [number, number][] {
  const e = parseEdge(door ?? defaultDoor(s)); if (!e) return [];
  const x = e.i * 2, z = e.j * 2;
  return e.s === 'n' ? [[x, z], [x + 1, z]] : e.s === 's' ? [[x, z + 1], [x + 1, z + 1]] : e.s === 'w' ? [[x, z], [x, z + 1]] : [[x + 1, z], [x + 1, z + 1]];
}
export type NoFit = 'wall' | 'door' | 'taken' | 'nowall' | 'max';
export const NOFIT_TEXT: Record<NoFit, string> = {
  wall: 'It goes through the wall. Move it, turn it, or make it shorter.',
  door: 'It blocks the door. We need to get out!',
  taken: 'Something already stands there.',
  nowall: 'A shelf needs a wall behind it, or it tips over.',
  max: 'That is enough of these.',
};
export function fits(s: Shape, door: string | undefined, have: Piece[], p: Piece): NoFit | null {
  const foot = footOf(p);
  if (foot.some(([x, z]) => !halfIn(s, x, z))) return 'wall';
  if (have.filter((q) => q.kind === p.kind).length >= PIECES[p.kind].max) return 'max';
  if (p.kind !== 'rug' && foot.some(([x, z]) => doorway(s, door).some(([a, b]) => a === x && b === z))) return 'door';
  if (have.some((q) => (q.kind === 'rug') === (p.kind === 'rug') && footOf(q).some(([a, b]) => foot.some(([x, z]) => a === x && b === z)))) return 'taken';
  if (p.kind === 'shelf') {
    const back = (dx: number, dz: number) => foot.every(([x, z]) => !halfIn(s, x + dx, z + dz));
    if (!(p.r ? back(-1, 0) || back(1, 0) : back(0, -1) || back(0, 1))) return 'nowall';
  }
  return null;
}
/** The first free place for a piece, trying it straight and turned (or null: it does not fit anywhere). */
export function spotFor(s: Shape, door: string | undefined, have: Piece[], kind: PieceKind, l: number): Piece | null {
  for (const r of [0, 1] as const) for (let z = 0; z < s.d * 2; z++) for (let x = 0; x < s.w * 2; x++) {
    const p: Piece = { kind, x, z, l, w: PIECES[kind].w, r };
    if (fits(s, door, have, p) === null) return p;
  }
  return null;
}
/** Saved furniture that still fits this hut (a hut may be drawn again). */
export function cleanPieces(s: Shape, door: string | undefined, raw: unknown): Piece[] {
  const out: Piece[] = [];
  if (Array.isArray(raw)) for (const o of raw) {
    if (!o || !(o.kind in PIECES)) continue;
    const i = PIECES[o.kind as PieceKind], p: Piece = { kind: o.kind, x: o.x | 0, z: o.z | 0, l: Math.max(i.l[0], Math.min(i.l[1], o.l | 0)), w: i.w, r: o.r ? 1 : 0 };
    if (fits(s, door, out, p) === null) out.push(p);
  }
  return out;
}

/** Comfort, 0 to 5 hearts, and the next thing that would help. */
export function comfort(s: Shape, have: Piece[], age: number): { hearts: number; next: string | null } {
  const n = (k: PieceKind) => have.filter((p) => p.kind === k), used = have.filter((p) => p.kind !== 'rug').reduce((a, p) => a + p.l * p.w, 0), all = cellsOf(s).length * 4;
  const checks: [boolean, string][] = [
    [n('bed').some((p) => p.l >= bedFor(age)), n('bed').length ? 'Your feet stick out of the bed: make a longer one.' : 'A bed, so nobody sleeps on the cold ground.'],
    [n('table').length > 0 && n('stool').length > 0, 'A table and a stool, to eat together.'],
    [n('shelf').length > 0, 'A shelf, to keep the food dry.'],
    [n('lamp').length > 0 || n('rug').length > 0, 'A lamp or a rug makes it cosy.'],
    [n('petbed').length > 0 && used <= all * 0.6, n('petbed').length ? 'It is getting crowded: leave space to walk.' : 'A basket for your animal friend.'],
  ];
  return { hearts: checks.filter(([k]) => k).length, next: checks.find(([k]) => !k)?.[1] ?? null };
}
