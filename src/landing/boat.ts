/** The family's boat on the sand beside the pier, as the storm has left her: a hole in her side, the mast broken, her stern still in the water. */
import * as THREE from 'three';
import { BOW, Sailboat } from '../crossing/sailboat';
import type { Actor } from '../stage/actor';
import { Rope } from '../stage/rope';
import type { Ground } from '../terrain/ground';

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
  /** Somebody sits in the boat and goes up and down with it. */
  seat(a: Actor, x: number, y: number, z: number, turn = 0) { const o = this.boat.obj; o.updateMatrixWorld(); a.at.copy(o.localToWorld(new THREE.Vector3(x, y, z))); a.heading = a.obj.rotation.y = o.rotation.y + turn; }
}
