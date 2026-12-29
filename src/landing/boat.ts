/** The family's boat at the pier: it comes in on the waves, is pulled in on its rope, and meets the great wave. */
import * as THREE from 'three';
import { BOW, Sailboat } from '../crossing/sailboat';
import type { Actor } from '../stage/actor';
import { Rope } from '../stage/rope';
import { ease } from '../stage/stage';
import type { BoatIs } from '../story/tale';
import type { Ground } from '../terrain/ground';
import { PIER } from '../terrain/places';
import { blow, swell, WHOLE, type Blow } from './rules';
import { GreatWave } from './wave';

/** Where it lies when it is tied up (its bow points to the land), and the ring on the pier. */
const BERTH = { off: 2.15, z: 104.4, turn: 0.05 }, RING = { off: 0.92, y: PIER.y + 0.16, z: 101.6 };
/** How far out it drifts at the end of its rope, and where it comes from. */
const OUT = { x: 2, z: 2.4 }, FAR = { x: 7, z: 30 };

/** On the sand beside the pier: how far up she lies, how much on her side, and what is broken (the hull, the mast). `coming` = her keel has just touched. */
const SAND = { coming: { z: 101.6, list: 0.06, high: 0.3, hull: 0, mast: 0 }, safe: { z: 95.3, list: 0.06, high: 0.3, hull: 0, mast: 0 }, leak: { z: 98.4, list: -0.24, high: 0.3, hull: 1, mast: 0 }, turned: { z: 99.4, list: 1.5, high: 0.75, hull: 0, mast: 0 }, sunk: { z: 100.6, list: -0.4, high: 0.12, hull: 1, mast: 1 } };
export type Lies = keyof typeof SAND;
/** Beside the pier, where also the logs lie on which she is mended. */
export const SAND_X = -21.6;

export class Berth {
  readonly boat = new Sailboat().furl(); readonly group = new THREE.Group();
  /** 1 = still out in the bay, 0 = beside the pier. */ coming = 1; /** 1 = at the end of the rope, 0 = tied up. */ loose = 1;
  private away = 1; private far = 1; private since = -1; private pose: Blow = WHOLE; private rope = new Rope(); private end: THREE.Vector3 | null = null; private now = 0;
  /** How rough the water is (0..1). */ rough = 1;
  private great: GreatWave; private side: 1 | -1 = 1;
  /** To which side of the pier the player has steered her: 1 = the right one, -1 = the left one. */
  moor(side: 1 | -1) { this.side = side; this.great.turn(side, PIER.x + side * BERTH.off); this.update(0, this.now); }
  private sand: { z: number; list: number; high: number } | null = null; private to: Lies = 'coming';
  constructor(low: { value: THREE.Color }, private g: Ground) {
    this.great = new GreatWave({ x: PIER.x + BERTH.off, z: BERTH.z }, low);
    this.boat.blow(0, 0.2); this.group.add(this.boat.obj, this.rope.mesh, this.great.mesh, ...this.tows.map((r) => r.mesh)); this.update(0, 0);
  }
  /** The rope goes from the boat to these hands, or to the ring of the pier (null). */
  hold(hand: THREE.Vector3 | null) { this.end = hand; this.rope.mesh.visible = true; }
  /** On the sand: a rope from her bow to everybody who pulls. */
  tow(who: THREE.Vector3[]) { this.boat.obj.updateMatrixWorld(); const b = this.boat.obj.localToWorld(BOW.clone()); this.tows.forEach((r, i) => { if (who[i]) r.hang(who[i], b, 0.06); else r.hide(); }); }
  private tows = [new Rope(), new Rope()];
  /** She is near at once: the player has steered her here. */
  settle() { this.far = 0; }
  /** The great wave rolls in now. */
  strike() { this.since = 0; }
  /** Her keel is on the sand. She goes from here to there by herself; `now` = she lies there already. */
  beach(to: Lies, now = false) { const q = SAND[to]; this.to = to; if (now || !this.sand) this.sand = { z: q.z, list: q.list, high: q.high }; if (now) this.boat.hurt(q.hull, -1, q.mast); this.boat.wear([], ['moored', ...(to === 'turned' ? ['gear'] : [])]); this.rope.mesh.visible = false; this.update(0, this.now); }
  /** Higher up the beach by this many metres. */
  haul(m: number) { if (this.sand) this.sand.z = Math.max(SAND.safe.z, this.sand.z - m); return !!this.sand && this.sand.z <= SAND.safe.z; }
  /** The day after: it lies where the wave left it. */
  lie(as: BoatIs = 'pier', side: 1 | -1 = 1) { this.moor(side); if (as !== 'pier') { this.beach(as, true); return; } this.since = 99; this.coming = this.loose = this.away = this.far = 0; this.rough = 0.3; this.hold(null); this.update(0, 0); }
  /** What the sea does with the boat now (rules.ts swell). */
  get wave() { return swell(this.now); }

  update(dt: number, time: number) {
    this.now = time; if (this.since >= 0) { this.since += dt; this.pose = blow(this.since); this.great.update(this.since, time); } this.away = ease(this.away, this.loose, 3.2, dt); this.far = this.coming >= 1 ? 1 : ease(this.far, this.coming, 0.85, dt);
    if (this.sand) {
      const a = this.sand, q = SAND[this.to]; if (this.to !== 'coming') for (const k of ['z', 'list', 'high'] as const) a[k] = ease(a[k], q[k], 2.6, dt);
      const o = this.boat.obj, front = this.g.land(SAND_X, a.z - 1.9), back = this.g.land(SAND_X, a.z + 1.9); o.position.set(SAND_X, Math.max(-0.1, (front + back) / 2 + a.high), a.z); o.rotation.set(-Math.atan((front - back) / 3.8), Math.PI, a.list, 'YXZ'); return;
    }
    const w = swell(time), o = this.boat.obj, p = this.pose, r = this.rough * (1 - 0.6 * p.hurt), sway = 0.12 + this.away * 0.5, k = this.away;
    const s = this.side;
    o.position.set(PIER.x + s * (BERTH.off + k * OUT.x + this.far * FAR.x - w * sway * 0.5 * r - p.in), 0.02 + p.up + Math.sin(time * 1.9) * 0.13 * r + this.far * Math.sin(time * 1.5) * 0.22, BERTH.z + k * OUT.z + this.far * FAR.z - w * sway * r);
    o.rotation.set(Math.sin(time * 1.7 + 0.6) * 0.055 * r, Math.PI + s * (BERTH.turn - k * 0.3 - this.far * 0.05), Math.sin(time * 1.35) * 0.075 * r + s * p.list, 'YXZ'); this.boat.hurt(p.hurt, -1); if (this.rope.mesh.visible) this.string(w);
  }
  /** The rope hangs through when the wave brings the boat nearer, and is tight when the boat pulls. */
  private string(w: number) {
    const o = this.boat.obj; o.updateMatrixWorld(); const a = this.end ?? new THREE.Vector3(PIER.x + this.side * RING.off, RING.y, RING.z), b = o.localToWorld(BOW.clone()); this.rope.hang(a, b, (this.since > 2 ? 0.35 : 0.1 + 0.2 * (w + 1)) * Math.min(1, a.distanceTo(b) / 3));
  }
  /** Somebody sits in the boat and goes up and down with it. */
  seat(a: Actor, x: number, y: number, z: number, turn = 0) { const o = this.boat.obj; o.updateMatrixWorld(); a.at.copy(o.localToWorld(new THREE.Vector3(x, y, z))); a.heading = a.obj.rotation.y = o.rotation.y + turn; }
}
