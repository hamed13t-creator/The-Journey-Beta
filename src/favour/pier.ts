/** The harbour in the early morning: stone, then old planks, the red boat, and the sun that comes up behind her. */
import * as THREE from 'three';
import { openWater, waveAt } from '../crossing/water';
import { Sailboat } from '../crossing/sailboat';
import { BOX, CYL, M, RB, TOR, add, bake, grp, look as quality } from '../island/kit';
import { lookOf } from '../island/mentor';
import { MIRA, TAMO, type Look } from '../island/people';
import { skyDome } from '../island/sky';
import { holdModel, lanternModel } from '../house/props';
import { Actor } from '../stage/actor';
import { Mason } from '../stage/mason';
import { Place } from '../stage/place';
import { Rope } from '../stage/rope';
import { ease, freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';

/** The pier runs from the quay (west) into the harbour (east); its planks are the floor, the water lies under it. */
export const PIER = { x0: -3.4, x1: 5.2, half: 1.05 }, SEA = -0.82, BOAT = { x: 1.7, z: -2.12 };
export const PLACES = { mira: { x: -2.2, z: 0.35 }, tamo: { x: 3.7, z: 0.3 }, samy: { x: -8.5, z: 0.2 }, load: { x: 1.2, z: -0.78 } };
export type Cargo = 'basket' | 'radio' | 'lantern';

export class Pier extends Place {
  readonly tamo = Actor.person(TAMO, 1.74); readonly mira = Actor.person(MIRA, 1.62); readonly cousin = Actor.person(lookOf('cousin'), 1.7);
  readonly boat = new Sailboat(); readonly hull = new THREE.Group(); readonly cargo: Record<Cargo, THREE.Object3D> = { basket: basket(), radio: radioBox(), lantern: lanternModel() };
  /** Where the boat is on her way out (metres from her place), and is the hero in her? */ away = { x: 0, z: 0, turn: 0 }; aboard = false; /** Where the hero looks in the boat (0 = ahead), and what the hands do there: hold an oar with its blade at this point, row, or pull the sail up. */ facing = 0; pole: THREE.Vector3 | null = null; rows = false; hoists = false; /** How much wind is in the sail. */ wind = 0; private rope = new Rope(6, 0.011); after: (t: number) => void = () => {};
  private time = { value: 0 }; private sky = { top: { value: new THREE.Color('#7FA9C6') }, low: { value: new THREE.Color('#F6D3A6') }, glow: { value: new THREE.Color('#C98A4A') }, night: { value: 0 } }; private water = openWater(this.time, this.sky);
  private readonly solid: Rect[] = [{ x: 1, z: -1.35, w: 14, d: 0.35 }, { x: 1, z: 1.3, w: 14, d: 0.35 }, { x: PIER.x1 + 0.15, z: 0, w: 0.3, d: 3 }, { x: -10, z: 0, w: 0.4, d: 4 }];

  constructor(look: Look) {
    super(look, { half: { w: 10, d: 1.3 }, yaw: 0.22, pitch: 0.24, dist: 7.2, y: 0.95, x: [-6, 3.6], z: [-0.6, 0], noDog: true });
    const s = this.scene, m = new Mason(), sun = new THREE.DirectionalLight('#FFD9A2', 2.6), dog = this.dog;
    for (let x = PIER.x0, k = 0; x < PIER.x1; x += 0.3, k++) m.box('wood', x, -0.07, -PIER.half - (k % 3) * 0.02, x + 0.285, 0, PIER.half + ((k * 2) % 3) * 0.02, { tint: ['#C7AE8E', '#B89E7E', '#D2BA9A', '#BFA585'][(k * 7) % 4] });
    for (const z of [-0.8, 0.8]) m.box('wood', PIER.x0, -0.22, z - 0.08, PIER.x1, -0.07, z + 0.08, { grain: 'dark' }); for (const x of [-1.6, 1, 3.6, 5]) for (const z of [-1.06, 1.06]) m.block('wood', x, -2.4, z, 0.19, 2.4 + (z < 0 ? 0.42 : 0.3), 0.19, { grain: 'dark' });
    m.box('stone', -16, -2.4, -14, PIER.x0 - 0.02, 0, 12, { tint: '#B9B0A2' });
    // houses along the quay, still asleep
    for (const [x, z, w, d, hgt, c] of [[-12.6, -7.6, 4.4, 4, 3.6, '#E4D3B0'], [-8.2, -8.6, 3.6, 3.4, 4.6, '#DDBE9C'], [-15, -3, 3, 4.2, 3.2, '#D9D2C2']] as const) { m.box('plaster', x - w / 2, 0, z - d / 2, x + w / 2, hgt, z + d / 2, { tint: c, shade: 0.12 }); m.box('tiles', x - w / 2 - 0.2, hgt, z - d / 2 - 0.2, x + w / 2 + 0.2, hgt + 0.34, z + d / 2 + 0.2); for (const q of [-0.28, 0.28]) m.box('wood', x + w * q - 0.3, hgt - 1.7, z + d / 2, x + w * q + 0.3, hgt - 0.7, z + d / 2 + 0.05, { grain: 'dark', tint: '#6E8A84' }); m.box('wood', x - 0.45, 0, z + d / 2, x + 0.45, 1.95, z + d / 2 + 0.05, { grain: 'dark' }); }
    const small = grp(), rope = M('#D8C49A'), iron = M('#4A4B4E'); for (const x of [-0.6, 4.4]) { add(CYL(0.08, 0.1, 0.22, 12), iron, x, 0.1, -0.9, small); add(CYL(0.12, 0.09, 0.05, 12), iron, x, 0.22, -0.9, small); } for (let i = 0; i < 4; i++) add(TOR(0.17 - (i % 2) * 0.03, 0.022, 6, 20), rope, -5.2, 0.03 + i * 0.035, 0.85, small).rotation.x = Math.PI / 2;
    for (const [x, z, k] of [[-5, -1.7, 1], [-5.7, -1.5, 0.8], [-4.8, -2.4, 0.7]] as const) { add(RB(0.6 * k, 0.45 * k, 0.5 * k, 0.02), M('#A98155'), x, 0.225 * k, z, small); for (const y of [0.05, 0.4]) add(BOX(0.63 * k, 0.05 * k, 0.53 * k), M('#7A5939'), x, y * k, z, small); } bake(small);
    for (const [x, z, y] of [[9.5, -13, 0.6], [15, -20, 2.6], [-1, -17, 1.2]] as const) { const o = new Sailboat().furl().settle().obj; o.position.set(x, SEA - 0.05, z); o.rotation.y = y; s.add(o); }
    this.boat.furl(); this.hull.add(this.boat.obj); this.boat.obj.add(dog.obj); dog.put(0.05, 1.5, -Math.PI / 2 + 0.3, 0.16); s.add(this.hull);
    this.sky.top.value.set('#86AFCB'); const u = this.water.material.uniforms; u.uDeep.value.set('#2F6470'); u.uTop.value.set('#86AAA8'); u.uRise.value = 0.16; u.uFoam.value = 0.12; u.uSun.value.set(0.25, 0.2, -0.95); this.water.position.y = SEA;
    sun.position.set(4.5, 5.2, -5); sun.castShadow = !quality.light; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, near: 0.5, far: 24 }); sun.shadow.normalBias = 0.03; const front = new THREE.DirectionalLight('#FFE9CC', 1.7); front.position.set(-3, 4, 7);
    s.fog = new THREE.Fog('#EBCFAC', 26, 95); s.add(skyDome(this.time, this.sky), this.water, m.build(), small, sun, front, new THREE.HemisphereLight('#DCE6EC', '#8A7A62', 1.5), this.tamo.obj, this.mira.obj, this.cousin.obj);
    this.cargo.lantern.scale.setScalar(1.5); this.hero.put(-7.4, 0.25, Math.PI / 2); this.mira.put(PLACES.mira.x, PLACES.mira.z, -Math.PI / 2); this.tamo.put(PLACES.tamo.x, PLACES.tamo.z, -Math.PI / 2 - 0.4); this.cousin.put(PLACES.samy.x - 6, PLACES.samy.z, Math.PI / 2); this.cousin.obj.visible = false;
    for (const who of [this.hero, this.tamo, this.mira, this.cousin, dog]) who.obj.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.castShadow = true; });
    this.mira.bear(this.cargo.basket, [0, -0.34, 0.04]); this.tamo.bear(this.cargo.radio, [0, -0.1, 0.06]); this.hero.pack(true); this.camera.far = 420; this.cut();
  }
  /** What the hero has brought lies in the boat, in front of the mast. */
  stow(k: Cargo) { const o = this.cargo[k]; this.hero.bear(null); this.boat.obj.add(o); o.rotation.set(0, k === 'radio' ? 0.4 : 0, 0); o.position.fromArray({ basket: [-0.34, 0.2, 0.35], radio: [0.36, 0.2, -0.15], lantern: [0.3, 0.2, 0.55] }[k]); }
  protected solidRects() { return this.solid; }
  /** Nobody walks about on the water. */
  async walk(x: number, z: number, look?: [number, number]): Promise<void> { if (!this.aboard) await super.walk(x, z, look); }
  carries = false; protected loaded() { return this.carries; }
  /** The hero stands in the boat with one oar, its blade at the pier. The boom hangs out over the other side, so that there is room. */
  board() { this.aboard = true; this.boat.obj.add(this.hero.obj, this.rope.mesh); this.facing = -Math.PI / 2; this.hero.put(-0.2, -0.62, this.facing, 0.12); this.boat.boom.rotation.y = -0.95; this.boat.row(null); this.pole = new THREE.Vector3(1.0, 0.06, -1.17); this.hero.adult?.lead('pushoff', 0); this.hero.hold('pushoff'); }
  /** To another place in the boat, on their own feet. */
  async step(x: number, z: number, facing: number, y = 0.12) { const h = this.hero, a = h.at.clone(), f = this.facing; h.hold(null); await this.over(1.1, (k) => { const u = k * k * (3 - 2 * k); h.at.set(a.x + (x - a.x) * u, a.y + (y - a.y) * u, a.z + (z - a.z) * u); this.facing = f + (facing - f) * Math.min(1, u * 1.3); }); }
  protected live(dt: number, t: number) {
    this.time.value = t; for (const a of [this.tamo, this.mira, this.cousin, this.dog]) a.update(dt, t); const x = BOAT.x + this.away.x, z = BOAT.z + this.away.z, y = waveAt(x, z, t) * 0.16;
    this.hull.position.set(x, SEA + y + 0.02, z); this.hull.rotation.set(Math.sin(t * 1.1) * 0.015, Math.PI / 2 + this.away.turn, Math.sin(t * 0.83) * 0.025, 'YXZ'); this.boat.tiller.rotation.y = ease(this.boat.tiller.rotation.y, this.away.turn * 0.8, 3, dt);
    if (this.aboard) this.hero.heading = this.facing; if (this.pole) this.boat.pole(this.hero, this.pole); else if (this.rows) this.boat.row(this.hero); if (this.wind) this.boat.blow(t, this.wind);
    const b = this.hero.adult?.bone; if (this.hoists && b) { const o = this.boat.obj; o.updateMatrixWorld(true); const l = o.worldToLocal(b.hand_l.getWorldPosition(new THREE.Vector3())), r = o.worldToLocal(b.hand_r.getWorldPosition(new THREE.Vector3())); this.rope.hang((l.y < r.y ? l : r).setY(Math.min(l.y, r.y) - 0.25), new THREE.Vector3(0.05, 4.3, 0.74)); } else this.rope.hide(); this.after(t);
  }
  dispose() { freeScene(this.scene); }
}
function basket(): THREE.Object3D {
  const g = grp(), straw = M('#B98E54'), dark = M('#96703E'); add(CYL(0.21, 0.16, 0.2, 18), straw, 0, 0.1, 0, g); for (let i = 0; i < 4; i++) add(TOR(0.172 + i * 0.012, 0.011, 6, 22), dark, 0, 0.03 + i * 0.055, 0, g).rotation.x = Math.PI / 2; add(TOR(0.19, 0.012, 6, 20), dark, 0, 0.2, 0, g);
  const loaf = add(CYL(0.05, 0.05, 0.3, 12), M('#C08A4C'), -0.05, 0.24, 0.02, g); loaf.rotation.set(0.3, 0, 1.25); add(CYL(0.045, 0.05, 0.22, 12), M('#6E8F8A', { roughness: 0.4 }), 0.1, 0.24, -0.05, g); add(CYL(0.018, 0.018, 0.06, 8), M('#C9A26A'), 0.1, 0.37, -0.05, g); for (const z of [0.06, 0.12]) add(CYL(0.032, 0.032, 0.09, 12), M('#F0EADB'), 0.05, 0.23, z, g).rotation.z = Math.PI / 2; return bake(g);
}
/** The radio that Adam built: a wooden box with a round grille, one knob, a wire and a strap. The rope and the matches lie on it. */
export function radioBox(): THREE.Object3D {
  const g = grp(), wood = M('#8A6238'), dark = M('#5E4530'), brass = M('#C2A15A', { roughness: 0.35, metalness: 0.4 }); add(RB(0.36, 0.26, 0.2, 0.014), wood, 0, 0.13, 0, g); for (const x of [-0.17, 0.17]) add(BOX(0.025, 0.268, 0.208), dark, x, 0.13, 0, g);
  add(CYL(0.075, 0.075, 0.012, 22), M('#D9C79A'), -0.06, 0.14, 0.102, g).rotation.x = Math.PI / 2; add(TOR(0.077, 0.007, 6, 24), brass, -0.06, 0.14, 0.106, g); for (const y of [-0.04, 0, 0.04]) add(BOX(0.13, 0.006, 0.006), dark, -0.06, 0.14 + y, 0.11, g); add(CYL(0.026, 0.026, 0.025, 14), brass, 0.09, 0.1, 0.11, g).rotation.x = Math.PI / 2; add(BOX(0.07, 0.03, 0.006), M('#E9E0CC'), 0.09, 0.19, 0.102, g); add(CYL(0.004, 0.004, 0.42, 6), M('#6E6F72'), 0.15, 0.46, -0.06, g).rotation.z = -0.12;
  const strap = add(TOR(0.2, 0.012, 6, 24), M('#7A4A2C'), 0, 0.2, -0.02, g); strap.scale.set(0.95, 0.9, 1); const coil = holdModel('rope'); coil.rotation.x = Math.PI / 2; coil.position.set(-0.05, 0.3, 0); g.add(coil); add(BOX(0.06, 0.022, 0.04), M('#B5523E'), 0.12, 0.275, 0.04, g); return g;
}
