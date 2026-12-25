/** The inside of the tower on the stage: open to the player like a doll's house, on its hill over the sea, from the afternoon into the night. */
import * as THREE from 'three';
import { BOX, CYL, M, TOR, add, bake, grp } from '../../island/kit';
import type { Spot } from '../../island/nature';
import type { Look } from '../../island/people';
import { beam, glow } from '../../stage/light';
import { Mason } from '../../stage/mason';
import { AFTERNOON, Outdoors, chance, meadow, type Dusk } from '../../stage/outdoors';
import { ease } from '../../stage/stage';
import { lampPart } from '../port/yard';
import { BigLamp, FarGlow, nightStars } from './beams';
import { Cupboard } from './cupboard';
import { WINDOWS, buildTower, crack, furniture, glassRoom, shell, wallAt } from './masonry';
import { AT, FLOORS, R, STAIR, at, onStairs, solids, spot } from './plan';
import { CRACK, GOOD, RISES, draught, split } from './rules';

const RAD = Math.PI / 180, V = THREE.Vector3;
const NIGHT: Dusk = { top: '#0A1322', low: '#1C2B3C', glow: '#1A2230', night: 1, hemi: ['#6E8AB0', 0.5] }, SUNSET: Dusk = { top: '#4A5E86', low: '#F0A873', glow: '#FF9A55', night: 0.25, hemi: ['#D9A994', 0.95] }, SEA = -5.2, SHORE = -19;
/** Where the light meets something, on the other side of the land. */
const FAR = { x: -39, z: 27 };
export const FAR_WAY = Math.atan2(FAR.x, FAR.z);
/** The hill of the tower, the low land behind it, and a hill far away. */
function height(x: number, z: number): number {
  const r = Math.hypot(x, z); if (r < 2.62) return -0.4; const fall = Math.min(1, Math.max(0, (r - 6) / 17)), d = Math.hypot(x - FAR.x, z - FAR.z), wave = Math.sin(x * 0.17 + 1) * Math.cos(z * 0.13) * 0.8 * fall;
  return -4.4 * fall * fall * (3 - 2 * fall) + wave + 4.6 * Math.exp(-(d * d) / 190) - Math.max(0, (SHORE + 7 - z) * 0.22);
}
function plants(): Spot[] {
  const out: Spot[] = [], trees = ['pine1', 'tree1', 'pine2', 'tree2', 'tree3'] as const; for (let i = 0; i < 130 && out.length < 72; i++) { const a = chance(i * 3) * Math.PI * 2, r = 11 + chance(i * 7) * 34, x = Math.sin(a) * r, z = Math.cos(a) * r; if (z < SHORE + 5 || (Math.abs(x) < 5 && z > 0) || Math.hypot(x - FAR.x, z - FAR.z) < 5) continue; out.push({ m: trees[i % 5], x, y: -0.1, z, ry: i, s: 0.75 + chance(i * 5) * 0.55 }); }
  for (const [m, x, z, s] of [['rock1', -3.7, 0.9, 1.1], ['rock2', 3.9, -0.4, 1.2], ['bushf', -4.4, 2.4, 1.2], ['bush', 4.6, 1.9, 1.2], ['fern', -3.4, 2.7, 1.1], ['rock2', 3.4, 2.5, 0.6]] as const) out.push({ m, x, y: 0, z, ry: x, s });
  for (let i = 0; i < 90; i++) { const a = chance(i * 11) * Math.PI * 2, r = 2.9 + chance(i * 13) * 6; out.push({ m: i % 9 ? (i % 3 ? 'grass1' : 'grass2') : 'flower1', x: Math.sin(a) * r, y: 0, z: Math.cos(a) * r, ry: i, s: 0.8 + chance(i) * 0.7 }); } return out;
}
export type Hands = 'none' | 'climb';

export class Shaft extends Outdoors {
  level = 0; readonly lamp: BigLamp; readonly far: FarGlow; readonly parts = lampPart(); readonly boards = grp(); readonly coat: THREE.Mesh<THREE.PlaneGeometry>; readonly bottles: THREE.Group[] = []; readonly power = grp();
  /** 0 = afternoon, 1 = night. How much salt and soot is on every pane (0..1). How hard the wind blows through the crack. */
  late = 0; readonly dirt: number[] = Array.from({ length: 7 }, () => 1); open = 1; gust = 0.5; ribbonOn = false; lanternOn = false;
  onMeet: () => void = () => {}; shower = false; /** Somebody looks that way: only then something far off meets the light. */ watched = false;
  private stairs: { storey: number; u: number; moving: number; down: boolean } | null = null; touching: Hands = 'none'; push = 0;
  private stars = nightStars(); private shell = shell(); private trial = new THREE.Group(); private made = new THREE.Group(); private fill: THREE.Mesh; private crackLight: THREE.Mesh; private rays: THREE.Mesh[]; private ribbon: THREE.Mesh<THREE.PlaneGeometry>; private panes: THREE.Mesh<THREE.BufferGeometry>; private lantern = new THREE.PointLight('#FFBE74', 0, 9, 1.2); private lanternGlow = glow('#FFBE74', 0.6, 0); private done = { boards: false, part: false }; private shownDirt = ''; private lastWay = 0; private line: THREE.Mesh; private front: THREE.Group; private seen = 1; private folded = false;

  constructor(look: Look) {
    super(look, { half: { w: 3.2, d: 3.2 }, yaw: 0.1, pitch: 0.17, dist: 7.6, y: 1.15, x: [-0.6, 0.6], z: [-0.4, 0.4], fov: [32, 46] }, { hour: { ...AFTERNOON, top: '#4C8AB8', low: '#C4DDE6', from: [-8, 9, 7], sunK: 3.1 }, height, plants: plants(), sea: SHORE, paint: (x, z) => { const h = height(x, z); return h < SEA + 0.7 && z < SHORE + 9 ? new THREE.Color('#D9C391') : meadow((a, b) => Math.max(0, 1 - Math.abs(a) * 0.8) * (b > 2 && b < 9 ? 0.9 : 0) + Math.max(0, 1.3 - (Math.hypot(a, b) - 2.6) * 1.2))(x, z); } });
    const s = this.scene; this.sea!.position.y = SEA; const t = buildTower(), things = furniture(); this.front = t.front; t.front.add(things.landing); s.add(t.house, t.front, glassRoom(), things.below, this.shell, this.trial, this.made, this.stars, this.lantern, this.lanternGlow); this.shell.visible = false;
    this.lamp = new BigLamp(new V(0, FLOORS[2] + 1.45, 0)); this.far = new FarGlow(new V(FAR.x, height(FAR.x, FAR.z) + 2.7, FAR.z)); s.add(this.lamp.obj, this.far.group);
    // light that falls through the windows, and through the crack
    this.rays = WINDOWS.map((w) => { const [x, z] = spot(w.deg, R + 0.1), b = beam(new V(x, w.y1 - 0.3, z), new V(x * 0.1 - 0.3, FLOORS[w.storey] + 0.1, 0.9), 0.36, 0.62, '#FFE6B8', 0.13); s.add(b); return b; });
    this.line = crack(); s.add(this.line); this.fill = crack(); (this.fill.material as THREE.MeshBasicMaterial).dispose(); this.fill.material = new THREE.MeshStandardMaterial({ color: '#CFC3A8', roughness: 1, side: THREE.DoubleSide }); this.fill.applyMatrix4(new THREE.Matrix4().makeTranslation(...((p) => [-p[0] * 0.012, 0, -p[1] * 0.012] as [number, number, number])(spot(CRACK, 1)))); this.fill.visible = false; s.add(this.fill);
    { const [x, z] = spot(CRACK, R - 0.1); this.crackLight = beam(new V(x, FLOORS[1] + 1.9, z), new V(-0.2, FLOORS[1], 0.5), 0.05, 0.3, '#FFF1D0', 0.22); s.add(this.crackLight); }
    // an old sea chart hangs over the crack: only its lower end moves
    const cg = new THREE.PlaneGeometry(0.95, 1.5, 8, 14); cg.translate(0, -0.75, 0); cg.userData.own = true; this.coat = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: chart(), side: THREE.DoubleSide, roughness: 0.95 })); this.coat.applyMatrix4(wallAt(CRACK, R - 0.13, FLOORS[1] + 2.15)); this.coat.rotateY(Math.PI); this.coat.castShadow = true; s.add(this.coat);
    // four boards from the workshop, the new lamp, three bottles, the ribbon
    for (let i = 0; i < 4; i++) add(BOX(0.76, 0.045, 0.3), M(['#DDBE8B', '#D2AF78', '#E0C493', '#D6B57F'][i]), (chance(i) - 0.5) * 0.05, 0.025 + i * 0.05, (chance(i * 3) - 0.5) * 0.05, this.boards).rotation.y = (chance(i * 5) - 0.5) * 0.2; bake(this.boards); this.lay(this.boards, 'boards', 0, 0.5); this.parts.scale.setScalar(1.7); this.lay(this.parts, 'part', 0, 0.3); s.add(this.boards, this.parts);
    const [tx, tz] = at('trunk'); [[0.06, 0.2, 0.5], [0.075, 0.28, 0.45], [0.1, 0.36, 0]].forEach(([r, tall, water], i) => { const b = bottle(r, tall, water); bake(b); b.position.set(tx - 0.16 + (i - 1) * 0.03, FLOORS[1] + 0.48, tz + (i - 1) * -0.17); this.bottles.push(b); t.front.add(b); });
    const rg = new THREE.PlaneGeometry(0.8, 0.06, 16, 1); rg.userData.own = true; this.ribbon = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#C4553A', side: THREE.DoubleSide, roughness: 0.8 })); this.ribbon.visible = false; this.ribbon.frustumCulled = false; s.add(this.ribbon);
    own(t.front); this.electric(); s.add(this.power); this.panes = panes(); s.add(this.panes);
    this.hero.put(-0.5, 1.1, 2.9); this.dog.put(-1.0, 1.3, 2.6); this.cut();
  }
  private lay(o: THREE.Object3D, k: keyof typeof AT, floor: number, turn = 0) { const [x, z] = at(k); o.position.set(x, FLOORS[floor], z); o.rotation.y = turn; }
  /** The panel of the sun on the railing, the battery and the switch in the glass room, and the cable between them. */
  private electric() {
    const g = this.power, fixed = grp(), y = FLOORS[2], [bx, bz] = at('battery'), [px, pz] = spot(68, 2.98); add(BOX(0.42, 0.3, 0.26), M('#3C4A50'), bx, y + 0.15, bz, g).rotation.y = 0.9; for (const k of [-0.1, 0.1]) add(CYL(0.02, 0.02, 0.05, 8), M(k < 0 ? '#C4553A' : '#3E7FA0'), bx + k, y + 0.32, bz + k * 0.8, g);
    const post = grp(bx * 1.12, y, bz * 1.12 - 0.1, fixed); post.rotation.y = -1.2; add(BOX(0.5, 0.6, 0.05), M('#8F6B42'), 0, 1.05, 0, post); add(BOX(0.05, 0.8, 0.05), M('#6E5030'), 0, 0.4, -0.04, post); add(BOX(0.12, 0.16, 0.05), M('#2F3A3E'), 0.12, 1.12, 0.05, post); add(BOX(0.04, 0.12, 0.04), M('#C4553A'), 0.12, 1.16, 0.09, post).rotation.x = 0.5;
    const panel = grp(px, y + 1.12, pz, g); panel.rotation.set(0, 68 * RAD, 0); const face = grp(0, 0, 0, panel); face.rotation.x = -0.75; add(BOX(1.0, 0.7, 0.03), M('#22394F', { roughness: 0.2, metalness: 0.3 }), 0, 0, 0, face); for (let i = 0; i < 5; i++) add(BOX(0.008, 0.68, 0.034), M('#7F95A3'), -0.4 + i * 0.2, 0, 0, face); for (const v of [-0.17, 0.17]) add(BOX(0.98, 0.008, 0.034), M('#7F95A3'), 0, v, 0, face);
    face.updateWorldMatrix(true, false); const lies = face.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.022));
    bake(fixed); this.scene.add(fixed); bake(g); g.visible = false;
    // years of salt and seagulls on the panel, and the cupboard over the switch
    const skin = new THREE.PlaneGeometry(0.98, 0.68); skin.userData.own = true; this.soil = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ map: smears(), color: '#F4EEE0', transparent: true, depthWrite: false, roughness: 1 })); this.soil.applyMatrix4(lies); this.soil.renderOrder = 4; this.soil.visible = false; this.scene.add(this.soil);
    this.cupboard = new Cupboard(bx * 1.12, y + 1.66, bz * 1.12 - 0.1, -1.2); this.cupboard.obj.visible = false; this.scene.add(this.cupboard.obj);
  }
  private soil!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; cupboard!: Cupboard;
  /** How dirty the panel of the sun is (0..1). */
  set soiled(k: number) { this.soil.visible = k > 0.01; this.soil.material.opacity = k; }
  readonly bucket = pail();
  /** The lamp room as it is on the second morning: stairs and wall in order, the panel on the railing, a cupboard, and a bucket of water. */
  secondDay() { this.took(); this.done.part = true; this.steps(4); this.close(1); this.gust = 0; this.coat.visible = false; this.power.visible = this.cupboard.obj.visible = true; const [x, z] = spot(24, 1.35); this.bucket.position.set(x, FLOORS[2], z); this.scene.add(this.bucket); }

  /* ---------- floors and stairs ---------- */
  protected solidRects() { return this.stairs ? [] : solids(this.level, this.done); }
  protected light(x: number, z: number) { super.light(x, z); }
  get climbing() { return this.stairs; }
  /** Stand on a floor. */
  stand(level: number, deg: number, r: number, face?: number) { this.stairs = null; this.level = level; this.floor = FLOORS[level]; const [x, z] = this.nearFree(...spot(deg, r)); this.hero.put(x, z, face, this.floor); const d = this.nearFree(...spot(deg + 28, r)); this.dog.put(d[0], d[1], face, this.floor); this.dogStays = false; }
  /** Step onto the stairs, `u` rises above their floor, looking up or down. */
  step(storey: number, u: number, down = false) { this.hero.stop(); this.dog.stop(); this.stairs = { storey, u, moving: 0, down }; this.dogStays = true; }
  /** Up (or down) the stairs; the feet go as long as it is called. */
  climb(du: number) { const q = this.stairs!; q.u = Math.max(0, Math.min(RISES, q.u + du)); q.moving = 0.12; }
  /** On the stairs there is only up and down: nobody walks to a place. */
  tap(ndc: THREE.Vector2) { if (!this.stairs) super.tap(ndc); }
  async dogTo(x: number, z: number, run = false, look?: [number, number]) { if (!this.stairs) await super.dogTo(x, z, run, look); }
  protected stride() { return this.stairs && this.stairs.moving > 0 ? 0.95 : 0; }
  took() { this.done.boards = true; this.boards.visible = false; }
  steer(x: number, y: number) { if (this.touching === 'none') super.steer(x, y); else { super.steer(0, 0); this.push = y > 0.2 || Math.abs(x) > 0.5 ? 1 : 0; } }

  /* ---------- the new steps ---------- */
  /** Show steps for the gap: how high and how deep each one is (centimetres). */
  steps(n: number, rise = split(n).rise, going = split(n).going, only = n) {
    this.clearSteps(); const m = new Mason(), turn = (going / 26) * STAIR.turn, y0 = onStairs(GOOD, 0).y; for (let k = 1; k <= only; k++) { const y = y0 + (k * rise) / 100, deg = STAIR.from + GOOD * STAIR.turn + k * turn; fresh(m, k, y, deg, Math.min(0.3, going / 100 + 0.04)); post(m, deg, y0, y); }
    ledge(m, y0); this.trial.add(m.build());
  }
  /** The youngest put a post up: its board lies on it. */
  posts(list: number[]) { this.clearSteps(); const m = new Mason(), y0 = onStairs(GOOD, 0).y; list.forEach((cm, i) => { const deg = STAIR.from + (GOOD + 1 + i) * STAIR.turn, y = y0 + cm / 100; fresh(m, i, y, deg); post(m, deg, y0, y); }); ledge(m, y0); this.trial.add(m.build()); }
  clearSteps() { for (const o of [...this.trial.children]) { o.traverse((q) => (q as THREE.Mesh).geometry?.dispose()); o.removeFromParent(); } }

  /** The step after the last good one is rotten: it lies there until a foot tries it, and then it falls down to the floor. */
  private rot: THREE.Mesh | null = null; get rotten() { const p = this.rot!.position; return { x: p.x, z: p.z }; }
  weaken() { const deg = STAIR.from + (GOOD + 1) * STAIR.turn, g = new THREE.BoxGeometry(0.3, 0.045, STAIR.wide + 0.1); g.userData.own = true; this.rot = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#7A5D40', roughness: 1 })); this.rot.castShadow = true; this.rot.applyMatrix4(wallAt(deg, STAIR.r + 0.08, onStairs(GOOD + 1, 0).y - 0.022)); this.scene.add(this.rot); }
  async crumble() { const m = this.rot!, from = m.position.clone(), [x, z] = spot(228, 1.0), to = new V(x, 0.04, z); await this.over(0.75, (k) => { m.position.lerpVectors(from, to, k); m.position.y = from.y + (to.y - from.y) * k * k; m.rotation.x += 0.09; m.rotation.z += 0.05; }); m.rotation.set(0, 0.6, 0); }
  pick() { this.rot!.visible = false; }
  /** The notebook lies on the old trunk, between the bottles. */
  readonly book = notebook();
  shelve() { const [x, z] = at('trunk'); this.book.position.set(x + 0.13, FLOORS[1] + 0.5, z + 0.04); this.book.rotation.y = 0.5; this.scene.add(this.book); }

  /* ---------- the wall that howls ---------- */
  /** How close the hero is to the crack (metres). */
  get toCrack() { const [x, z] = spot(CRACK, R); return Math.hypot(this.hero.at.x - x, this.hero.at.z - z); }
  uncover() { const m = this.coat, y = m.position.y; void this.over(0.9, (k) => { m.position.y = y - k * k * 2.1; m.rotation.x += 0.012; if (k >= 1) m.visible = false; }); }
  /** So much of the crack is closed (0..1). */
  close(k: number) { this.open = 1 - k; this.fill.visible = k > 0.01; this.fill.scale.y = Math.max(0.01, k); this.line.visible = k < 1; }

  /* ---------- the lamp ---------- */
  mount() { this.done.part = true; this.lamp.old.visible = false; this.lamp.lens.visible = true; this.parts.visible = false; }
  /** Everything is repaired: steps, wall, lamp and glass. `fresh` = with a new bulb out of the old box, and wires that somebody has laid in a ring. */
  finished(fresh = false) { this.took(); this.steps(4); this.close(1); this.gust = 0; this.coat.visible = false; this.mount(); this.power.visible = true; this.dirt.fill(0); if (fresh) { this.lamp.screwIn(); this.cupboard.obj.visible = true; this.cupboard.tidy(); } }
  outside(on: boolean) { this.shell.visible = on; }
  /** The near half of the landing makes room, so that the player sees the stairs below it; or it comes back. */
  foldLanding(away: boolean) { this.folded = away; }

  protected live(dt: number, t: number) {
    super.live(dt, t); const q = this.stairs, h = this.hero, d = this.dog, n = this.late, sun = this.sun;
    if (q) { q.moving = Math.max(0, q.moving - dt); const p = onStairs(q.u, q.storey), b = onStairs(q.down ? Math.min(RISES, q.u + 2.3) : Math.max(-0.6, q.u - 2.3), q.storey), back = q.down ? Math.PI : 0; h.at.set(p.x, p.y, p.z); h.heading = p.heading + back; d.at.set(b.x, Math.max(FLOORS[q.storey], b.y), b.z); d.heading = b.heading + back; d.drive = q.moving > 0 ? 0.8 : 0; if (q.moving > 0 && Math.floor(q.u * 1.0001) !== this.lastWay) { this.lastWay = Math.floor(q.u * 1.0001); this.onStep(); } this.floor = p.y; }
    else { d.drive = 0; h.at.y = d.at.y = FLOORS[this.level]; this.floor = FLOORS[this.level]; }
    const to = this.folded ? 0 : 1; if (this.seen !== to) { this.seen = Math.abs(this.seen - to) < 0.02 ? to : ease(this.seen, to, 5, dt); const k = this.seen; this.front.visible = k > 0; this.front.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.opacity = k * (m.userData.full as number); m.transparent = m.opacity < 1; o.castShadow = k > 0.5 && m.userData.full === 1; } }); }
    // the hour of the day
    this.dusk(n < 0.5 ? SUNSET : between(SUNSET, NIGHT, n * 2 - 1), Math.min(1, n * 2)); const moon = n > 0.8; sun.intensity = moon ? (n - 0.8) * 3.6 : 3.1 * (1 - n * 1.25); if (moon) sun.color.set('#9DB8DC'); else sun.color.set('#FFD59C').lerp(EVENING, Math.min(1, n * 1.8)); sun.target.position.set(0, this.floor, 0); sun.position.set(moon ? 5 : -8, this.floor + (moon ? 9 : 9 - n * 6.5), 7); this.stars.material = this.stars.material as THREE.PointsMaterial; (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, n - 0.55) * 2.1; this.stars.position.copy(this.camera.position);
    for (const r of [...this.rays, this.crackLight]) (r.material as THREE.ShaderMaterial).uniforms.uK.value = (r === this.crackLight ? 0.24 * this.open * (this.coat.visible ? 0 : 1) : 0.12) * Math.max(0, 1 - n * 1.4);
    // one lamp for two uses: by day the light that comes in at the open side, by night the lantern in the hand
    const lit = this.lanternOn, day = Math.max(0, 1 - n * 1.6) * (this.floor > FLOORS[2] - 1 ? 2 : 11); this.lantern.color.set(lit ? '#FFBE74' : '#FFF4E2'); this.lantern.intensity = ease(this.lantern.intensity, lit ? 4.5 : day, 3, dt); if (lit) this.lantern.position.set(h.at.x + 0.25, h.at.y + 0.95, h.at.z + 0.45); else this.lantern.position.set(0.5, h.at.y + 2.1, 2.5); this.lanternGlow.position.copy(this.lantern.position); this.lanternGlow.material.opacity = lit ? this.lantern.intensity * 0.06 : 0;
    // wind: the chart, the ribbon
    const blow = this.gust * this.open; if (this.coat.visible) { const w = this.coat.geometry.attributes.position; for (let i = 0; i < w.count; i++) { const y = -w.getY(i) / 1.5; w.setZ(i, (0.03 + blow * 0.3 * (0.6 + 0.4 * Math.sin(t * 5.2 - y * 4 + w.getX(i) * 3))) * y * y); } w.needsUpdate = true; }
    this.ribbon.visible = this.ribbonOn; if (this.ribbonOn) this.flutter(t, draught(this.toCrack) * this.open);
    // glass, lamp, and what is far away
    const dirt = this.dirt.map((k) => k.toFixed(2)).join(); if (dirt !== this.shownDirt) { this.shownDirt = dirt; const c = this.panes.geometry.attributes.color; for (let i = 0; i < c.count; i++) c.setW(i, this.dirt[Math.floor(i / 4)]); c.needsUpdate = true; }
    this.lamp.update(dt, n); this.far.update(dt, t, this.camera); if (this.watched && this.lamp.power && this.lamp.speed) { const off = Math.abs(Math.asin(Math.sin(this.lamp.heading - FAR_WAY))); if (off < 0.09) { if (this.far.bright < 0.6) this.onMeet(); this.far.meet(1, this.shower); } }
  }
  /** The ribbon hangs from the hand in still air, and flies away from the crack where the air comes in. Who stands still holds it out. */
  private flutter(t: number, k: number) {
    const h = this.hero, [cx, cz] = spot(CRACK, R), w = this.ribbon.geometry.attributes.position, up = Math.min(1, k * 1.7) * 1.55, at = h.hand(this.ribbon.position); h.hold(h.walking || h.drive > 0 ? null : 'use'); const dx = at.x - cx, dz = at.z - cz, l = Math.hypot(dx, dz) || 1, f = h.obj.rotation.y; this.ribbon.rotation.set(0, -Math.atan2(dz / l - Math.sin(f) * AROUND, dx / l + Math.cos(f) * AROUND), 0);
    let px = 0, py = 0; for (let i = 0; i <= 16; i++) { const s = i / 16, lift = -Math.PI / 2 + up * (0.86 + 0.14 * s) + Math.sin(t * (2 + k * 9) - s * 7) * (0.12 + k * 0.5) * s + 0.55 * (1 - k) * Math.sin(s * 5) * s; if (i) { px += Math.cos(lift) * 0.05; py += Math.sin(lift) * 0.05; } for (const j of [0, 17]) { const e = j ? -0.03 : 0.03; w.setXYZ(i + j, px - Math.sin(lift) * e, py + Math.cos(lift) * e, Math.sin(t * (1.6 + k * 6) - s * 5) * (0.03 + k * 0.06) * s); } } w.needsUpdate = true;
  }
  dispose() { this.far.dispose(); (this.coat.material as THREE.MeshStandardMaterial).map?.dispose(); super.dispose(); }
}
/** The air goes around a person, on the side of the hand that holds the ribbon. */
const AROUND = 0.75;
const EVENING = new THREE.Color('#FF8A4A');
const tint = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
/** The sky between two hours. */
const between = (a: Dusk, b: Dusk, k: number): Dusk => ({ top: tint(a.top, b.top, k), low: tint(a.low, b.low, k), glow: tint(a.glow, b.glow, k), night: a.night + (b.night - a.night) * k, hemi: [tint(a.hemi[0], b.hemi[0], k), a.hemi[1] + (b.hemi[1] - a.hemi[1]) * k] });
/** Materials of its own, so that this group can fade without the rest of the tower. */
function own(g: THREE.Group) { g.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const m = (q.material as THREE.Material).clone(); m.userData.full = m.opacity; m.forceSinglePass = true; q.castShadow &&= m.opacity === 1; q.material = m; }); }
/** New wood: bright boards from the workshop, and posts under them on the ledge along the wall. */
function fresh(m: Mason, k: number, y: number, deg: number, deep = 0.3) { m.shape(BOX(deep, 0.045, STAIR.wide + 0.16), ['#F3D9A6', '#EBCB92', '#F7E1B6'][k % 3], wallAt(deg, STAIR.r + 0.08, y - 0.022)); }
function post(m: Mason, deg: number, y0: number, y: number) { for (const d of [-STAIR.wide / 2 + 0.065, STAIR.wide / 2 + 0.065]) m.shape(BOX(0.09, y - y0 + 0.005, 0.09), '#D9B67E', wallAt(deg, STAIR.r + d, (y0 + y) / 2 - 0.047)); }
function ledge(m: Mason, y0: number) { for (const r of [STAIR.r - STAIR.wide / 2 + 0.06, STAIR.r + STAIR.wide / 2 + 0.06]) for (let k = 0; k < RISES - GOOD; k++) { const [ax, az] = spot(STAIR.from + (GOOD + k) * STAIR.turn, r), [bx, bz] = spot(STAIR.from + (GOOD + k + 1) * STAIR.turn, r); m.beam(ax, y0 - 0.1, az, bx, y0 - 0.1, bz, 0.07, 0.1, { grain: 'dark' }); } }
/** A wooden bucket, full to the brim. */
function pail(): THREE.Group {
  const g = grp(); add(CYL(0.15, 0.12, 0.26, 14), M('#A47C4E'), 0, 0.13, 0, g); for (const y of [0.06, 0.2]) add(TOR(0.128 + y * 0.1, 0.007, 5, 20), M('#5B5A56'), 0, y, 0, g).rotation.x = Math.PI / 2; add(CYL(0.135, 0.135, 0.01, 14), M('#9CC7D4', { roughness: 0.1 }), 0, 0.252, 0, g); const h = add(TOR(0.15, 0.007, 5, 20), M('#5B5A56'), 0, 0.26, 0, g); h.rotation.x = 0.35; h.scale.y = 0.9; bake(g); return g;
}
/** Seven panes of glass with years of salt, soot and gulls on them. */
function panes(): THREE.Mesh<THREE.BufferGeometry> {
  const P: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], rr = R - 0.08, w = rr * Math.sin(22.5 * RAD) - 0.03, d = rr * Math.cos(22.5 * RAD), v = new V();
  for (let i = 0; i < 7; i++) { const m = new THREE.Matrix4().makeRotationY((i + 1) * 45 * RAD), b = i * 4; [[-w, 0.55, 0, 0], [w, 0.55, 1, 0], [w, 2.25, 1, 1], [-w, 2.25, 0, 1]].forEach(([x, y, a, e]) => { v.set(x, y + FLOORS[2], d).applyMatrix4(m); P.push(v.x, v.y, v.z); U.push(a + i * 0.37, e); C.push(1, 1, 1, 1); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true;
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: smears(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 1 })); o.renderOrder = 4; return o;
}
function smears(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = 'rgba(128,118,96,.62)'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 150; i++) { const x = chance(i) * 256, y = chance(i * 3) * 256, r = 6 + chance(i * 5) * 34, k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, i % 3 ? 'rgba(92,82,64,.34)' : 'rgba(224,220,206,.42)'); k.addColorStop(1, 'rgba(120,110,90,0)'); g.fillStyle = k; g.fillRect(0, 0, 256, 256); }
  for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(232,228,214,${0.16 + chance(i) * 0.3})`; g.lineWidth = 2 + chance(i * 7) * 6; g.beginPath(); const x = chance(i * 11) * 256; g.moveTo(x, 0); g.bezierCurveTo(x + 8, 60, x - 8, 130, x + 4, 120 + chance(i * 13) * 130); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** The old sea chart on the wall: paper, a coast, depths. */
function chart(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = 190; c.height = 300; const g = c.getContext('2d')!; g.fillStyle = '#D9C69B'; g.fillRect(0, 0, 190, 300); g.strokeStyle = '#A98F62'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 38); g.lineTo(190, i * 38); g.moveTo(i * 26, 0); g.lineTo(i * 26, 300); g.stroke(); }
  g.fillStyle = '#B79F6B'; g.strokeStyle = '#5E4B2E'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI * 2, r = 44 + Math.sin(a * 3) * 9 + Math.sin(a * 5 + 1) * 6; g[i ? 'lineTo' : 'moveTo'](95 + Math.cos(a) * r, 140 + Math.sin(a) * r * 1.25); } g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#6B5738'; g.font = '11px serif'; for (let i = 0; i < 22; i++) { const x = chance(i) * 180, y = chance(i * 3) * 290; if (Math.hypot(x - 95, y - 140) > 66) g.fillText(String(4 + Math.floor(chance(i * 7) * 60)), x, y); } g.strokeStyle = '#7C2F24'; g.beginPath(); g.arc(150, 258, 18, 0, 7); g.moveTo(150, 234); g.lineTo(150, 282); g.moveTo(126, 258); g.lineTo(174, 258); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** A thick book with a red ribbon and a folded sheet that looks out of it. */
function notebook(): THREE.Group {
  const g = grp(); add(BOX(0.2, 0.012, 0.27), M('#5E3A28'), 0, 0.006, 0, g); add(BOX(0.185, 0.035, 0.255), M('#EADDBD'), 0.004, 0.03, 0, g); add(BOX(0.2, 0.012, 0.27), M('#6B4330'), 0, 0.053, 0, g); add(BOX(0.05, 0.006, 0.2), M('#F4EAD0'), 0.11, 0.034, 0.02, g); add(BOX(0.012, 0.004, 0.32), M('#C4553A'), -0.04, 0.061, 0.02, g); bake(g); return g;
}
/** An old bottle of green glass; `water` = how full it is. */
function bottle(r: number, tall: number, water: number): THREE.Group {
  const g = grp(), glass = M('#6E9A7C', { transparent: true, opacity: 0.55, roughness: 0.1 }); add(CYL(r, r, tall * 0.62, 12), glass, 0, tall * 0.31, 0, g); add(CYL(r * 0.34, r, tall * 0.16, 12), glass, 0, tall * 0.7, 0, g); add(CYL(r * 0.32, r * 0.34, tall * 0.24, 10), glass, 0, tall * 0.9, 0, g); add(TOR(r * 0.34, 0.006, 5, 12), M('#567D63'), 0, tall * 1.01, 0, g).rotation.x = Math.PI / 2; if (water) add(CYL(r * 0.9, r * 0.9, tall * 0.62 * water * 1.4, 12), M('#7FA9B5', { transparent: true, opacity: 0.7 }), 0, tall * 0.31 * water * 1.4, 0, g); return g;
}
