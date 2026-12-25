/**
 * The ground of the island as plain numbers: heights on a grid of one metre, rocks with their real shape, floors
 * (a bridge, a terrace) and walls. No 3D here, so walking can be tested in Node. x = east, z = south, y = up; the sea is at 0.
 */
export interface RockShape { r: number; n: number; top: Float32Array }
export interface Rock { shape: RockShape; x: number; y: number; z: number; s: number; turn: number }
/** Something flat to stand on, turned by `turn` around its middle. */
export interface Deck { x: number; z: number; w: number; d: number; turn: number; y: number; /** Full down to the ground, like a stair: from the side it is a step or a wall, never something to walk under. */ solid?: boolean }
/** Something nobody can walk through, between two heights. */
export interface Wall extends Deck { y1: number }
export interface Post { x: number; z: number; r: number }

const CELL = 8;
class Buckets<T> {
  private m = new Map<number, T[]>();
  put(x: number, z: number, r: number, v: T) { for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++) for (let b = Math.floor((z - r) / CELL); b <= Math.floor((z + r) / CELL); b++) { const k = a * 4096 + b, l = this.m.get(k); if (l) l.push(v); else this.m.set(k, [v]); } }
  at(x: number, z: number): T[] { return this.m.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? NONE; }
}
const NONE: never[] = [];
/** Where a point lies seen from a turned thing. */
const local = (o: { x: number; z: number; turn: number }, x: number, z: number): [number, number] => { const c = Math.cos(o.turn), s = Math.sin(o.turn), a = x - o.x, b = z - o.z; return [a * c - b * s, a * s + b * c]; };

export class Ground {
  private rocks = new Buckets<Rock>(); private decks = new Buckets<Deck>(); private walls = new Buckets<Wall>(); private houses: Wall[] = []; private posts = new Buckets<Post>();
  constructor(readonly w: number, readonly d: number, readonly x0: number, readonly z0: number, readonly h: Float32Array) {}
  addRock(r: Rock) { this.rocks.put(r.x, r.z, r.shape.r * r.s, r); }
  addDeck(d: Deck) { this.decks.put(d.x, d.z, Math.hypot(d.w, d.d) / 2, d); }
  addWall(w: Wall) { this.walls.put(w.x, w.z, Math.hypot(w.w, w.d) / 2 + 0.5, w); if (Math.min(w.w, w.d) > 2.5) this.houses.push(w); }
  /** Is this point inside a building (or nearer than a hand to its walls)? */
  indoors(x: number, y: number, z: number): boolean { return this.houses.some((o) => { if (y > o.y1 + 0.3 || y < o.y) return false; const [a, b] = local(o, x, z); return Math.abs(a) < o.w / 2 + 0.3 && Math.abs(b) < o.d / 2 + 0.3; }); }
  addPost(p: Post) { this.posts.put(p.x, p.z, p.r + 0.5, p); }

  /** Height of the bare ground (below 0: under the sea). */
  land(x: number, z: number): number {
    const u = Math.min(this.w - 1.001, Math.max(0, x - this.x0 - 0.5)), v = Math.min(this.d - 1.001, Math.max(0, z - this.z0 - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * this.w + i, h = this.h;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + this.w] * (1 - a) + h[k + this.w + 1] * a) * b;
  }
  /** How deep a stone of this size lies in the ground: on a slope its lower side goes in as well. */
  bed(x: number, z: number, s: number, sink: number): number { let y = this.land(x, z); for (let i = 0; i < 8; i++) y = Math.min(y, this.land(x + Math.cos(i * 0.785) * s * 0.42, z + Math.sin(i * 0.785) * s * 0.42)); return y - sink * s * 0.6; }
  /** How the ground rises towards the east and towards the south (1 = 45 degrees). */
  rise(x: number, z: number): [number, number] { return [(this.land(x + 0.6, z) - this.land(x - 0.6, z)) / 1.2, (this.land(x, z + 0.6) - this.land(x, z - 0.6)) / 1.2]; }
  /** The highest rock surface here, or -Infinity. */
  rock(x: number, z: number): number {
    let y = -Infinity;
    for (const o of this.rocks.at(x, z)) {
      const [a, b] = local(o, x, z), q = o.shape, f = ((a / o.s + q.r) / (2 * q.r)) * q.n - 0.5, g = ((b / o.s + q.r) / (2 * q.r)) * q.n - 0.5, i = Math.floor(f), j = Math.floor(g);
      if (i < 0 || j < 0 || i >= q.n - 1 || j >= q.n - 1) continue;
      const k = j * q.n + i, t = [q.top[k], q.top[k + 1], q.top[k + q.n], q.top[k + q.n + 1]]; if (Math.min(...t) < -50) continue;
      const u = f - i, v = g - j; y = Math.max(y, o.y + o.s * ((t[0] * (1 - u) + t[1] * u) * (1 - v) + (t[2] * (1 - u) + t[3] * u) * v));
    }
    return y;
  }
  /** What carries somebody whose feet are at `feet`: ground, a rock, a stair, or a floor that is not over their head. */
  top(x: number, z: number, feet: number): number {
    let y = Math.max(this.land(x, z), this.rock(x, z));
    for (const o of this.decks.at(x, z)) { if ((o.y > feet + 0.6 && !o.solid) || o.y <= y) continue; const [a, b] = local(o, x, z); if (Math.abs(a) <= o.w / 2 && Math.abs(b) <= o.d / 2) y = o.y; }
    return y;
  }
  /** Is there a wall or a trunk in the way of a body with this radius? */
  shut(x: number, z: number, feet: number, room = 0.28): boolean {
    for (const o of this.walls.at(x, z)) { if (feet > o.y1 - 0.05 || feet + 1.5 < o.y) continue; const [a, b] = local(o, x, z), p = Math.max(Math.abs(a) - o.w / 2, 0), q = Math.max(Math.abs(b) - o.d / 2, 0); if (p * p + q * q < room * room) return true; }
    for (const o of this.posts.at(x, z)) if (Math.hypot(x - o.x, z - o.z) < o.r + room) return true;
    return false;
  }
}

/** The shape of a rock seen from above: the height of its surface on a small grid. `p` = corners, `ix` = triangles. */
export function rockShape(p: ArrayLike<number>, ix: ArrayLike<number>, n = 22): RockShape {
  let r = 0; for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.abs(p[i]), Math.abs(p[i + 2])); r *= 1.02;
  const top = new Float32Array(n * n).fill(-99), at = (k: number) => ((k + 0.5) / n) * 2 * r - r;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], ax = p[a], az = p[a + 2], bx = p[b] - ax, bz = p[b + 2] - az, cx = p[c] - ax, cz = p[c + 2] - az, det = bx * cz - cx * bz; if (Math.abs(det) < 1e-9) continue;
    const lo = (u: number, v: number, w: number) => Math.max(0, Math.floor(((Math.min(u, v, w) + r) / (2 * r)) * n - 0.5)), hi = (u: number, v: number, w: number) => Math.min(n - 1, Math.ceil(((Math.max(u, v, w) + r) / (2 * r)) * n - 0.5));
    for (let i = lo(p[a], p[b], p[c]); i <= hi(p[a], p[b], p[c]); i++) for (let j = lo(p[a + 2], p[b + 2], p[c + 2]); j <= hi(p[a + 2], p[b + 2], p[c + 2]); j++) {
      const x = at(i) - ax, z = at(j) - az, u = (x * cz - cx * z) / det, v = (bx * z - x * bz) / det; if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
      const y = p[a + 1] + u * (p[b + 1] - p[a + 1]) + v * (p[c + 1] - p[a + 1]), k = j * n + i; if (y > top[k]) top[k] = y;
    }
  }
  return { r, n, top };
}
