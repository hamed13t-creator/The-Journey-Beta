/**
 * Our island under the open sky, in real metres: ground, sea, plants, buildings and animals, and the hero who walks on it
 * with the dog. A part of the story puts its own things into `scene`, chooses the hour, and may lead the camera (`film`).
 */
import * as THREE from 'three';
import { rainAround } from '../house/weather';
import { wind } from '../island/gear';
import { look as quality } from '../island/kit';
import { skyDome } from '../island/sky';
import type { Look } from '../island/people';
import { Actor } from '../stage/actor';
import { hear } from '../stage/sound';
import { freeScene, type Set3D } from '../stage/stage';
import { Body, type Stop } from './body';
import { Buildings } from './buildings';
import { Companion } from './companion';
import { Columns } from './columns';
import { CRAG, Crag, NOOK } from './crag';
import { Film } from './film';
import { Follow } from './follow';
import { Green } from './green';
import { Ground, rockShape, type RockShape } from './ground';
import type { IslandData } from './load';
import { DAY, between, type Hour } from './mood';
import type { No } from './path';
import { DOORSTEP, type Spot2 } from './places';
import { Surface, groundMaterial } from './surface';
import { Rough, seaAround, stream } from './water';
import { Wild } from './wild';
import { Wreck } from './wreck';

export interface Built { /** The roof of the house is tight again. */ dry?: boolean; /** The lamp of the lighthouse burns. */ lit?: boolean; /** The well has a new wheel. */ wet?: boolean }
const HEAD = 1.45, TICK = 1 / 60;
/** North of this line, or from as high as the top of the lighthouse, one sees what stands behind the mountains. */
const BEHIND = -70, OVER = 28;

export class OpenIsland implements Set3D {
  /** Real waves around a boat, for the scene that needs them. */ readonly rough: Rough;
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(52, 1, 0.15, 1000);
  readonly ground: Ground; readonly body: Body; readonly hero: Actor; readonly pal: Companion; readonly buildings: Buildings; readonly follow: Follow; readonly film = new Film(this.camera);
  /** What stands on the side of the island behind the mountains. */ readonly columns: Columns; readonly wreck: Wreck; readonly crag: Crag;
  /** The player tried for a moment, and it does not go on: why. */ onStop: (s: Stop) => void = () => {};
  onLand: (metres: number) => void = () => {}; onSplash: () => void = () => {}; /** Somebody touched the ground here. */ onTap: (at: Spot2) => void = () => {}; /** The hero came to the edge of the part of the island that is open now. */ onFence: () => void = () => {};
  fence: { x: number; z: number; r: number } | null = null; /** Places that are closed today, of any shape. */ not: No | null = null;
  /** While this is set, the scene itself places the hero (in a boat, in a leap onto the pier). */ carried: ((dt: number, time: number) => void) | null = null; /** So fast goes what carries them (metres in a second); the camera follows it. */ ride = 0;
  private surface: Surface; private green: Green; private wild: Wild; private sky: THREE.Mesh; private sun = new THREE.DirectionalLight('#fff', 1); private hemi = new THREE.HemisphereLight(); private rain: ReturnType<typeof rainAround> | null = null;
  private air = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, night: { value: 0 }, clouds: { value: 1 } }; readonly sea = { uLow: this.air.low, uSun: { value: new THREE.Vector3() }, uDark: { value: 0 }, uWild: { value: 0 } };
  private hours: [Hour, Hour, number] = [DAY, DAY, 0]; private flash = 0; private from = new THREE.Vector3(); private wantRain = 0;
  private want = { x: 0, y: 0 }; private way: { list: Spot2[]; best: number; since: number; done: (there: boolean) => void } | null = null; private foot = 0; private dy = 0; private refused: Stop = null; private refusedFor = 0; private leapt = false; private fenced = 0;

  constructor(d: IslandData, look: Look, built: Built = {}) {
    const p = d.plan, g = (this.ground = new Ground(p.w, p.h, p.x0, p.z0, d.heights)), S = this.scene, L = this.sun; wind.gust.value = 0.2;
    this.sky = skyDome(wind.time, this.air); this.sky.scale.setScalar(8); S.background = new THREE.Color(); S.fog = new THREE.Fog('#fff', 100, 900);
    L.castShadow = !quality.light; L.shadow.mapSize.set(2048, 2048); L.shadow.normalBias = 0.05; L.shadow.radius = 2.5; Object.assign(L.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); S.add(this.sky, this.hemi, L, L.target);
    this.surface = new Surface(g, groundMaterial(d.paint, d.covers)); const water = seaAround(g, this.sea, wind.time); this.rough = new Rough(water, g, quality.light); S.add(this.surface.group, water, this.rough.mesh, stream(p.stream, g, this.sea, wind.time));
    // the real shape of a rock is what the feet feel
    const shapes = new Map<string, RockShape>(); for (const n of ['rock1', 'rock2', 'rock3'] as const) { const k = d.nature.solid(n)!; shapes.set(n, rockShape(k.attributes.position.array, k.index!.array)); }
    for (const [m, x, z, s, turn, sink] of p.rocks) g.addRock({ shape: shapes.get(m)!, x, z, y: g.bed(x, z, s, sink ?? 0.18), s, turn });
    this.green = new Green(d.nature, g, p.trees, p.low, p.rocks, d.pixels, wind.time); this.buildings = new Buildings(g, p.levels, { dry: !!built.dry, lit: !!built.lit, wet: !!built.wet }); this.wild = new Wild(g); this.columns = new Columns(g); this.wreck = new Wreck(g); this.crag = new Crag(g, d.rock); S.add(this.crag.group, this.green.group, this.buildings.group, this.wild.group, this.columns.group, this.wreck.group);
    this.hero = Actor.person(look); this.body = new Body(g, 0, 0); this.pal = new Companion(g, this.body); this.follow = new Follow(this.camera, g); S.add(this.hero.obj, this.pal.dog.obj);
    this.hero.obj.traverse((o) => { if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) o.castShadow = true; }); this.pal.dog.obj.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.castShadow = true; });
    // a shadow is a second drawing: things smaller than a bucket go without one, for the sake of phones
    S.traverse((o) => { if (o instanceof THREE.Mesh && !(o instanceof THREE.SkinnedMesh) && !(o instanceof THREE.InstancedMesh) && o.castShadow) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere!.radius * o.scale.x < 0.4) o.castShadow = false; } }); this.light();
  }

  /* ---- the hour and the weather ---- */
  /** The light goes from one hour (k = 0) to another one (k = 1). */
  hour(a: Hour, b = a, k = 0) { this.hours = [a, b, k]; this.wild.calm = a.wild < 0.5 && a.night < 0.9; wind.gust.value = 0.2 + 0.7 * (a.wild + (b.wild - a.wild) * k); this.light(); }
  /** How hard it rains (0..1). */
  set raining(k: number) { this.wantRain = k; if (k && !this.rain) { this.rain = rainAround({ w: 0, d: 0 }, quality.light ? 450 : 900); this.rain.material.uniforms.uK.value = 0; this.scene.add(this.rain); } }
  lightning() { this.flash = 1; }
  private light() {
    const a = between(...this.hours, this.flash), S = this.scene, f = S.fog as THREE.Fog; this.air.top.value.copy(a.top); this.air.low.value.copy(a.low); this.air.glow.value.copy(a.glow); this.air.night.value = a.night; this.air.clouds.value = a.clouds; this.sea.uDark.value = a.dark; this.sea.uWild.value = a.wild; this.sea.uSun.value.copy(a.from); this.from.copy(a.from);
    (S.background as THREE.Color).copy(a.low); f.color.copy(a.low); f.near = Math.round(a.fog[0]) + a.mist; f.far = a.fog[1]; this.sun.color.copy(a.sun); this.sun.intensity = a.sunK; this.hemi.color.copy(a.sky); this.hemi.groundColor.copy(a.ground); this.hemi.intensity = a.hemiK;
  }

  /* ---- the hero ---- */
  /** What the player asks for with the pad: -1 (left) to 1 (right). */
  get tiller() { return this.want.x; }
  steer(x: number, y: number) { this.want.x = x; this.want.y = y; if (x || y) this.halt(false); }
  jump() { if (this.carried) return; this.body.jump(); this.leapt = true; }
  /** Stand here at once and look this way (radians, 0 = the camera looks north). */
  put(x: number, z: number, turn: number, y = Infinity) { this.halt(false); this.body.put(x, z, y); this.follow.yaw = this.follow.clear(turn, x, this.body.y, z); this.follow.cut(); this.hero.heading = this.hero.obj.rotation.y = turn + Math.PI; this.dy = 0; this.hero.at.set(this.body.x, this.body.y, this.body.z); }
  /** The hero walks by himself along these points. False when the player took over or something is in the way. */
  walk(list: Spot2[]): Promise<boolean> { this.halt(false); if (!list.length) return Promise.resolve(true); return new Promise((done) => { this.way = { list: list.slice(), best: Infinity, since: 0, done }; }); }
  get walking() { return !!this.way; }
  private halt(there: boolean) { const w = this.way; this.way = null; w?.done(there); }
  /** The direction to the next point of the way (up to 1 long). */
  private pull(dt: number): [number, number] {
    const w = this.way!, b = this.body, to = w.list[0], dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz), last = w.list.length === 1; if (d < (last ? 0.22 : 0.9)) { w.list.shift(); w.best = Infinity; w.since = 0; if (!w.list.length) { this.halt(true); return [0, 0]; } return this.pull(dt); }
    if (d < w.best - 0.05) { w.best = d; w.since = 0; } else { w.since += dt; if (w.since > 0.7 && b.stop === 'high') this.body.jump(); if (w.since > 2) { this.halt(false); return [0, 0]; } }
    const k = last ? Math.min(0.85, 0.25 + d * 0.3) : 0.85; return [(dx / d) * k, (dz / d) * k];
  }
  drag(dx: number, dy: number) { if (!this.film.on) this.follow.drag(dx, dy); }
  shape(a: number) { this.camera.fov = a < 0.8 ? 60 : 50; this.camera.updateProjectionMatrix(); }
  /** A tap goes along the ray until it meets the ground. */
  tap(at: THREE.Vector2) {
    const r = new THREE.Raycaster(); r.setFromCamera(at, this.camera); const { origin: o, direction: d } = r.ray;
    for (let s = 1.5; s < 90; s += Math.max(0.15, s * 0.02)) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s, top = this.ground.top(x, z, y); if (y <= top) { if (top > -0.4) this.onTap({ x, z }); return; } }
  }

  update(dt: number, time: number) {
    const b = this.body, H = this.hero, f = this.follow;
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * (this.flash > 0.6 ? 7 : 1.7)); this.light(); }
    if (this.carried) { this.carried(dt, time); H.update(dt, time); b.x = H.at.x; b.z = H.at.z; b.y = H.at.y; b.speed = this.ride; } else this.stride(dt, time);
    this.pal.update(dt, time, H.heading, f.yaw); this.wild.update(dt, time, b.x, b.z); this.buildings.tick(dt);
    f.update(dt, new THREE.Vector3(b.x, b.y + this.dy, b.z), H.heading, b.speed, this.want.y, this.want.x); this.film.update(dt, time, this.sea.uWild.value * 0.035); H.obj.visible = !f.close || this.film.on;
    this.around(dt, time, this.film.on ? this.camera.position : H.at);
  }
  /** Somebody looks at the island from a building of the stage: only the land lives, nobody walks on it. */
  watch(dt: number, time: number) { const C = this.camera.position; this.wild.update(dt, time, C.x, C.z); this.buildings.tick(dt); this.around(dt, time, C); }
  /** What depends on where the camera is; `m` = the middle of what is seen near by. */
  private around(dt: number, time: number, m: THREE.Vector3) {
    const C = this.camera.position; this.columns.group.visible = this.wreck.group.visible = this.crag.group.visible = C.z < BEHIND || C.y > OVER; this.buildings.group.visible = !(C.z < -98 && C.y < 18 && C.x > -60 && C.x < 110) /* close under the mountains nobody sees the houses */; this.crag.near.visible = Math.hypot(C.x - CRAG.x, C.z - CRAG.z) < 45; this.crag.behind.visible = Math.hypot(C.x - NOOK.x, C.z - NOOK.z) < 18; this.surface.look(C); this.green.update(m, this.camera); this.sky.position.copy(C);
    if (this.rain) { const u = this.rain.material.uniforms; u.uT.value = time; u.uK.value += (this.wantRain * 0.34 - u.uK.value) * Math.min(1, dt * 1.5); this.rain.visible = u.uK.value > 0.01; this.rain.position.set(C.x, C.y - 5.5, C.z); }
    const o = this.sun.target.position; if (Math.hypot(o.x - m.x, o.z - m.z) > 1.5 || Math.abs(o.y - m.y) > 1.5) o.copy(m); this.sun.position.copy(this.from).multiplyScalar(80).add(o);
  }
  /** What the feet stand on: beach, meadow, or rock and the stones in front of the house. */
  private under(): 'sand' | 'grass' | 'stone' { const b = this.body, y = this.ground.land(b.x, b.z); return b.y > y + 0.1 || Math.hypot(b.x - DOORSTEP.x, b.z - DOORSTEP.z) < 2.2 ? 'stone' : y < 1.4 ? 'sand' : 'grass'; }
  private stride(dt: number, time: number) {
    const b = this.body, H = this.hero, s = Math.sin(this.follow.yaw), c = Math.cos(this.follow.yaw), calm = this.follow.room ? 0.62 : this.pose === 'carry' ? 0.8 : 1, was = b.y, up = b.grounded; let wx = (this.want.x * c - this.want.y * s) * calm, wz = (-this.want.x * s - this.want.y * c) * calm; if (this.way) { [wx, wz] = this.pull(dt); if (this.pose === 'carry') { wx *= 0.94; wz *= 0.94; } }
    const x0 = b.x, z0 = b.z; const n = Math.max(1, Math.ceil(dt / TICK - 0.05)); let fell = 0; for (let i = 0; i < n; i++) { b.update(dt / n, wx, wz); fell = Math.max(fell, b.fell); } b.speed = dt > 0 ? Math.hypot(b.x - x0, b.z - z0) / dt : 0; this.fenced -= dt;
    if (this.fence || this.not) { const q = this.fence, r = q ? Math.hypot(b.x - q.x, b.z - q.z) : 0; if ((q && r > q.r && r > Math.hypot(x0 - q.x, z0 - q.z)) || (this.not?.(b.x, b.z) && !this.not(x0, z0))) { b.x = x0; b.z = z0; b.y = Math.max(b.y, this.ground.top(x0, z0, b.y)); b.speed = 0; this.halt(false); if (this.fenced < 0) { this.fenced = 6; this.onFence(); } } }
    if (up && b.grounded) this.dy += was - b.y; this.dy *= Math.exp(-(b.grounded ? 13 : 33) * dt);                                                // a step up or down is soft for the eye
    const push = Math.hypot(wx, wz); H.at.set(b.x, b.y + this.dy, b.z); if (push > 0.05) H.heading = Math.atan2(wx, wz); H.drive = b.grounded ? b.speed : 0; if (this.pose) { if (push > 0.05 && this.pose !== 'carry') this.pose = null; } H.hold(b.grounded ? this.pose : 'jump'); H.update(dt, time);
    if (this.leapt) { this.leapt = false; hear.step(this.under(), 1); } if (!up && b.grounded) { hear.step(this.under(), 1); if (fell > 0.9) hear.thud(); this.onLand(fell); }
    if (b.splash) { b.splash = false; hear.splash(); this.onSplash(); }
    if (b.grounded && b.speed > 0.4) { this.foot += dt * b.speed; if (this.foot > (b.speed > 3 ? 1.25 : 0.72)) { this.foot = 0; const wood = b.y > this.ground.land(b.x, b.z) + 0.2 && this.ground.rock(b.x, b.z) < b.y - 0.1; if (b.y < 0.02) hear.splash(); else hear.step(wood ? 'wood' : this.under(), b.speed / 5); } }
    // tell once why it does not go on, after a moment of trying
    if (push > 0.3 && b.stop && b.speed < 0.5) { this.refusedFor += dt; if (this.refusedFor > 0.35 && this.refused !== b.stop) { this.refused = b.stop; this.onStop(b.stop); } } else if (b.speed > 1) { this.refusedFor = 0; this.refused = null; }
  }
  /** A movement the hero holds while they stand (they pull, they push); walking ends it, unless they carry something. */
  pose: Parameters<Actor['hold']>[0] = null;
  /** Where the eyes of the hero are. */
  get eyes() { return new THREE.Vector3(this.hero.at.x, this.hero.at.y + HEAD, this.hero.at.z); }
  dispose() { this.halt(false); this.green.dispose(); this.surface.dispose(); freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
