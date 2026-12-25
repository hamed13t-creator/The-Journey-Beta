/** The family's boat at the pier: it comes in on the waves, is pulled in on its rope, and meets the great wave. */
import * as THREE from 'three';
import { Sailboat } from '../crossing/sailboat';
import type { Actor } from '../stage/actor';
import { ease } from '../stage/stage';
import { PIER } from '../terrain/places';
import { blow, swell, WHOLE, type Blow } from './rules';
import { GreatWave } from './wave';

/** Where it lies when it is tied up (its bow points to the land), and the ring on the pier. */
const BERTH = { x: PIER.x + 2.15, z: 104.4, turn: Math.PI + 0.05 }, RING = new THREE.Vector3(PIER.x + 0.92, PIER.y + 0.16, 101.6), BOW = new THREE.Vector3(0, 0.95, 2.35), LINKS = 14;
/** How far out it drifts at the end of its rope, and where it comes from. */
const OUT = { x: 2, z: 2.4 }, FAR = { x: 7, z: 30 };

export class Berth {
  readonly boat = new Sailboat().furl(); readonly group = new THREE.Group();
  /** 1 = still out in the bay, 0 = beside the pier. */ coming = 1; /** 1 = at the end of the rope, 0 = tied up. */ loose = 1;
  private away = 1; private far = 1; private since = -1; private pose: Blow = WHOLE; private rope: THREE.InstancedMesh; private end: THREE.Vector3 | null = null; private now = 0;
  /** How rough the water is (0..1). */ rough = 1;
  private great: GreatWave;
  constructor(low: { value: THREE.Color }) {
    this.great = new GreatWave(BERTH, low);
    const g = new THREE.CylinderGeometry(0.022, 0.022, 1, 5); g.userData.own = true; this.rope = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#CDB684', roughness: 1 }), LINKS); this.rope.frustumCulled = false; this.rope.visible = false; this.rope.castShadow = true;
    this.boat.blow(0, 0.2); this.group.add(this.boat.obj, this.rope, this.great.mesh); this.update(0, 0);
  }
  /** The rope goes from the boat to these hands, or to the ring of the pier (null). */
  hold(hand: THREE.Vector3 | null) { this.end = hand; this.rope.visible = true; }
  /** The great wave rolls in now. */
  strike() { this.since = 0; }
  /** The day after: it lies where the wave left it. */
  lie() { this.since = 99; this.coming = this.loose = this.away = this.far = 0; this.rough = 0.3; this.hold(null); this.update(0, 0); }
  /** What the sea does with the boat now (rules.ts swell). */
  get wave() { return swell(this.now); }

  update(dt: number, time: number) {
    this.now = time; if (this.since >= 0) { this.since += dt; this.pose = blow(this.since); this.great.update(this.since, time); } this.away = ease(this.away, this.loose, 3.2, dt); this.far = this.coming >= 1 ? 1 : ease(this.far, this.coming, 0.85, dt);
    const w = swell(time), o = this.boat.obj, p = this.pose, r = this.rough * (1 - 0.6 * p.hurt), sway = 0.12 + this.away * 0.5, k = this.away;
    o.position.set(BERTH.x + k * OUT.x + this.far * FAR.x - w * sway * 0.5 * r - p.in, 0.02 + p.up + Math.sin(time * 1.9) * 0.13 * r + this.far * Math.sin(time * 1.5) * 0.22, BERTH.z + k * OUT.z + this.far * FAR.z - w * sway * r);
    o.rotation.set(Math.sin(time * 1.7 + 0.6) * 0.055 * r, BERTH.turn - k * 0.3 - this.far * 0.05, Math.sin(time * 1.35) * 0.075 * r + p.list, 'YXZ'); this.boat.hurt(p.hurt, -1); if (this.rope.visible) this.string(w);
  }
  /** The rope hangs through when the wave brings the boat nearer, and is tight when the boat pulls. */
  private string(w: number) {
    const o = this.boat.obj; o.updateMatrixWorld(); const a = this.end ?? RING, b = o.localToWorld(BOW.clone()), long = a.distanceTo(b), sag = (this.since > 2 ? 0.35 : 0.1 + 0.2 * (w + 1)) * Math.min(1, long / 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = (i: number) => { const k = i / LINKS; return a.clone().lerp(b, k).setY(a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k)); };
    for (let i = 0; i < LINKS; i++) { const p = at(i), n = at(i + 1), d = n.clone().sub(p), l = d.length(); this.rope.setMatrixAt(i, m.compose(p.add(n).multiplyScalar(0.5), q.setFromUnitVectors(up, d.divideScalar(l || 1)), new THREE.Vector3(1, l * 1.04, 1))); } this.rope.instanceMatrix.needsUpdate = true;
  }
  /** Somebody sits in the boat and goes up and down with it. */
  seat(a: Actor, x: number, y: number, z: number, turn = 0) { const o = this.boat.obj; o.updateMatrixWorld(); a.at.copy(o.localToWorld(new THREE.Vector3(x, y, z))); a.heading = a.obj.rotation.y = o.rotation.y + turn; }
}
