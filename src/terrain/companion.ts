/** The dog runs along: beside the hero, behind them where it is narrow, over stones in little hops. It is never lost, and it can run ahead to show the way. */
import { Actor } from '../stage/actor';
import type { Body } from './body';
import type { Ground } from './ground';

const STEP_DOWN = -0.35, HOP = 1.25;
export class Companion {
  readonly dog = Actor.dog(); private y = 0; /** Where it runs to, instead of staying with the hero. */ private to: { x: number; z: number } | null = null; private there: (() => void) | null = null;
  /** False while something else moves it (it sits in the boat, or on the lighthouse nobody has room for a dog). */
  free = true; /** One paw hurts. */ limp = false;
  constructor(private g: Ground, private b: Body) {}
  put(x: number, z: number, heading: number) { this.dog.put(x, z, heading); this.y = this.dog.at.y = this.g.top(x, z, this.b.y + 0.5); }
  /** Run to a place, at most this far from the hero, and wait there. */
  show(x: number, z: number, far = 7): Promise<void> { const dx = x - this.b.x, dz = z - this.b.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, far / d); this.to = { x: this.b.x + dx * k, z: this.b.z + dz * k }; this.there?.(); return new Promise((done) => { this.there = done; }); }
  come() { this.to = null; this.there?.(); this.there = null; }

  /** Left far behind: it comes back out of sight of the camera, on dry ground that is free. */
  private fetch(yaw: number) {
    const { b, g, dog: d } = this; let x = b.x, z = b.z;
    for (const [far, a] of [[5, 0.3], [5, -0.3], [4, 1.2], [4, -1.2], [2, 0], [1.2, 1.6], [1.2, -1.6]]) { const u = b.x + Math.sin(yaw + a) * far, v = b.z + Math.cos(yaw + a) * far, t = g.top(u, v, b.y + 0.5); if (t > STEP_DOWN && Math.abs(t - b.y) < 2.5 && !g.shut(u, v, t, 0.3)) { x = u; z = v; break; } }
    d.at.set(x, 0, z); this.y = d.at.y = g.top(x, z, b.y + 0.5);
  }

  update(dt: number, time: number, heading: number, yaw: number) {
    const d = this.dog, b = this.b, g = this.g; if (!this.free) { d.drive = 0; d.update(dt, time); return; }
    // beside the hero while they walk, near them when they stand
    const side = b.speed > 0.8 ? 1.35 : 0, sin = Math.sin(heading), cos = Math.cos(heading), sx = b.x - cos * side, sz = b.z + sin * side;
    const room = !g.shut(b.x - cos * 0.9, b.z + sin * 0.9, b.y, 0.5) && Math.abs(g.top(sx, sz, b.y + 0.5) - b.y) < 0.7;                     // on a bridge or a ledge: behind them
    const tx = this.to ? this.to.x : room ? sx + sin * side * 0.35 : b.x - sin * side * 1.2, tz = this.to ? this.to.z : room ? sz + cos * side * 0.35 : b.z - cos * side * 1.2;
    const dx = tx - d.at.x, dz = tz - d.at.z, far = Math.hypot(dx, dz); let v = (this.limp ? 0.55 : 1) * (this.to ? (far > 0.4 ? Math.min(6, 1 + far * 2) : 0) : side ? (far > 0.25 ? Math.min(6.8, far * 2.6) : 0) : far > 1.9 ? Math.min(6.4, 1 + (far - 1.6) * 1.7) : 0);
    if (this.to && !v) { d.face(b.x, b.z); this.there?.(); this.there = null; }
    if (Math.hypot(b.x - d.at.x, b.z - d.at.z) > 30) this.fetch(yaw);
    if (v) {
      const ux = dx / far, uz = dz / far; let went = false;
      for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const x = ux * Math.cos(a) - uz * Math.sin(a), z = ux * Math.sin(a) + uz * Math.cos(a), t = g.top(d.at.x + x * 0.6, d.at.z + z * 0.6, this.y + 0.6); if (g.shut(d.at.x + x * 0.5, d.at.z + z * 0.5, this.y, 0.16) || t - this.y > HOP || t < STEP_DOWN) continue;
        d.at.x += x * v * dt; d.at.z += z * v * dt; d.heading = Math.atan2(x, z); went = true; break;
      }
      if (!went) { v = 0; if (this.to) { this.there?.(); this.there = null; } }
    }
    const y = g.top(d.at.x, d.at.z, this.y + 1.2), up = y - this.y; this.y += up * (1 - Math.exp(-(up > 0 ? 13 : 8) * dt)); d.at.y = this.y; d.drive = this.limp ? v * 0.8 : v; d.update(dt, time); if (this.limp && v) { const k = Math.max(0, Math.sin(time * 9)); d.at.y -= k * 0.035; d.obj.rotation.z = k * 0.09; } else d.obj.rotation.z = 0;
  }
}
