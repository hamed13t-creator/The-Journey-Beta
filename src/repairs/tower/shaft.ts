/** The inside of the tower on the stage: open to the player like a doll's house until they turn the camera, with the real island around it, from the day into the night. */
import * as THREE from 'three';
import { BOX, CYL, M, TOR, add, bake, grp, look as quality } from '../../island/kit';
import type { Look } from '../../island/people';
import { beam, glow } from '../../stage/light';
import { Mason } from '../../stage/mason';
import { chance } from '../../stage/outdoors';
import { Place } from '../../stage/place';
import { ease, freeScene } from '../../stage/stage';
import { ANSWER } from '../../secondday/bearing';
import { DAY, DUSK, NIGHT, between, type Hour } from '../../terrain/mood';
import { LIGHTHOUSE_AT } from '../../terrain/places';
import { viewOf, type Vista } from '../../terrain/vista';
import { zone } from '../../stage/zone';
import { BigLamp, FarGlow, nightStars } from './beams';
import { Cupboard } from './cupboard';
import { RoofDoor } from './roofdoor';
import { LIGHT, buildTower, wallAt } from './masonry';
import { AT, BOTTLES, FLOORS, GATE, HALF, R, STAIR, STEPS, WALLS, at, inHole, onStairs, outside, solids, spot } from './plan';
import { GOOD, RISES, split } from './rules';

const RAD = Math.PI / 180, V = THREE.Vector3;
/** The end of a quiet day: no storm comes. */
const EVE: Hour = { ...DUSK, wild: 0, fog: [110, 820] };
/** Where the light meets something, seen from the lamp (the front of the tower looks to the east of the island). */
export const FAR_WAY = Math.atan2(LIGHTHOUSE_AT.z - ANSWER.z, ANSWER.x - LIGHTHOUSE_AT.x);
export type Hands = 'none' | 'climb';

export class Shaft extends Place {
  level = 0; readonly lamp: BigLamp; readonly far: FarGlow; readonly boards = grp(); readonly bottles: THREE.Group[] = []; readonly power = grp(); /** The door to the roof of the long house. */ readonly door = new RoofDoor();
  /** 0 = day, 1 = night. How much salt and soot is on every pane (0..1). */
  late = 0; readonly dirt: number[] = Array.from({ length: 7 }, () => 1); lanternOn = false;
  onMeet: () => void = () => {}; shower = false; /** Somebody looks that way: only then something far off meets the light. */ watched = false;
  private stairs: { storey: number; u: number; moving: number; down: boolean } | null = null; touching: Hands = 'none'; push = 0;
  private sun = new THREE.DirectionalLight('#fff', 1); private hemi = new THREE.HemisphereLight(); private stars = nightStars(); private trial = new THREE.Group(); private rays: THREE.Mesh[]; private panes: THREE.Mesh<THREE.BufferGeometry>; private lantern = new THREE.PointLight('#FFBE74', 0, 9, 1.2); private lanternGlow = glow('#FFBE74', 0.6, 0); private done = { boards: false }; private shownDirt = ''; private shownHour = -1; private lastWay = 0; private front: THREE.Group; private seen = 1; private folded = false;

  /** `land` = the island around it. */
  constructor(look: Look, private land: Vista) {
    super(look, { half: { w: 3.2, d: 3.2 }, yaw: 0.1, pitch: 0.17, dist: 7.6, y: 1.15, x: [-0.6, 0.6], z: [-0.4, 0.4], fov: [32, 46], eyes: true }); this.camera.far = 420;
    const s = this.scene, L = this.sun, t = buildTower(); this.front = t.front; s.add(this.hemi, L, L.target, t.house, t.front, this.trial, this.lantern, this.lanternGlow, this.door.obj); { const walls = zone('lighthouse', (p) => p === 'out' || p === 'round'), m = new Mason(); for (let i = 0; i < 6; i++) m.box('plaster', -0.63 + i * 0.21 + 0.003, 0, 2.3, -0.42 + i * 0.21 - 0.003, 2.14, 2.35, { tint: ['#8FBDB1', '#85B2A6', '#95C4B8'][i % 3] }); for (const y of [0.35, 1.65]) m.box('plaster', -0.58, y, 2.27, 0.58, y + 0.15, 2.3, { tint: '#6C958A' }); m.box('wood', -2.3, 3.05, 0.9, 2.3, 3.09, 2.2); walls.add(m.build()); this.cover(walls); }          // the front of the house, with its door from inside: painted, so that it is not black in the shade; the last board closes the gap between the round floor above and the flat front
    L.castShadow = !quality.light; L.shadow.mapSize.set(2048, 2048); L.shadow.normalBias = 0.03; L.shadow.radius = 3; Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    this.lamp = new BigLamp(new V(0, FLOORS[2] + 1.45, 0)); this.far = new FarGlow(land.isle.columns.nail, 3.4); s.add(this.lamp.obj); land.scene.add(this.stars, this.far.group);
    this.rays = LIGHT.map(([from, to]) => { const b = beam(new V(...from), new V(...to), 0.36, 0.72, '#FFE6B8', 0.13); s.add(b); return b; });          // light that falls through the windows
    // four boards from the workshop, the new lamp, three bottles
    for (let i = 0; i < 4; i++) add(BOX(0.76, 0.045, 0.3), M(['#DDBE8B', '#D2AF78', '#E0C493', '#D6B57F'][i]), (chance(i) - 0.5) * 0.05, 0.025 + i * 0.05, (chance(i * 3) - 0.5) * 0.05, this.boards).rotation.y = (chance(i * 5) - 0.5) * 0.2; bake(this.boards); this.lay(this.boards, 'boards', 0, 0.5); s.add(this.boards);
    [[0.06, 0.2, 0.5], [0.075, 0.28, 0.45], [0.1, 0.36, 0]].forEach(([r, tall, water], i) => { const b = bottle(r, tall, water); bake(b); b.position.set(BOTTLES.x + (i - 1) * 0.2, BOTTLES.y, BOTTLES.z + (i % 2) * 0.05); this.bottles.push(b); s.add(b); });
    own(t.front); this.electric(); s.add(this.power); this.panes = panes(); s.add(this.panes);
    this.hero.put(-0.5, 1.1, 2.9); this.dog.put(-1.0, 1.3, 2.6); this.cut();
  }
  get behind() { return this.land; }
  /** A place for the camera: between the walls of its floor, in the round shaft, or in the open air over the roof and the gallery. */
  protected clear(p: THREE.Vector3): boolean {
    const r = Math.hypot(p.x, p.z), slab = FLOORS.some((f, i) => i > 0 && p.y < f + 0.14 && p.y > f - 0.32), hole = inHole(p.x, p.z);
    if (this.stairs) return r < R - 0.22 && (!slab || hole) && (p.y < FLOORS[2] || r > 0.6); if (slab && !(hole && r < R)) return false;
    if (this.level === 0) return p.y > 0.2 && (p.y < FLOORS[1] - 0.3 ? Math.abs(p.x) < 10.1 && p.z > -4.6 && p.z < 2 && !WALLS.some((w) => Math.abs(p.x - w.x) < w.w / 2 + 0.1 && Math.abs(p.z - w.z) < w.d / 2 + 0.1) : r < R - 0.22);
    if (this.level === 1) return p.y > FLOORS[1] && (r < R - 0.22 || (outside(p.x, p.z) && Math.max(Math.abs(p.x), Math.abs(p.z)) > 2.75) || (p.x < 0 && Math.abs(p.z) < GATE.half - 0.12 && p.y < FLOORS[1] + GATE.high - 0.1));
    return p.y > FLOORS[2] && (r > 0.65 || p.y > FLOORS[2] + 2.3);
  }
  private lay(o: THREE.Object3D, k: keyof typeof AT, floor: number, turn = 0) { const [x, z] = at(k); o.position.set(x, FLOORS[floor], z); o.rotation.y = turn; }
  /** The panel of the sun on the railing, and the cabinet with the battery, the switch and all the wires in the glass room. */
  private electric() {
    const g = this.power, y = FLOORS[2], [px, pz] = at('panel');
    const panel = grp(px, y + 1.12, pz, g); panel.rotation.set(0, 68 * RAD, 0); const face = grp(0, 0, 0, panel); face.rotation.x = -0.75; add(BOX(1.0, 0.7, 0.03), M('#22394F', { roughness: 0.2, metalness: 0.3 }), 0, 0, 0, face); for (let i = 0; i < 5; i++) add(BOX(0.008, 0.68, 0.034), M('#7F95A3'), -0.4 + i * 0.2, 0, 0, face); for (const v of [-0.17, 0.17]) add(BOX(0.98, 0.008, 0.034), M('#7F95A3'), 0, v, 0, face);
    face.updateWorldMatrix(true, false); const lies = face.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.022));
    bake(g); g.visible = false;
    // years of salt and seagulls on the panel, and the cabinet with the battery
    const skin = new THREE.PlaneGeometry(0.98, 0.68); skin.userData.own = true; this.soil = new THREE.Mesh(skin, new THREE.MeshStandardMaterial({ map: smears(), color: '#F4EEE0', transparent: true, depthWrite: false, roughness: 1 })); this.soil.applyMatrix4(lies); this.soil.renderOrder = 4; this.soil.visible = false; this.scene.add(this.soil);
    this.cupboard = new Cupboard(...at('battery'), y, AT.battery[0] * RAD + Math.PI); this.scene.add(this.cupboard.obj);
  }
  private soil!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; cupboard!: Cupboard;
  /** How dirty the panel of the sun is (0..1). */
  set soiled(k: number) { this.soil.visible = k > 0.01; this.soil.material.opacity = k; }
  readonly bucket = pail();
  /** The lamp room as it is on the second morning: stairs and wall in order, the panel on the railing, and a bucket of water. */
  secondDay() { this.took(); this.steps(4); this.door.mend(); this.power.visible = true; const [x, z] = spot(24, 1.35); this.bucket.position.set(x, FLOORS[2], z); this.scene.add(this.bucket); }

  /* ---------- floors and stairs ---------- */
  protected solidRects() { return this.stairs ? [] : solids(this.level, { ...this.done, gate: this.door.whole }); }
  get climbing() { return this.stairs; }
  /** Stand on a floor. */
  stand(level: number, deg: number, r: number, face?: number) { this.stairs = null; this.level = level; this.frame.half = HALF[level]; this.frame.x = level === 2 ? [-0.6, 0.6] : [-7.4, 7.4]; this.floor = FLOORS[level]; const [x, z] = this.nearFree(...spot(deg, r)); this.hero.put(x, z, face, this.floor); const d = this.nearFree(...spot(deg + 28, r)); this.dog.put(d[0], d[1], face, this.floor); this.dogStays = false; }
  /** Step onto the stairs, `u` rises above their floor, looking up or down. */
  step(storey: number, u: number, down = false) { this.hero.stop(); this.dog.stop(); this.stairs = { storey, u, moving: 0, down }; this.dogStays = true; }
  /** Up (or down) the stairs; the feet go as long as it is called. */
  climb(du: number) { const q = this.stairs!; q.u = Math.max(0, Math.min(STEPS[q.storey], q.u + du)); q.moving = 0.12; }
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

  /* ---------- the lamp ---------- */
  /** Everything is repaired: steps, the door to the roof, and the glass. `fresh` = with a new bulb out of the old box, and wires that somebody has laid in a ring. */
  finished(fresh = false) { this.took(); this.steps(4); this.door.mend(); this.power.visible = true; this.dirt.fill(0); if (fresh) { this.lamp.screwIn(); this.cupboard.tidy(); } }
  /** The near half of the landing makes room, so that the player sees the stairs below it; or it comes back. */
  foldLanding(away: boolean) { this.folded = away; }

  protected live(dt: number, t: number) {
    const q = this.stairs, h = this.hero, d = this.dog, n = this.late, sun = this.sun;
    if (q) { q.moving = Math.max(0, q.moving - dt); const p = onStairs(q.u, q.storey), b = onStairs(q.down ? Math.min(STEPS[q.storey], q.u + 2.3) : Math.max(-0.6, q.u - 2.3), q.storey), back = q.down ? Math.PI : 0; h.at.set(p.x, p.y, p.z); h.heading = p.heading + back; d.at.set(b.x, Math.max(FLOORS[q.storey], b.y), b.z); d.heading = b.heading + back; d.drive = q.moving > 0 ? 0.8 : 0; if (q.moving > 0 && Math.floor(q.u * 1.0001) !== this.lastWay) { this.lastWay = Math.floor(q.u * 1.0001); this.onStep(); } this.floor = p.y; }
    else { d.drive = 0; h.at.y = d.at.y = FLOORS[this.level]; this.floor = FLOORS[this.level]; }
    const to = this.folded && !this.free ? 0 : 1; if (this.seen !== to) { this.seen = Math.abs(this.seen - to) < 0.02 ? to : ease(this.seen, to, 5, dt); const k = this.seen; this.front.visible = k > 0; this.front.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) { m.opacity = k * (m.userData.full as number); m.transparent = m.opacity < 1; o.castShadow = k > 0.5 && m.userData.full === 1; } }); }
    // what is on another floor is not drawn: from the roof the whole island is in the picture
    for (const b of this.bottles) b.visible = !this.level && !q; this.cupboard.obj.visible = this.lamp.obj.visible = this.level === 2 || !!q?.storey || this.lamp.power > 0;
    // the hour of the day: the island and the tower have the same sun
    if (this.shownHour !== n) { this.shownHour = n; const [a, b, k] = n < 0.5 ? ([DAY, EVE, n * 2] as const) : ([EVE, NIGHT, n * 2 - 1] as const), air = between(a, b, k), f = air.from; this.land.isle.hour(a, b, k); this.ray.set(-f.z, Math.max(0.35, f.y), f.x).normalize(); sun.color.copy(air.sun); sun.intensity = air.sunK; this.hemi.color.copy(air.sky); this.hemi.groundColor.copy(air.ground); this.hemi.intensity = air.hemiK * 0.72; (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, n - 0.55) * 2.1; }
    const out = this.level && outside(h.at.x, h.at.z) ? h.at.x : 0; sun.target.position.set(out, this.floor, 0); sun.position.copy(this.ray).multiplyScalar(15).add(sun.target.position); this.stars.position.copy(this.land.camera.position); this.door.update(dt, t, this.level === 1 ? h.at : null);
    for (const r of this.rays) (r.material as THREE.ShaderMaterial).uniforms.uK.value = 0.12 * Math.max(0, 1 - n * 1.4);
    // one lamp for two uses: by day the light that comes in at the open side, by night the lantern in the hand
    const lit = this.lanternOn, day = Math.max(0, 1 - n * 1.6) * (this.floor > FLOORS[2] - 1 ? 2 : 11); this.lantern.color.set(lit ? '#FFBE74' : '#FFF4E2'); this.lantern.intensity = ease(this.lantern.intensity, lit ? 4.5 : day, 3, dt); if (lit) this.lantern.position.set(h.at.x + 0.25, h.at.y + 0.95, h.at.z + 0.45); else this.lantern.position.set(0.5, h.at.y + 2.1, 2.5); this.lanternGlow.position.copy(this.lantern.position); this.lanternGlow.material.opacity = lit ? this.lantern.intensity * 0.06 : 0;
    // glass, lamp, and what is far away
    const dirt = this.dirt.map((k) => k.toFixed(2)).join(); if (dirt !== this.shownDirt) { this.shownDirt = dirt; const c = this.panes.geometry.attributes.color; for (let i = 0; i < c.count; i++) c.setW(i, this.dirt[Math.floor(i / 4)]); c.needsUpdate = true; }
    this.lamp.update(dt, n); this.far.update(dt, t, this.land.camera); if (this.watched && this.lamp.power && this.lamp.speed) { const off = Math.abs(Math.asin(Math.sin(this.lamp.heading - FAR_WAY))); if (off < 0.09) { if (this.far.bright < 0.6) this.onMeet(); this.far.meet(1, this.shower); } }
  }
  private ray = new V();
  dispose() { this.far.dispose(); this.land.dispose(); freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
/** The tower with the island around it. */
export const openShaft = async (look: Look, built: Parameters<typeof viewOf>[2] = {}) => new Shaft(look, await viewOf('light', look, built));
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
/** A thick book with a red ribbon and a folded sheet that looks out of it. */
function notebook(): THREE.Group {
  const g = grp(); add(BOX(0.2, 0.012, 0.27), M('#5E3A28'), 0, 0.006, 0, g); add(BOX(0.185, 0.035, 0.255), M('#EADDBD'), 0.004, 0.03, 0, g); add(BOX(0.2, 0.012, 0.27), M('#6B4330'), 0, 0.053, 0, g); add(BOX(0.05, 0.006, 0.2), M('#F4EAD0'), 0.11, 0.034, 0.02, g); add(BOX(0.012, 0.004, 0.32), M('#C4553A'), -0.04, 0.061, 0.02, g); bake(g); return g;
}
/** An old bottle of green glass; `water` = how full it is. */
function bottle(r: number, tall: number, water: number): THREE.Group {
  const g = grp(), glass = M('#6E9A7C', { transparent: true, opacity: 0.55, roughness: 0.1 }); add(CYL(r, r, tall * 0.62, 12), glass, 0, tall * 0.31, 0, g); add(CYL(r * 0.34, r, tall * 0.16, 12), glass, 0, tall * 0.7, 0, g); add(CYL(r * 0.32, r * 0.34, tall * 0.24, 10), glass, 0, tall * 0.9, 0, g); add(TOR(r * 0.34, 0.006, 5, 12), M('#567D63'), 0, tall * 1.01, 0, g).rotation.x = Math.PI / 2; if (water) add(CYL(r * 0.9, r * 0.9, tall * 0.62 * water * 1.4, 12), M('#7FA9B5', { transparent: true, opacity: 0.7 }), 0, tall * 0.31 * water * 1.4, 0, g); return g;
}
