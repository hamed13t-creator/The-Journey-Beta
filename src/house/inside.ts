/**
 * The inside of the old house on the stage: the three rooms, the light, the weather, the hero and the dog, and every
 * thing that can be used. It only knows how things look and move; night.ts knows the rules and nightplay.ts the story.
 */
import * as THREE from 'three';
import { look as quality } from '../island/kit';
import type { Look } from '../island/people';
import { Place } from '../stage/place';
import { beam, lightPatch } from '../stage/light';
import { wind } from '../island/gear';
import { zone } from '../stage/zone';
import { ease, freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';
import { buildRooms, tableModel, woodboxModel } from './rooms';
import { buildOutside } from './outside';
import { SEEN } from './plan';
import { Carpet, GRIP, blanketModel, bowlModel, chalkCross, fillPot, jugModel, fuelModel, hatchModel, holdModel, kettleModel, mattressModel, planksModel, potModel, pictureModel, rollModel, tieModel, windowLeaf, type PotModel } from './props';
import { BAG_AT, COLD_AT } from './doings';
import { backpack } from '../island/gear';
import { THINGS, thing, type Block, type Hold, type Light } from './gale';
import { Lamp } from './lamp';
import { Drips, Flames, Puffs, rainAround } from './weather';
import { BOX_AWAY, CARPET, CHALK, DOORSTEP, FURNITURE, HATCH, HOUSE, PANE, TABLE_AT_DOOR, TABLE_AT_PANE, solids } from './plan';
import { DRIPS, POTS, byMorning, drip, pot, type DripId, type Placed, type PotId } from './leaks';
import type { Fuel } from './night';

export type Hour = 'night' | 'morning';
const HALF = { w: HOUSE.w / 2, d: HOUSE.d / 2 }, V = THREE.Vector3;
export const STOVE_DOOR = { x: FURNITURE.stove.x + FURNITURE.stove.w / 2, z: FURNITURE.stove.z };
const PLATE = new V(FURNITURE.stove.x + 0.06, 0.87, FURNITURE.stove.z - 0.12);
export const NAIL = { x: 2.7, y: 2.4, z: -2.1 };

const TALL = [FURNITURE.shelf, FURNITURE.wardrobe, FURNITURE.bookcase];

export class Inside extends Place {
  readonly pots = {} as Record<PotId, PotModel>;
  readonly kettle = kettleModel(); readonly mattress = mattressModel(); private roll = rollModel(); readonly carpet = new Carpet(); readonly hatch = hatchModel();
  /** What may hold the window, the rope when it does, and the supper on the table. */
  readonly things = {} as Record<Light, THREE.Group>; private readonly table = tableModel(); private readonly planks = planksModel(); private readonly box = woodboxModel(); private readonly door: THREE.Mesh; private readonly chalk = new THREE.Group(); private readonly tie = tieModel(); private readonly supper = new THREE.Group();
  readonly drips = new Drips(); readonly flames = new Flames(0.62, 0.5); readonly steam = new Puffs(40, '#E6ECEE', 0.5); readonly smoke = new Puffs(50, '#6F6A66', 0.9);
  /** Somebody has taken the picture off its nail: a pale square is left, and it lies on the desk in the next room. */
  lastFrame() {
    const p = SEEN.picture, pale = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ color: '#E9DDBF', roughness: 1 })); pale.geometry.userData.own = true; pale.position.set(p.x, p.y, p.z + 0.004); const nail = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: '#4A4744' })); nail.geometry.userData.own = true; nail.position.set(p.x, p.y + 0.2, p.z + 0.012); this.scene.add(pale, nail);
    this.picture.position.set(FURNITURE.desk.x - 0.2, 0.79, FURNITURE.desk.z); this.picture.rotation.set(-Math.PI / 2, 0, 0.3); this.picture.visible = true;
  }
  /** The picture of the family on the kitchen wall. */
  readonly picture = pictureModel();
  /** The bag that was packed for this trip, by the door. */ readonly bag = backpack(); readonly jug = jugModel(); private flat = blanketModel('#A35A44', '#D9B777', false); private over_ = blanketModel('#A35A44', '#D9B777', true);
  /** Where the mattress lies now, and how high. */ private lies = { x: 0, z: 0, turned: false, high: 0 };
  /** Told when the window makes a sound. */
  onWindow: () => void = () => {};
  /** What the pots and the bed do to the floor plan. */
  private solid: Rect[] = solids(); private boxOff = false; private tableAt: 'home' | 'pane' | 'door' = 'home'; private doorAt = 0; private wedged: Block | null = null; /** The lock is broken, and the wind plays with the door. */ private doorLoose = false;
  private hemi = new THREE.HemisphereLight('#8FA6C8', '#3E3226', 1); private sky = new THREE.DirectionalLight('#9FB8DE', 1);
  private fireLight = new THREE.PointLight('#FF9A4A', 0, 7, 1.6); private lamp: Lamp; private patch = lightPatch('#FF8A3A', 2.6, 2.2, 0);
  private out = buildOutside(); private rain = rainAround(HALF); private leaves: THREE.Group[] = []; private inStove: THREE.Object3D[] = []; private morningOnly = new THREE.Group(); private puddles = new THREE.Group();
  private hands: THREE.Object3D | null = null;
  private flash = 0; private gust = 0; private windowAt = 0; private loose = 1; private pushed: number | null = null; private lid = 0; private lidTo = 0; private wasOpen = false; private rollTo: number | null = null; private rolled = 0; private shaking = 0; private water: Partial<Record<PotId, number>> = {};

  /** The tiles over the three leaks. */ private whole = zone('homestead', (p) => DRIPS.some((d) => d.id === p));
  /** Somebody has mended the roof: no sky through the holes. */
  mended(on: boolean) { this.whole.visible = on; }
  constructor(look: Look, readonly small: boolean = false) {
    super(look, { half: HALF, yaw: 0.42, pitch: 0.8, dist: 7.4, y: 0.55, x: [-3.3, 3.4], z: [-2.7, 2.6], eyes: true });
    const s = this.scene; wind.gust.value = 0.04;           // still air inside
    { const walls = zone('homestead', (p) => p === 'high' || p === 'out' || p === 'tiles'); this.whole.visible = false; walls.add(this.whole); this.cover(walls); }
    s.add(buildRooms(), this.out.group, this.rain, this.drips.group, this.steam.points, this.smoke.points, this.morningOnly, this.puddles);
    s.add(this.hemi, this.sky, this.fireLight, this.patch); this.lamp = new Lamp(s, this.hero);
    this.sky.position.set(4.5, 9, 6.5); this.sky.castShadow = !quality.light; this.sky.shadow.mapSize.set(2048, 2048); Object.assign(this.sky.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); this.sky.shadow.normalBias = 0.03; this.sky.shadow.radius = 3; this.sky.shadow.autoUpdate = false; this.sky.shadow.needsUpdate = true;
    this.fireLight.position.set(STOVE_DOOR.x + 0.35, 0.62, STOVE_DOOR.z); this.patch.position.set(STOVE_DOOR.x + 1.0, 0.02, STOVE_DOOR.z);
    this.flames.mesh.position.set(STOVE_DOOR.x - 0.06, 0.22, STOVE_DOOR.z); this.flames.mesh.rotation.y = Math.PI / 2 - 0.35; s.add(this.flames.mesh);
    for (const p of POTS) { const m = potModel(p.id); this.pots[p.id] = m; s.add(m.obj); }
    s.add(this.kettle, this.mattress, this.carpet.mesh, this.hatch.obj, this.tie, this.supper, this.table, this.planks, this.box, this.picture, this.chalk, this.bag, this.jug); this.mattress.add(this.flat, this.over_); this.sleeping(false);
    this.bag.position.set(BAG_AT.x, 0.12, BAG_AT.z); this.bag.rotation.set(-0.12, Math.PI, 0); this.bag.visible = this.jug.visible = false; this.hatch.obj.position.set(HATCH.x, 0, HATCH.z); this.kettle.position.copy(PLATE);
    for (const q of THINGS) { const m = holdModel(q.id); this.things[q.id] = m; s.add(m); this.thingHome(q.id); }
    this.tie.position.set(PANE.x, 0.57 + 1.36 * GRIP, PANE.z + 0.11); this.tie.visible = false;
    const t = FURNITURE.table; for (const [x, y, z] of [[t.x, 0.76, t.z + 0.22], [t.x - 1.15, 0, t.z + 0.6]] as const) { const b = bowlModel(); b.position.set(x, y, z); this.supper.add(b); } this.supper.visible = false;
    const w = 0.74, h = 1.36; for (const k of [0, 1]) { const l = windowLeaf(w, h); l.position.set(-1.9 + (k ? 1.48 : 0.02), 0.57, -HOUSE.d / 2 + 0.08); if (k) l.scale.x = -1; this.leaves.push(l); s.add(l); }
    const own = <T extends THREE.BufferGeometry>(g: T) => { g.userData.own = true; return g; };
    this.door = new THREE.Mesh(own(new THREE.BoxGeometry(1.0, 0.42, 0.05).translate(0.5, 0.21, 0)), new THREE.MeshStandardMaterial({ color: '#6E5136', roughness: 0.9 })); this.door.position.set(DOORSTEP.x - 0.52, 0, HOUSE.d / 2 - 0.04); s.add(this.door);
    const marks = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ map: chalkCross(), transparent: true, depthWrite: false, roughness: 1 }), CHALK.length); CHALK.forEach(([x, z], i) => marks.setMatrixAt(i, new THREE.Matrix4().compose(new V(x, 0.013, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(i * 12.9) * 0.5, 0)), new V().setScalar(0.85 + ((i * 5) % 4) * 0.1)))); marks.receiveShadow = true; marks.frustumCulled = false; this.chalk.add(marks);
    this.planks.position.set(PANE.x, 0.57, PANE.z + 0.13); this.planks.visible = false; this.box.position.set(FURNITURE.woodbox.x, 0, FURNITURE.woodbox.z); this.table.position.set(t.x, 0, t.z);
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#6A6C70', roughness: 0.4 })); nail.geometry.userData.own = true; nail.position.set(NAIL.x, NAIL.y, NAIL.z); nail.rotation.x = 0.35; s.add(nail);
    // the morning: sun through the windows, and thin light through the holes of the roof
    for (const [x, z, to] of [[-1.2, -3.9, 0.9], [2.85, -3.9, 0.5]] as const) this.morningOnly.add(beam(new V(x, 1.6, z), new V(x + to, 0, z + 2.6), 0.62, 0.8, '#FFE2AC', 0.17));
    for (const d of DRIPS) { this.morningOnly.add(beam(new V(d.x + 0.5, 3.4, d.z - 0.5), new V(d.x, 0, d.z), 0.05, 0.13, '#FFF0CC', 0.42)); const p = lightPatch('#FFE9BE', 0.75, 0.75, 0.75); p.position.set(d.x, 0.03, d.z); this.morningOnly.add(p); }
    for (const p of POTS) this.potHome(p.id); this.bedAt(null); this.hero.put(DOORSTEP.x, DOORSTEP.z, DOORSTEP.heading); this.dog.put(DOORSTEP.x + 0.65, DOORSTEP.z - 0.1, DOORSTEP.heading);
    this.setHour('night'); this.cut();
  }

  /* ------------------------------------------------------------------ light and weather */
  setHour(h: Hour) {
    const day = h === 'morning'; if (day) this.doorLoose = false; const bg = day ? '#AFC4CC' : '#0D141C';
    this.scene.background = new THREE.Color(bg); this.scene.fog = new THREE.Fog(bg, day ? 22 : 14, day ? 60 : 34);
    this.hemi.color.set(day ? '#E4ECF2' : '#8FA6D0'); this.hemi.groundColor.set(day ? '#A88E68' : '#6B5540'); this.hemi.intensity = day ? 2.5 : 3.7;
    this.sky.color.set(day ? '#FFE3B4' : '#8FAAD6'); this.sky.intensity = day ? 3.9 : 1.45; this.sky.position.set(day ? 6.5 : 4.5, day ? 7 : 9, day ? 5 : 6.5); this.sky.shadow.needsUpdate = true;
    this.rain.visible = !day; this.drips.on = !day; this.morningOnly.visible = day; this.out.show(0, day);
    this.lamp.on = !day; if (day) this.flames.power = 0;
  }
  /** Rain, and the drops through the roof. */
  storm(on: boolean) { this.rain.visible = this.drips.on = on; this.drips.group.visible = on; }
  /** The bag lies here tonight, with the rope on top. */
  packHere() { this.bag.visible = true; this.thingHome('rope'); }
  /** A rainy day: grey light, no beams of sun, and the holes in the roof drip again while they are open. */
  weather(wet: boolean, holes = true) { if (!wet) return; this.rain.visible = true; this.drips.on = holes; this.morningOnly.visible = false; this.scene.background = new THREE.Color('#8D9CA4'); (this.scene.fog as THREE.Fog).color.set('#8D9CA4'); this.sky.color.set('#CDD8E0'); this.sky.intensity = 1.7; }
  /** The front door with its broken lock: the wind plays with it until something stands in its way. */
  looseDoor() { this.doorLoose = true; }
  wedge(id: Block | null) {
    const was = this.wedged; this.wedged = id; if (was === 'table') this.tableTo('home'); else if (was && was !== id) this.thingHome(was); if (!id) return; if (id === 'table') { this.tableTo('door'); return; }
    const o = this.things[id]; this.scene.attach(o); if (this.hands === o) this.carry(null); if (id === 'stool') { o.position.set(DOORSTEP.x + 0.12, 0, HOUSE.d / 2 - 0.3); o.rotation.set(-0.12, 0, 0); } else { o.position.set(DOORSTEP.x + 0.1, 0, HOUSE.d / 2 - 0.17); o.rotation.set(0, 0.16, 0); }
  }
  /** What holds the window tonight (null = nothing). */
  holdBy(id: Hold | null, now = false) {
    this.tie.visible = id === 'rope'; this.planks.visible = id === 'nails'; if (id === 'table') this.tableTo('pane'); else if (this.tableAt === 'pane') this.tableTo('home');
    if (!id) { this.pushed = null; this.thingHome('rope'); this.thingHome('broom'); return; }
    this.pushed = 0.05; if (now) this.windowAt = 0.05; if (id === 'rope') { if (this.hands === this.things.rope) this.carry(null); this.things.rope.visible = false; }
    if (id === 'broom') { const m = this.things.broom; this.scene.attach(m); if (this.hands === m) this.carry(null); m.rotation.set(0, 0, Math.PI / 2); m.position.set(PANE.x + 0.65, 0.57 + 1.36 * 0.46, PANE.z + 0.17); }
  }
  private replan() { this.solid = solids({ ...(this.tableAt !== 'home' && { table: this.tableRect }), ...(this.boxOff && { woodbox: BOX_AWAY }) }); }
  private get tableRect() { return this.tableAt === 'pane' ? TABLE_AT_PANE : this.tableAt === 'door' ? TABLE_AT_DOOR : FURNITURE.table; }
  private tableTo(to: 'home' | 'pane' | 'door') { this.tableAt = to; const q = this.tableRect; this.table.position.set(q.x, 0, q.z); const p = this.pots.saucepan.obj.position, home = pot('saucepan'); if (Math.hypot(p.x - home.x, p.z - home.z) < 0.05) p.y = to === 'home' ? 0.76 : 0; this.replan(); }
  /** The heavy box beside the stove rolls away, and what it stood on can be reached. */
  async rollBox(on: boolean, now = false) { const a = this.box.position.z, b = on ? BOX_AWAY.z : FURNITURE.woodbox.z; this.boxOff = on; this.replan(); if (now) this.box.position.z = b; else await this.over(1.9, (k) => { this.box.position.z = a + (b - a) * k * k * (3 - 2 * k); }); }
  /** The kitchen window: loose in the wind, or shut for good. */
  closeWindow(on: boolean, now = false) { this.loose = on ? 0 : 1; if (now) this.windowAt = 0.12 * this.loose; }
  /** Hands (or a thing) keep the window this far open (0 = shut); null = the wind has it again. */
  hold(at: number | null) { this.pushed = at; }
  get windowOpen() { return this.windowAt; }
  /** A flash far away: the tower shows for a moment. */
  lightning() { this.flash = 1; }
  /** The wind pushes the kitchen window (0..1). */
  blow(k: number) { this.gust = k; }

  /* ------------------------------------------------------------------ pots, water, bed, stove */
  /** The stool, the broom, the rope or the wood goes back to where it was found. */
  thingHome(id: Light) {
    const o = this.things[id], q = thing(id); this.scene.attach(o); if (this.hands === o) this.carry(null); o.visible = id !== 'rope' || this.bag.visible;
    if (id === 'rope') { o.position.set(BAG_AT.x + 0.3, 0.05, BAG_AT.z - 0.12); o.rotation.set(Math.PI / 2, 0, 0); return; } if (id === 'wood') { o.position.set(q.x - 0.2, 0.5, q.z); o.rotation.set(0, 1.3, 0); return; }
    o.position.set(q.x, 0, q.z); o.rotation.set(id === 'broom' ? -0.13 : 0, 0.5, 0);
  }
  /** Supper on the table, or on the bench when the table is needed somewhere else. */
  serve(on: boolean) { this.supper.visible = on; const b = this.supper.children[0], t = FURNITURE.table, e = FURNITURE.bench; if (this.tableAt === 'home') b.position.set(t.x, 0.76, t.z + 0.22); else b.position.set(e.x + 0.42, 0.45, e.z); }
  /** The jug: in the hands, or on the floor in the cold. */
  jugTo(where: 'hands' | 'cold') { this.jug.visible = true; if (where === 'hands') { this.carry(this.jug, [0, -0.08, 0.06]); return; } this.scene.attach(this.jug); if (this.hands === this.jug) this.carry(null); this.jug.position.set(COLD_AT.x, 0, COLD_AT.z); this.jug.rotation.set(0, 0.5, 0); }
  private potHome(id: PotId) { const p = pot(id), y = id === 'saucepan' && this.tableAt === 'home' ? 0.76 : 0; this.pots[id].obj.position.set(p.x, y, p.z); this.pots[id].obj.rotation.y = 0.6; }
  /** Put a pot under a drip, or back where it was found. */
  setPot(id: PotId, d: DripId | null) {
    const o = this.pots[id].obj; this.scene.attach(o); o.rotation.set(0, 0.4, 0); if (this.hands === o) this.carry(null);
    if (d) { const q = drip(d); o.position.set(q.x, 0.005, q.z); } else this.potHome(id);
    this.floors();
  }
  private floors() { for (const d of DRIPS) { this.drips.floor[d.id] = 0.02; for (const p of POTS) { const o = this.pots[p.id].obj.position; if (Math.hypot(o.x - d.x, o.z - d.z) < 0.1 && o.y < 0.1) this.drips.floor[d.id] = 0.03 + 0.12 * (this.water[p.id] ?? 0); } } }
  potUnder(d: DripId): PotId | null { const q = drip(d); return POTS.find((p) => { const o = this.pots[p.id].obj.position; return o.y < 0.1 && Math.hypot(o.x - q.x, o.z - q.z) < 0.1; })?.id ?? null; }
  setWater(id: PotId, k: number) { this.water[id] = k; fillPot(this.pots[id], id, k); this.floors(); }
  /** What the morning finds: full pots, and wet boards where a pot was too small. */
  morningWater(placed: Placed) {
    this.puddles.clear();
    for (const d of DRIPS) if (!Object.values(placed).includes(d.id)) this.puddle(d.id, 1.5);
    for (const [p, d] of Object.entries(placed) as [PotId, DripId][]) { const w = byMorning(pot(p), drip(d)); this.setWater(p, w.water / pot(p).litres); if (w.over > 0) this.puddle(d, 0.5 + Math.sqrt(w.over) * 0.55); }
  }
  private puddle(d: DripId, size: number) {
    const q = drip(d), n = 26, sh = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = size * 0.5 * (1 + Math.sin(a * 3 + q.x) * 0.13 + Math.sin(a * 5) * 0.08); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    const g = new THREE.ShapeGeometry(sh); g.userData.own = true; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4E5F66', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(q.x, 0.014, q.z); this.puddles.add(m);
  }
  bedAt(at: { x: number; z: number; turned: boolean } | null) {
    if (this.hands === this.roll) this.carry(null); this.roll.visible = false; this.replan(); const m = this.mattress; m.visible = true;
    this.sleeping(false); const b = FURNITURE.bedA; this.lies = at ? { ...at, high: 0.005 } : { x: b.x, z: b.z, turned: false, high: 0.3 };
    if (!at) { m.position.set(b.x, 0.3, b.z); m.rotation.set(0, 0, 0); return; }
    m.position.set(at.x, 0.005, at.z); m.rotation.set(0, at.turned ? Math.PI / 2 : 0, 0);
  }
  /** Down on the mattress, on the back, with a blanket over the legs. */
  lieDown(now = false) { const b = this.lies, turn = b.turned ? -Math.PI / 2 : Math.PI; this.hero.lie({ x: b.x, z: b.z, turn, high: b.high + 0.04 }, now); if (now) this.sleeping(true); else void this.over(0.95, () => {}).then(() => this.sleeping(true)); }
  getUp() { this.sleeping(false); this.hero.lie(null, true); this.hero.put(...this.nearFree(this.lies.x + 0.8, this.lies.z + 0.2), Math.PI / 2); this.hero.hold(null); }
  private sleeping(on: boolean) { this.flat.visible = !on; this.over_.visible = on; }
  /** Rolled up, the mattress goes in both arms. */
  rollUp() { this.mattress.visible = false; this.roll.visible = true; this.replan(); this.carry(this.roll, [0, 0.1, 0.15]); }
  setStove(f: Fuel[]) { for (const o of this.inStove) this.scene.remove(o); this.inStove = f.map((x, i) => { const m = fuelModel(x); m.position.set(STOVE_DOOR.x - 0.2 + (x === 'grass' ? 0.06 : 0), 0.21 + i * 0.015, STOVE_DOOR.z); this.scene.add(m); return m; }); }
  /** Take something in both hands, or put it away. */
  carry(o: THREE.Object3D | null, off: [number, number, number] = [0, -0.17, 0.1]) { this.hands = o; this.hero.bear(o, off); this.hero.hold(o && 'carry'); }
  kettleTo(where: 'stove' | 'hands') { if (where === 'hands') this.carry(this.kettle); else { this.scene.attach(this.kettle); this.kettle.position.copy(PLATE); this.kettle.rotation.set(0, 0, 0); if (this.hands === this.kettle) this.carry(null); } }
  get kettleSpout() { return PLATE.clone().add(new V(0.2, 0.25, 0)); }

  /* ------------------------------------------------------------------ carpet and hatch */
  /** How far the carpet is rolled away (0 = flat, 1 = all of it). */
  rollCarpet(k: number, now = false) { if (now) { this.rollTo = null; this.rolled = k; this.carpet.roll(k); } else this.rollTo = k; }
  shakeHatch() { this.shaking = 0.7; }
  openHatch(on: boolean) { this.lidTo = on ? 1 : 0; }

  /* ------------------------------------------------------------------ walking */
  protected solidRects() { return this.solid; }
  protected loaded() { return !!this.hands; }
  protected speed(push: number) { return this.hands === this.roll ? 0.9 : super.speed(push); }
  /** Inside the rooms, not in a wall between them, and not in a wardrobe. */
  protected clear(p: THREE.Vector3) {
    if (Math.abs(p.x) > HALF.w - 0.2 || Math.abs(p.z) > HALF.d - 0.2 || p.y > 2.5 || p.y < 0.25) return false; const thin = (d: number) => Math.abs(d) < 0.2, door = p.y < 2 && ((p.z > -1.4 && p.z < -0.6) || (p.z > 0.8 && p.z < 1.6));
    if ((thin(p.x - 0.3) && !door) || (thin(p.z - 0.25) && p.x > 0.3)) return false; return p.y > 2.05 || !TALL.some((r) => Math.abs(p.x - r.x) < r.w / 2 + 0.12 && Math.abs(p.z - r.z) < r.d / 2 + 0.12);
  }
  solidNow(): Rect[] { return [...this.solid, CARPET]; }

  protected live(dt: number, t: number) {
    // weather and light
    this.drips.update(dt); this.rain.material.uniforms.uT.value = t; this.out.drift(t); this.steam.update(dt); this.smoke.update(dt); this.flames.update(t);
    this.windowAt = ease(this.windowAt, this.pushed !== null ? this.pushed + this.gust * 0.035 * Math.sin(t * 23) * (this.tie.visible ? 1 : 0.4) : this.loose * (0.12 + this.gust * (0.75 + 0.5 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 5.3))), this.pushed !== null ? 7 : this.loose ? 2.2 : 14, dt); this.tie.position.z = PANE.z + 0.11 + this.windowAt * 0.5; this.leaves[0].rotation.y = -this.windowAt * 0.9; this.leaves[1].rotation.y = this.windowAt * 1.25;
    const open = this.windowAt > 0.55; if (open !== this.wasOpen) { this.wasOpen = open; this.onWindow(); }
    this.doorAt = ease(this.doorAt, this.wedged || !this.doorLoose ? 0 : 0.35 + this.gust * (0.4 + 0.3 * Math.sin(t * 2.3)), 5, dt); this.door.rotation.y = this.doorAt;
    const flick = 0.86 + 0.1 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3 + 1) + 0.05 * Math.sin(t * 29), fp = this.flames.power; this.fireLight.intensity = ease(this.fireLight.intensity, fp * 8.5 * flick, 14, dt); (this.patch.material as THREE.MeshBasicMaterial).opacity = this.fireLight.intensity * 0.034;
    this.lamp.follow(t);
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 1.4); const k = this.flash * (0.6 + 0.4 * Math.sin(this.flash * 40)); (this.scene.background as THREE.Color).set('#0D141C').lerp(new THREE.Color('#A9BCD0'), k); this.out.show(k, false); this.sky.intensity = 0.95 + k * 3; }
    if (this.rollTo !== null) { this.rolled += Math.sign(this.rollTo - this.rolled) * dt / 1.3; if (Math.abs(this.rolled - this.rollTo) <= dt / 1.3) { this.rolled = this.rollTo; this.rollTo = null; } const k = this.rolled; this.carpet.roll(k * k * (3 - 2 * k)); }
    this.chalk.visible = this.rolled > 0.02;
    if (this.shaking > 0) { this.shaking -= dt; this.hatch.lid.position.y = this.shaking > 0 ? Math.abs(Math.sin(t * 38)) * 0.018 : 0; }
    if (this.lid !== this.lidTo) { this.lid = Math.min(1, Math.max(0, this.lid + Math.sign(this.lidTo - this.lid) * dt / 1.1)); const k = this.lid; this.hatch.lid.rotation.z = k * k * (3 - 2 * k) * 1.72; }
  }
  dispose() { freeScene(this.scene); this.sky.shadow.map?.dispose(); }
}
