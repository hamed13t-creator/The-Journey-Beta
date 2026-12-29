/** The way over the island from one place to another, around walls, trunks, steep ground and deep water. Pure; it knows only the ground. */
import type { Ground } from './ground';
import type { Spot2 } from './places';

/** Narrower than the room on the pier, so that one of the lines always leads over it. */
const CELL = 1, HIGH = 0.36, /** How far a pier may stand over the ground where a foot goes up to it: a body that slides along its edge goes down with the beach. */ SIDEWAYS = 0.24, SLOPE = 0.82, WET = -0.35, ROOM = 0.42, /** Half as wide as the way has to be, and how even it is there. */ SIDE = 0.45, EVEN = 0.4, MOST = 24000, PIECE = 700;
/** `not` = where nobody may go today. */
export type No = (x: number, z: number) => boolean;
const NEXT: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Can somebody whose feet are at `y` walk straight from a to b? The height of their feet there, or null. */
export function straight(g: Ground, a: Spot2, y: number, b: Spot2, not?: No): number | null {
  const far = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(far / 0.5)), sx = (-(b.z - a.z) / (far || 1)) * SIDE, sz = ((b.x - a.x) / (far || 1)) * SIDE, uneven = (x: number, z: number, top: number) => Math.abs(g.top(x + sx, z + sz, top) - top) > EVEN || Math.abs(g.top(x - sx, z - sz, top) - top) > EVEN; let feet = y;
  let onLand = y < g.land(a.x, a.z) + 0.1;
  for (let i = 1; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n, top = g.top(x, z, feet), d = far / n; if (top < WET || (top - feet > 0.1 && top - g.land(x, z) > SIDEWAYS && onLand) || Math.abs(top - feet) > Math.max(HIGH, d * SLOPE) || g.shut(x, z, top, ROOM) || (i < n && uneven(x, z, top)) || not?.(x, z)) return null; feet = top; onLand = top < g.land(x, z) + 0.1; }
  return feet;
}
/** Somebody points at a house or a cliff: the nearest place where feet can stand, rather on this side of it. */
function beside(g: Ground, p: Spot2, from: Spot2, not?: No): Spot2 {
  const fits = (q: Spot2) => { const top = g.top(q.x, q.z, Infinity); return top > WET && !g.shut(q.x, q.z, top, ROOM) && !not?.(q.x, q.z) && (top > g.land(q.x, q.z) + 0.2 || Math.hypot(...g.rise(q.x, q.z)) < SLOPE); }; if (fits(p)) return p; const way = Math.atan2(from.z - p.z, from.x - p.x);
  for (let r = CELL; r <= 12; r += CELL) for (let i = 0; i < 16; i++) { const a = way + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8), q = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }; if (fits(q)) return q; } return p;
}
/** The points to walk through, the last one is `to`, or as near to it as somebody can come. Null when it lies in deep water or where nobody may go. */
export function path(g: Ground, from: Spot2, y: number, to: Spot2, not?: No): Spot2[] | null { const s = search(g, from, y, to, not); for (;;) { const n = s.next(); if (n.done) return n.value; } }
/** The same in small pieces, so that a game can draw pictures meanwhile. On a pier and under it are two different places. */
export function* search(g: Ground, from: Spot2, y: number, goal: Spot2, not?: No): Generator<void, Spot2[] | null> {
  if (not?.(goal.x, goal.z) || g.top(goal.x, goal.z, Infinity) < WET) return null; const to = beside(g, goal, from, not); if (straight(g, from, y, to, not) !== null) return [to];
  const W = 1024, FLOOR = W * W, key = (i: number, j: number, high = false) => (j + 512) * W + i + 512 + (high ? FLOOR : 0), col = (k: number) => (k % W) - 512, line = (k: number) => Math.floor((k % FLOOR) / W) - 512, at = (k: number): Spot2 => ({ x: from.x + col(k) * CELL, z: from.z + line(k) * CELL }), h = (p: Spot2) => Math.hypot(p.x - to.x, p.z - to.z);
  const cost = new Map<number, number>(), was = new Map<number, number>(), feet = new Map<number, number>(), done = new Set<number>(), heap: [number, number][] = [], start = key(0, 0);
  const push = (f: number, k: number) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], end = heap.pop()!; if (heap.length) { heap[0] = end; for (let i = 0; ;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  const back = (k: number): Spot2[] => { const way: Spot2[] = []; for (let q: number | undefined = k; q !== undefined && q !== start; q = was.get(q)) way.unshift(at(q)); return way; }; let best = start, least = h(from);
  cost.set(start, 0); feet.set(start, y); push(h(from), start);
  while (heap.length && done.size < MOST) {
    const k = pop(); if (done.has(k)) continue; done.add(k); const p = k === start ? from : at(k), here = feet.get(k)!;
    if (h(p) < CELL * 2 && straight(g, p, here, to, not) !== null) return pulled(g, from, y, [...back(k), to], not); if (h(p) < least) { least = h(p); best = k; } if (done.size % PIECE === 0) yield;
    const i = col(k), j = line(k);
    for (const [a, b] of NEXT) { if (Math.abs(i + a) > 500 || Math.abs(j + b) > 500 || (done.has(key(i + a, j + b)) && done.has(key(i + a, j + b, true)))) continue; const q = at(key(i + a, j + b)), up = straight(g, p, here, q, not); if (up === null) continue; const n = key(i + a, j + b, up > g.land(q.x, q.z) + 0.45); if (done.has(n)) continue; const c = cost.get(k)! + Math.hypot(a, b) * CELL * (1 + Math.max(0, up - here) * 0.5); if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); was.set(n, k); feet.set(n, up); push(c + h(q), n); } }
  }
  return best === start ? null : pulled(g, from, y, back(best), not);
}
/** Pull the way tight: leave out every point that is not needed. */
function pulled(g: Ground, from: Spot2, y: number, way: Spot2[], not?: No): Spot2[] {
  const out: Spot2[] = []; let at = from, feet = y; for (let i = 0; i < way.length;) { let j = i, ok = straight(g, at, feet, way[i], not); for (let k = Math.min(way.length - 1, i + 16); k > i; k--) { const f = straight(g, at, feet, way[k], not); if (f !== null) { j = k; ok = f; break; } } out.push(way[j]); at = way[j]; feet = ok ?? g.top(at.x, at.z, feet); i = j + 1; } return out;
}
