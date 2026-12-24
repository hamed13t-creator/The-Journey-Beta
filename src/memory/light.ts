/**
 * Light, a lamp and a ball of little mirrors, as pure maths. Light goes straight until it meets something; a mirror sends
 * it on at the same angle on the other side (law of reflection, d - 2(d·n)n). So every small mirror on the ball that the
 * lamp can see throws one spot of light into the room, and when the ball turns, all the spots travel.
 */
export type V3 = [number, number, number];
export interface Box { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const DEG = Math.PI / 180;

/** Which way every mirror on the ball looks: rows from top to bottom, with as many mirrors as fit around. */
export function mirrors(rows: number): V3[] {
  const out: V3[] = [];
  for (let r = 0; r < rows; r++) {
    const up = Math.PI * ((r + 0.5) / rows - 0.5), n = Math.max(3, Math.round(rows * 2 * Math.cos(up)));
    for (let i = 0; i < n; i++) { const a = ((i + (r % 2) / 2) / n) * Math.PI * 2; out.push([Math.cos(up) * Math.sin(a), Math.sin(up), Math.cos(up) * Math.cos(a)]); }
  }
  return out;
}
/** The same direction after the ball turned by `a` around its string. */
export const turned = (n: V3, a: number): V3 => [n[0] * Math.cos(a) + n[2] * Math.sin(a), n[1], n[2] * Math.cos(a) - n[0] * Math.sin(a)];
/** Where a mirror that looks along `n` sends light that comes along `d`; null when the light meets its back. */
export function reflect(d: V3, n: V3): V3 | null { const k = dot(d, n); return k >= 0 ? null : [d[0] - 2 * k * n[0], d[1] - 2 * k * n[1], d[2] - 2 * k * n[2]]; }
/** Where a ray from inside a room lands: the point, the wall it meets (its direction into the room), and how far it went. */
export function lands(from: V3, d: V3, b: Box): { at: V3; wall: V3; far: number } {
  const lo: V3 = [b.x0, b.y0, b.z0], hi: V3 = [b.x1, b.y1, b.z1]; let far = Infinity, axis = 0;
  for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) continue; const t = ((d[i] > 0 ? hi[i] : lo[i]) - from[i]) / d[i]; if (t >= 0 && t < far) { far = t; axis = i; } }
  const wall: V3 = [0, 0, 0]; wall[axis] = d[axis] > 0 ? -1 : 1;
  return { at: [from[0] + d[0] * far, from[1] + d[1] * far, from[2] + d[2] * far], wall, far };
}

/* ---- the lamp ---- */
/** Where the lamp points (radians): `turn` around (0 = south, along +z), `tip` up. */
export interface Aim { turn: number; tip: number }
export const along = (a: Aim): V3 => [Math.sin(a.turn) * Math.cos(a.tip), Math.sin(a.tip), Math.cos(a.turn) * Math.cos(a.tip)];
export function aimAt(from: V3, to: V3): Aim { const d = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]); return { turn: Math.atan2(d[0], d[2]), tip: Math.asin(d[1]) }; }
/** The angle between two aims (radians). */
export const apart = (a: Aim, b: Aim): number => Math.acos(Math.min(1, Math.max(-1, dot(along(a), along(b)))));
/** Move the lamp; it cannot point into the floor or straight up. */
export const swing = (a: Aim, turn: number, tip: number): Aim => ({ turn: Math.atan2(Math.sin(a.turn + turn), Math.cos(a.turn + turn)), tip: Math.min(80 * DEG, Math.max(-5 * DEG, a.tip + tip)) });
/** How well the ball is lit (0..1): the beam is brightest in its middle. `half` is the angle at which it ends. */
export const lit = (a: Aim, want: Aim, half: number): number => { const k = 1 - apart(a, want) / half; return k <= 0 ? 0 : Math.min(1, k * 2); };

/* ---- the ball on its string ---- */
/** Turns per second that one push can give, and the part of the speed that is left after a second. */
export const FASTEST = 0.6, KEEPS = 0.8;
/** The speed after a push (positive = to the right) and after some time. */
export const push = (speed: number, by: number): number => Math.min(FASTEST, Math.max(-FASTEST, speed + by));
export const slow = (speed: number, dt: number): number => { const v = speed * KEEPS ** dt; return Math.abs(v) < 0.004 ? 0 : v; };
