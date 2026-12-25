/** The store under the kitchen: stone walls, shelves with old jars, steps up to the light, and a door in the north wall. */
import * as THREE from 'three';
import { bake, grp, M, CYL, RB, SPH, TOR, BOX, add, look as quality } from '../island/kit';
import type { Look } from '../island/people';
import { Mason, type Paint } from '../stage/mason';
import { Place } from '../stage/place';
import { beam, lightPatch } from '../stage/light';
import { carvedSign } from '../stage/sign';
import { ease, freeScene } from '../stage/stage';
import { CELLAR, DOOR, FOOT, STAIRS, STORE, cellarSolids, food, type Food } from './cellarplan';
import { Lamp } from './lamp';

const W = CELLAR.w / 2, D = CELLAR.d / 2, H = CELLAR.wall, DARK: Paint = { grain: 'dark' };
const chance = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const spot = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), BALL = new THREE.SphereGeometry(1, 12, 8), KEG = keg();

/** A barrel, one metre high and wide. */
function keg(): THREE.BufferGeometry { return new THREE.LatheGeometry([[0, 0], [0.38, 0], [0.45, 0.2], [0.5, 0.5], [0.45, 0.8], [0.38, 1], [0.36, 0.96], [0, 0.96]].map(([x, y]) => new THREE.Vector2(x, y)), 18); }

function build(): THREE.Group {
  const m = new Mason(), STONE: Paint = { tint: '#A79D8E', shade: 0.4 };
  m.box('rock', -W - 0.3, -0.1, -D - 0.3, W + 0.2, 0, D + 0.2, { tint: '#83796B', skip: 'nsewd' });
  // the walls behind; those towards us are only a low edge
  const x0 = DOOR.x - DOOR.w / 2, x1 = DOOR.x + DOOR.w / 2;
  m.box('stone', -W - 0.3, 0, -D - 0.3, x0, H, -D, STONE).box('stone', x1, 0, -D - 0.3, W + 0.2, H, -D, STONE).box('stone', x0, DOOR.h, -D - 0.3, x1, H, -D, STONE).box('stone', -W - 0.3, 0, -D, -W, H, D + 0.2, STONE);
  m.box('stone', W, 0, -D, W + 0.2, 0.3, D + 0.2, STONE).box('stone', -W, 0, D, W, 0.3, D + 0.2, STONE);
  for (const [x, w] of [[x0 - 0.12, 0.26], [x1 + 0.12, 0.26]] as const) m.block('rock', x, 0, -D + 0.02, w, DOOR.h, 0.2, { tint: '#8C8274' }); m.block('rock', DOOR.x, DOOR.h, -D + 0.02, DOOR.w + 0.52, 0.24, 0.22, { tint: '#978C7D' });
  // the beams of the kitchen floor, cut away where we look in
  for (const x of [-2.1, -0.9, 0.3, 1.5]) m.box('wood', x - 0.08, H - 0.16, -D, x + 0.08, H, -D + 0.75, DARK);
  // the steps
  const n = 8; for (let i = 0; i < n; i++) { const y = ((i + 1) / n) * H, z = STAIRS.z + STAIRS.d / 2 - (i + 0.5) * (STAIRS.d / n); m.block('wood', STAIRS.x, y - 0.05, z, STAIRS.w - 0.1, 0.05, STAIRS.d / n + 0.05, { grain: i % 2 ? 'light' : 'dark' }); }
  for (const x of [-1, 1]) m.beam(STAIRS.x + x * (STAIRS.w / 2 - 0.04), 0.05, STAIRS.z + STAIRS.d / 2 + 0.04, STAIRS.x + x * (STAIRS.w / 2 - 0.04), H, STAIRS.z - STAIRS.d / 2, 0.07, 0.22);
  // the shelf: jars that lost their labels, tins, bottles
  const s = STORE.shelf; for (const x of [-s.w / 2, s.w / 2]) m.block('wood', s.x + x, 0, s.z, 0.06, 1.7, s.d, DARK); for (const y of [0.15, 0.65, 1.15, 1.68]) m.block('wood', s.x, y, s.z, s.w, 0.045, s.d, DARK);
  for (let i = 0; i < 9; i++) { if (chance(i) > 0.8) continue; m.shape(TUBE, ['#7C8F74', '#9A7E4E', '#7A5A48', '#8F9A92'][i % 4], spot(s.x - 0.72 + i * 0.18, 0.79, s.z + (i % 2) * 0.09, 0.062, 0.2, 0.062)); m.shape(TUBE, '#6E6A60', spot(s.x - 0.72 + i * 0.18, 0.9, s.z + (i % 2) * 0.09, 0.05, 0.025, 0.05)); }
  for (let i = 0; i < 6; i++) { m.shape(TUBE, i % 2 ? '#3F5A44' : '#4C4234', spot(s.x - 0.62 + i * 0.25, 0.32, s.z, 0.05, 0.27, 0.05)); m.shape(TUBE, '#3A3A30', spot(s.x - 0.62 + i * 0.25, 0.5, s.z, 0.018, 0.12, 0.018)); }
  for (const [x, c] of [[-0.12, '#8F8E86'], [0.75, '#A0764E']] as const) m.shape(TUBE, c, spot(s.x + x, 1.28, s.z - 0.05, 0.075, 0.2, 0.075));
  // barrels, a crate with straw, onions on a string, a broken jug
  for (const [b, k] of [[STORE.barrel, 0.88], [STORE.barrelB, 0.74]] as const) { m.shape(KEG, '#7A5C3E', spot(b.x, 0, b.z, b.w, k, b.d)); for (const y of [0.2, 0.78]) m.shape(TUBE, '#45423E', spot(b.x, y * k, b.z, b.w * 0.462, 0.045, b.d * 0.462)); }
  const c = STORE.crate; for (const z of [-1, 1]) for (const y of [0.04, 0.2]) m.block('wood', c.x, y, c.z + z * (c.d / 2 - 0.02), c.w, 0.12, 0.03); for (const x of [-1, 1]) m.block('wood', c.x + x * (c.w / 2 - 0.02), 0, c.z, 0.04, 0.36, c.d - 0.04, DARK); m.block('plaster', c.x, 0.05, c.z, c.w - 0.06, 0.16, c.d - 0.08, { tint: '#9C8450' });
  for (let i = 0; i < 9; i++) m.shape(BALL, i % 3 ? '#B07A3C' : '#8C3F3A', spot(-W + 0.1, 1.72 - i * 0.075, -1.45 + (i % 2) * 0.07, 0.05, 0.045, 0.05));
  for (let i = 0; i < 22; i++) m.shape(BALL, '#6F6557', spot((chance(i) - 0.5) * 4.6, 0.005, (chance(i + 40) - 0.5) * 3.4, 0.03 + chance(i + 7) * 0.04, 0.012, 0.03));
  return m.build();
}

/** Heavy boards, black iron, a lock without a key, and the sign that somebody cut into them. */
function lockedDoor(): THREE.Group {
  const g = grp(DOOR.x, 0, DOOR.z - 0.1), iron = M('#38373A', { roughness: 0.5 });
  for (let i = 0; i < 5; i++) add(RB(DOOR.w / 5 - 0.006, DOOR.h, 0.09, 0.012), M(i % 2 ? '#5A4431' : '#4F3B2A'), -DOOR.w / 2 + (i + 0.5) * (DOOR.w / 5), DOOR.h / 2, 0, g);
  for (const y of [0.24, DOOR.h - 0.2]) { add(RB(DOOR.w, 0.1, 0.02, 0.005), iron, 0, y, 0.053, g); for (let i = 0; i < 5; i++) add(SPH(0.018, 8, 6), iron, -DOOR.w / 2 + (i + 0.5) * (DOOR.w / 5), y, 0.066, g); }
  add(RB(0.17, 0.24, 0.02, 0.01), M('#8A7038', { roughness: 0.4, metalness: 0.4 }), 0.4, 0.72, 0.055, g); add(CYL(0.02, 0.02, 0.006, 12), M('#100C08'), 0.4, 0.75, 0.067, g).rotation.x = Math.PI / 2; add(BOX(0.016, 0.06, 0.005), M('#100C08'), 0.4, 0.71, 0.067, g);
  add(TOR(0.065, 0.011, 7, 18), iron, 0.4, 0.93, 0.075, g); bake(g);
  const s = carvedSign(); s.scale.setScalar(0.52); s.position.set(-0.03, 1.17, 0.052); g.add(s); return g;
}
function foodModel(id: Food): THREE.Group {
  const g = grp();
  if (id === 'jar') { add(CYL(0.075, 0.075, 0.18, 16), M('#7D8A5A', { roughness: 0.25 }), 0, 0.09, 0, g); add(CYL(0.066, 0.075, 0.02, 16), M('#8B8474', { metalness: 0.4, roughness: 0.4 }), 0, 0.19, 0, g); const lid = add(SPH(0.062, 14, 8), M('#A59C86', { metalness: 0.4, roughness: 0.4 }), 0, 0.195, 0, g); lid.scale.y = 0.62; }
  else if (id === 'lentils') { add(CYL(0.09, 0.09, 0.22, 18), M('#A4553A', { roughness: 0.45, metalness: 0.2 }), 0, 0.11, 0, g); add(CYL(0.094, 0.094, 0.03, 18), M('#B9AE94', { roughness: 0.4, metalness: 0.4 }), 0, 0.225, 0, g); add(CYL(0.0915, 0.0915, 0.08, 18), M('#E4D8B4'), 0, 0.1, 0, g); }
  else for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.17, z = (i > 2 ? 0.1 : -0.08), p = add(SPH(0.075, 12, 9), M(i % 2 ? '#8E9A4E' : '#7F8C49'), x, 0.05, z, g); p.scale.set(1.15, 0.8, 0.9); for (let k = 0; k < 3; k++) { const l = add(CYL(0.004, 0.009, 0.13, 5), M('#C9C98A'), x + (k - 1) * 0.04, 0.14, z, g); l.rotation.z = (1 - k) * 0.5; } }
  return bake(g) as THREE.Group;
}

export class Cellar extends Place {
  readonly foods = {} as Record<Food, THREE.Group>;
  private lamp: Lamp; private door = lockedDoor(); private shaking = 0; private hands: THREE.Object3D | null = null; private dust: THREE.Mesh;
  constructor(look: Look, day = false) {
    super(look, { half: { w: W, d: D }, yaw: 0.3, pitch: 0.55, dist: 6.6, y: 1.08, x: [-1.1, 1.0], z: [-0.7, 0.8] });
    const s = this.scene; s.background = new THREE.Color('#0A0806'); s.fog = new THREE.Fog('#0A0806', 9, 20);
    s.add(build(), this.door, new THREE.HemisphereLight('#98A0B8', '#5A4836', 2.6)); this.lamp = new Lamp(s, this.hero, 11, 9);
    for (const id of ['jar', 'potatoes', 'lentils'] as Food[]) { const g = foodModel(id), f = food(id); g.position.set(f.x, id === 'potatoes' ? 0.2 : 1.172, f.z); this.foods[id] = g; s.add(g); }
    // the light of the kitchen (or of the day) falls down the steps
    const top = new THREE.Vector3(STAIRS.x + 0.05, H + 0.5, STAIRS.z - 0.7), col = day ? '#FFEBC0' : '#FFAE62', l = new THREE.SpotLight(col, day ? 26 : 15, 7, 0.62, 0.7, 1.3); l.position.copy(top); l.target.position.set(STAIRS.x + 0.5, 0, STAIRS.z + 0.9); l.castShadow = !quality.light; l.shadow.mapSize.set(512, 512); l.shadow.normalBias = 0.03; s.add(l, l.target);
    this.dust = beam(top, new THREE.Vector3(STAIRS.x + 0.45, 0, STAIRS.z + 0.9), 0.35, 0.8, col, day ? 0.2 : 0.12); s.add(this.dust); const p = lightPatch(col, 1.7, 1.7, 0.22); p.position.set(FOOT.x, 0.02, FOOT.z - 0.1); s.add(p);
    this.hero.put(FOOT.x, FOOT.z, FOOT.heading); this.dog.put(FOOT.x + 0.7, FOOT.z - 0.2, FOOT.heading); this.cut();
  }
  shakeDoor() { this.shaking = 0.7; }
  /** Take a thing of the shelf in both hands, or put it away. */
  carry(o: THREE.Object3D | null) { if (this.hands && !o) this.hands.visible = false; this.hands = o; if (!o) { this.hero.hold(null); return; } this.hero.obj.add(o); o.position.set(0, 0.86, 0.34); o.rotation.set(0, 0, 0); this.hero.hold('carry'); }
  /** Stand what is carried on the floor, and take it up again. */
  putDown(x: number, z: number) { const o = this.hands; if (!o) return null; this.hands = null; this.hero.hold(null); this.scene.attach(o); o.position.set(x, 0, z); o.rotation.set(0, 0.4, 0); return o; }
  protected solidRects() { return cellarSolids(); }
  protected loaded() { return !!this.hands; }
  protected live(dt: number, t: number) {
    this.lamp.follow(t); (this.dust.material as THREE.ShaderMaterial).uniforms.uK.value = 0.12 + 0.02 * Math.sin(t * 2.3);
    if (this.shaking > 0) this.shaking -= dt; this.door.position.z = ease(this.door.position.z, DOOR.z - 0.1 + (this.shaking > 0 ? Math.abs(Math.sin(t * 38)) * 0.012 : 0), 30, dt);
  }
  dispose() { freeScene(this.scene); this.scene.traverse((o) => { if (o instanceof THREE.SpotLight) o.shadow.map?.dispose(); }); }
}
