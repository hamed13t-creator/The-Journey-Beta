/**
 * Walking inside: a round person between boxes. Pure maths, no 3D. `slide` is one step with the pad (somebody who
 * walks into a wall slides along it); `route` finds the way to a place that was tapped.
 */

/** A thing on the floor, seen from above: its middle and its size (metres). */
export interface Rect { x: number; z: number; w: number; d: number }

/** Room a person needs around the middle of their body (metres). */
export const ROOM = 0.24;
const hits = (x: number, z: number, r: Rect, room: number) => {
  const dx = Math.max(Math.abs(x - r.x) - r.w / 2, 0), dz = Math.max(Math.abs(z - r.z) - r.d / 2, 0);
  return dx * dx + dz * dz < room * room;
};
export const free = (x: number, z: number, solid: Rect[], room = ROOM) => !solid.some((r) => hits(x, z, r, room));

/** The free place nearest to (x, z): somebody who is put down there can walk away from it. */
export function nearFree(x: number, z: number, solid: Rect[], room = ROOM): [number, number] {
  for (let r = 0; r <= 2; r += 0.06) for (let i = 0, n = r ? 16 : 1; i < n; i++) { const a = (i / n) * Math.PI * 2, at: [number, number] = [x + Math.cos(a) * r, z + Math.sin(a) * r]; if (free(...at, solid, room)) return at; }
  return [x, z];
}

export function slide(x: number, z: number, dx: number, dz: number, solid: Rect[], room = ROOM): { x: number; z: number } {
  if (free(x + dx, z + dz, solid, room)) return { x: x + dx, z: z + dz };
  const len = Math.hypot(dx, dz);
  // around a corner: the smallest turn that is free, up to a right angle
  for (const a of [0.35, 0.7, 1.05, 1.4]) for (const s of [1, -1]) {
    const c = Math.cos(a), n = Math.sin(a) * s, ux = dx * c - dz * n, uz = dx * n + dz * c, k = Math.max(0.35, c);
    if (len > 0 && free(x + ux * k, z + uz * k, solid, room)) return { x: x + ux * k, z: z + uz * k };
  }
  return { x, z };
}

const CELL = 0.2;
/** Points to walk along from one place to another, or null when there is no way. The end moves to the nearest free place. */
export function route(from: [number, number], to: [number, number], solid: Rect[], half: { w: number; d: number }): [number, number][] | null {
  const nx = Math.ceil((half.w * 2) / CELL), nz = Math.ceil((half.d * 2) / CELL), at = (i: number): [number, number] => [((i % nx) + 0.5) * CELL - half.w, (Math.floor(i / nx) + 0.5) * CELL - half.d];
  const open = Array.from({ length: nx * nz }, (_, i) => free(...at(i), solid));
  const near = (x: number, z: number): number | null => {
    let best = -1, bd = Infinity;
    for (let i = 0; i < open.length; i++) if (open[i]) { const [a, b] = at(i), d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; best = i; } }
    return best < 0 ? null : best;
  };
  const a = near(...from), b = near(...to); if (a === null || b === null) return null;
  const cost = new Float32Array(open.length).fill(Infinity), back = new Int32Array(open.length).fill(-1), todo = new Set([a]); cost[a] = 0;
  const [bx, bz] = at(b), far = (i: number) => { const [x, z] = at(i); return Math.hypot(x - bx, z - bz); };
  while (todo.size) {
    let i = -1, best = Infinity; for (const k of todo) { const c = cost[k] + far(k); if (c < best) { best = c; i = k; } }
    if (i === b) break; todo.delete(i);
    const x = i % nx, z = Math.floor(i / nx);
    for (let ex = -1; ex <= 1; ex++) for (let ez = -1; ez <= 1; ez++) {
      if (!ex && !ez) continue; const px = x + ex, pz = z + ez; if (px < 0 || pz < 0 || px >= nx || pz >= nz) continue;
      const j = px + pz * nx; if (!open[j] || (ex && ez && (!open[x + pz * nx] || !open[px + z * nx]))) continue;
      const c = cost[i] + Math.hypot(ex, ez) * CELL; if (c < cost[j] - 1e-6) { cost[j] = c; back[j] = i; todo.add(j); }
    }
  }
  if (cost[b] === Infinity) return null;
  const cells: [number, number][] = []; for (let i = b; i !== -1; i = back[i]) cells.unshift(at(i));
  if (free(...to, solid)) cells[cells.length - 1] = [...to];
  // straight where nothing is in the way
  const out: [number, number][] = []; let here: [number, number] = from, k = 0;
  while (k < cells.length) { let j = cells.length - 1; while (j > k && !clear(here, cells[j], solid)) j--; out.push(cells[j]); here = cells[j]; k = j + 1; }
  return out;
}
/** Can somebody walk straight from one place to the other? */
export function clear(a: [number, number], b: [number, number], solid: Rect[]): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08));
  for (let i = 1; i <= n; i++) if (!free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, solid)) return false;
  return true;
}
/** A place for something long (a mattress) as close as possible to (x, z), along one of the two directions of the house. */
export function lay(x: number, z: number, w: number, d: number, solid: Rect[]): { x: number; z: number; turned: boolean } | null {
  const touch = (r: Rect, a: Rect) => Math.abs(r.x - a.x) < (r.w + a.w) / 2 && Math.abs(r.z - a.z) < (r.d + a.d) / 2;
  let best: { x: number; z: number; turned: boolean } | null = null, far = Infinity;
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (const turned of [false, true]) {
    const at = { x: x + i * 0.12, z: z + j * 0.12, w: turned ? d : w, d: turned ? w : d }, k = Math.hypot(i, j) + (turned ? 0.5 : 0);
    if (k < far && !solid.some((r) => touch(r, at))) { far = k; best = { x: at.x, z: at.z, turned }; }
  }
  return best;
}
/** Only the first metres of a way. */
export function first(from: { x: number; z: number }, way: [number, number][], metres: number): [number, number][] {
  const out: [number, number][] = []; let x = from.x, z = from.z, left = metres; for (const [a, b] of way) { const d = Math.hypot(a - x, b - z); if (d >= left) { const k = left / d; out.push([x + (a - x) * k, z + (b - z) * k]); break; } out.push([a, b]); left -= d; x = a; z = b; } return out;
}
