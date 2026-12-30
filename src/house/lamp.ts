/** Samy's lantern and its warm light in the room: on the belt of the hero, in the hand, or on the floor. */
import * as THREE from 'three';
import type { Actor } from '../stage/actor';
import { glow } from '../stage/light';
import { lanternModel } from './props';

export class Lamp {
  private readonly body = lanternModel(); private readonly light: THREE.PointLight; private readonly halo = glow('#FFC27A', 0.55, 0.55); private readonly belt: THREE.Object3D; private floor = false; private held: THREE.Object3D | null = null;
  /** How well it burns (0..1); the wind can bring it down. */ power = 1;
  constructor(private scene: THREE.Scene, private hero: Actor, private strong = 6.5, reach = 7) {
    this.light = new THREE.PointLight('#FFC27A', strong, reach, 1.4); scene.add(this.light, this.halo);
    this.belt = hero.adult?.bone.pelvis ?? hero.obj; this.toBelt();
  }
  /** Both hands are free. */
  toBelt() { this.floor = false; this.held = null; this.body.visible = true; this.belt.add(this.body); this.body.rotation.set(0, 0, 0); if (this.hero.adult) { this.body.scale.setScalar(1 / this.hero.scale); this.body.position.set(0.27, -0.28, 0.06); } else this.body.position.set(0.22, 0.55, 0.08); }
  /** Another lantern, in the hand, gives the light now. */
  toHand(o: THREE.Object3D) { this.floor = false; this.held = o; this.body.visible = false; }
  /** It stands here. Returns it, so that a hand can move it. */
  toFloor(x: number, z: number): THREE.Object3D { this.floor = true; this.held = null; this.body.visible = true; this.scene.add(this.body); this.body.scale.setScalar(1.4); this.body.rotation.set(0, 0.6, 0); this.body.position.set(x, 0.01, z); return this.body; }
  set on(v: boolean) { this.light.visible = this.halo.visible = v; this.body.visible = v && !this.held; }
  /** After the hero has moved. */
  follow(t: number) {
    const at = this.hero.at, o = this.held ?? this.body, flame = o.getObjectByName('flame'); if (flame) flame.visible = this.power > 0.03; o.updateWorldMatrix(true, false); this.halo.position.setFromMatrixPosition(o.matrixWorld).y += 0.12; this.halo.material.opacity = 0.55 * this.power;
    if (this.floor) this.light.position.copy(this.halo.position).add(new THREE.Vector3(0.25, 0.45, 0.25)); else this.light.position.set(at.x + 0.5, at.y + 1.95, at.z + 0.55);
    this.light.intensity = this.strong * this.power * (0.95 + 0.05 * Math.sin(t * 7.1));
  }
}
