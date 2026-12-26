/**
 * The crossing as pure maths: a chart with squares, a boat that sails at a steady speed, and a current that carries the
 * whole sea to the east. x = east, y = north, in squares; one square is one nautical mile (1.852 km).
 *
 * Real numbers: a sailing boat of 5 m runs at 4 knots (its hull could reach 1.34 x the square root of 16 ft = 5.4 knots).
 * The current runs at 2 knots; the Gulf Stream does 3.5 on average (6.4 km/h, oceanservice.noaa.gov/facts/gulfstreamspeed.html).
 */
import type { Stage } from '../island/placement';

export type P = [number, number];
/** Knots: nautical miles in an hour. */
export const BOAT = 4, CURRENT = 2;
export const CHART = { w: 8, h: 9 };
export const HOME: P = [2, 0.6], PORT: P = [5, 8];
/** Rocks and shallow water drawn on the chart: middle and size. */
export const REEFS: { x: number; y: number; r: number }[] = [{ x: 3.7, y: 3.9, r: 0.95 }, { x: 6.3, y: 5.4, r: 0.8 }, { x: 1.3, y: 6.1, r: 0.75 }, { x: 4.7, y: 6.35, r: 0.45 }, { x: 6.1, y: 6.4, r: 0.45 }];
/** The black rocks themselves: some for every reef, each as a middle and half its width. */
export const STONES = REEFS.flatMap((q, k) => Array.from({ length: Math.round(q.r * 8) }, (_, i) => { const a = i * 2.4 + k, far = q.r * 0.8 * Math.sqrt((i + 0.4) / (q.r * 8)); return { x: q.x + Math.sin(a) * far, y: q.y + Math.cos(a) * far, r: 0.06 + ((i * 7 + k) % 4) * 0.02 }; }));
/** Half a boat, in squares. */
const SIDE = 0.055;
/** Does the boat touch a rock? Along its side it only scratches; with the bow it is a hard hit. */
export function touches(x: number, y: number, head: number): { hard: boolean; stone: (typeof STONES)[number] } | null {
  const stone = STONES.find((q) => Math.hypot(q.x - x, q.y - y) < q.r + SIDE); return stone ? { stone, hard: Math.abs(turnTo(head, bearing([x, y], [stone.x, stone.y]))) < 40 } : null;
}
/** Where the current begins (squares from the south): inside the last part of the way. */
export const STREAM_Y = 4.4;

const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How near a line between two points comes to a place. */
export function gap(a: P, b: P, c: P): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / l)) : 0;
  return dist([a[0] + dx * t, a[1] + dy * t], c);
}
export const hitsReef = (a: P, b: P) => REEFS.some((r) => gap(a, b, [r.x, r.y]) < r.r + 0.12);
export const arrived = (p: P) => dist(p, PORT) < 0.55;
/** The length of a course (nautical miles). */
export const miles = (way: P[]) => way.slice(1).reduce((n, p, i) => n + dist(way[i], p), 0);
/** The compass course from one point to another (degrees, 0 = north, 90 = east). */
export const bearing = (a: P, b: P) => ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
/** The course a finger drew, as a few straight legs between bends. */
export function legs(line: P[], loose = 0.22): P[] {
  if (line.length < 3) return line.slice();
  const a = line[0], b = line[line.length - 1]; let k = 0, far = 0;
  for (let i = 1; i < line.length - 1; i++) { const d = gap(a, b, line[i]); if (d > far) { far = d; k = i; } }
  if (far <= loose) return [a, b];
  const left = legs(line.slice(0, k + 1), loose), right = legs(line.slice(k), loose); return [...left.slice(0, -1), ...right];
}
/** Straight legs may cut a corner the finger went around: then keep more bends. */
export function plan(line: P[]): P[] {
  for (const loose of [0.3, 0.2, 0.1, 0.05]) { const l = legs(line, loose); if (!l.slice(1).some((p, i) => hitsReef(l[i], p))) return l; }
  return line.slice();
}

/* ---- at sea ---- */
export interface Sail { x: number; y: number; /** Where the bow points (degrees). */ head: number; hours: number }
export const inStream = (y: number) => y >= STREAM_Y;
/** Time passes: the boat goes where its bow points, and the sea carries it east. */
export function sail(s: Sail, hours: number, current = CURRENT): Sail {
  const a = (s.head * Math.PI) / 180;
  return { x: s.x + (Math.sin(a) * BOAT + (inStream(s.y) ? current : 0)) * hours, y: s.y + Math.cos(a) * BOAT * hours, head: s.head, hours: s.hours + hours };
}
/** Where the boat really goes (degrees), for a bow direction. */
export function track(head: number, current = CURRENT): number { const a = (head * Math.PI) / 180; return ((Math.atan2(Math.sin(a) * BOAT + current, Math.cos(a) * BOAT) * 180) / Math.PI + 360) % 360; }
/** The bow direction that brings the boat straight to a place although the sea moves east (degrees). */
export function aimFor(from: P, to: P, current = CURRENT): number {
  const want = (bearing(from, to) * Math.PI) / 180, off = Math.asin(Math.max(-1, Math.min(1, (current * Math.cos(want)) / BOAT)));
  return (((want - off) * 180) / Math.PI + 360) % 360;
}
/** Hours for the way when the bow holds that direction. */
export const hoursFor = (from: P, to: P, current = CURRENT) => { const h = (aimFor(from, to, current) * Math.PI) / 180, d = dist(from, to), b = (bearing(from, to) * Math.PI) / 180; return d / (Math.cos(h - b) * BOAT + current * Math.sin(b)); };
/** An angle between -180 and 180. */
export const turnTo = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
/** "3 hours and 15 minutes" */
export const clock = (hours: number) => { const m = Math.round(hours * 60), h = Math.floor(m / 60), r = m % 60; return [h ? `${h} hour${h > 1 ? 's' : ''}` : '', r ? `${r} minutes` : ''].filter(Boolean).join(' and ') || '0 minutes'; };
/** The compass word for a direction. */
export const compass = (deg: number) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((((deg % 360) + 360) % 360) / 45) % 8];

/** How far beside the right direction the bow may be and still count as good, by age (degrees). */
export const HOLD: Record<Stage, number> = { helper: 16, builder: 12, engineer: 9, planner: 8 };
