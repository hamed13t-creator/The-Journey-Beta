/** Which way to go, as plain numbers. */
import type { Spot2 } from './places';

export const gap = (a: Spot2, b: Spot2) => Math.hypot(a.x - b.x, a.z - b.z);
/** Where a place lies on the screen when the camera stands at `yaw` behind the hero: 0 = straight ahead, 90 = to the right (degrees). */
export function aim(from: Spot2, to: Spot2, yaw: number): number {
  const dx = to.x - from.x, dz = to.z - from.z, s = Math.sin(yaw), c = Math.cos(yaw);
  return (Math.atan2(dx * c - dz * s, -dx * s - dz * c) * 180) / Math.PI;
}
/** What is left of a way for somebody who is already somewhere along it (or beside it): the points that still lead nearer to its end. */
export function onward(way: Spot2[], at: Spot2): Spot2[] {
  const end = way[way.length - 1], far = gap(at, end); if (far < 3) return [end];
  const rest = way.slice(0, -1).filter((p) => gap(p, end) < far - 1.2); return [...rest, end];
}

export interface Box { x: number; z: number; w: number; d: number }
/** Does a straight line from a to b go through the box (made `more` metres larger on every side)? */
export function through(a: Spot2, b: Spot2, o: Box, more = 0.2): boolean {
  let t0 = 0, t1 = 1; for (const [p, q, mid, half] of [[a.x, b.x, o.x, o.w / 2 + more], [a.z, b.z, o.z, o.d / 2 + more]]) {
    const v = q - p, lo = mid - half - p, hi = mid + half - p; if (Math.abs(v) < 1e-6) { if (lo > 0 || hi < 0) return false; continue; }
    t0 = Math.max(t0, Math.min(lo / v, hi / v)); t1 = Math.min(t1, Math.max(lo / v, hi / v));
  } return t0 < t1;
}
/** The corners to pass on the shortest way around a box; none when the straight line is free. */
export function around(a: Spot2, b: Spot2, o: Box): Spot2[] {
  if (!through(a, b, o)) return []; const w = o.w / 2 + 1.1, d = o.d / 2 + 1.1, c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => ({ x: o.x + x, z: o.z + z })), tries = c.flatMap((p, i) => [[p], [p, c[(i + 1) % 4]], [p, c[(i + 3) % 4]]]); let best: Spot2[] = [], long = Infinity;
  for (const way of tries) { const all = [a, ...way, b]; let sum = 0; for (let i = 1; i < all.length; i++) sum += through(all[i - 1], all[i], o, i === 1 ? 0 : 0.2) ? Infinity : gap(all[i - 1], all[i]); if (sum < long) { long = sum; best = way; } } return best;
}
