/** The lantern on the belt of the hero, so that both hands are free, or only a candle that stands somewhere; and its warm light in the room. */
import * as THREE from 'three';
import type { Actor } from '../stage/actor';
import { glow } from '../stage/light';
import { lanternModel } from './props';

export class Lamp {
  private readonly body = lanternModel(); private readonly light: THREE.PointLight; private readonly halo = glow('#FFC27A', 0.55, 0.55);
  /** The candle that has to do when there is no lantern. */ candle: THREE.Object3D | null = null;
  constructor(scene: THREE.Scene, private hero: Actor, private power = 6.5, reach = 7) {
    this.light = new THREE.PointLight('#FFC27A', power, reach, 1.4); scene.add(this.light, this.halo);
    const hip = hero.adult?.bone.pelvis; if (hip) { hip.add(this.body); this.body.scale.setScalar(1 / hero.scale); this.body.position.set(0.27, -0.28, 0.06); } else { hero.obj.add(this.body); this.body.position.set(0.22, 0.55, 0.08); }
  }
  set on(v: boolean) { this.light.visible = this.halo.visible = v; this.body.visible = v && !this.candle; }
  /** After the hero has moved. */
  follow(t: number) {
    if (this.candle) { this.candle.getWorldPosition(this.halo.position); this.light.position.copy(this.halo.position).y += 0.7; this.light.intensity = this.power * (0.8 + 0.1 * Math.sin(t * 9.3) + 0.06 * Math.sin(t * 23)); return; }
    const at = this.hero.at; this.hero.obj.updateMatrixWorld(); this.halo.position.setFromMatrixPosition(this.body.matrixWorld).y += 0.09;
    this.light.position.set(at.x + 0.5, at.y + 1.95, at.z + 0.55); this.light.intensity = this.power * (0.95 + 0.05 * Math.sin(t * 7.1));
  }
}
