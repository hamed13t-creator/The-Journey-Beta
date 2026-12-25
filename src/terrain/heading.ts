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
