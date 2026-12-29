/** The family's boat on the sand beside the pier, as the storm has left her: a hole in her side, the mast broken, her stern still in the water. */
import * as THREE from 'three';
import { BOW, Sailboat } from '../crossing/sailboat';
import type { Actor } from '../stage/actor';
import { oarModel } from '../house/props';
import { Rope } from '../stage/rope';
import type { Ground } from '../terrain/ground';

const AHEAD = new THREE.Vector3(0, 0, 1);
/** Beside the pier, where also the logs lie on which she is mended. */
export const SAND_X = -21.6;
/** Where her keel touches the sand, and where she stays when two have pulled her up. */
const COMES = 102.8, LIES = 100.6;

export class Berth {
  readonly boat = new Sailboat().furl(); readonly group = new THREE.Group(); private tows = [new Rope(), new Rope()]; private z = LIES;
  constructor(private g: Ground) { this.group.add(this.boat.obj, ...this.tows.map((r) => r.mesh)); this.tow([]); }
  /** The mast is down and cut loose. */
  bare() { this.boat.hurt(0, -1, 1); this.boat.mast.visible = this.boat.boom.visible = false; this.boat.wear([], ['moored']); }
  /** ... and there is a hole in her left side. */
  wreck() { this.bare(); this.boat.hurt(1, -1, 1); }
  /** She lies there. `coming` = her keel has just touched. */
  beach(coming = false) { this.wreck(); this.boat.wear([], ['moored']); this.z = coming ? COMES : LIES; this.haul(0); }
  /** Higher up the beach by this many metres. True when she lies safe. */
  haul(m: number) {
    this.z = Math.max(LIES, this.z - m); const o = this.boat.obj, front = this.g.land(SAND_X, this.z - 1.9), back = this.g.land(SAND_X, this.z + 1.9);
    o.position.set(SAND_X, Math.max(-0.1, (front + back) / 2 + 0.12), this.z); o.rotation.set(-Math.atan((front - back) / 3.8), Math.PI, -0.4, 'YXZ'); return this.z <= LIES;
  }
  /** A rope from her bow to everybody who pulls. */
  tow(who: THREE.Vector3[]) { this.boat.obj.updateMatrixWorld(); const b = this.boat.obj.localToWorld(BOW.clone()); this.tows.forEach((r, i) => { if (who[i]) r.hang(who[i], b, 0.06); else r.hide(); }); }
  private oars = [oarModel(), oarModel()];
  /** Two oars between the hands of the rower and the irons on the edge of the boat; null = they lie inside. */
  row(who: Actor | null) {
    const o = this.boat.obj, b = who?.adult?.bone; if (!this.oars[0].parent) o.add(...this.oars); o.updateMatrixWorld(true);
    this.oars.forEach((r, i) => { const s = i ? -1 : 1; if (!b) { r.position.set(s * 0.3, 0.2, -1.1); r.rotation.set(0, 0, 0); return; } const hand = o.worldToLocal((i ? b.hand_l : b.hand_r).getWorldPosition(new THREE.Vector3())), iron = new THREE.Vector3(s * 0.84, 0.66, -0.04), way = iron.clone().sub(hand).normalize(); r.position.copy(hand).addScaledVector(way, -0.06); r.quaternion.setFromUnitVectors(AHEAD, way); });
  }
  /** Somebody sits in the boat and goes up and down with it. */
  seat(a: Actor, x: number, y: number, z: number, turn = 0) { const o = this.boat.obj; o.updateMatrixWorld(); a.at.copy(o.localToWorld(new THREE.Vector3(x, y, z))); a.heading = a.obj.rotation.y = o.rotation.y + turn; }
}
