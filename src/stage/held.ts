/** What a wanderer carries at night: a lantern in the left hand, and in the old house a broom in the right one. */
import * as THREE from 'three';
import { lanternModel } from '../house/props';
import { broomModel } from '../house/rooms';
import type { Actor } from './actor';

export class Held {
  readonly lantern = lanternModel(); readonly broom = broomModel(); private a = new THREE.Vector3();
  constructor(private who: Actor, readonly light: THREE.PointLight | null) { this.lantern.scale.setScalar(1.4); }
  /** Take them, or put one of them down (it goes out of the hands; whoever wants to see it puts it somewhere). */
  take(lantern: boolean, broom: boolean) { const o = this.who.obj; if (lantern) o.add(this.lantern); else if (this.lantern.parent === o) this.lantern.removeFromParent(); if (broom) { o.add(this.broom); this.broom.rotation.set(0, 0, 0); } else if (this.broom.parent === o) this.broom.removeFromParent(); this.who.arms = lantern || broom ? 'lantern' : null; }
  update() {
    const o = this.who.obj, b = this.who.adult?.bone; if (!b) return; o.updateWorldMatrix(true, true);
    if (this.lantern.parent === o) { o.worldToLocal(b.hand_l.getWorldPosition(this.a)); this.lantern.position.set(this.a.x, this.a.y - 0.33, this.a.z + 0.06); if (this.light) o.localToWorld(this.light.position.copy(this.lantern.position).setY(this.lantern.position.y + 0.25)); }
    if (this.broom.parent === o) { o.worldToLocal(b.hand_r.getWorldPosition(this.a)); this.broom.position.set(this.a.x - 0.03, 0.02, this.a.z + 0.05); }
  }
}
