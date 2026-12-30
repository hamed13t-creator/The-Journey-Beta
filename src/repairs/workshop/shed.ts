/** The workshop of Adam: a low shed with one window, a heavy bench, and a wall that remembers where every tool belongs. */
import * as THREE from 'three';
import { BOX, M, SPH, add, bake, grp } from '../../island/kit';
import type { Look } from '../../island/people';
import { Mason } from '../../stage/mason';
import { look as quality } from '../../island/kit';
import { beam, glow } from '../../stage/light';
import { chance } from '../../stage/outdoors';
import { Place } from '../../stage/place';
import { ease, freeScene } from '../../stage/stage';
import { zone } from '../../stage/zone';
import { lanternModel } from '../../house/props';
import type { Rect } from '../../stage/walk';
import type { Behind } from '../../stage/stage';
import { STEEP, STEP, type ToolId } from './rules';
import { dustHeap, goggles, shapeOf, toolModel } from './tools';

/** The hero walks in `w` by `d`; the building is `workshop` of scripts/art/workshop.py, without its front, through which the player looks in. `PANEL` = the wall with the shapes. */
const ROOM = { w: 6.6, d: 4.9 }, X = ROOM.w / 2, Z = ROOM.d / 2, PANEL = -2.392;
export const BENCH = { x: 0, z: 0.35, w: 3, d: 0.72, h: 0.86 }, WINDOW = { x: -X, y: 1.5, z: -0.1 }, WORK = { x: 0.1, z: -0.42 };
/** Where every tool hangs, and where it lies now. */
export const SLOT: Record<ToolId, [number, number]> = { hammer: [-1.45, 1.5], saw: [-0.5, 1.58], plane: [0.55, 1.52], square: [1.4, 1.5] };
export const LIES: Record<ToolId, { x: number; y: number; z: number; r: [number, number, number]; stand?: [number, number] }> = {
  hammer: { x: -2.35, y: 0.03, z: 1.35, r: [-Math.PI / 2, 0, 0.7] }, saw: { x: 0.45, y: 0.03, z: 0.55, r: [-Math.PI / 2, 0, 0.25], stand: [0.45, 1.05] }, plane: { x: 2.6, y: 0.55, z: -1.35, r: [0, -0.5, 0], stand: [2.05, -1.2] }, square: { x: 1.9, y: 0.02, z: 1.6, r: [-Math.PI / 2, 0, -0.6] },
};
export const SPARE = { x: 2.55, y: 1.1 };
export const GOGGLES = { x: -2.95, y: 1.35, z: -1.2 };
/** The two shutters of its window, shut; they hang on the outside and open like a book. */
export function windowShutters(): THREE.Group[] {
  return [-1, 1].map((k) => { const h = grp(-X - 0.14, 1.48, WINDOW.z + k * 0.6), m = new Mason(); for (let i = 0; i < 3; i++) m.box('wood', -0.016, -0.5, -k * (0.198 * i + (k > 0 ? 0.194 : 0.004)), 0.016, 0.5, -k * (0.198 * i + (k > 0 ? 0.004 : 0.194)), { tint: ['#8FB0A4', '#9DBBAF', '#86A599'][i] }); for (const y of [-0.34, 0.28]) m.box('wood', -0.045, y, k > 0 ? -0.57 : 0.03, -0.016, y + 0.08, k > 0 ? -0.03 : 0.57, { tint: '#7E9C92', grain: 'dark' }); h.add(m.build()); return h; });
}
/** One centimetre of the board on the bench, and where its end is. */
const DIM = new THREE.Color('#2A231B'), CM = 0.01, END = -1.35;

export class Shed extends Place {
  readonly tools = {} as Record<ToolId, THREE.Group>; readonly glasses = goggles(); readonly dust = dustHeap(); readonly marble = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshStandardMaterial({ color: '#3E7FA0', roughness: 0.15 }));
  touching: 'none' | 'mark' | 'saw' | 'step' = 'none'; onDrag: (dx: number) => void = () => {};
  /** A new wheel for the well and its rope: they hang on two nails under the shelf until somebody needs them. */ readonly spare = { wheel: zone('well', (p) => p === 'wheel'), coil: zone('well', (p) => p === 'coil') };
  readonly board = new THREE.Group(); readonly pattern: THREE.Group; readonly stairs = new THREE.Group(); private trial = new THREE.Group(); private mark: THREE.Mesh; private sawing: THREE.Group; private piece = new THREE.Group();
  get behind() { return this.free ? this.land : null; }
  private hemi = new THREE.HemisphereLight('#DDE6EC', '#A08C72', 1.5); private sun = new THREE.DirectionalLight('#FFE2B0', 0); private fill = new THREE.DirectionalLight('#FFEBD2', 0.9); private shutters = windowShutters(); private ray = beam(new THREE.Vector3(-X - 0.2, 2.05, -0.15), new THREE.Vector3(-0.4, 0.2, 0.55), 0.55, 0.85, '#FFE2AE', 0); private air: THREE.Points; private halo = glow('#FFE6B8', 1.5, 0);
  /** An oil lamp on the bench: warm light against the grey day outside. The hero lights it when the window is open. */
  private lamp = lanternModel(); private warm = new THREE.PointLight('#FFB062', 0, 6.5, 1.5); private shine = glow('#FFC27A', 0.6, 0);
  private open = 0; private keys = 0; private held: ToolId | null = null; private readonly solid: Rect[] = [{ x: BENCH.x, z: BENCH.z, w: BENCH.w, d: BENCH.d }, { x: 2.65, z: -1.5, w: 0.9, d: 0.75 }, { x: -2.9, z: 0.4, w: 0.6, d: 0.9 }, { x: 2.85, z: 0.62, w: 0.6, d: 0.6 }, { x: 0, z: -Z, w: ROOM.w, d: 0.5 }, { x: -X, z: 0, w: 0.4, d: ROOM.d }, { x: X, z: 0, w: 0.4, d: ROOM.d }];

  /** `land` = what lies before the open doors, for who turns around. */
  constructor(look: Look, private land: Behind | null = null) {
    super(look, { half: { w: X, d: Z }, yaw: 0.16, pitch: 0.36, dist: 6.6, y: 0.95, x: [-1.1, 1.1], z: [-0.4, 0.5], fov: [32, 46], eyes: true });
    const s = this.scene; s.background = DIM; s.add(this.hemi, this.sun, this.sun.target, this.fill, zone('workshop', (p) => p !== 'front'), ...this.shutters, this.ray, this.halo); this.cover(zone('workshop', (p) => p === 'front')); this.fill.position.set(2, 4, 8); this.halo.position.set(-X + 0.1, WINDOW.y, WINDOW.z);
    const { lamp, warm, shine } = this; lamp.scale.setScalar(1.25); lamp.position.set(1.32, BENCH.h, 0.14); warm.position.set(1.2, 1.5, 0.35); shine.position.set(1.32, BENCH.h + 0.11, 0.14); s.add(lamp, warm, shine);
    const L = this.sun; L.position.set(-7, 4.4, -1.5); L.target.position.set(0.4, 0.2, 0.5); L.castShadow = !quality.light; L.shadow.mapSize.set(1024, 1024); L.shadow.normalBias = 0.02; Object.assign(L.shadow.camera, { left: -4, right: 4, top: 3.4, bottom: -3.4, near: 0.5, far: 16 });
    for (const [i, id] of (['hammer', 'saw', 'plane', 'square'] as ToolId[]).entries()) { const [x, y] = SLOT[id], shape = shapeOf(id), l = LIES[id], t = (this.tools[id] = toolModel(id, id === 'saw')); shape.position.set(x, y, PANEL); t.position.set(l.x, l.y, l.z); t.rotation.set(...l.r); s.add(shape, t); void i; }
    this.glasses.position.set(GOGGLES.x, GOGGLES.y, GOGGLES.z); this.glasses.rotation.y = Math.PI / 2; s.add(this.glasses); this.dust.scale.setScalar(0.001); this.dust.position.set(END + STEP * CM, 0, BENCH.z + 0.1); s.add(this.dust);
    { const { wheel, coil } = this.spare; wheel.rotation.y = Math.PI / 2; wheel.position.set(SPARE.x - 0.28, SPARE.y, PANEL + 0.1); coil.rotation.x = Math.PI / 2; coil.position.set(SPARE.x + 0.27, SPARE.y - 0.04, PANEL + 0.02); s.add(wheel, coil); for (const [x, y] of [[SPARE.x - 0.28, SPARE.y], [SPARE.x + 0.27, SPARE.y + 0.13]]) add(BOX(0.014, 0.014, 0.2), M('#5B5752'), x, y, PANEL + 0.08, s); }
    // the board, its mark, the piece that was cut off, and the old step as a pattern
    this.board.position.set(END, BENCH.h + 0.022, BENCH.z + 0.06); const line = new THREE.PlaneGeometry(0.006, 0.24); line.rotateX(-Math.PI / 2); line.userData.own = true; this.mark = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: '#C4553A' })); this.mark.visible = false; this.board.add(this.mark); this.board.visible = false; this.sawing = toolModel('saw'); this.sawing.visible = false; this.pattern = plank(STEP, '#8F7B62', true); this.pattern.position.set(END, 0, BENCH.z - 0.2); this.pattern.visible = false; s.add(this.board, this.sawing, this.piece, this.pattern);
    // a piece of the stairs on the bench: two cheeks as steep as in the tower, with a step that can still be turned
    this.buildStairs(); s.add(this.stairs); this.marble.castShadow = true; this.marble.visible = false; this.marble.geometry.userData.own = true; this.stairs.visible = false;
    const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = chance(i); p.set([-X + 0.1 + k * 2.8, 1.9 - k * 1.5 + (chance(i * 3) - 0.5) * 0.8, -0.1 + k * 0.5 + (chance(i * 5) - 0.5) * 0.9], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.userData.own = true; this.air = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFE9BE', size: 0.014, transparent: true, opacity: 0, depthWrite: false })); s.add(this.air);
    this.hero.put(1.5, 1.7, -2.6); this.dog.put(2.2, 1.9, -2.4); this.cut();
  }
  private buildStairs() {
    const g = this.stairs, a = (STEEP * Math.PI) / 180; g.position.set(0.15, BENCH.h + 0.38, BENCH.z + 0.02); { const c = add(BOX(1.25, 0.2, 0.04), M('#A67F4E'), 0, -0.1, -0.24, g); c.rotation.z = a; const f = add(BOX(1.25, 0.09, 0.04), M('#A67F4E'), 0, -0.19, 0.24, g); f.rotation.z = a; } add(BOX(0.05, 0.3, 0.5), M('#8A6E4A'), 0.42, -0.28, 0, g); add(BOX(0.05, 0.12, 0.5), M('#8A6E4A'), -0.3, -0.34, 0, g); g.add(this.trial); add(BOX(0.5, 0.035, 0.56), M('#F0D7A4'), 0, 0.03, 0, this.trial); this.trial.add(this.marble); g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  }
  protected solidRects() { return this.solid; }
  protected loaded() { return false; }

  /* ---------- tools ---------- */
  /** In the hand (null = nothing), then on its shape on the wall. */
  take(id: ToolId | null) { this.held = id; if (id) { this.tools[id].rotation.set(0, 0, 0); } }
  hang(id: ToolId) { this.held = null; const [x, y] = SLOT[id], t = this.tools[id]; t.position.set(x, y, PANEL + 0.005); t.rotation.set(0, 0, 0); }
  /** The saw shines again. */
  clean() { const old = this.tools.saw, t = (this.tools.saw = toolModel('saw')); t.position.copy(old.position); t.rotation.copy(old.rotation); old.removeFromParent(); this.scene.add(t); }
  wear() { const head = this.hero.adult?.bone.Head ?? this.hero.adult?.bone.head; if (!head) { this.glasses.visible = false; return; } this.glasses.removeFromParent(); this.glasses.scale.setScalar(1.12 / this.hero.scale); this.glasses.rotation.set(0, 0, 0); this.glasses.position.set(0, 0.137 / this.hero.scale, 0.105 / this.hero.scale); head.add(this.glasses); }
  light(k: number) { this.open = k; }
  /** As the hero leaves it after the first day: light, a clean saw, every tool on its nail. */
  tidy() { this.light(1); this.clean(); for (const id of Object.keys(SLOT) as ToolId[]) this.hang(id); }

  /* ---------- the board ---------- */
  lay(cm: number) { this.board.visible = cm > 0; for (const o of [...this.board.children]) if (o !== this.mark) o.removeFromParent(); if (cm > 0) this.board.add(plank(cm, '#DDBE8B')); }
  line(cm: number | null) { this.mark.visible = cm !== null; if (cm !== null) this.mark.position.set(cm * CM, 0.0235, 0); }
  /** The saw on its line: how deep it is in the wood (0..1), and where the arm is (-1..1). */
  sawAt(cm: number | null, deep = 0, stroke = 0) { const t = this.sawing; t.visible = cm !== null; if (cm === null) return; t.rotation.set(0, Math.PI / 2, 0); t.position.set(END + cm * CM, BENCH.h + 0.12 - deep * 0.045, BENCH.z + 0.04 + stroke * 0.12); t.rotation.z = -0.25; }
  /** The end of the board falls off and lies next to the old step. */
  cutOff(cm: number) { this.piece.clear(); this.piece.add(plank(cm, '#E0C08D')); this.piece.position.set(END, BENCH.h + 0.022, BENCH.z + 0.06); }
  compare(k: number) { this.piece.position.y = BENCH.h + 0.022 + Math.sin(k * Math.PI) * 0.12; this.piece.position.z = BENCH.z + 0.06 - k * 0.04; this.pattern.visible = true; this.pattern.position.y = BENCH.h + 0.022; }
  clearPiece() { this.piece.clear(); }
  tilt(deg: number) { this.trial.rotation.z = -(deg * Math.PI) / 180; }
  /** The marble on the step, so many metres from its middle. */
  roll(x: number | null) { this.marble.visible = x !== null; if (x !== null) this.marble.position.set(x, 0.08, 0.1); }

  hands(on: Shed['touching']) { this.touching = on; this.keys = 0; }
  steer(x: number, y: number) { if (this.touching === 'none') super.steer(x, y); else { super.steer(0, 0); this.keys = x; } }
  drag(dx: number, dy: number) { if (this.touching !== 'none') this.onDrag(dx); else super.drag(dx, dy); }
  /** Under the slope of the roof, and before the grass outside. */
  protected clear(p: THREE.Vector3) { return Math.abs(p.x) < X - 0.12 && p.z > -Z + 0.2 && p.z < 4.2 && p.y < 3.3 - 0.35 * Math.abs(p.x) && p.y > 0.25; }
  protected live(dt: number, t: number) {
    this.scene.background = this.behind ? null : DIM;
    if (this.keys) this.onDrag(this.keys * dt * 0.35); this.sun.intensity = ease(this.sun.intensity, this.open * 4.2, 2, dt); this.hemi.intensity = ease(this.hemi.intensity, 1.3 + this.open * 1.5, 2, dt); this.halo.material.opacity = this.sun.intensity * 0.13; this.warm.intensity = this.sun.intensity * 1.2; this.shine.material.opacity = this.sun.intensity * 0.12; this.lamp.getObjectByName('flame')!.visible = this.sun.intensity > 0.3; ((this.ray.material as THREE.ShaderMaterial).uniforms.uK as { value: number }).value = this.sun.intensity * 0.06; this.shutters.forEach((h, i) => { h.rotation.y = ease(h.rotation.y, this.open * (i ? -1 : 1) * 2.4, 3, dt); });
    this.air.rotation.y = Math.sin(t * 0.1) * 0.05; this.air.position.y = Math.sin(t * 0.23) * 0.05; (this.air.material as THREE.PointsMaterial).opacity = this.sun.intensity * 0.18;
    if (this.held) { const h = this.hero.obj, a = h.rotation.y; this.tools[this.held].position.set(h.position.x + Math.sin(a - 0.6) * 0.34, 0.95, h.position.z + Math.cos(a - 0.6) * 0.34); this.tools[this.held].rotation.set(0, a + Math.PI / 2, 0.3); }
  }
  dispose() { this.land?.dispose(); freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
/** A board from x = 0 to its end; an old one is worn in the middle, where the feet went. */
function plank(cm: number, colour: string, old = false): THREE.Group {
  const g = grp(), l = cm * CM; add(BOX(l, 0.044, 0.22), M(colour), l / 2, 0, 0, g); for (let i = 0; i < 3; i++) add(BOX(l - 0.03 - i * 0.04, 0.001, 0.004), M(old ? '#6F5D48' : '#C49E66'), l / 2, 0.0225, -0.07 + i * 0.065, g); if (old) add(SPH(0.12, 12, 6), M('#7E6B54'), l / 2, 0.016, 0.01, g).scale.set(1.3, 0.07, 0.7); return bake(g) as THREE.Group;
}
