/** The hero at the shore, to be dressed: they stand in the sun with the dog, turn with the finger, and the camera comes closer for the hair. */
import * as THREE from 'three';
import { Actor } from '../stage/actor';
import { MORNING, sea } from '../stage/outdoors';
import { ease, easeTurn, freeScene, type Set3D } from '../stage/stage';
import { wind } from './gear';
import { look as quality } from './kit';
import { skyDome } from './land';
import type { Look } from './people';

const ME = 0.32;
export class Mirror implements Set3D {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(27, 1, 0.1, 90);
  private hero: Actor; private dog = Actor.dog(); private turn = ME; private near = 0; private face = false; private aspect = 1; private t = 0; private next: Look | null = null;

  constructor(look: Look) {
    const s = this.scene, h = MORNING, col = (c: string) => ({ value: new THREE.Color(c) }), sun = new THREE.DirectionalLight(h.sun, 3.1), sky = skyDome(wind.time, { top: col(h.top), low: col(h.low), glow: col(h.glow), night: { value: 0 } });
    sky.scale.setScalar(0.7); s.background = new THREE.Color(h.low); s.fog = new THREE.Fog(h.low, 26, 95); wind.gust.value = 0.22;
    sun.position.set(-3, 6, 5); sun.castShadow = !quality.light; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 16 }); sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(60, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#D8C08E', roughness: 1 })); sand.geometry.userData.own = true; sand.position.z = 3.2; sand.receiveShadow = true;
    s.add(sky, new THREE.HemisphereLight(h.hemi[0], '#B59E72', 1.9), sun, sand, sea(-2.6, h), this.dog.obj);
    this.dog.put(0.78, -0.12, -0.35); this.hero = this.put(look);
  }
  private put(look: Look) { const a = Actor.person(look); a.put(0, 0, this.turn); a.obj.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = true; }); this.scene.add(a.obj); return a; }
  /** New clothes, in the next picture: the button that was pressed shows itself first. */
  dress(look: Look, happy = false) { this.next = look; if (happy) this.dog.joy(0.9); }
  /** Come closer to the head, or show everything. */
  closer(on: boolean) { this.face = on; }
  drag(dx: number) { this.turn += dx * 5; }
  tap() { void this.hero.act('wave', 1.6); this.dog.joy(); }
  shape(a: number) { this.aspect = a; }
  update(dt: number, time: number) {
    this.t = time;
    if (this.next) { const was = this.hero; this.hero = this.put(this.next); this.next = null; was.obj.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { o.geometry.dispose(); o.skeleton.dispose(); } }); this.scene.remove(was.obj); }
    this.hero.obj.rotation.y = easeTurn(this.hero.obj.rotation.y, this.turn, 12, dt); this.hero.heading = this.hero.obj.rotation.y; this.hero.update(dt, this.t); this.dog.update(dt, this.t);
    this.near = ease(this.near, this.face ? 1 : 0, 5, dt);
    const k = this.near, wide = this.aspect < 0.75 ? 0.75 / this.aspect : 1, d = (4.9 - 2.75 * k) * wide, x = (this.aspect > 0.95 ? 0.24 : 0.16) * (1 - k), y = 0.88 + 0.66 * k; this.camera.position.set(x, y + 0.26 * (1 - k), d); this.camera.lookAt(x, y, 0);
  }
  dispose() { freeScene(this.scene); }
}
