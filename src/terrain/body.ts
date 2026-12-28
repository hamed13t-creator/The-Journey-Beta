/**
 * Somebody who walks, runs, climbs and jumps on real ground. Plain maths without 3D.
 * Small steps are taken without a thought; what is higher needs a jump; ground that is too steep stops, up and down.
 */
import type { Ground } from './ground';

export const WALK = 1.9, RUN = 4.8;
/** What a foot can step on (metres), and the steepest ground somebody can walk up (1 = 45 degrees). */
export const STEP = 0.42, STEEP = 1.0;
const GRAVITY = 13, LEAP = 5.35, REACH = 0.3, EDGE = 1.7, DEEP = -0.62;
export type Stop = 'steep' | 'high' | 'edge' | 'deep' | 'wall' | null;

export class Body {
  y: number; vy = 0; grounded = true;
  /** Metres per second over the ground, and why the last step was refused. */
  speed = 0; stop: Stop = null;
  /** Where somebody last stood safely, and how far the last fall was. */
  safe: [number, number, number]; fell = 0;
  /** Fell into deep water: whoever directs the scene brings them back to `safe`. */
  splash = false; private under = false;
  private vx = 0; private vz = 0; private air = 0; private wanted = 0; private from = 0;
  constructor(private g: Ground, public x: number, public z: number, y = Infinity) { this.y = g.top(x, z, y); this.safe = [x, this.y, z]; }

  put(x: number, z: number, y = Infinity) { this.x = x; this.z = z; this.y = this.g.top(x, z, y); this.vy = this.vx = this.vz = 0; this.grounded = true; this.air = this.fell = 0; this.under = false; this.safe = [x, this.y, z]; }
  /** Ask for a jump. It also counts when it comes a moment too early or too late. */
  jump() { this.wanted = 0.14; }

  /** Why one step in this direction (a unit vector) is not possible; null when it is. */
  private refuse(ux: number, uz: number, far: number): Stop {
    const g = this.g, x = this.x + ux * far, z = this.z + uz * far, px = x + ux * REACH, pz = z + uz * REACH;
    if (g.shut(x, z, this.y)) return 'wall';
    // the body is round: look ahead, at both shoulders and under the feet
    const ahead = g.top(px, pz, this.y), c = 0.62 * REACH, n = 0.7 * REACH, up = Math.max(ahead, g.top(x, z, this.y), g.top(x + ux * c - uz * n, z + uz * c + ux * n, this.y), g.top(x + ux * c + uz * n, z + uz * c - ux * n, this.y)) - this.y;
    if (!this.grounded) return up > 0.3 ? 'high' : ahead < DEEP && this.y < 2.2 ? 'deep' : null;
    if (ahead < DEEP && ahead < this.y) return 'deep';
    if (up > STEP) return g.land(px, pz) - this.y > STEP ? 'steep' : 'high';
    if (ahead <= g.land(px, pz) + 0.01) { const [a, b] = g.rise(px, pz), k = a * ux + b * uz; if (k > STEEP && g.land(px, pz) > this.y) return 'steep'; }
    const beyond = g.top(x + ux * 0.75, z + uz * 0.75, this.y); if (this.y - beyond > EDGE && this.y - ahead > 0.5) return 'edge';
    return null;
  }

  /** One step in time. (wx, wz) = where the player wants to go, up to 1 long. */
  update(dt: number, wx: number, wz: number) {
    const g = this.g, push = Math.min(1, Math.hypot(wx, wz)); this.wanted -= dt; this.fell = 0; this.stop = null; if (this.under) { this.speed = 0; return; }
    // on ground that is too steep to stand on (after a jump) the feet slide down, and nobody can push off from there while the rock goes on above
    let slip: [number, number] | null = null, held = false; if (this.grounded && g.top(this.x, this.z, this.y) <= g.land(this.x, this.z) + 0.02) { const [a, b] = g.rise(this.x, this.z), k = Math.hypot(a, b); if (k > STEEP * 1.25) { slip = [(-a / k) * 3.2, (-b / k) * 3.2]; held = g.land(this.x + (a / k) * 0.6, this.z + (b / k) * 0.6) - this.y > 0.6; } }
    if (this.wanted > 0 && !held && (this.grounded || this.air < 0.12) && this.vy <= 0.01) { this.vy = LEAP; this.grounded = false; this.air = 1; this.wanted = 0; this.from = this.y; }
    // speed: a stroll or a run, slower uphill and in the water; in the air one keeps going and can steer a little
    let want = push < 0.05 ? 0 : push < 0.62 ? WALK * (push / 0.62) : WALK + (RUN - WALK) * ((push - 0.62) / 0.38);
    if (want && this.grounded) { const [a, b] = g.rise(this.x, this.z), k = (a * wx + b * wz) / push; if (g.top(this.x, this.z, this.y) <= g.land(this.x, this.z) + 0.05) want /= 1 + Math.max(0, k) * 1.15; if (this.y < 0) want *= Math.max(0.4, 1 + this.y * 0.9); }
    const rate = 1 - Math.exp(-(this.grounded ? 11 : 2.5) * dt), tx = push ? (wx / push) * want : 0, tz = push ? (wz / push) * want : 0; this.vx += (tx - this.vx) * rate; this.vz += (tz - this.vz) * rate;
    if (slip) [this.vx, this.vz] = slip;
    const v = Math.hypot(this.vx, this.vz), far = v * dt; let gone = 0;
    if (far > 1e-5) {
      const ux = this.vx / v, uz = this.vz / v, why = this.refuse(ux, uz, far);
      if (!why) { this.x += ux * far; this.z += uz * far; gone = far; }
      else {
        this.stop = why;
        for (const a of [0.35, 0.7, 1.05, 1.4]) { let ok = false; for (const s of [1, -1]) { const c = Math.cos(a), n = Math.sin(a) * s, x = ux * c - uz * n, z = ux * n + uz * c, f = far * Math.max(0.3, c); if (!this.refuse(x, z, f)) { this.x += x * f; this.z += z * f; gone = f; ok = true; break; } } if (ok) break; }
        if (!gone && !this.grounded) { this.vx *= 0.3; this.vz *= 0.3; }
      }
    }
    this.speed = gone / Math.max(dt, 1e-4);
    const under = g.top(this.x, this.z, this.y);
    if (this.grounded) {
      if (this.y - under > 0.45) { this.grounded = false; this.vy = 0; this.air = 0; this.from = this.y; } else { this.y = under; this.air = 0; if (!this.stop && under > -0.3 && Math.hypot(...g.rise(this.x, this.z)) < 0.8) this.safe = [this.x, under, this.z]; }
    }
    if (!this.grounded) { this.air += dt; this.vy -= GRAVITY * dt; this.y += this.vy * dt; this.from = Math.max(this.from, this.y); if (under < DEEP - 0.15 && this.y < -0.4) { this.y = -0.9; this.vy = 0; this.vx = this.vz = 0; this.splash = this.under = true; return; }
      if (this.y <= under && this.vy <= 0) { this.y = under; this.vy = 0; this.grounded = true; this.air = 0; this.fell = this.from - under; } }
  }
}
