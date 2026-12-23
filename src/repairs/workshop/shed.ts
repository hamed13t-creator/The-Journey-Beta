/** The workshop of Tamo: a low shed with one window, a heavy bench, and a wall that remembers where every tool belongs. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, add, bake, grp } from '../../island/kit';
import type { Look } from '../../island/people';
import { look as quality } from '../../island/kit';
import { beam, glow } from '../../stage/light';
import { Mason } from '../../stage/mason';
import { chance } from '../../stage/outdoors';
import { Place } from '../../stage/place';
import { ease, freeScene } from '../../stage/stage';
import type { Rect } from '../../stage/walk';
import { STEEP, STEP, type ToolId } from './rules';
import { dustHeap, goggles, shapeOf, toolModel } from './tools';

/** The hero walks in `w` by `d`; the shed goes on to the south, where the player looks in. */
const ROOM = { w: 6.4, d: 4.8, h: 3.3, front: 5.2 }, X = ROOM.w / 2, Z = ROOM.d / 2;
export const BENCH = { x: 0, z: 0.35, w: 3, d: 0.72, h: 0.86 }, WINDOW = { x: -X, y: 1.5, z: -0.1 }, WORK = { x: 0.1, z: -0.42 };
/** Where every tool hangs, and where it lies now. */
export const SLOT: Record<ToolId, [number, number]> = { hammer: [-1.45, 1.5], saw: [-0.5, 1.58], plane: [0.55, 1.52], square: [1.4, 1.5] };
export const LIES: Record<ToolId, { x: number; y: number; z: number; r: [number, number, number]; stand?: [number, number] }> = {
  hammer: { x: -2.35, y: 0.03, z: 1.35, r: [-Math.PI / 2, 0, 0.7] }, saw: { x: 0.45, y: 0.03, z: 0.55, r: [-Math.PI / 2, 0, 0.25], stand: [0.45, 1.05] }, plane: { x: 2.6, y: 0.55, z: -1.35, r: [0, -0.5, 0], stand: [2.05, -1.2] }, square: { x: 1.9, y: 0.02, z: 1.6, r: [-Math.PI / 2, 0, -0.6] },
};
export const GOGGLES = { x: -2.95, y: 1.35, z: -1.2 };
/** One centimetre of the board on the bench, and where its end is. */
const CM = 0.01, END = -1.35;

export class Shed extends Place {
  readonly tools = {} as Record<ToolId, THREE.Group>; readonly glasses = goggles(); readonly dust = dustHeap(); readonly marble = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshStandardMaterial({ color: '#3E7FA0', roughness: 0.15 }));
  touching: 'none' | 'mark' | 'saw' | 'step' = 'none'; onDrag: (dx: number) => void = () => {};
  readonly board = new THREE.Group(); readonly pattern: THREE.Group; readonly stairs = new THREE.Group(); private trial = new THREE.Group(); private mark: THREE.Mesh; private sawing: THREE.Group; private piece = new THREE.Group();
  private hemi = new THREE.HemisphereLight('#E3E6E2', '#A08867', 1.3); private sun = new THREE.DirectionalLight('#FFE2B0', 0); private fill = new THREE.DirectionalLight('#FFEBD2', 0.9); private shutters: THREE.Group[] = []; private ray = beam(new THREE.Vector3(-X - 0.2, 2.05, -0.15), new THREE.Vector3(-0.4, 0.2, 0.55), 0.55, 0.85, '#FFE2AE', 0); private air: THREE.Points; private halo = glow('#FFE6B8', 1.5, 0);
  private open = 0; private keys = 0; private held: ToolId | null = null; private readonly solid: Rect[] = [{ x: BENCH.x, z: BENCH.z, w: BENCH.w, d: BENCH.d }, { x: 2.65, z: -1.5, w: 0.9, d: 0.75 }, { x: -2.75, z: 0.4, w: 0.6, d: 0.9 }, { x: 0, z: -Z, w: ROOM.w, d: 0.5 }, { x: -X, z: 0, w: 0.4, d: ROOM.d }, { x: X, z: 0, w: 0.4, d: ROOM.d }];

  constructor(look: Look) {
    super(look, { half: { w: X, d: Z }, yaw: 0.16, pitch: 0.36, dist: 6.6, y: 0.95, x: [-1.1, 1.1], z: [-0.4, 0.5], fov: [32, 46] });
    const s = this.scene; s.background = new THREE.Color('#2A231B'); s.add(this.hemi, this.sun, this.sun.target, this.fill, this.room(), this.ray, this.halo); this.fill.position.set(2, 4, 8); this.halo.position.set(-X + 0.1, WINDOW.y, WINDOW.z);
    const L = this.sun; L.position.set(-7, 4.4, -1.5); L.target.position.set(0.4, 0.2, 0.5); L.castShadow = !quality.light; L.shadow.mapSize.set(1024, 1024); L.shadow.normalBias = 0.02; Object.assign(L.shadow.camera, { left: -4, right: 4, top: 3.4, bottom: -3.4, near: 0.5, far: 16 });
    for (const [i, id] of (['hammer', 'saw', 'plane', 'square'] as ToolId[]).entries()) { const [x, y] = SLOT[id], shape = shapeOf(id), l = LIES[id], t = (this.tools[id] = toolModel(id, id === 'saw')); shape.position.set(x, y, -Z + 0.105); t.position.set(l.x, l.y, l.z); t.rotation.set(...l.r); s.add(shape, t); void i; }
    this.glasses.position.set(GOGGLES.x, GOGGLES.y, GOGGLES.z); this.glasses.rotation.y = Math.PI / 2; s.add(this.glasses); this.dust.scale.setScalar(0.001); this.dust.position.set(END + STEP * CM, 0, BENCH.z + 0.1); s.add(this.dust);
    // the board, its mark, the piece that was cut off, and the old step as a pattern
    this.board.position.set(END, BENCH.h + 0.022, BENCH.z + 0.06); const line = new THREE.PlaneGeometry(0.006, 0.24); line.rotateX(-Math.PI / 2); line.userData.own = true; this.mark = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: '#C4553A' })); this.mark.visible = false; this.board.add(this.mark); this.board.visible = false; this.sawing = toolModel('saw'); this.sawing.visible = false; this.pattern = plank(STEP, '#8F7B62', true); this.pattern.position.set(END, 0, BENCH.z - 0.2); this.pattern.visible = false; s.add(this.board, this.sawing, this.piece, this.pattern);
    // a piece of the stairs on the bench: two cheeks as steep as in the tower, with a step that can still be turned
    this.buildStairs(); s.add(this.stairs); this.marble.castShadow = true; this.marble.visible = false; this.marble.geometry.userData.own = true; this.stairs.visible = false;
    const n = 90, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = chance(i); p.set([-X + 0.1 + k * 2.8, 1.9 - k * 1.5 + (chance(i * 3) - 0.5) * 0.8, -0.1 + k * 0.5 + (chance(i * 5) - 0.5) * 0.9], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.userData.own = true; this.air = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFE9BE', size: 0.014, transparent: true, opacity: 0, depthWrite: false })); s.add(this.air);
    this.hero.put(1.5, 1.7, -2.6); this.dog.put(2.2, 1.9, -2.4); this.cut();
  }
  private room(): THREE.Group {
    const m = new Mason(), tone = (k: number, c = '#F3E4C4') => '#' + new THREE.Color(c).multiplyScalar(0.72 + chance(k) * 0.3).getHexString();
    for (let k = 0, x = -X; x < X; k++, x += 0.31) m.box('wood', x + 0.004, 0, -Z - 0.05, x + 0.306, ROOM.h, -Z + 0.05, { tint: tone(k, '#F1E2C2'), skip: 'nd', shade: 0.12 });
    for (let k = 0, z = -Z; z < ROOM.front; k++, z += 0.33) { m.box('wood', -X, -0.04, z + 0.004, 0.6 * (chance(k) - 0.5), 0, z + 0.326, { tint: tone(k + 20) }); m.box('wood', 0.6 * (chance(k) - 0.5) + 0.006, -0.04, z + 0.004, X, 0, z + 0.326, { tint: tone(k + 60) }); }
    for (const [x, sk] of [[-X, 'w'], [X, 'e']] as const) for (let k = 0, z = -Z; z < ROOM.front; k++, z += 0.32) { const win = x < 0 && z + 0.32 > WINDOW.z - 0.55 && z < WINDOW.z + 0.55; for (const [a, b] of win ? [[0, 1.05], [1.95, ROOM.h]] : [[0, ROOM.h]]) m.box('wood', x - 0.05, a, z + 0.004, x + 0.05, b, z + 0.316, { tint: tone(k + (x > 0 ? 80 : 100), '#E2CFA9'), skip: sk + 'd', shade: a ? 0 : 0.12 }); }
    for (const [z, w] of [[WINDOW.z - 0.62, 0.09], [WINDOW.z + 0.6, 0.09]]) m.box('wood', -X - 0.07, 0.98, z, -X + 0.09, 2.02, z + w, { grain: 'dark' }); for (const y of [0.98, 1.95]) m.box('wood', -X - 0.07, y, WINDOW.z - 0.62, -X + 0.13, y + 0.07, WINDOW.z + 0.69, { grain: 'dark' });
    for (const y of [0.35, 1.15, 2.05]) m.box('wood', -X, y, -Z + 0.05, X, y + 0.09, -Z + 0.1, { grain: 'dark', tint: '#C9B08A' }); for (const x of [-X + 0.08, 0, X - 0.08]) m.block('wood', x, 0, -Z + 0.1, 0.13, ROOM.h, 0.13, { grain: 'dark' }); m.box('plaster', -2, 1.2, -Z + 0.1, 1.95, 1.98, -Z + 0.102, { tint: '#EFE2C0' });
    for (const x of [-2.1, 0, 2.1]) m.beam(x, ROOM.h - 0.1, -Z, x, ROOM.h + 0.2, -0.6, 0.12, 0.16, { grain: 'dark' }); m.box('wood', -X, ROOM.h - 0.12, -Z + 0.05, X, ROOM.h + 0.02, -Z + 0.2, { grain: 'dark' });
    // the bench: thick boards on heavy legs, with a vice at its end
    const b = BENCH; for (let i = 0; i < 3; i++) m.box('wood', -b.w / 2, b.h - 0.09, b.z - b.d / 2 + i * 0.24, b.w / 2, b.h, b.z - b.d / 2 + i * 0.24 + 0.236, { tint: tone(i + 200, '#E2CBA0') }); for (const x of [-1.25, 1.25]) for (const z of [-0.26, 0.26]) m.block('wood', x, 0, b.z + z, 0.13, b.h - 0.09, 0.13, { grain: 'dark' }); m.block('wood', 0, 0.2, b.z - 0.26, 2.5, 0.12, 0.05, { grain: 'dark' }); m.box('wood', -b.w / 2 - 0.12, b.h - 0.26, b.z - 0.2, -b.w / 2 - 0.02, b.h + 0.01, b.z + 0.26, { grain: 'dark' });
    // a shelf with tins and jars, boards against the wall, a chest
    m.block('wood', 2.65, 0, -1.5, 0.85, 0.52, 0.6, { grain: 'dark', tint: '#B09A7C' }); m.box('wood', 1.95, 1.5, -Z + 0.1, 3.05, 1.54, -Z + 0.36, { grain: 'dark' }); for (let i = 0; i < 5; i++) m.beam(-2.95 + i * 0.09, 0.02, 0.1 + i * 0.12, -3.1 + i * 0.02, 2.2 - i * 0.12, 0.02 + i * 0.13, 0.17, 0.03, { tint: tone(i + 300, '#D8BC8C'), grain: 'light' });
    const g = m.build(), things = grp(); for (let i = 0; i < 6; i++) add(CYL(0.055, 0.055, 0.12 + chance(i) * 0.06, 12), M(['#8E8F8C', '#A07048', '#7D8C86', '#B59A6A'][i % 4]), 2.08 + i * 0.16, 1.61, -Z + 0.23, things); add(CYL(0.02, 0.02, 0.3, 8), M('#6D7376'), -b.w / 2 - 0.22, b.h - 0.13, b.z + 0.03, things).rotation.x = Math.PI / 2; add(SPH(0.03), M('#6D7376'), -b.w / 2 - 0.2, b.h - 0.13, b.z + 0.03, things); for (let i = 0; i < 26; i++) { const c = add(RB(0.05, 0.012, 0.025, 0.004), M(i % 2 ? '#D3B27D' : '#BE9A66'), (chance(i) - 0.5) * 3, 0.008, b.z + (chance(i * 3) - 0.5) * 1.5, things); c.rotation.y = chance(i * 7) * 6; }
    g.add(bake(things)); for (const k of [-1, 1]) { const h = grp(-X - 0.02, 1.5, WINDOW.z + k * 0.55), l = add(BOX(0.04, 0.9, 0.55), M('#5F7F78'), 0, 0, -k * 0.275, h); for (const y of [-0.3, 0.3]) add(BOX(0.05, 0.07, 0.5), M('#4C6660'), 0.01, y, -k * 0.275, h); void l; this.shutters.push(h); g.add(h); } return g;
  }
  private buildStairs() {
    const g = this.stairs, a = (STEEP * Math.PI) / 180; g.position.set(0.15, BENCH.h + 0.38, BENCH.z + 0.02); { const c = add(BOX(1.25, 0.2, 0.04), M('#A67F4E'), 0, -0.1, -0.24, g); c.rotation.z = a; const f = add(BOX(1.25, 0.09, 0.04), M('#A67F4E'), 0, -0.19, 0.24, g); f.rotation.z = a; } add(BOX(0.05, 0.3, 0.5), M('#8A6E4A'), 0.42, -0.28, 0, g); add(BOX(0.05, 0.12, 0.5), M('#8A6E4A'), -0.3, -0.34, 0, g); g.add(this.trial); add(BOX(0.5, 0.035, 0.56), M('#F0D7A4'), 0, 0.03, 0, this.trial); this.trial.add(this.marble); g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  }
  protected solidRects() { return this.solid; }
  protected loaded() { return false; }

  /* ---------- tools ---------- */
  /** In the hand (null = nothing), then on its shape on the wall. */
  take(id: ToolId | null) { this.held = id; if (id) { this.tools[id].rotation.set(0, 0, 0); } }
  hang(id: ToolId) { this.held = null; const [x, y] = SLOT[id], t = this.tools[id]; t.position.set(x, y, -Z + 0.11); t.rotation.set(0, 0, 0); }
  /** The saw shines again. */
  clean() { const old = this.tools.saw, t = (this.tools.saw = toolModel('saw')); t.position.copy(old.position); t.rotation.copy(old.rotation); old.removeFromParent(); this.scene.add(t); }
  wear() { const head = this.hero.adult?.bone.Head ?? this.hero.adult?.bone.head; if (!head) { this.glasses.visible = false; return; } this.glasses.removeFromParent(); this.glasses.scale.setScalar(1.12 / this.hero.scale); this.glasses.rotation.set(0, 0, 0); this.glasses.position.set(0, 0.137 / this.hero.scale, 0.105 / this.hero.scale); head.add(this.glasses); }
  light(k: number) { this.open = k; }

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
  drag(dx: number) { if (this.touching !== 'none') this.onDrag(dx); }
  protected live(dt: number, t: number) {
    if (this.keys) this.onDrag(this.keys * dt * 0.35); this.sun.intensity = ease(this.sun.intensity, this.open * 4.2, 2, dt); this.hemi.intensity = ease(this.hemi.intensity, 1.15 + this.open * 1.35, 2, dt); this.halo.material.opacity = this.sun.intensity * 0.13; ((this.ray.material as THREE.ShaderMaterial).uniforms.uK as { value: number }).value = this.sun.intensity * 0.06; this.shutters.forEach((h, i) => { h.rotation.y = ease(h.rotation.y, this.open * (i ? -1 : 1) * 2.4, 3, dt); });
    this.air.rotation.y = Math.sin(t * 0.1) * 0.05; this.air.position.y = Math.sin(t * 0.23) * 0.05; (this.air.material as THREE.PointsMaterial).opacity = this.sun.intensity * 0.18;
    if (this.held) { const h = this.hero.obj, a = h.rotation.y; this.tools[this.held].position.set(h.position.x + Math.sin(a - 0.6) * 0.34, 0.95, h.position.z + Math.cos(a - 0.6) * 0.34); this.tools[this.held].rotation.set(0, a + Math.PI / 2, 0.3); }
  }
  dispose() { freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
/** A board from x = 0 to its end; an old one is worn in the middle, where the feet went. */
function plank(cm: number, colour: string, old = false): THREE.Group {
  const g = grp(), l = cm * CM; add(BOX(l, 0.044, 0.22), M(colour), l / 2, 0, 0, g); for (let i = 0; i < 3; i++) add(BOX(l - 0.03 - i * 0.04, 0.001, 0.004), M(old ? '#6F5D48' : '#C49E66'), l / 2, 0.0225, -0.07 + i * 0.065, g); if (old) add(SPH(0.12, 12, 6), M('#7E6B54'), l / 2, 0.016, 0.01, g).scale.set(1.3, 0.07, 0.7); return bake(g) as THREE.Group;
}
