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
import { broomModel, buildRooms, doorModel, tableModel, woodboxModel } from './rooms';
import { buildOutside } from './outside';
import { SEEN } from './plan';
import { Carpet, GRIP, blanketModel, chalkCross, fillPot, fuelModel, hatchModel, holdModel, kettleModel, mattressModel, potModel, pictureModel, rollModel, tieModel, windowLeaf, type PotModel } from './props';
import { familyPhoto } from './family';
import { Held } from '../stage/held';
import { backpack } from '../island/gear';
import { Lamp } from './lamp';
import { Drips, Flames, Puffs, rainAround } from './weather';
import { BOX_AWAY, BROOM, CARPET, CHALK, DOORSTEP, FURNITURE, HATCH, HOOKS, HOUSE, PANE, solids } from './plan';
import { DRIPS, POTS, byMorning, drip, pot, type DripId, type Placed, type PotId } from './leaks';

export type Hour = 'night' | 'morning';
const HALF = { w: HOUSE.w / 2, d: HOUSE.d / 2 }, V = THREE.Vector3;
export const STOVE_DOOR = { x: FURNITURE.stove.x + FURNITURE.stove.w / 2, z: FURNITURE.stove.z };
/** Where the bag lies in the house. */
const BAG_AT = { x: -1.7, z: 3.12 };
const PLATE = new V(FURNITURE.stove.x + 0.06, 0.87, FURNITURE.stove.z - 0.12);
export const NAIL = { x: 2.7, y: 2.4, z: -2.1 };

const TALL = [FURNITURE.shelf, FURNITURE.wardrobe, FURNITURE.bookcase];

/** In the kitchen the camera that follows stands in the east, so that the front door is in the picture; close to the door it goes round and looks at it. It never goes through the front wall. */
const behind = (x: number, z: number, dist: number) => { const k = Math.min(1, Math.max(0, (3.1 - Math.hypot(x - DOORSTEP.x, z - 3.7)) / 1.7)), side = Math.max(1.15, Math.acos(Math.min(1, (3.5 - Math.min(2.6, z - 0.35)) / dist))); const kitchen = side + (2.2 - side) * k * k * (3 - 2 * k), e = Math.min(1, Math.max(0, x / 0.8)); return kitchen + (0.42 - kitchen) * e * e * (3 - 2 * e); };

export class Inside extends Place {
  readonly pots = {} as Record<PotId, PotModel>;
  readonly kettle = kettleModel(); readonly mattress = mattressModel(); private roll = rollModel(); readonly carpet = new Carpet(); readonly hatch = hatchModel();
  /** Adam's rope: as a coil on the bag, and around the two knobs of the window. */
  readonly rope = holdModel('rope'); private readonly table = tableModel(); private readonly box = woodboxModel(); /** The broom: beside the door, in the hooks, or on its way there (`level` = its middle, so that both hands can lift it). */ private readonly broom = broomModel(); private readonly level = new THREE.Group(); /** What the hero has in their hands on the way in. */ readonly gear: Held; /** Told after everybody has moved. */ after: (t: number) => void = () => {};
  /** Fire or no fire, storm or none: how dark the rooms are at night (0 = as light as they can be, 1 = only the lantern). */ gloom = 0; private dark = 0; private lit = [3.7, 1.45];
  /** The wall with the front door as one sees it from inside, and the same wall cut low, for a camera that stands outside. */ private readonly front = zone('homestead', (p) => p === 'front'); private readonly low = zone('homestead', (p) => p === 'low'); private readonly doors: THREE.Object3D[]; private readonly chalk = new THREE.Group(); private readonly tie = tieModel();
  readonly drips = new Drips(); readonly flames = new Flames(0.62, 0.5); readonly steam = new Puffs(40, '#E6ECEE', 0.5); readonly smoke = new Puffs(50, '#6F6A66', 0.9);
  /** Somebody has taken the picture off its nail: a pale square is left, and it lies on the desk in the next room. */
  lastFrame() {
    const p = SEEN.picture, pale = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({ color: '#E9DDBF', roughness: 1 })); pale.geometry.userData.own = true; pale.position.set(p.x, p.y, p.z + 0.004); const nail = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshStandardMaterial({ color: '#4A4744' })); nail.geometry.userData.own = true; nail.position.set(p.x, p.y + 0.2, p.z + 0.012); this.scene.add(pale, nail);
    this.picture.position.set(FURNITURE.desk.x - 0.2, 0.79, FURNITURE.desk.z); this.picture.rotation.set(-Math.PI / 2, 0, 0.3); this.picture.visible = true;
  }
  /** The picture of the family on the kitchen wall. */
  readonly picture: THREE.Group;
  /** The bag that was packed for this trip, by the door. */ readonly bag = backpack(); private flat = blanketModel('#A35A44', '#D9B777', false); private over_ = blanketModel('#A35A44', '#D9B777', true); /** For one who sleeps on the side, the knees drawn up, with a dog beside them. */ private two = blanketModel('#A35A44', '#D9B777', true, true);
  /** Where the mattress lies now, and how high. */ private lies = { x: 0, z: 0, turned: false, high: 0 };
  /** Told when the window makes a sound. */
  onWindow: () => void = () => {};
  /** What the pots and the bed do to the floor plan. */
  private solid: Rect[] = solids(); private boxOff = false; private doorAt = 0; /** The lock is broken, and the wind plays with the door. */ private doorLoose = false;
  private hemi = new THREE.HemisphereLight('#8FA6C8', '#3E3226', 1); private sky = new THREE.DirectionalLight('#9FB8DE', 1);
  private fireLight = new THREE.PointLight('#FF9A4A', 0, 7, 1.6); readonly lamp: Lamp; private patch = lightPatch('#FF8A3A', 2.6, 2.2, 0);
  private out = buildOutside(); private rain = rainAround(HALF); private leaves: THREE.Group[] = []; private inStove: THREE.Object3D[] = []; private morningOnly = new THREE.Group(); private puddles = new THREE.Group();
  private hands: THREE.Object3D | null = null;
  private flash = 0; private gust = 0; private windowAt = 0; private loose = 1; private pushed: number | null = null; private lid = 0; private lidTo = 0; private wasOpen = false; private rollTo: number | null = null; private rolled = 0; private shaking = 0; private water: Partial<Record<PotId, number>> = {};

  /** The tiles over the three leaks. */ private whole = zone('homestead', (p) => DRIPS.some((d) => d.id === p));
  /** Somebody has mended the roof: no sky through the holes. */
  mended(on: boolean) { this.whole.visible = on; }
  constructor(look: Look, readonly small: boolean = false) {
    super(look, { half: HALF, yaw: 0.42, from: behind, pitch: 0.8, dist: 7.4, y: 0.55, x: [-3.3, 3.4], z: [-2.7, 2.6], eyes: true });
    const s = this.scene; wind.gust.value = 0.04;           // still air inside
    { const walls = zone('homestead', (p) => p === 'high' || p === 'out' || p === 'tiles'); this.whole.visible = false; walls.add(this.whole); this.cover(walls); }
    s.add(buildRooms(), this.out.group, this.rain, this.drips.group, this.steam.points, this.smoke.points, this.morningOnly, this.puddles);
    s.add(this.hemi, this.sky, this.fireLight, this.patch); this.lamp = new Lamp(s, this.hero); this.gear = new Held(this.hero, null); this.picture = pictureModel(familyPhoto(look));
    this.sky.position.set(4.5, 9, 6.5); this.sky.castShadow = !quality.light; this.sky.shadow.mapSize.set(2048, 2048); Object.assign(this.sky.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); this.sky.shadow.normalBias = 0.03; this.sky.shadow.radius = 3; this.sky.shadow.autoUpdate = false; this.sky.shadow.needsUpdate = true;
    this.fireLight.position.set(STOVE_DOOR.x + 0.35, 0.62, STOVE_DOOR.z); this.patch.position.set(STOVE_DOOR.x + 1.0, 0.02, STOVE_DOOR.z);
    this.flames.mesh.position.set(STOVE_DOOR.x - 0.06, 0.22, STOVE_DOOR.z); this.flames.mesh.rotation.y = Math.PI / 2 - 0.35; s.add(this.flames.mesh);
    for (const p of POTS) { const m = potModel(p.id); this.pots[p.id] = m; s.add(m.obj); }
    s.add(this.kettle, this.mattress, this.carpet.mesh, this.hatch.obj, this.tie, this.table, this.box, this.picture, this.chalk, this.bag, this.rope, this.broom, this.front, this.low); this.mattress.add(this.flat, this.over_, this.two); this.sleeping(false);
    this.bag.position.set(BAG_AT.x, 0.12, BAG_AT.z); this.bag.rotation.set(-0.12, Math.PI, 0); this.bag.visible = this.rope.visible = false; this.broomHome(); this.rope.position.set(BAG_AT.x + 0.3, 0.05, BAG_AT.z - 0.12); this.rope.rotation.set(Math.PI / 2, 0, 0); this.hatch.obj.position.set(HATCH.x, 0, HATCH.z); this.kettle.position.copy(PLATE);
    { const a = holdModel('stool'); a.position.set(-0.3, 0, 2.65); a.rotation.y = 0.5; s.add(a); }
    this.tie.position.set(PANE.x, 0.57 + 1.36 * GRIP, PANE.z + 0.11); this.tie.visible = false;
    const t = FURNITURE.table;
    const w = 0.74, h = 1.36; for (const k of [0, 1]) { const l = windowLeaf(w, h); l.position.set(-1.9 + (k ? 1.48 : 0.02), 0.57, -HOUSE.d / 2 + 0.08); if (k) l.scale.x = -1; this.leaves.push(l); s.add(l); }
    const own = <T extends THREE.BufferGeometry>(g: T) => { g.userData.own = true; return g; };
    const stub = new THREE.Mesh(own(new THREE.BoxGeometry(1.0, 0.42, 0.05).translate(0.5, 0.21, 0)), new THREE.MeshStandardMaterial({ color: '#6E5136', roughness: 0.9 })), leaf = doorModel(); this.doors = [leaf, stub]; leaf.position.set(-HOUSE.w / 2 + 1.42, 0, HOUSE.d / 2 + 0.02); stub.position.set(DOORSTEP.x - 0.52, 0, HOUSE.d / 2 - 0.04); this.front.add(leaf); this.low.add(stub); this.front.traverse((o) => { o.castShadow = false; });
    const marks = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ map: chalkCross(), transparent: true, depthWrite: false, roughness: 1 }), CHALK.length); CHALK.forEach(([x, z], i) => marks.setMatrixAt(i, new THREE.Matrix4().compose(new V(x, 0.013, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(i * 12.9) * 0.5, 0)), new V().setScalar(0.85 + ((i * 5) % 4) * 0.1)))); marks.receiveShadow = true; marks.frustumCulled = false; this.chalk.add(marks);
    this.box.position.set(FURNITURE.woodbox.x, 0, FURNITURE.woodbox.z); this.table.position.set(t.x, 0, t.z);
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
    this.hemi.color.set(day ? '#E4ECF2' : '#8FA6D0'); this.hemi.groundColor.set(day ? '#A88E68' : '#6B5540'); this.lit = day ? [2.5, 3.9] : [3.7, 1.45]; this.dark = day ? 0 : this.gloom; this.hemi.intensity = this.lit[0];
    this.sky.color.set(day ? '#FFE3B4' : '#8FAAD6'); this.sky.intensity = this.lit[1]; this.sky.position.set(day ? 6.5 : 4.5, day ? 7 : 9, day ? 5 : 6.5); this.sky.shadow.needsUpdate = true;
    this.rain.visible = !day; this.drips.on = !day; this.morningOnly.visible = day; this.out.show(0, day);
    this.lamp.on = !day; if (day) this.flames.power = 0;
  }
  /** The first night plays closer to the hero, and lower. */
  nearer() { Object.assign(this.frame, { dist: 6, pitch: 0.62 }); }
  /** Rain outside. */
  raining(on: boolean) { this.rain.visible = on; }
  /** The bag lies here tonight, with the rope on top. */
  packHere() { this.bag.visible = this.rope.visible = true; }
  /** A rainy day: grey light, no beams of sun, and the holes in the roof drip again while they are open. */
  weather(wet: boolean, holes = true) { if (!wet) return; this.rain.visible = true; this.drips.on = holes; this.morningOnly.visible = false; this.scene.background = new THREE.Color('#8D9CA4'); (this.scene.fog as THREE.Fog).color.set('#8D9CA4'); this.sky.color.set('#CDD8E0'); this.sky.intensity = this.lit[1] = 1.7; }
  /** The front door with its broken lock: the wind plays with it until something stands in its way. */
  looseDoor(on = true) { this.doorLoose = on; }
  private broomHome() { this.scene.add(this.broom); this.broom.visible = true; this.broom.position.set(BROOM.x, 0, BROOM.z); this.broom.rotation.set(0.15, 0, 0); }
  /** The broom lies in the two hooks: the wind can shake the door, and not open it. */
  barDoor() { this.doorLoose = false; this.barred = true; this.hero.bear(null); this.scene.add(this.broom); this.broom.visible = true; this.broom.position.set(HOOKS.x[1] + 0.39, HOOKS.y, HOOKS.z); this.broom.rotation.set(0, 0, Math.PI / 2); } private barred = false;
  /** With both hands: up from the floor, level, over the hooks and down into them. */
  async liftBar() {
    const h = this.hero, off = HOOKS.x[1] + 0.39 - HOOKS.stand[0]; h.put(...HOOKS.stand, 0); this.level.add(this.broom); this.broom.visible = true; h.bear(this.level, [0, 0, 0]); h.hold('bar'); let laid = false;
    await this.over(3.2, (k) => { if (laid) return; const u = Math.min(1, k * 4.2), e = u * u * (3 - 2 * u); this.broom.rotation.set(0, 0, (e * Math.PI) / 2); this.broom.position.set(off * e, -0.9 * (1 - e), 0); if (k > 0.62) { laid = true; this.barDoor(); } }); h.hold(null);
  }
  /** The lantern and the broom are in the hands, or the lantern hangs on the belt. */
  take(lantern: boolean, broom: boolean) { this.gear.take(lantern, broom); this.broom.visible = !broom; if (lantern) this.lamp.toHand(this.gear.lantern); else this.lamp.toBelt(); }
  /** The rope holds the window tonight. */
  tieWindow(on: boolean, now = false) { this.tie.visible = on; this.pushed = on ? 0.05 : null; if (on) { if (now) this.windowAt = 0.05; if (this.hands === this.rope) this.carry(null); this.rope.visible = false; } }
  private replan() { this.solid = solids(this.boxOff ? { woodbox: BOX_AWAY } : {}); }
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
  private potHome(id: PotId) { const p = pot(id), y = id === 'saucepan' ? 0.76 : 0; this.pots[id].obj.position.set(p.x, y, p.z); this.pots[id].obj.rotation.y = 0.6; }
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
  /** Down on the mattress, on the back, with a blanket over the legs. `aside` = so far to the right, so that somebody else has a place too. */
  lieDown(now = false, aside = 0) { const from = this.hero.at.clone(), b = this.lies, turn = b.turned ? -Math.PI / 2 : Math.PI; this.hero.lie({ x: b.x + Math.cos(turn) * aside, z: b.z - Math.sin(turn) * aside, turn, high: b.high + 0.04 }, now); if (aside) this.hero.hold('sleep'); if (now) this.sleeping(true, !!aside); else {
      const h = this.hero, to = h.at.clone(), hips = h.adult?.bone.pelvis, w = new V(); h.at.copy(from); const start = hips ? hips.getWorldPosition(w).y : 0;
      // The hips stay at the height of the mattress while the legs stretch: without this the hero stands up in the air first.
      void this.over(0.9, (k) => { const e = k * k * (3 - 2 * k), up = hips ? hips.getWorldPosition(w).y - h.at.y : 0; h.at.lerpVectors(from, to, e); if (hips) h.at.y += (start + (to.y + 0.14 - start) * e - up - h.at.y) * (1 - k ** 6); }); void this.over(0.95, () => {}).then(() => this.sleeping(true, !!aside)); } }
  /** Sitting on the mattress, the legs towards its foot; and the place for the lantern, where the right hand reaches it. */
  async sitDown(now = false) {
    const b = this.lies, turn = b.turned ? -Math.PI / 2 : Math.PI, h = this.hero, to = new V(b.x + Math.cos(turn) * 0.14, b.high + 0.12, b.z - Math.sin(turn) * 0.14); this.sleeping(false); h.lie(null, now); if (now) h.put(to.x, to.z, turn + Math.PI, to.y); h.heading = turn + Math.PI; h.hold('knees'); if (now) return;
    const from = h.at.clone(); await this.over(1.2, (k) => { h.at.lerpVectors(from, to, k * k * (3 - 2 * k)); });
  }
  get bedside(): [number, number] { const b = this.lies, turn = b.turned ? -Math.PI / 2 : Math.PI; return [b.x + Math.cos(turn) * 0.6 - Math.sin(turn) * 0.13, b.z - Math.sin(turn) * 0.6 - Math.cos(turn) * 0.13]; }
  /** The dog lies down on the mattress too, its back against the hero. */
  async dogToBed() {
    const b = this.lies, turn = b.turned ? -Math.PI / 2 : Math.PI, x = b.x - Math.cos(turn) * 0.27 + Math.sin(turn) * 0.08, z = b.z + Math.sin(turn) * 0.27 + Math.cos(turn) * 0.08, d = this.dog; await this.dogTo(b.x - Math.cos(turn) * 0.95, b.z + Math.sin(turn) * 0.95); const from = d.at.clone(), to = new V(x, b.high + 0.16, z); d.heading = Math.atan2(x - from.x, z - from.z);
    await this.over(0.8, (k) => { d.at.lerpVectors(from, to, k); d.at.y = to.y * Math.min(1, k * 2.2); }); d.heading = turn; await this.over(0.9, () => {}); d.beast?.rest(true); await this.over(0.8, () => {});
  }
  /** It is up and awake again. */
  dogUp() { this.dog.beast?.rest(false); this.dog.at.y = 0; }
  getUp() { this.sleeping(false); this.hero.lie(null, true); this.hero.put(...this.nearFree(this.lies.x + 0.8, this.lies.z + 0.2), Math.PI / 2); this.hero.hold(null); }
  private sleeping(on: boolean, two = false) { this.flat.visible = !on; this.over_.visible = on && !two; this.two.visible = on && two; }
  /** Rolled up, the mattress goes in both arms. */
  rollUp() { this.mattress.visible = false; this.roll.visible = true; this.replan(); this.carry(this.roll, [0, 0.1, 0.15]); }
  setStove(on: boolean) { for (const o of this.inStove) this.scene.remove(o); this.inStove = !on ? [] : (['grass', 'sticks', 'log'] as const).map((x, i) => { const m = fuelModel(x); m.position.set(STOVE_DOOR.x - 0.2 + (x === 'grass' ? 0.06 : 0), 0.21 + i * 0.015, STOVE_DOOR.z); this.scene.add(m); return m; }); }
  /** Take something in both hands, or put it away. */
  carry(o: THREE.Object3D | null, off: [number, number, number] = [0, -0.17, 0.1]) { this.hands = o; this.hero.bear(o, off); this.hero.hold(o && 'carry'); }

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
  /** From inside the whole front wall is there, with the night in the open door; who looks in from outside sees over it. */
  private walls() { const out = this.camera.position.z > HOUSE.d / 2 - 0.16; this.front.visible = !out; this.low.visible = out; }
  cut() { super.cut(); this.walls(); }
  update(dt: number, t: number) { super.update(dt, t); this.walls(); }
  solidNow(): Rect[] { return [...this.solid, CARPET]; }

  protected live(dt: number, t: number) {
    // weather and light
    this.drips.update(dt); this.rain.material.uniforms.uT.value = t; this.out.drift(t); this.steam.update(dt); this.smoke.update(dt); this.flames.update(t);
    this.windowAt = ease(this.windowAt, this.pushed !== null ? this.pushed + this.gust * 0.035 * Math.sin(t * 23) * (this.tie.visible ? 1 : 0.4) : this.loose * (0.12 + this.gust * (0.75 + 0.5 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 5.3))), this.pushed !== null ? 7 : this.loose ? 2.2 : 14, dt); this.tie.position.z = PANE.z + 0.11 + this.windowAt * 0.5; this.leaves[0].rotation.y = -this.windowAt * 0.9; this.leaves[1].rotation.y = this.windowAt * 1.25;
    const open = this.windowAt > 0.55; if (open !== this.wasOpen) { this.wasOpen = open; this.onWindow(); }
    this.doorAt = ease(this.doorAt, this.barred ? 0.03 + this.gust * 0.07 * Math.abs(Math.sin(t * 9) * Math.sin(t * 1.7)) : !this.doorLoose ? 0 : 1.15 + this.gust * 0.35 * Math.sin(t * 2.3), this.barred ? 14 : 5, dt); for (const d of this.doors) d.rotation.y = this.doorAt;
    const flick = 0.86 + 0.1 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3 + 1) + 0.05 * Math.sin(t * 29), fp = this.flames.power; this.fireLight.intensity = ease(this.fireLight.intensity, fp * 8.5 * flick, 14, dt); (this.patch.material as THREE.MeshBasicMaterial).opacity = this.fireLight.intensity * 0.034;
    this.gear.update(); this.lamp.follow(t); this.after(t);
    this.dark = ease(this.dark, this.gloom, 0.8, dt); this.hemi.intensity = this.lit[0] * (1 - 0.74 * this.dark); this.sky.intensity = this.lit[1] * (1 - 0.6 * this.dark);
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 1.4); const k = this.flash * (0.6 + 0.4 * Math.sin(this.flash * 40)); (this.scene.background as THREE.Color).set('#0D141C').lerp(new THREE.Color('#A9BCD0'), k); this.out.show(k, false); this.sky.intensity += k * 3; }
    if (this.rollTo !== null) { this.rolled += Math.sign(this.rollTo - this.rolled) * dt / 1.3; if (Math.abs(this.rolled - this.rollTo) <= dt / 1.3) { this.rolled = this.rollTo; this.rollTo = null; } const k = this.rolled; this.carpet.roll(k * k * (3 - 2 * k)); }
    this.chalk.visible = this.rolled > 0.02;
    if (this.shaking > 0) { this.shaking -= dt; this.hatch.lid.position.y = this.shaking > 0 ? Math.abs(Math.sin(t * 38)) * 0.018 : 0; }
    if (this.lid !== this.lidTo) { this.lid = Math.min(1, Math.max(0, this.lid + Math.sign(this.lidTo - this.lid) * dt / 1.1)); const k = this.lid; this.hatch.lid.rotation.z = k * k * (3 - 2 * k) * 1.72; }
  }
  dispose() { freeScene(this.scene); this.sky.shadow.map?.dispose(); }
}
