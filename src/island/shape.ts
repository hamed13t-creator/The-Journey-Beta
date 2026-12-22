/**
 * The floor of a hut the child draws on the land: any joined shape made of 1 m squares, with a door and windows
 * on its outer walls. Pure rules (no 3D). A shape without `cells` is a full rectangle (older saves).
 */
import { N, idx, inside } from './world';

export type Side = 'n' | 'e' | 's' | 'w';
export const SIDES: Side[] = ['n', 'e', 's', 'w'];
export const STEP: Record<Side, [number, number]> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
/** w x d metres around the shape; cells = w*d characters, row by row from the north-west, '1' = floor. */
export interface Shape { w: number; d: number; cells?: string }
export interface Edge { i: number; j: number; s: Side }

export const MIN_AREA = 4, MAX_AREA = 20, MAX_SPAN = 6;

export const hasCell = (p: Shape, i: number, j: number): boolean =>
  i >= 0 && j >= 0 && i < p.w && j < p.d && (!p.cells || p.cells[j * p.w + i] === '1');
export function cellsOf(p: Shape): [number, number][] {
  const out: [number, number][] = [];
  for (let j = 0; j < p.d; j++) for (let i = 0; i < p.w; i++) if (hasCell(p, i, j)) out.push([i, j]);
  return out;
}
/** The outer walls: every side of a floor square with no floor next to it. Each is 1 m long. */
export const edgesOf = (p: Shape): Edge[] =>
  cellsOf(p).flatMap(([i, j]) => SIDES.filter((s) => !hasCell(p, i + STEP[s][0], j + STEP[s][1])).map((s) => ({ i, j, s })));
export const edgeKey = (e: Edge) => `${e.i},${e.j},${e.s}`;
export function parseEdge(k: unknown): Edge | null {
  const m = typeof k === 'string' ? /^(\d),(\d),([nesw])$/.exec(k) : null;
  return m ? { i: Number(m[1]), j: Number(m[2]), s: m[3] as Side } : null;
}

/** Are all these map tiles joined side by side? */
export function joined(tiles: Iterable<number>): boolean {
  const set = new Set(tiles), first = set.values().next();
  if (first.done) return true;
  const seen = new Set([first.value]), todo = [first.value];
  while (todo.length) {
    const t = todo.pop()!, x = t % N, z = (t / N) | 0;
    for (const s of SIDES) { const nx = x + STEP[s][0], nz = z + STEP[s][1], j = idx(nx, nz); if (inside(nx, nz) && set.has(j) && !seen.has(j)) { seen.add(j); todo.push(j); } }
  }
  return seen.size === set.size;
}

/** Map tiles to a shape and the map tile of its north-west corner. */
export function shapeOf(tiles: Iterable<number>): { x: number; z: number; shape: Shape } {
  const a = [...tiles], xs = a.map((t) => t % N), zs = a.map((t) => (t / N) | 0);
  const x = Math.min(...xs), z = Math.min(...zs), w = Math.max(...xs) - x + 1, d = Math.max(...zs) - z + 1, set = new Set(a);
  let cells = '';
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) cells += set.has(idx(x + i, z + j)) ? '1' : '0';
  return { x, z, shape: cells.includes('0') ? { w, d, cells } : { w, d } };
}

/** Where square (i, j) of a w x d shape goes after r quarter turns (the same turn as the 3D model). */
export function turnCell(i: number, j: number, w: number, d: number, r: number): [number, number] {
  return r === 1 ? [j, w - 1 - i] : r === 2 ? [w - 1 - i, d - 1 - j] : r === 3 ? [d - 1 - j, i] : [i, j];
}

/** Checks a saved shape: right length, joined, and not too small or big. */
export function goodShape(p: Shape): boolean {
  if (p.w < 1 || p.d < 1 || p.w > MAX_SPAN || p.d > MAX_SPAN) return false;
  if (p.cells !== undefined && (p.cells.length !== p.w * p.d || !/^[01]+$/.test(p.cells))) return false;
  const c = cellsOf(p);
  return c.length >= MIN_AREA && c.length <= MAX_AREA && joined(c.map(([i, j]) => idx(i, j)));
}

/** The best wall for a door when the child does not choose one: a front (south) wall near the middle. */
export function defaultDoor(p: Shape): string {
  const e = edgesOf(p), front = e.filter((x) => x.s === 's'), mid = (p.w - 1) / 2;
  front.sort((a, b) => b.j - a.j || Math.abs(a.i - mid) - Math.abs(b.i - mid));
  return edgeKey(front[0] ?? e[0]);
}

/** Distance (m) from a point to the outside of the shape, measured along the axes: positive inside, negative outside. */
export function depthAt(p: Shape, x: number, z: number): number {
  if (hasCell(p, Math.floor(x), Math.floor(z))) {
    let best = Infinity;
    for (let j = -1; j <= p.d; j++) for (let i = -1; i <= p.w; i++) {
      if (hasCell(p, i, j)) continue;
      best = Math.min(best, Math.max(i - x, x - i - 1, j - z, z - j - 1, 0));
    }
    return best;
  }
  let near = Infinity;
  for (const [i, j] of cellsOf(p)) near = Math.min(near, Math.max(i - x, x - i - 1, j - z, z - j - 1, 0));
  return -near;
}
