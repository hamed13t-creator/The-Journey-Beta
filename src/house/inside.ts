/**
 * The inside of the old house on the stage: the three rooms, the light, the weather, the hero and the dog, and every
 * thing that can be used. It only knows how things look and move; night.ts knows the rules and nightplay.ts the story.
 */
import * as THREE from 'three';
import { look as quality } from '../island/kit';
import { toWorld } from '../island/steer';
import type { Look } from '../island/people';
import { Actor } from '../stage/actor';
import { beam, glow, lightPatch } from '../stage/light';
import { wind } from '../island/gear';
import { ease, easeTurn, freeScene, type Set3D } from '../stage/stage';
import { buildRooms } from './rooms';
import { buildOutside } from './outside';
import { Carpet, bookModel, fillPot, fuelModel, hatchModel, kettleModel, lanternModel, mattressModel, potModel, windowLeaf, type BookId, type PotModel } from './props';
import { Drips, Flames, Puffs, rainAround } from './weather';
import { CARPET, DOORSTEP, FURNITURE, HATCH, HOUSE, solids, type Rect } from './plan';
import { nearFree, route, slide } from './walk';
import { DRIPS, POTS, byMorning, drip, pot, type DripId, type Placed, type PotId } from './leaks';
import type { Fuel } from './night';

export type Hour = 'night' | 'morning';
export interface Shot { x: number; y: number; z: number; dist: number; yaw: number; pitch: number }
const HALF = { w: HOUSE.w / 2, d: HOUSE.d / 2 }, V = THREE.Vector3, HOME_YAW = 0.42, HOME_PITCH = 0.8;
export const STOVE_DOOR = { x: FURNITURE.stove.x + FURNITURE.stove.w / 2, z: FURNITURE.stove.z };
const PLATE = new V(FURNITURE.stove.x + 0.06, 0.87, FURNITURE.stove.z - 0.12);
/** Where the books of the list wait for the morning. */
export const BOOKS: Record<BookId, { x: number; y: number; z: number; turn: number }> = {
  recipes: { x: -3.75, y: 1.16, z: -3.5, turn: 0.3 }, plants: { x: 1.5, y: 1.14, z: 0.72, turn: 0.5 }, engine: { x: 1.35, y: 0.74, z: 3.48, turn: -0.25 }, photos: { x: 2.72, y: 0.51, z: -3.55, turn: 0.15 },
};
export const NAIL = { x: 2.7, y: 2.4, z: -2.1 };

export class Inside implements Set3D {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 90);
  readonly hero: Actor; readonly dog = Actor.dog();
  readonly pots = {} as Record<PotId, PotModel>;
  readonly kettle = kettleModel(); readonly mattress = mattressModel(); readonly lantern = lanternModel(); readonly carpet = new Carpet(); readonly hatch = hatchModel();
  readonly drips = new Drips(); readonly flames = new Flames(0.62, 0.5); readonly steam = new Puffs(40, '#E6ECEE', 0.5); readonly smoke = new Puffs(50, '#6F6A66', 0.9);
  readonly books = {} as Record<BookId, THREE.Group>;
  /** Told when a foot, a drop or a window makes a sound. */
  onStep: () => void = () => {}; onWindow: () => void = () => {};
  /** What the pots and the bed do to the floor plan. */
  private solid: Rect[] = solids();
  private hemi = new THREE.HemisphereLight('#8FA6C8', '#3E3226', 1); private sky = new THREE.DirectionalLight('#9FB8DE', 1);
  private fireLight = new THREE.PointLight('#FF9A4A', 0, 7, 1.6); private lampLight = new THREE.PointLight('#FFC27A', 6, 7, 1.4); private patch = lightPatch('#FF8A3A', 2.6, 2.2, 0); private lampGlow = glow('#FFC27A', 0.55, 0.55);
  private out = buildOutside(); private rain = rainAround(HALF); private leaves: THREE.Group[] = []; private inStove: THREE.Object3D[] = []; private morningOnly = new THREE.Group(); private puddles = new THREE.Group();
  private cam: Shot = { x: DOORSTEP.x, y: 0.7, z: DOORSTEP.z, dist: 8.2, yaw: HOME_YAW, pitch: HOME_PITCH }; private want: Shot = { ...this.cam }; private shot: Shot | null = null; private narrow = 1; private softness = 2.6;
  private pad = { x: 0, y: 0 }; private hands: THREE.Object3D | null = null; private dragging = false;
  private flash = 0; private gust = 0; private windowAt = 0; private loose = 1; private wasOpen = false; private foot = 0; private rollTo: number | null = null; private rolled = 0; private shaking = 0; private hour: Hour = 'night'; private now = 0; private dogBusy = false; private nextDog = 0; private water: Partial<Record<PotId, number>> = {};
  private anim: { until: number; from: number; tick: (k: number) => void; done: () => void }[] = [];

  constructor(look: Look, readonly small: boolean = false) {
    const s = this.scene; this.hero = Actor.person(look); wind.gust.value = 0.04;           // still air inside
    s.add(buildRooms(), this.out.group, this.rain, this.drips.group, this.steam.points, this.smoke.points, this.hero.obj, this.dog.obj, this.morningOnly, this.puddles);
    s.add(this.hemi, this.sky, this.fireLight, this.lampLight, this.patch, this.lampGlow);
    this.sky.position.set(4.5, 9, 6.5); this.sky.castShadow = !quality.light; this.sky.shadow.mapSize.set(2048, 2048); Object.assign(this.sky.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 26 }); this.sky.shadow.normalBias = 0.03; this.sky.shadow.radius = 3; this.sky.shadow.autoUpdate = false; this.sky.shadow.needsUpdate = true;
    this.fireLight.position.set(STOVE_DOOR.x + 0.35, 0.62, STOVE_DOOR.z); this.patch.position.set(STOVE_DOOR.x + 1.0, 0.02, STOVE_DOOR.z);
    this.flames.mesh.position.set(STOVE_DOOR.x - 0.06, 0.22, STOVE_DOOR.z); this.flames.mesh.rotation.y = Math.PI / 2 - 0.35; s.add(this.flames.mesh);
    for (const p of POTS) { const m = potModel(p.id); this.pots[p.id] = m; s.add(m.obj); }
    s.add(this.kettle, this.mattress, this.carpet.mesh, this.hatch); this.hatch.position.set(HATCH.x, 0, HATCH.z); this.kettle.position.copy(PLATE);
    this.wear(this.lantern);
    const w = 0.74, h = 1.36; for (const k of [0, 1]) { const l = windowLeaf(w, h); l.position.set(-1.9 + (k ? 1.48 : 0.02), 0.57, -HOUSE.d / 2 + 0.08); if (k) l.scale.x = -1; this.leaves.push(l); s.add(l); }
    for (const id of Object.keys(BOOKS) as BookId[]) { const b = bookModel(id), at = BOOKS[id]; b.position.set(at.x, at.y, at.z); b.rotation.y = at.turn; this.books[id] = b; s.add(b); }
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#6A6C70', roughness: 0.4 })); nail.geometry.userData.own = true; nail.position.set(NAIL.x, NAIL.y, NAIL.z); nail.rotation.x = 0.35; s.add(nail);
    // the morning: sun through the windows, and thin light through the holes of the roof
    for (const [x, z, to] of [[-1.2, -3.9, 0.9], [2.85, -3.9, 0.5]] as const) this.morningOnly.add(beam(new V(x, 1.6, z), new V(x + to, 0, z + 2.6), 0.62, 0.8, '#FFE2AC', 0.17));
    for (const d of DRIPS) { this.morningOnly.add(beam(new V(d.x + 0.5, 3.4, d.z - 0.5), new V(d.x, 0, d.z), 0.05, 0.13, '#FFF0CC', 0.42)); const p = lightPatch('#FFE9BE', 0.75, 0.75, 0.75); p.position.set(d.x, 0.03, d.z); this.morningOnly.add(p); }
    for (const p of POTS) this.potHome(p.id); this.bedAt(null); this.hero.put(DOORSTEP.x, DOORSTEP.z, DOORSTEP.heading); this.dog.put(DOORSTEP.x + 0.65, DOORSTEP.z - 0.1, DOORSTEP.heading);
    this.setHour('night'); this.cut();
  }

  /** The lantern hangs on the belt, so that both hands are free. */
  private wear(o: THREE.Object3D) { const hip = this.hero.adult?.bone.pelvis; if (hip) { hip.add(o); o.scale.setScalar(1 / this.hero.scale); o.position.set(0.27, -0.28, 0.06); } else { this.hero.obj.add(o); o.position.set(0.22, 0.55, 0.08); } }

  /* ------------------------------------------------------------------ light and weather */
  setHour(h: Hour) {
    this.hour = h; const day = h === 'morning', bg = day ? '#AFC4CC' : '#0D141C';
    this.scene.background = new THREE.Color(bg); this.scene.fog = new THREE.Fog(bg, day ? 22 : 14, day ? 60 : 34);
    this.hemi.color.set(day ? '#E4ECF2' : '#8FA6D0'); this.hemi.groundColor.set(day ? '#A88E68' : '#6B5540'); this.hemi.intensity = day ? 2.5 : 3.7;
    this.sky.color.set(day ? '#FFE3B4' : '#8FAAD6'); this.sky.intensity = day ? 3.9 : 1.45; this.sky.position.set(day ? 6.5 : 4.5, day ? 7 : 9, day ? 5 : 6.5); this.sky.shadow.needsUpdate = true;
    this.rain.visible = !day; this.drips.on = !day; this.morningOnly.visible = day; this.out.show(0, day);
    this.lampLight.visible = this.lampGlow.visible = this.lantern.visible = !day; if (day) this.flames.power = 0;
  }
  /** A rainy day: grey light, no beams of sun, and the holes in the roof drip again. */
  weather(wet: boolean) { if (!wet) return; this.rain.visible = this.drips.on = true; this.morningOnly.visible = false; this.scene.background = new THREE.Color('#8D9CA4'); (this.scene.fog as THREE.Fog).color.set('#8D9CA4'); this.sky.color.set('#CDD8E0'); this.sky.intensity = 1.7; }
  /** The kitchen window: loose in the wind, or shut for good. */
  closeWindow(on: boolean, now = false) { this.loose = on ? 0 : 1; if (now) this.windowAt = 0.12 * this.loose; }
  /** A flash far away: the tower shows for a moment. */
  lightning() { this.flash = 1; }
  /** The wind pushes the kitchen window (0..1). */
  blow(k: number) { this.gust = k; }

  /* ------------------------------------------------------------------ pots, water, bed, stove */
  private potHome(id: PotId) { const p = pot(id), y = id === 'saucepan' ? 0.76 : 0; this.pots[id].obj.position.set(p.x, y, p.z); this.pots[id].obj.rotation.y = 0.6; }
  /** Put a pot under a drip, or back where it was found. */
  setPot(id: PotId, d: DripId | null) {
    const o = this.pots[id].obj; this.scene.attach(o); o.rotation.set(0, 0.4, 0); if (this.hands === o) this.hands = null;
    if (d) { const q = drip(d); o.position.set(q.x, 0.005, q.z); } else this.potHome(id);
    this.floors();
  }
  private floors() { for (const d of DRIPS) { this.drips.floor[d.id] = 0.02; for (const p of POTS) { const o = this.pots[p.id].obj.position; if (Math.hypot(o.x - d.x, o.z - d.z) < 0.1 && o.y < 0.1) this.drips.floor[d.id] = 0.03 + 0.12 * (this.water[p.id] ?? 0); } } }
  potUnder(d: DripId): PotId | null { const q = drip(d); return POTS.find((p) => { const o = this.pots[p.id].obj.position; return o.y < 0.1 && Math.hypot(o.x - q.x, o.z - q.z) < 0.1; })?.id ?? null; }
  setWater(id: PotId, k: number) { this.water[id] = k; fillPot(this.pots[id], id, k); this.floors(); }
  /** What the morning finds: full pots, and wet boards where a pot was too small. */
  morningWater(placed: Placed) {
    this.puddles.clear();
    for (const [p, d] of Object.entries(placed) as [PotId, DripId][]) { const w = byMorning(pot(p), drip(d)); this.setWater(p, w.water / pot(p).litres); if (w.over > 0) this.puddle(d, 0.5 + Math.sqrt(w.over) * 0.55); }
  }
  private puddle(d: DripId, size: number) {
    const q = drip(d), n = 26, sh = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, r = size * 0.5 * (1 + Math.sin(a * 3 + q.x) * 0.13 + Math.sin(a * 5) * 0.08); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r * 0.8); }
    const g = new THREE.ShapeGeometry(sh); g.userData.own = true; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4E5F66', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(q.x, 0.014, q.z); this.puddles.add(m);
  }
  bedAt(at: { x: number; z: number; turned: boolean } | null) {
    this.dragging = false; this.solid = solids(); const m = this.mattress;
    if (!at) { const b = FURNITURE.bedA; m.position.set(b.x, 0.3, b.z); m.rotation.set(0, 0, 0); return; }
    m.position.set(at.x, 0.005, at.z); m.rotation.set(0, at.turned ? Math.PI / 2 : 0, 0);
  }
  drag() { this.dragging = true; this.solid = solids(); }
  setStove(f: Fuel[]) { for (const o of this.inStove) this.scene.remove(o); this.inStove = f.map((x, i) => { const m = fuelModel(x); m.position.set(STOVE_DOOR.x - 0.2 + (x === 'grass' ? 0.06 : 0), 0.21 + i * 0.015, STOVE_DOOR.z); this.scene.add(m); return m; }); }
  /** Take something in both hands, or put it away. */
  carry(o: THREE.Object3D | null) { this.hands = o; if (!o) { this.hero.hold(null); return; } this.hero.obj.add(o); o.position.set(0, 0.78, 0.34); o.rotation.set(0, 0, 0); this.hero.hold('carry'); }
  kettleTo(where: 'stove' | 'hands') { if (where === 'hands') this.carry(this.kettle); else { this.scene.attach(this.kettle); this.kettle.position.copy(PLATE); this.kettle.rotation.set(0, 0, 0); if (this.hands === this.kettle) this.carry(null); } }
  get kettleSpout() { return PLATE.clone().add(new V(0.2, 0.25, 0)); }

  /* ------------------------------------------------------------------ carpet and hatch */
  rollCarpet(on: boolean, now = false) { if (now) { this.rollTo = null; this.rolled = on ? 1 : 0; this.carpet.roll(this.rolled); } else this.rollTo = on ? 1 : 0; }
  shakeHatch() { this.shaking = 0.7; }

  /* ------------------------------------------------------------------ walking */
  /** The pad: a push to the right and up, as the player sees it. */
  steer(x: number, y: number) { if ((x || y) && this.hero.walking) this.hero.stop(); this.pad = { x, y }; }
  way(from: Actor, x: number, z: number) { return route([from.at.x, from.at.z], [x, z], this.solid, HALF); }
  async walk(x: number, z: number, look?: [number, number]): Promise<void> { this.pad = { x: 0, y: 0 }; const w = this.way(this.hero, x, z); if (w) { const held = this.hands || this.dragging; const g = this.hero.go(w); if (held) this.hero.hold('carry'); await g; } if (look) this.hero.face(...look); }
  async dogTo(x: number, z: number, run = false, look?: [number, number]): Promise<void> { this.dogBusy = true; this.dog.dogRest('idle'); const w = this.way(this.dog, x, z); if (w) await this.dog.go(w, run ? 'run' : 'walk'); if (look) this.dog.face(...look); }
  dogFree() { this.dogBusy = false; this.dog.dogRest('idle'); }
  /** Where somebody can stand, as near to (x, z) as possible. */
  nearFree(x: number, z: number) { return nearFree(x, z, this.solid); }
  solidNow(): Rect[] { return [...this.solid, CARPET]; }
  groundAt(ndc: THREE.Vector2): { x: number; z: number } | null {
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.camera); const p = new V(); if (!r.ray.intersectPlane(new THREE.Plane(new V(0, 1, 0), 0), p)) return null;
    return Math.abs(p.x) < HALF.w && Math.abs(p.z) < HALF.d ? { x: p.x, z: p.z } : null;
  }
  onTap: (at: { x: number; z: number }) => void = () => {};
  tap(ndc: THREE.Vector2) { const g = this.groundAt(ndc); if (g) this.onTap(g); }

  /* ------------------------------------------------------------------ camera */
  /** Look at something (null = follow the hero again). */
  look(s: Partial<Shot> | null, soft = 1.8) { this.softness = s ? soft : 2.6; this.shot = s ? { y: 0.7, dist: 5, yaw: HOME_YAW, pitch: HOME_PITCH, x: this.hero.at.x, z: this.hero.at.z, ...s } : null; }
  /** Jump to where the camera wants to be, without a flight. */
  cut() { this.aim(); Object.assign(this.cam, this.want); this.place(); }
  shape(a: number) { this.narrow = a < 0.8 ? 1.42 : a < 1.2 ? 1.18 : 1; this.camera.fov = a < 0.8 ? 40 : 32; this.camera.updateProjectionMatrix(); }
  private aim() {
    if (this.shot) { Object.assign(this.want, this.shot); this.want.dist *= this.narrow; return; }
    const h = this.hero.at; Object.assign(this.want, { x: THREE.MathUtils.clamp(h.x + 0.25, -3.3, 3.4), y: 0.55, z: THREE.MathUtils.clamp(h.z - 0.35, -2.7, 2.6), dist: 7.4 * this.narrow, yaw: HOME_YAW, pitch: HOME_PITCH });
  }
  private place() { const c = this.cam, r = Math.cos(c.pitch) * c.dist; this.camera.position.set(c.x + Math.sin(c.yaw) * r, c.y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * r); this.camera.lookAt(c.x, c.y, c.z); }

  /** Something that changes from 0 to 1 over some seconds. */
  over(seconds: number, tick: (k: number) => void): Promise<void> { return new Promise((done) => this.anim.push({ from: this.now, until: this.now + seconds, tick, done })); }

  update(dt: number, t: number) {
    this.now = t; const h = this.hero;
    // the hero: the pad, or a walk that was ordered
    const push = Math.min(1, Math.hypot(this.pad.x, this.pad.y)); h.drive = 0;
    if (push > 0.05) {
      const w = toWorld(this.pad.x, this.pad.y, this.cam.yaw), v = (this.dragging ? 0.9 : 0.8 + push * 1.1), p = slide(h.at.x, h.at.z, w.x / push * v * dt, w.z / push * v * dt, this.solid), moved = Math.hypot(p.x - h.at.x, p.z - h.at.z);
      if (moved > 0.0005) { h.heading = Math.atan2(p.x - h.at.x, p.z - h.at.z); h.drive = v; h.at.x = p.x; h.at.z = p.z; } else h.heading = Math.atan2(w.x, w.z);
      if (this.hands || this.dragging) h.hold('carry'); else h.hold(null);
    }
    h.update(dt, t); const going = h.drive > 0 || h.walking;
    if (going) { this.foot += dt * (h.drive || 1.35); if (this.foot > 0.72) { this.foot = 0; this.onStep(); } }
    // the dog follows, unless it has something to do
    if (!this.dogBusy && t > this.nextDog) { const d = Math.hypot(this.dog.at.x - h.at.x, this.dog.at.z - h.at.z); if (d > 1.5) { const a = h.obj.rotation.y + Math.PI + 0.6; const w = this.way(this.dog, h.at.x + Math.sin(a) * 0.75, h.at.z + Math.cos(a) * 0.75); if (w) void this.dog.go(w, d > 3 ? 'run' : 'walk'); this.nextDog = t + 0.6; } else if (!this.dog.walking && !going) this.dog.face(h.at.x, h.at.z); }
    this.dog.update(dt, t);
    if (this.dragging) { const a = h.obj.rotation.y + Math.PI, m = this.mattress, tx = h.at.x + Math.sin(a) * 1.12, tz = h.at.z + Math.cos(a) * 1.12; m.position.set(ease(m.position.x, tx, 9, dt), ease(m.position.y, 0.12, 6, dt), ease(m.position.z, tz, 9, dt)); m.rotation.order = 'YXZ'; m.rotation.y = easeTurn(m.rotation.y, a + Math.PI, 7, dt); m.rotation.x = ease(m.rotation.x, 0.24, 6, dt); } else if (this.mattress.rotation.x) this.mattress.rotation.x = 0;
    // weather and light
    this.drips.update(dt); this.rain.material.uniforms.uT.value = t; this.out.drift(t); this.steam.update(dt); this.smoke.update(dt); this.flames.update(t);
    this.windowAt = ease(this.windowAt, this.loose * (0.12 + this.gust * (0.75 + 0.5 * Math.sin(t * 1.9) + 0.2 * Math.sin(t * 5.3))), this.loose ? 2.2 : 14, dt); this.leaves[0].rotation.y = -this.windowAt * 0.9; this.leaves[1].rotation.y = this.windowAt * 1.25;
    const open = this.windowAt > 0.55; if (open !== this.wasOpen) { this.wasOpen = open; this.onWindow(); }
    const flick = 0.86 + 0.1 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3 + 1) + 0.05 * Math.sin(t * 29), fp = this.flames.power; this.fireLight.intensity = ease(this.fireLight.intensity, fp * 8.5 * flick, 14, dt); (this.patch.material as THREE.MeshBasicMaterial).opacity = this.fireLight.intensity * 0.034;
    h.obj.updateMatrixWorld(); this.lampGlow.position.setFromMatrixPosition(this.lantern.matrixWorld).y += 0.09; this.lampLight.position.set(h.at.x + 0.5, 1.95, h.at.z + 0.55); this.lampLight.intensity = 6.5 * (0.95 + 0.05 * Math.sin(t * 7.1));
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 1.4); const k = this.flash * (0.6 + 0.4 * Math.sin(this.flash * 40)); (this.scene.background as THREE.Color).set('#0D141C').lerp(new THREE.Color('#A9BCD0'), k); this.out.show(k, false); this.sky.intensity = 0.95 + k * 3; }
    if (this.rollTo !== null) { this.rolled += Math.sign(this.rollTo - this.rolled) * dt / 1.3; if ((this.rollTo === 1 && this.rolled >= 1) || (this.rollTo === 0 && this.rolled <= 0)) { this.rolled = this.rollTo; this.rollTo = null; } const k = this.rolled; this.carpet.roll(k * k * (3 - 2 * k)); }
    if (this.shaking > 0) { this.shaking -= dt; this.hatch.position.y = this.shaking > 0 ? Math.abs(Math.sin(t * 38)) * 0.018 : 0; }
    for (const a of this.anim.slice()) { const k = Math.min(1, (t - a.from) / (a.until - a.from)); a.tick(k); if (k >= 1) { this.anim.splice(this.anim.indexOf(a), 1); a.done(); } }
    this.aim(); for (const k of ['x', 'y', 'z', 'dist', 'pitch'] as const) this.cam[k] = ease(this.cam[k], this.want[k], this.softness, dt); this.cam.yaw = easeTurn(this.cam.yaw, this.want.yaw, this.softness, dt); this.place();
  }
  get time() { return this.hour; }
  dispose() { freeScene(this.scene); this.sky.shadow.map?.dispose(); }
}
