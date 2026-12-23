/**
 * The 3D island view: renderer, terrain, water, decoration, placed things, the fixed-angle camera
 * (one finger pans, two fingers pinch to zoom, no rotation), tile picking, the placement ghost and
 * HTML tap anchors (from MyShop) that follow the 3D things for screen readers and tests.
 * It draws only when something changes or moves, to save battery.
 */
import * as THREE from 'three';
import { Pace } from './quality';
import { look, geo, grp, add, BOX, CYL, TOR, M, bake, drop, hash } from './kit';
import type { Piece } from './interior';
import { Land, TOP } from './land';
import { SkyLight } from './skylight';
import { Clouds } from './clouds';
import { bindHands } from './viewinput';
import { draftModel, type Draft } from './draft';
import { plough } from './oxen';
import { blobMat } from './sprites';
import { lighthouse, shine, type Tower } from './tower3d';
import { Homestead } from './homestead';
import type { RepairId } from '../story/repairs';
import { naturalColours } from './natural';
import { Nature, dropNature, type ModelName, type Spot } from './nature';
import { BUILD, tree, palm, rock, springRock, dam, pieceModel, type ModelOpts } from './models';
import { buildPerson, loadPeople, type Look, type Person } from './people';
import { N, idx, inside, footprint, turnedSize, decorAt, KINDS, HOME, LIGHT, WOODS, type Terrain, type Placed, type Size, type Kind, type Turn, type Level } from './world';
import { buildAnimal, buildBeast, buildDonkey, type Animal, type Pet } from './animals';
import type { Adult, Move } from './adults';
import { loadVillage } from '../stage/village';
import { hasBeast, loadBeasts, type Beast } from './beasts';
import { findModel, steppingStones, seaCave, windmill, beacon } from './finds3d';
import { toWorld, step, tileAt, nearTurn, jumpHeight, JUMP, STROLL, RUN } from './steer';
import { CAVE, FINDS, FORD, FIND, clearTiles, type FindId } from './explore';

export { TOP };
export type { Draft } from './draft';
export const tileCenter = (x: number, z: number) => new THREE.Vector3(x + 0.5 - N / 2, 0, z + 0.5 - N / 2);

export interface Ghost { kind: Kind; x: number; z: number; r: Turn; id?: string; ok: boolean; w?: number; d?: number; cells?: string }
export interface ViewEvents {
  tapTile(x: number, z: number): void;
  dragGhost(x: number, z: number): void;
  tapItem(id: string): void;
  slow(): void;
  /** May the explorer be walked with the pad right now (no story scene, nothing being placed)? */
  mayDrive(): boolean;
  /** Can somebody stand on this tile? */
  open(tile: number): boolean;
  /** The explorer, walked with the pad, comes onto a tile; lets go of the pad; or keeps pushing against something. */
  entered(tile: number): void;
  parked(): void;
  stuck(tile: number): void;
}
/** An animal that has its own life and comes along only when called (`called`) or when a scene needs it (`needed`). */
interface Mate { called: boolean; needed: boolean; home: THREE.Vector3 | null; to: THREE.Vector3 | null; until: number; route?: Route }
const mate = (): Mate => ({ called: false, needed: false, home: null, to: null, until: 0 });
export type Friend = 'pet' | 'donkey';

/** The camera looks down from far away and comes lower, closer to the explorer's eyes, when it is near. */
const pitchAt = (dist: number) => THREE.MathUtils.degToRad(33 + 17 * THREE.MathUtils.smoothstep(dist, 7, 20));
/** Where the camera stands at first and in story scenes (a little to the east of south). */
const YAW = THREE.MathUtils.degToRad(35);
interface Route { pts: THREE.Vector3[]; tiles: number[]; k: number; t0: number; ms: number; step?: (i: number) => void; done: () => void; ended?: boolean }

export class IslandView {
  readonly canvas: HTMLCanvasElement;
  private rn: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(35, 1, 0.5, 260);
  private readonly windT = { value: 0 };
  private light0: SkyLight;
  private clouds: Clouds;
  private home: Homestead | null = null; /** The hour, the clouds and the boat: a new view of the same moment starts from them. */
  mood: { sky: [number, { x: number; z: number }?, number?]; berth: number } = { sky: [0], berth: 1 };
  private people = new Map<string, { p: Person; wave: number; hold?: Move; route?: Route }>();
  private pet: { a: Animal; joy: number; moving: boolean; route?: Route } | null = null;
  private follow = false;
  /** The pad: how hard and since when it is pushed. */
  private stick: { x: number; y: number; t0: number; held: number; told: boolean } | null = null;
  private glide: { x: number; y: number } | null = null;
  private yaw = YAW; private yawGoal = YAW;
  /** Called when the camera turns (radians), for the compass. */
  onTurn: ((yaw: number) => void) | null = null;
  private turned = NaN;
  private hopAt = -1e9;
  private mates: Record<Friend, Mate> = { pet: mate(), donkey: mate() };
  private fly: { from: THREE.Vector3; to: THREE.Vector3; t0: number; ms: number } | null = null;
  private walks: { id: string; a: THREE.Vector3; b: THREE.Vector3; t0: number; leg: number; trips: number; prop?: 'log' | 'reeds' }[] = [];
  private donkey: { a: Animal } | null = null;
  private props = new Map<string, THREE.Object3D>();
  private target = new THREE.Vector2(0, 1.5);
  private dist = 17;
  private itemsG = grp();
  private decorG = grp();
  private ghostG = grp();
  private animals: THREE.Object3D[] = [];
  private anchors = new Map<string, { el: HTMLButtonElement; obj: THREE.Object3D; y: number }>();
  private need = 2;
  private raf = 0;
  private visible = true;
  private t0 = performance.now();
  private pace = new Pace();
  private lastFrame = 0;
  private ro: ResizeObserver;
  private off: (() => void)[] = [];
  frames = 0;
  private dead = false;

  constructor(private host: HTMLElement, private layer: HTMLElement, private t: Terrain, private ev: ViewEvents, light: boolean, done: RepairId[] = []) {
    look.light = light;
    this.rn = new THREE.WebGLRenderer({ antialias: !light, powerPreference: 'low-power' });
    this.rn.outputColorSpace = THREE.SRGBColorSpace;
    naturalColours(this.rn);
    this.rn.shadowMap.enabled = !light;
    this.rn.shadowMap.type = THREE.PCFShadowMap;
    this.rn.shadowMap.autoUpdate = false;
    this.canvas = this.rn.domElement;
    this.canvas.className = 'island3d';
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    host.prepend(this.canvas);

    this.light0 = new SkyLight(this.scene, this.windT, light); this.clouds = new Clouds(this.scene, t);
    this.scene.add(this.itemsG, this.decorG, this.ghostG);
    this.land = new Land(t);
    this.buildGround();
    void loadVillage().then((ok) => { if (!ok || this.dead) return; this.home = new Homestead(t, done); this.home.moor(this.mood.berth, true); this.scene.add(this.home.group); this.rn.shadowMap.needsUpdate = true; this.kick(); });
    void loadPeople().then((ok) => { if (!ok || this.dead) return; for (const [id, e] of [...this.people]) { const p = e.p, look = p.userData.look; this.dress(id, look); const q = this.people.get(id)!.p; q.position.copy(p.position); q.rotation.copy(p.rotation); } this.kick(); });
    void loadBeasts().then((ok) => {                           // swap the simple animals for the real ones
      if (!ok || this.dead) return;
      if (this.pet) { const { a, joy, route } = this.pet, n = buildAnimal(a.userData.pet); n.position.copy(a.position); n.rotation.copy(a.rotation); this.ground0(n, 0.34); drop(a); this.scene.add(n); this.pet = { a: n, joy, moving: false, route }; }
      if (this.donkey) { const a = this.donkey.a, n = buildDonkey(); n.position.copy(a.position); n.rotation.copy(a.rotation); this.ground0(n, 0.6); drop(a); this.scene.add(n); this.donkey = { a: n }; }
      this.itemsG.children.forEach((o) => this.livestock(o)); this.animals = []; this.kick();
    });
    void Nature.load(this.windT).then((n) => { if (!n || this.dead) return; this.nature = n; n.season.value = this.land.season.value; this.buildDecor(this.decorItems); this.rn.shadowMap.needsUpdate = true; this.kick(); });

    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(host);
    this.fit();
    this.bindInput();
    const vis = () => { this.visible = !document.hidden; this.kick(); };
    document.addEventListener('visibilitychange', vis);
    this.off.push(() => document.removeEventListener('visibilitychange', vis));
  }

  get light() { return look.light; }

  /* ---------- ground, water, landmarks ---------- */
  private buildGround() {
    const t = this.t;
    this.scene.add(this.land.mesh());
    this.scene.add(this.land.sea(this.windT, this.light0.u.low, this.light0.lit));
    this.scene.add(this.land.river(this.windT, this.light0.u.low, this.light0.lit));
    const lh = lighthouse(), lc = tileCenter(LIGHT.x, LIGHT.z);
    lh.position.set(lc.x, TOP[t.h[idx(LIGHT.x, LIGHT.z)]], lc.z); lh.scale.setScalar(1.12);
    this.tower = lh; this.scene.add(lh);

    const s = springRock(), sc = tileCenter(t.spring % N, (t.spring / N) | 0);
    s.position.set(sc.x, TOP[3], sc.z);
    this.scene.add(s);
  }

  /** Trees, palms and rocks on every free tile (rebuilt when things are placed, so buildings clear them). */
  private buildDecor(items: Placed[]) {
    this.decorItems = items;
    drop(this.decorG); this.decorG = grp(); this.scene.add(this.decorG);
    dropNature(this.natureG); this.natureG = null;
    const spots: Spot[] = [];
    const t = this.t, used = new Set(items.flatMap((p) => footprint(p.kind, p.x, p.z, p.r, p).map(([x, z]) => idx(x, z)))), keep = clearTiles(t);
    for (let z = HOME.z; z < HOME.z + HOME.d; z++) for (let x = HOME.x; x < HOME.x + HOME.w; x++) used.add(idx(x, z));      // no grass on the floor of the old house
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = idx(x, z), l = t.h[i], d = used.has(i) ? null : decorAt(t, i, keep);
      const c = tileCenter(x, z);
      if (this.nature && l && !used.has(i)) this.scatter(spots, i, d, c.x, c.z, keep.has(i));
      if (!d || (this.nature && d !== 'palm')) continue;
      const o = d === 'palm' ? palm(i) : d === 'rock' ? rock(i) : tree(i, d === 'pine');
      o.position.set(c.x + (hash(i) - 0.5) * 0.3, TOP[l], c.z + (hash(i + 3) - 0.5) * 0.3);
      o.rotation.y = hash(i + 5) * 6.28;
      this.decorG.add(o);
    }
    if (this.nature) { this.natureG = this.nature.build(spots); this.scene.add(this.natureG); this.cullAt.set(1e9, 0, 0); }
    bake(this.decorG);
    // S5: trees and palms sway in the wind (a tiny vertex shader change on the decor's own material; one draw call still)
    this.decorG.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const mat = (m.material as THREE.MeshStandardMaterial).clone();
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = this.windT;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nfloat sw = max(0.0, position.y - 0.55);\ntransformed.x += sin(uTime * 1.6 + position.x * 0.8 + position.z * 0.6) * sw * 0.06;\ntransformed.z += cos(uTime * 1.3 + position.x * 0.5) * sw * 0.035;');
      };
      m.material = mat;
    });
  }
  private readonly land: Land;
  private tower: Tower | null = null;
  private nature: Nature | null = null;
  private natureG: THREE.Group | null = null;
  private decorItems: Placed[] = [];
  /** What grows on a tile: the tree or rock the rules know about, and small plants that never block the way. */
  private scatter(out: Spot[], i: number, d: ReturnType<typeof decorAt>, cx: number, cz: number, clear: boolean) {
    const t = this.t, l = t.h[i], x = i % N, z = (i / N) | 0;
    const put = (m: ModelName, k: number, r: number, s: number, tint?: THREE.Color) => {
      const px = cx + (hash(i * 31 + k) - 0.5) * r, pz = cz + (hash(i * 37 + k + 5) - 0.5) * r, y = this.land.at(px, pz);
      if (y < 0.12 || this.land.riverDist(px + N / 2, pz + N / 2) < 0.5) return;
      out.push({ m, x: px, y: y - 0.015, z: pz, ry: hash(i * 41 + k) * 6.28, s: s * (0.85 + hash(i * 43 + k) * 0.35), tint });
    };
    const pick = <T,>(k: number, a: T[]): T => a[Math.floor(hash(i * 53 + k) * a.length) % a.length];
    const leafTint = () => new THREE.Color().setHSL(0.2 + hash(i * 3 + 2) * 0.1, 0.35, 0.86 + hash(i * 5) * 0.1);
    if (d === 'tree') put(pick(1, ['tree1', 'tree2', 'tree3'] as ModelName[]), 1, 0.3, 0.72, leafTint());
    else if (d === 'pine') put(hash(i + 90) < 0.1 ? 'dead' : pick(2, ['pine1', 'pine2'] as ModelName[]), 1, 0.3, 0.66, leafTint());
    else if (d === 'rock') { put(pick(3, ['rock1', 'rock2', 'rock3'] as ModelName[]), 1, 0.2, 0.75, STONE); put('pebble1', 2, 0.9, 1.1); put('pebble2', 3, 0.9, 1); }
    if (t.river[i]) return;
    const few = look.light ? 0.45 : 1, woods = Math.hypot(x - WOODS.x, z - WOODS.z) < WOODS.r + 1.2;
    if (l === 1) { if (hash(i * 17) < 0.3) put(pick(4, ['pebble1', 'pebble2'] as ModelName[]), 4, 0.8, 1.2); if (hash(i * 19) < 0.16 && !clear) put('grass2', 5, 0.7, 0.75); return; }
    const lush = hash(((x / 3) | 0) * 71 + ((z / 3) | 0) * 13);                                    // meadows and bare patches
    const n = Math.round((clear ? 2 : 4 + lush * 8) * few);
    for (let k = 0; k < n; k++) put(hash(i * 61 + k) < 0.85 ? 'grass1' : 'grass2', 10 + k, 0.98, 0.7);
    if (clear) return;
    if (hash(i * 23) < (woods ? 0.5 : 0.1)) put('fern', 30, 0.8, 0.8);
    if (hash(i * 29) < (woods ? 0.3 : 0.09)) put(hash(i * 67) < 0.4 ? 'bushf' : 'bush', 31, 0.75, 0.62, leafTint());
    if (lush > 0.55 && hash(i * 47) < 0.4 * few) put(hash(x * 7 + ((z / 2) | 0)) < 0.5 ? 'flower1' : 'flower2', 32, 0.8, 0.62);
    if (hash(i * 59) < 0.14 * few) put('clover', 33, 0.8, 0.9);
    if (woods && hash(i * 73) < 0.35) put('mushroom', 34, 0.8, 0.9);
    if (l === 3 && hash(i * 79) < 0.14) put(pick(5, ['rock1', 'rock3'] as ModelName[]), 35, 0.7, 0.45, STONE);
  }
  /** The light in the lighthouse, 0 (dark) to 1 (its full beams). */
  setLight(k: number) { this.glow = Math.max(0, Math.min(1, k)); if (this.tower) shine(this.tower, this.glow, this.light0.u.night); this.kick(); }
  private glow = 0;
  /** S5: the dry season turns the grass and the leaves gold (0 rainy, 1 dry). */
  setSeason(dry: number) {
    const k = Math.max(0, Math.min(1, dry));
    this.land.season.value = k; if (this.nature) this.nature.season.value = k;
    this.kick();
  }
  /** S5: a small photo of the island as it is now (for the album), as a JPEG data URL. */
  snapshot(w = 240, hgt = 150): string | null {
    try {
      this.rn.render(this.scene, this.cam);
      const c = document.createElement('canvas'); c.width = w; c.height = hgt;
      const g = c.getContext('2d'); if (!g) return null;
      const src = this.rn.domElement, k = Math.max(w / src.width, hgt / src.height), sw = w / k, sh = hgt / k;
      g.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, 0, 0, w, hgt);
      return c.toDataURL('image/jpeg', 0.72);
    } catch { return null; }
  }

  /* ---------- fog, finds, the arrow ---------- */
  setFog(fog: string | null) { this.clouds.set(fog); this.kick(); }
  /** Melt the clouds over these tiles (they were just seen). */
  clearFog(tiles: number[]) { this.clouds.clear(tiles, still()); this.kick(); }
  private findsG = grp();
  /** The places to discover. */
  setFinds() {
    drop(this.findsG); this.findsG = grp(); this.findsG.name = 'finds'; this.scene.add(this.findsG);
    const places = grp(0, 0, 0, this.findsG);
    for (const f of FINDS) {
      if (f.id === 'windmill' && this.millG) continue;
      const o = findModel(f.id as FindId, f.x * 7 + f.z); if (!o) continue;
      const c = tileCenter(f.x, f.z), l = this.t.h[idx(f.x, f.z)] as Level;
      o.position.set(c.x, TOP[l], c.z);
      places.add(o);
    }
    const st = steppingStones(), fc = tileCenter(FORD % N, (FORD / N) | 0);
    st.position.set(fc.x, TOP[this.t.h[FORD] as Level] - 0.1, fc.z); places.add(st);
    const cv = seaCave(), cc = tileCenter(CAVE.x, CAVE.z); cv.position.set(cc.x, TOP[this.t.h[idx(CAVE.x, CAVE.z)] as Level], cc.z); places.add(cv);
    bake(places);
    this.rn.shadowMap.needsUpdate = true;
    this.kick();
  }
  private put(o: THREE.Object3D, x: number, z: number): THREE.Object3D { const c = tileCenter(x, z); o.position.set(c.x, TOP[this.t.h[idx(x, z)] as Level], c.z); this.scene.add(o); this.rn.shadowMap.needsUpdate = true; this.kick(); return o; }
  private millG: THREE.Object3D | null = null;
  /** The mill with all four sails, turning in the wind. */
  setMill(on: boolean) {
    if (this.millG) { drop(this.millG); this.millG = null; }
    if (on) { const w = FIND.windmill; this.millG = this.put(windmill(true), w.x, w.z); }
    this.setFinds();
  }
  /** The hero opens the door of the old house: it swings open, with its creak. Resolves when it stands open. */
  openHome(k = 1): Promise<void> { return new Promise((done) => { if (this.home) { this.home.open(done, k); this.kick(); } else done(); }); }
  /** The boat at the pier: 0 = it drifts away, 1 = it is tied up. */
  moor(k: number, now = false) { this.mood.berth = k; this.home?.moor(k, now); this.kick(); }
  /** Lightning: for a moment the whole island stands in cold light. */
  async lightning() { const { k, rainy } = this.light0; for (const [to, ms] of [[0.12, 70], [k, 60], [0.05, 130]]) { this.light0.set(to, 0.9); this.kick(); await new Promise((r) => setTimeout(r, ms)); } this.light0.set(k, rainy); this.clouds.dusk(k); this.kick(); }
  private beaconG: THREE.Object3D | null = null;
  /** A bouncing arrow over a tile ("go here"), or none. */
  setBeacon(at: { x: number; z: number } | null) {
    if (this.beaconG) { this.scene.remove(this.beaconG); this.beaconG = null; }
    if (at) {
      const b = beacon(), c = tileCenter(at.x, at.z), l = inside(at.x, at.z) ? this.t.h[idx(at.x, at.z)] as Level : 1;
      b.position.set(c.x, TOP[l] + 1.1, c.z); b.userData.y = TOP[l] + 1.1;
      this.beaconG = b; this.scene.add(b);
    }
    this.kick();
  }

  /* ---------- placed things ---------- */
  private opts: Record<string, ModelOpts> = {};
  setItems(items: Placed[], opts: Record<string, ModelOpts> = this.opts) {
    this.opts = opts;
    drop(this.itemsG); this.itemsG = grp(); this.scene.add(this.itemsG);
    this.animals = []; this.flock = [];
    for (const a of this.anchors.values()) a.el.remove();
    this.anchors.clear();
    for (const p of items) {
      const o = this.model(p.kind, p.x, p.z, p.r, opts[p.id], p);
      o.name = p.id;
      this.itemsG.add(o);
      this.livestock(o);
      const el = document.createElement('button');
      el.className = 'anchor';
      el.dataset.id = p.id;
      el.setAttribute('aria-label', KINDS[p.kind].name);
      el.addEventListener('click', (e) => { e.stopPropagation(); this.ev.tapItem(p.id); });
      this.layer.append(el);
      this.anchors.set(p.id, { el, obj: o, y: p.kind === 'hut' ? 1.0 + 0.25 * ((p.d ?? 2) - 2) : p.kind === 'tank' ? 1.3 : p.kind === 'pipe' ? 0.1 : 0.4 });
    }
    this.buildDecor(items);
    if (this.insideId) { const f = this.roofPart(); if (f) f.visible = false; }
    this.rn.shadowMap.needsUpdate = true;
    this.kick();
  }

  /** The goats and hens of a pen: with the packed animals loaded, they walk about, eat and look around. */
  private livestock(o: THREE.Object3D) {
    const pen = o.getObjectByName('animals'); if (!pen) return;
    for (const c of [...pen.children]) {
      const kind = c.userData.kind as 'goat' | 'hen';
      if (!hasBeast(kind)) { this.animals.push(c); continue; }
      const a = buildBeast(kind); a.position.copy(c.position); a.rotation.copy(c.rotation); this.ground0(a, kind === 'goat' ? 0.42 : 0.2);
      pen.remove(c); pen.add(a); this.flock.push({ a, home: a.position.clone(), to: null, until: this.flock.length * 0.9, eats: true });
    }
  }
  private flock: { a: Animal; home: THREE.Vector3; to: THREE.Vector3 | null; until: number; eats: boolean }[] = [];
  /** A soft shadow under someone who moves. */
  private ground0(o: THREE.Object3D, size: number) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blobMat()); sh.geometry.userData.own = true; sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.set(size, size * 1.5, 1); sh.renderOrder = 1; o.add(sh); }
  /** One moment in the life of the pen: eat or look around for a while, then stroll to another spot near home. */
  private live(T: number, dt: number) {
    for (const f of this.flock) {
      const b = f.a.userData.beast!, p = f.a.position;
      if (f.to) {
        const dx = f.to.x - p.x, dz = f.to.z - p.z, d = Math.hypot(dx, dz), v = f.a.userData.beast!.pace * 0.8;
        turn(f.a, Math.atan2(dx, dz), Math.min(1, dt * 5));
        if (d < 0.04) { f.to = null; f.until = T + 4 + Math.random() * 6; f.eats = Math.random() < 0.7; }
        else { const k = Math.min(1, (v * dt) / d); p.x += dx * k; p.z += dz * k; }
        b.go(v, T);
      } else {
        b.play(f.eats ? 'eat' : 'idle', T);
        if (T > f.until) {
          const r = Math.random() * 6.283, l = 0.15 + Math.random() * 0.25, to = f.home.clone().add(new THREE.Vector3(Math.cos(r) * l, 0, Math.sin(r) * l)), room = b.length * 0.9;
          if (this.flock.some((o) => o !== f && o.a.parent === f.a.parent && (o.to ?? o.a.position).distanceTo(to) < Math.max(room, o.a.userData.beast!.length * 0.8))) f.until = T + 0.4; else f.to = to;      // not on top of a friend
        }
      }
      b.pose(T);
    }
  }
  /** Animals that follow stand on the ground under them, not at the height of the child; stepping stones count as ground. */
  private footing(a: THREE.Object3D, kid: THREE.Object3D) {
    const x = Math.floor(a.position.x + N / 2), z = Math.floor(a.position.z + N / 2), y = inside(x, z) && idx(x, z) === FORD ? kid.position.y : this.land.at(a.position.x, a.position.z);
    a.position.y += (y - a.position.y) * 0.35;
  }
  /** The camera follows the explorer unless the child has moved it. */
  private camAfter(o: THREE.Object3D) {
    if (!this.follow) return;
    const k = 1 - Math.exp(-5 * this.dt);
    this.target.x += (o.position.x + Math.sin(this.yaw) * 1.2 - this.target.x) * k; this.target.y += (o.position.z + Math.cos(this.yaw) * 1.2 - this.target.y) * k;
  }
  /** How fast something really moves (units per second), a little smoothed. Ask once per frame. */
  private speedOf(o: THREE.Object3D, T: number): number {
    const g = (o.userData.gait ??= { x: o.position.x, z: o.position.z, T, v: 0 }) as { x: number; z: number; T: number; v: number }, dt = T - g.T;
    if (dt > 0) { const v = Math.hypot(o.position.x - g.x, o.position.z - g.z) / dt; g.v += (Math.min(6, v) - g.v) * Math.min(1, dt * 8); g.x = o.position.x; g.z = o.position.z; g.T = T; }
    return Math.max(0.1, g.v);
  }
  /** An axe in the hands while a person cuts wood. */
  private axe(id: string, a: Adult, on: boolean) {
    let o = this.axes.get(id); if (o && o.parent !== a.bone.hand_r) { o.removeFromParent(); o = undefined; }
    if (on && !o) {
      o = grp(-0.1, -0.03, 0); add(CYL(0.028, 0.034, 0.85, 7), M('#8A5A30'), 0, 0, 0.25, o).rotation.x = Math.PI / 2;
      add(BOX(0.05, 0.1, 0.1), M('#8F989D'), 0, 0, 0.61, o); add(BOX(0.028, 0.11, 0.17), M('#A9B1B5'), 0, -0.1, 0.61, o);
      a.bone.hand_r.add(o); this.axes.set(id, o);
    }
    if (o) o.visible = on;
  }
  private axes = new Map<string, THREE.Object3D>();
  /** Walk or run at the speed something really moves, or stand still. */
  private gait(o: THREE.Object3D, b: Beast, moving: boolean, still: 'idle' | 'eat', T: number) {
    const v = this.speedOf(o, T);
    if (moving) b.go(v, T); else b.play(still, T);
    b.pose(T);
  }

  /* ---------- the hut plan on the ground, and inside the hut ---------- */
  private draftG: THREE.Group | null = null;
  private draftKey = '';
  setDraft(d: Draft | null) {
    drop(this.draftG); this.draftG = null;
    this.land.grid.value = d ? 1 : 0;
    const key = d ? JSON.stringify([d.x, d.z, d.shape]) : '';
    if (key !== this.draftKey) {                             // the grass and trees make room for the floor
      this.draftKey = key; const real = this.decorItems.filter((p) => p.id !== 'draft');
      this.buildDecor(d ? [...real, { id: 'draft', kind: 'hut', x: d.x, z: d.z, r: 0, ...d.shape }] : real); this.rn.shadowMap.needsUpdate = true;
    }
    if (d) {
      const g = draftModel(d), y = TOP[this.t.h[idx(d.x, d.z)] as Level], c = tileCenter(d.x, d.z); g.position.set(c.x - 0.5, y, c.z - 0.5);
      this.draftG = g; this.scene.add(g);
    }
    this.kick();
  }
  private insideId: string | null = null;
  private roofPart() { return this.insideId ? this.itemsG.getObjectByName(this.insideId)?.getObjectByName('roof') ?? null : null; }
  /** Go into a hut: the roof lifts off and the camera comes down. `null` = out again, the roof comes back. */
  enter(id: string | null): Promise<void> {
    const out = this.roofPart();
    if (!id) { this.insideId = null; if (out) { out.visible = true; } this.rn.shadowMap.needsUpdate = true; this.kick(); return Promise.resolve(); }
    this.insideId = id;
    const roof = this.roofPart(); if (!roof) return Promise.resolve();
    const y0 = roof.position.y, t0 = performance.now(), ms = still() ? 1 : 900;
    return new Promise((done) => {
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms); roof.position.y = y0 + k * k * 4;
        if (k < 1) { this.kick(); requestAnimationFrame(step); return; }
        roof.visible = false; roof.position.y = y0; this.rn.shadowMap.needsUpdate = true; this.kick(); done();
      };
      step();
    });
  }
  private roomG: THREE.Group | null = null;
  /**
   * The furniture in the open hut, and the half-metre squares the piece in hand would cover (green: it fits).
   * Squares are counted from the hut's north-west corner before it was turned.
   */
  setRoom(hut: Placed | null, pieces: Piece[] = [], hint: [number, number][] = [], ok = true) {
    drop(this.roomG); this.roomG = null;
    if (hut) {
      const s = { w: hut.w ?? 2, d: hut.d ?? 2, cells: hut.cells }, t = turnedSize('hut', hut.r, hut), g = grp(), still = grp(0, 0, 0, g);
      const c = tileCenter(hut.x, hut.z); g.position.set(c.x - 0.5 + t.w / 2, TOP[this.t.h[idx(hut.x, hut.z)]] + 0.01, c.z - 0.5 + t.d / 2); g.rotation.y = hut.r * (Math.PI / 2);
      for (const p of pieces) still.add(pieceModel(p, s));
      bake(still);
      const m = new THREE.MeshBasicMaterial({ color: ok ? '#58D07A' : '#F0604D', transparent: true, opacity: 0.5, depthWrite: false, depthTest: false });
      for (const [x, z] of hint) { const q = add(geo('hint', () => new THREE.PlaneGeometry(0.46, 0.46)), m, -s.w / 2 + x / 2 + 0.25, 0.1, -s.d / 2 + z / 2 + 0.25, g); q.rotation.x = -Math.PI / 2; q.renderOrder = 4; }
      this.roomG = g; this.scene.add(g);
    }
    this.rn.shadowMap.needsUpdate = true; this.kick();
  }

  private model(kind: Kind, x: number, z: number, r: Turn, mo?: ModelOpts, size?: Size): THREE.Group {
    const o = BUILD[kind](kind === 'hut' && size?.w && !mo?.house ? { house: { w: size.w, d: size.d ?? size.w, cells: size.cells, pitch: 45, layers: 2, walls: 1, roof: 1 } } : mo), { w, d } = turnedSize(kind, r, size);
    const c = tileCenter(x, z);
    o.position.set(c.x - 0.5 + w / 2, TOP[this.t.h[idx(x, z)]] ?? 0, c.z - 0.5 + d / 2);
    o.rotation.y = r * (Math.PI / 2);
    return o;
  }

  setGhost(g: Ghost | null) {
    drop(this.ghostG); this.ghostG = grp(); this.scene.add(this.ghostG);
    this.land.grid.value = g ? 1 : 0;
    if (g) {
      const o = this.model(g.kind, g.x, g.z, g.r, undefined, g);
      const gm = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });
      o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = gm; m.castShadow = false; } });
      this.ghostG.add(o);
      const mark = new THREE.MeshBasicMaterial({ color: g.ok ? '#22C55E' : '#EF4444', transparent: true, opacity: 0.55, depthWrite: false });
      for (const [tx, tz] of footprint(g.kind, g.x, g.z, g.r, g)) {
        const l = inside(tx, tz) ? this.t.h[idx(tx, tz)] : 0, c = tileCenter(tx, tz);
        const p = add(new THREE.PlaneGeometry(0.94, 0.94), mark, c.x, Math.max(TOP[l], 0.06) + 0.02, c.z, this.ghostG);
        p.rotation.x = -Math.PI / 2;
      }
    }
    this.kick();
  }

  /* ---------- people, the shelter, time of day ---------- */
  /** Put a person on a tile (about a quarter of a tile wide). `face` turns them toward another tile. */
  setPerson(id: string, look: Partial<Look> | null, x: number, z: number, face?: [number, number]) {
    let e = this.people.get(id);
    if (!look) { if (e) { drop(e.p); this.people.delete(id); this.kick(); } return; }
    if (!e || JSON.stringify(e.p.userData.look) !== JSON.stringify(look)) {
      e = this.dress(id, look);
    }
    const c = tileCenter(x, z), l = inside(x, z) ? this.t.h[idx(x, z)] : 1;
    e.p.position.set(c.x, TOP[l as Level] ?? TOP[1], c.z);
    // turn halfway between the thing they look at and the camera, so faces stay visible
    const toCam = this.yawGoal, toFace = face ? (() => { const f = tileCenter(face[0], face[1]); return Math.atan2(f.x - c.x, f.z - c.z); })() : toCam;
    e.p.rotation.y = toCam + Math.atan2(Math.sin(toFace - toCam), Math.cos(toFace - toCam)) * 0.35;
    this.kick();
  }
  /** In a scene: turn right to a tile and do something with the hands (null = stand). */
  doing(id: string, move: Move | null, toward?: [number, number]) { const e = this.people.get(id); if (!e) return; e.hold = move ?? undefined; if (toward) { const c = tileCenter(...toward); e.p.rotation.y = Math.atan2(c.x - e.p.position.x, c.z - e.p.position.z); } this.kick(); }
  /** Build a person in their clothes (again when the clothes change or have just loaded). */
  private dress(id: string, look: Partial<Look>) {
    const old = this.people.get(id); if (old) drop(old.p);
    const p = buildPerson(look, true); bake(p, false); p.scale.setScalar(p.userData.who === 'kid' ? 0.42 : p.userData.adult ? 0.36 : id === 'kid' ? 0.29 : 0.33);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), blobMat()); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.05; sh.renderOrder = 1; p.add(sh);
    const e = { ...(old ?? { wave: 0 }), p }; this.people.set(id, e); this.scene.add(p);
    return e;
  }
  /** Walk a person from one tile to another and back, `trips` times. Resolves when they are home again. */
  /**
   * Walk to a place and back, `trips` times. With a prop, each trip is: walk out, work there (chop or cut, arms
   * swinging), then walk back carrying a log or a reed bundle on the shoulder.
   */
  walkPerson(id: string, from: [number, number], to: [number, number], trips: number, leg = 800, prop?: 'log' | 'reeds'): Promise<void> {
    const e = this.people.get(id);
    if (!e || trips <= 0 || still()) return Promise.resolve();
    const at = (x: number, z: number) => { const c = tileCenter(x, z); c.y = TOP[(inside(x, z) ? this.t.h[idx(x, z)] : 1) as Level]; return c; };
    const home = e.p.position.clone();
    this.walks.push({ id, a: at(to[0], to[1]), b: at(from[0], from[1]), t0: performance.now(), leg, trips, prop });
    this.kick();
    const per = prop ? 2 + CHOP / leg : 2;
    return new Promise((r) => setTimeout(() => { e.p.position.copy(home); this.showProp(id, null); this.kick(); r(); }, trips * leg * per + 60));
  }
  /** A log or a bundle of reeds on a person's shoulder (made once, then shown or hidden). */
  private showProp(id: string, kind: 'log' | 'reeds' | null) {
    const e = this.people.get(id); if (!e) return;
    let pr = this.props.get(id);
    if (kind && (!pr || pr.userData.kind !== kind || pr.parent !== e.p)) {
      if (pr) pr.removeFromParent();
      const kid = e.p.userData.who === 'kid', real = !!e.p.userData.adult; pr = kid ? grp(-0.25, 1.03, 0.1, e.p) : real ? grp(-0.34, 1.62, 0.12, e.p) : grp(0.32, 1.3, 0, e.p); if (kid) pr.scale.setScalar(0.8); pr.userData.kind = kind;
      const m = add(kind === 'log' ? CYL(0.1, 0.1, 1.7, 7) : CYL(0.16, 0.12, 1.3, 7), M(kind === 'log' ? '#A86A3A' : '#E2B85C'), 0, 0, 0, pr);
      m.rotation.x = Math.PI / 2 - 0.25;
      if (kind === 'reeds') add(TOR(0.15, 0.025, 4, 10), M('#8A6A2E'), 0, 0, 0.1, pr).rotation.x = 0.25;   // the rope tie
      this.props.set(id, pr);
    }
    if (pr) pr.visible = !!kind;
  }
  /** Small labels over placed things (water levels, moods). */
  setBadges(b: Record<string, string>) {
    for (const [id, a] of this.anchors) {
      let s = a.el.querySelector('span');
      const txt = b[id];
      if (!txt) { s?.remove(); continue; }
      if (!s) { s = document.createElement('span'); s.className = 'badge'; a.el.append(s); }
      s.textContent = txt;
    }
  }

  /** Wave an arm for about two seconds. */
  wave(id: string) { const e = this.people.get(id); if (e) { e.wave = performance.now() + 2200; this.kick(); } }

  private at(i: number): THREE.Vector3 { const x = i % N, z = (i / N) | 0, c = tileCenter(x, z); c.y = TOP[this.t.h[i] as Level] ?? TOP[1]; if (i === FORD) c.y -= 0.02; return c; }
  /**
   * Walk a person along tiles (each next to the one before), legs swinging; `step` is called on each tile reached.
   * The camera follows the explorer ('kid') unless the child pans. Resolves on the last tile.
   */
  walkPath(id: string, tiles: number[], step?: (i: number) => void, ms = 330): Promise<void> {
    const e = this.people.get(id);
    if (!e || !tiles.length) return Promise.resolve();
    e.route?.done();
    const reduce = still();
    if (reduce) { const last = tiles[tiles.length - 1]; tiles.forEach((i) => step?.(i)); e.p.position.copy(this.at(last)); if (this.mates.pet.called) this.petTo(last); this.kick(); return Promise.resolve(); }
    if (id === 'kid') this.follow = true;
    return new Promise((done) => {
      const r: Route = { pts: [e.p.position.clone(), ...tiles.map((i) => this.at(i))], tiles, k: 0, t0: performance.now(), ms, step, done: () => { if (r.ended) return; r.ended = true; if (e.route === r) e.route = undefined; done(); } };
      e.route = r;
      this.kick();
    });
  }
  /** Stop a walk where the person is (a new tap). */
  stopWalk(id: string) { const e = this.people.get(id); e?.route?.done(); }
  /** Where a person stands (tile), or null. */
  tileOf(id: string): number | null {
    const e = this.people.get(id); if (!e) return null;
    const x = Math.floor(e.p.position.x + N / 2), z = Math.floor(e.p.position.z + N / 2);
    return inside(x, z) ? idx(x, z) : null;
  }

  /* ---------- the pad: walking and jumping ---------- */
  /** Walk the explorer while the pad is pushed (right, up; up to 1 each); (0, 0) stops. */
  steer(x: number, y: number) {
    if (!x && !y) { if (this.stick) { this.stick = null; this.ev.parked(); } return; }
    if (this.stick) { this.stick.x = x; this.stick.y = y; this.kick(); return; }
    if (!this.people.has('kid') || !this.ev.mayDrive()) return;
    this.stopWalk('kid'); this.fly = null; this.follow = true;
    this.stick = { x, y, t0: performance.now(), held: 0, told: false };
    this.kick();
  }
  /** One frame of walking with the pad. True while the explorer really moves. */
  private drive(p: THREE.Object3D, now: number): boolean {
    const st = this.stick; if (!st) return false;
    if (!this.ev.mayDrive()) { this.stick = null; return false; }
    this.need = Math.max(this.need, 2);
    const hard = Math.min(1, Math.hypot(st.x, st.y)), top = hard > 0.8 ? STROLL + (RUN - STROLL) * Math.min(1, (now - st.t0) / 700) : STROLL * (0.5 + hard / 2);
    const d = toWorld(st.x, st.y, this.yaw), l = Math.hypot(d.x, d.z) || 1, go = top * this.dt, from = tileAt(p.position.x, p.position.z);
    const q = step(p.position.x, p.position.z, (d.x / l) * go, (d.z / l) * go, (to, here) => ((to !== FORD && here !== FORD) || Math.abs(to - here) === 1) && this.ev.open(to));
    const moved = Math.hypot(q.x - p.position.x, q.z - p.position.z), to = tileAt(q.x, q.z);
    p.position.x = q.x; p.position.z = q.z; p.position.y = this.feetY(q.x, q.z);
    turn(p, Math.atan2(d.x, d.z), 1 - Math.exp(-12 * this.dt));
    if (go > 0 && moved < go * 0.15) {
      st.held += this.dt;
      if (st.held > 0.5 && !st.told) { st.told = true; const a = tileAt(q.x + d.x / l, q.z + d.z / l); if (a >= 0) this.ev.stuck(a); }
    } else st.held = 0;
    if (to !== from && to >= 0) this.ev.entered(to);
    return moved > go * 0.15;
  }
  /** The height of the ground under someone's feet; the stepping stones stand out of the water. */
  private feetY(x: number, z: number): number {
    const f = this.at(FORD), k = Math.abs(x - f.x);
    if (Math.abs(z - f.z) > 0.5 || k > 1) return this.land.at(x, z);
    return f.y + (this.land.at(f.x + Math.sign(x - f.x || 1), f.z) - f.y) * k;
  }
  /** A hop on the spot, or in the middle of a run. */
  jump(): boolean {
    const now = performance.now();
    if (!this.people.has('kid') || now - this.hopAt < JUMP.all * 1000) return false;
    this.hopAt = now; this.kick(); return true;
  }

  /* ---------- the animals that come along ---------- */
  /** Call an animal (it runs to the explorer along `path` and stays with them), or let it go its own way. */
  call(who: Friend, on: boolean, path: number[] = []) {
    const m = this.mates[who], a = who === 'pet' ? this.pet?.a : this.donkey?.a;
    m.called = on; m.home = m.to = null; m.route = undefined;
    if (on && a && path.length > 2 && !still()) {
      const tiles = path.slice(-22, -1); if (path.length > 23) a.position.copy(this.at(path[path.length - 23]));      // very far away: it is already on its way
      m.route = { pts: [a.position.clone(), ...tiles.map((i) => this.at(i))], tiles, k: 0, t0: performance.now(), ms: who === 'pet' ? 170 : 230, done: () => { m.route = undefined; } };
    }
    if (on && who === 'pet') this.petJoy();
    this.kick();
  }
  called(who: Friend) { return this.mates[who].called; }
  /** A scene needs an animal: it is there, or comes running from just out of sight. */
  bring(who: Friend) {
    const m = this.mates[who], a = who === 'pet' ? this.pet?.a : this.donkey?.a, kid = this.people.get('kid')?.p; if (!a || !kid) return;
    m.needed = true; m.to = null;
    const far = (p: THREE.Vector3) => Math.hypot(p.x - a.position.x, p.z - a.position.z);
    if (!m.route && far(kid.position) > 8) {
      let best: THREE.Vector3 | null = null;
      for (let k = 0; k < 16; k++) { const w = (k / 16) * Math.PI * 2, i = tileAt(kid.position.x + Math.sin(w) * 5.5, kid.position.z + Math.cos(w) * 5.5); if (i >= 0 && this.ev.open(i)) { const p = this.at(i); if (!best || far(p) < far(best)) best = p; } }
      a.position.copy(best ?? kid.position);
    }
    this.kick();
  }
  /** The scene is over: animals that were not called go their own way again, from where they are. */
  release() { for (const m of Object.values(this.mates)) if (m.needed) { m.needed = false; m.home = m.to = null; } }
  tileOfFriend(who: Friend): number | null { const a = who === 'pet' ? this.pet?.a : this.donkey?.a, i = a ? tileAt(a.position.x, a.position.z) : -1; return i < 0 ? null : i; }
  /** One frame of an animal's walk: along its way, after the explorer, or strolling and resting near where it was left. */
  private roam(who: Friend, a: Animal, kid: THREE.Object3D, now: number, T: number): boolean {
    const m = this.mates[who], pet = who === 'pet';
    if (m.route) { this.need = Math.max(this.need, 2); return this.stepRoute(m.route, a, now); }
    if (m.called || m.needed) {
      const d = (pet ? beside(kid, 0.3, 0.42) : beside(kid, 0.85, -0.6)).sub(a.position); d.y = 0;
      const dist = d.length(); if (dist <= (pet ? 0.12 : 0.15)) return false;
      a.position.addScaledVector(d.normalize(), Math.min(dist, (pet ? 1.6 + dist * 2.4 : 1.2 + dist * 2) * this.dt));           // quicker when left behind
      this.footing(a, kid); turn(a, Math.atan2(d.x, d.z), pet ? 0.25 : 0.2);
      this.need = Math.max(this.need, 2);
      return true;
    }
    const home = (m.home ??= a.position.clone());
    if (m.to) {
      const dx = m.to.x - a.position.x, dz = m.to.z - a.position.z, d = Math.hypot(dx, dz), go = (a.userData.beast ? a.userData.beast.pace * 0.8 : 0.5) * this.dt;
      if (d < 0.05) { m.to = null; m.until = T + 5 + Math.random() * 8; return false; }
      a.position.x += (dx / d) * Math.min(d, go); a.position.z += (dz / d) * Math.min(d, go);
      this.footing(a, kid); turn(a, Math.atan2(dx, dz), Math.min(1, this.dt * 5));
      return true;
    }
    if (T > m.until) {
      const w = Math.random() * 6.283, r = 0.5 + Math.random() * (pet ? 1.3 : 0.9), to = new THREE.Vector3(home.x + Math.cos(w) * r, 0, home.z + Math.sin(w) * r), i = tileAt(to.x, to.z), h = tileAt(a.position.x, a.position.z);
      if (i >= 0 && (i === h || this.ev.open(i)) && i !== FORD) m.to = to; else m.until = T + 0.5;
    }
    return false;
  }

  /** The animal friend. */
  setPet(kind: Pet | null, tile?: number) {
    if (this.pet) { drop(this.pet.a); this.pet = null; }
    if (kind) {
      const a = buildAnimal(kind); this.scene.add(a); if (a.userData.beast) this.ground0(a, 0.34);
      this.pet = { a, joy: 0, moving: false };
      if (tile !== undefined) a.position.copy(this.at(tile));
      a.rotation.y = this.yawGoal;
    }
    Object.assign(this.mates.pet, { home: null, to: null, route: undefined });
    this.kick();
  }
  /** Put the pet on a tile next to the explorer. */
  petTo(tile: number) { if (this.pet) { const p = this.at(tile); p.x += 0.35; p.z += 0.3; this.pet.a.position.copy(p); Object.assign(this.mates.pet, { home: null, to: null, route: undefined }); this.kick(); } }
  /** A happy hop and a wagging tail for two seconds. */
  petJoy() { if (this.pet) { this.pet.joy = performance.now() + 2000; this.kick(); } }
  /** Walk the pet alone along tiles (for the story: it runs out of the boat). */
  petWalk(tiles: number[], ms = 260): Promise<void> {
    const p = this.pet; if (!p || !tiles.length) return Promise.resolve();
    this.mates.pet.route = undefined; this.mates.pet.home = this.mates.pet.to = null;
    return new Promise((done) => { const r: Route = { pts: [p.a.position.clone(), ...tiles.map((i) => this.at(i))], tiles, k: 0, t0: performance.now(), ms, done: () => { if (r.ended) return; r.ended = true; if (p.route === r) p.route = undefined; done(); } }; p.route = r; this.kick(); });
  }

  /** 0 = day, 1 = night; a campfire when there is one; `grey` = rain clouds over it (0..1). */
  setSky(k: number, fireAt?: { x: number; z: number }, grey = 0) {
    this.mood = { sky: [k, fireAt, grey], berth: this.mood.berth };
    if (fireAt) { const f = this.at(idx(fireAt.x, fireAt.z)); f.y += 0.4; this.light0.fireAt(f); } else if (k <= 0) this.light0.fireAt(null);
    this.light0.set(k, grey); this.clouds.dusk(this.light0.k);
    this.rn.shadowMap.needsUpdate = true; this.kick();
  }

  /** Glide the camera to a tile and distance (ms = 0 jumps). */
  flyTo(x: number, z: number, dist: number, ms = 1200) {
    // portrait screens: further back, and the subject a little higher so the mentor bubble does not cover it
    const tall = this.cam.aspect < 0.8;
    if (tall) dist *= 1.45;
    const c = tileCenter(x, z), to = new THREE.Vector3(), up = dist * (tall ? 0.13 : 0.07);
    to.set(c.x + Math.sin(YAW) * up, dist, c.z + Math.cos(YAW) * up);          // towards the camera, so it stays in the middle
    if (ms <= 0 || still()) { this.target.set(to.x, to.z); this.dist = dist; this.fly = null; this.yaw = this.yawGoal = YAW; this.kick(); return; }
    this.yawGoal = nearTurn(YAW, this.yaw); this.stick = null;              // scenes are staged for this side
    this.fly = { from: new THREE.Vector3(this.target.x, this.dist, this.target.y), to, t0: performance.now(), ms };
    this.kick();
  }

  /* ---------- camera ---------- */
  private soft = false;
  /** Fewer pixels and no shadows at once, in the middle of a scene: the view stays the same one, and the next one is built light. */
  soften() { this.soft = true; this.scene.traverse((o) => { if (o instanceof THREE.Light) o.castShadow = false; }); this.fit(); }
  private fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.rn.setPixelRatio(Math.min(devicePixelRatio || 1, look.light || this.soft ? 0.85 : 2));
    this.rn.setSize(w, h, false);
    this.cam.aspect = w / h;
    // portrait screens need the camera further back to show the same width of island
    this.cam.updateProjectionMatrix();
    this.kick();
  }

  private lean = { k: 0, to: 0, pitch: 0, up: 0.5 };
  /** For a scene: come down to the eyes of the hero and look at something `up` metres above the ground (null = back to the view from above). */
  gaze(pitch: number | null, up = 0.5, now = false) { const l = this.lean; l.to = pitch === null ? 0 : 1; if (pitch !== null) { l.pitch = THREE.MathUtils.degToRad(pitch); l.up = up; } if (now || still()) l.k = l.to; this.kick(); }
  private placeCam() {
    const clampT = N / 2 - 2;
    this.target.x = THREE.MathUtils.clamp(this.target.x, -clampT, clampT);
    this.target.y = THREE.MathUtils.clamp(this.target.y, -clampT, clampT);
    this.dist = THREE.MathUtils.clamp(this.dist, this.insideId || this.paint ? 4 : this.lean.to ? 3 : 6, this.cam.aspect < 0.8 ? 96 : 62);
    const pt = this.insideId || this.paint ? THREE.MathUtils.degToRad(56) : THREE.MathUtils.lerp(pitchAt(this.dist), this.lean.pitch, this.lean.k), c = Math.cos(pt) * this.dist, eye = THREE.MathUtils.lerp(0.5, this.lean.up, this.lean.k);
    const yaw = this.insideId || this.paint ? YAW : this.yaw;                  // rooms and drawings are always seen from the same side
    this.cam.position.set(this.target.x + c * Math.sin(yaw), Math.sin(pt) * this.dist + eye, this.target.y + c * Math.cos(yaw));
    if (yaw !== this.turned) { this.turned = yaw; this.onTurn?.(yaw); }
    this.cam.lookAt(this.target.x, eye, this.target.y);
    const fog = this.scene.fog as THREE.Fog; fog.near = this.dist + 14; fog.far = this.dist + 85;
    this.light0.dome.position.copy(this.cam.position);
    if (this.natureG && (Math.hypot(this.cullAt.x - this.target.x, this.cullAt.y - this.target.y) > 2.5 || Math.abs(this.cullAt.z / this.dist - 1) > 0.12 || Math.abs(this.cullYaw - yaw) > 0.2)) {
      this.cullYaw = yaw;
      const wide = Math.max(1, this.cam.aspect);
      this.cullAt.set(this.target.x, this.target.y, this.dist);
      this.nature!.cull(this.natureG, this.target.x - this.dist * 0.18 * Math.sin(yaw), this.target.y - this.dist * 0.18 * Math.cos(yaw), 6 + this.dist * 0.62 * wide, this.dist > (look.light ? 22 : 34) ? 0 : 5 + this.dist * (look.light ? 0.25 : 0.4) * wide, this.dist > 15 || look.light ? 0.45 : 1, this.open);
      this.rn.shadowMap.needsUpdate = true;
    }
    if (this.light0.follow(this.target.x, this.target.y, this.dist)) this.rn.shadowMap.needsUpdate = true;
  }

  private open: { x: number; z: number; r: number } | null = null;
  /** While the child draws the hut, bushes and trees around it do not hide the ground. */
  setClearing(x: number, z: number, r: number) { const c = tileCenter(x, z); this.open = r ? { x: c.x, z: c.z, r } : null; this.cullAt.set(1e9, 0, 0); this.kick(); }
  private cullAt = new THREE.Vector3(1e9, 0, 0); private cullYaw = 0;
  zoomBy(k: number) { this.dist *= k; this.kick(); }
  /** Turn the island clockwise on the screen (degrees). */
  turnBy(deg: number) { this.fly = null; this.yawGoal += THREE.MathUtils.degToRad(deg); if (still()) this.yaw = this.yawGoal; this.kick(); }
  /** North to the top of the screen, like on the map. */
  northUp() { this.fly = null; this.yawGoal = nearTurn(0, this.yaw); this.kick(); }
  /** Move the picture while a camera button is held (right, up); (0, 0) stops. */
  slide(x: number, y: number) { this.glide = x || y ? { x, y } : null; if (this.glide) { this.fly = null; this.follow = false; } this.kick(); }
  centerOn(x: number, z: number) { const c = tileCenter(x, z); this.target.set(c.x, c.z); this.kick(); }
  /** Show the whole island (first view; portrait needs more distance). */
  overview() {
    // the whole island across the screen width (portrait) or its height (landscape)
    const vf = THREE.MathUtils.degToRad(this.cam.fov) / 2, hf = Math.atan(Math.tan(vf) * this.cam.aspect);
    this.target.set(this.cam.aspect < 0.8 ? 1.5 : 0.5, 1.5);
    this.dist = Math.max(21 / Math.tan(hf), 15 / Math.tan(vf));
    this.kick();
  }
  camState() { return { x: this.target.x, z: this.target.y, dist: this.dist, yaw: this.yawGoal }; }
  setCam(c: { x: number; z: number; dist: number; yaw?: number }) { this.fly = null; if (c.yaw !== undefined) this.yaw = this.yawGoal = c.yaw; this.target.set(c.x, c.z); this.dist = c.dist; this.kick(); }

  /** The tile under a screen point: test the top of each height, highest first. */
  pick(clientX: number, clientY: number): [number, number] | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.cam);
    const hit = new THREE.Vector3();
    for (const l of [3, 2, 1] as Level[]) {
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP[l]), hit)) continue;
      const x = Math.floor(hit.x + N / 2), z = Math.floor(hit.z + N / 2);
      if (inside(x, z) && this.t.h[idx(x, z)] === l) return [x, z];
    }
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05), hit)) {
      const x = Math.floor(hit.x + N / 2), z = Math.floor(hit.z + N / 2);
      return [x, z];
    }
    return null;
  }

  private ground(clientX: number, clientY: number) { const g = this.groundAt(clientX, clientY, 0.5); return g && { x: g[0], z: g[1] }; }

  /** Screen position of a tile's centre (for tests and tips). */
  tileToScreen(x: number, z: number): { x: number; y: number } {
    this.placeCam(); this.cam.updateMatrixWorld();
    const c = tileCenter(x, z); c.y = TOP[this.t.h[idx(x, z)]] ?? 0;
    const v = c.project(this.cam), r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  /* ---------- input: pan, pinch, wheel, tap, ghost drag ---------- */
  ghostAt: ((x: number, z: number) => boolean) | null = null;
  /**
   * Drawing on the ground (the hut plan, furniture): one finger paints instead of moving the camera; two fingers still
   * zoom and pan. Gets the point in map metres (a tile's middle is .5) and whether the finger just went down.
   */
  paint: ((x: number, z: number, down: boolean) => void) | null = null;
  paintY = TOP[2];
  private groundAt(clientX: number, clientY: number, y: number): [number, number] | null {
    const r = this.canvas.getBoundingClientRect(), ray = new THREE.Raycaster(), hit = new THREE.Vector3();
    ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), this.cam);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), hit) ? [hit.x + N / 2, hit.z + N / 2] : null;
  }
  /** Screen position of a point in map metres (for tests). */
  pointToScreen(x: number, z: number, y = this.paintY): { x: number; y: number } {
    this.placeCam(); this.cam.updateMatrixWorld();
    const v = new THREE.Vector3(x - N / 2, y, z - N / 2).project(this.cam), r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  private bindInput() {
    bindHands(this.canvas, {
      ground: (x, y) => this.ground(x, y), tile: (x, y) => this.pick(x, y), onGhost: ([x, z]) => !!this.ghostAt?.(x, z),
      painting: () => !!this.paint, paint: (x, y, down) => { const g = this.groundAt(x, y, this.paintY); if (g) this.paint?.(g[0], g[1], down); },
      mayTurn: () => !this.paint && !this.insideId, turn: (by) => { this.fly = null; this.yaw = this.yawGoal = this.yaw + by; this.kick(); },
      zoom: (k) => this.zoomBy(k), pan: (dx, dz) => { this.follow = false; this.target.x -= dx; this.target.y -= dz; this.placeCam(); this.cam.updateMatrixWorld(); this.kick(); },
      dragGhost: ([x, z]) => this.ev.dragGhost(x, z), tap: ([x, z]) => this.ev.tapTile(x, z), touched: () => this.kick(),
    });
  }

  /* ---------- drawing ---------- */
  /** Last time anything changed or the child touched the island; gentle idle life sleeps 20 s after it (battery). */
  private woke = performance.now();
  private lived = 0;
  private dt = 0.016;                                          // seconds since the frame before
  kick() { this.woke = performance.now(); this.need = Math.max(this.need, 2); if (!this.raf) this.raf = requestAnimationFrame((n) => this.loop(n)); }

  private loop(now: number) {
    this.raf = 0;
    if (!this.visible) return;
    const reduce = still();
    const idle = !reduce && (!look.light || this.people.size > 0) && now - this.woke < 20000;   // gentle life, then sleep to save battery
    const gap = this.need > 0 ? 0 : 66;
    if (idle && this.need <= 0 && now - this.lastFrame < gap) { this.raf = requestAnimationFrame((n) => this.loop(n)); return; }
    if (!look.light && this.need > 0 && this.lastFrame && now - this.lastFrame < 200 && this.pace.add(now - this.lastFrame)) this.ev.slow();
    this.lastFrame = now;
    const T = (now - this.t0) / 1000;
    if (idle) {
      this.windT.value = T;
      if (this.tower && this.glow >= 0.3) this.tower.userData.beam.rotation.y = T * 0.35;
      this.animals.forEach((a, i) => { a.position.y = Math.max(0, Math.sin(T * 2.2 + i * 1.7)) * 0.03; a.rotation.y += Math.sin(T * 0.5 + i) * 0.004; });
    }
    if (this.flock.length && (idle || this.need > 0)) this.live(T, Math.min(0.1, T - this.lived));
    this.dt = Math.min(0.1, Math.max(0, T - this.lived)); this.lived = T;
    if (this.millG && (idle || this.need > 0)) { const s = this.millG.getObjectByName('sails'); if (s) s.rotation.z = 0.35 - T * 0.9; }
    if (this.home?.tick(T, this.dt)) this.need = Math.max(this.need, 2);
    if (this.fly) {
      const k = Math.min(1, Math.max(0, (now - this.fly.t0) / this.fly.ms)), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const v = this.fly.from.clone().lerp(this.fly.to, e);
      this.target.set(v.x, v.z); this.dist = v.y;
      if (k >= 1) this.fly = null; else this.need = Math.max(this.need, 2);
    }
    if (Math.abs(this.yawGoal - this.yaw) > 0.002) { this.yaw += (this.yawGoal - this.yaw) * (1 - Math.exp(-7 * this.dt)); this.need = Math.max(this.need, 2); } else this.yaw = this.yawGoal;
    if (this.lean.k !== this.lean.to) { const l = this.lean; l.k += (l.to - l.k) * (1 - Math.exp(-2.6 * this.dt)); if (Math.abs(l.to - l.k) < 0.004) l.k = l.to; this.need = Math.max(this.need, 2); }
    if (this.glide) { const w = toWorld(this.glide.x, this.glide.y, this.yaw), k = this.dist * 0.75 * this.dt; this.target.x += w.x * k; this.target.y += w.z * k; this.need = Math.max(this.need, 2); }
    const tripPose = new Map<string, 'walk' | 'chop'>();
    this.walks = this.walks.filter((w) => {
      const e = this.people.get(w.id); if (!e) return false;
      const t = Math.max(0, (now - w.t0) / w.leg);
      if (!w.prop) {
        const k = Math.floor(t);
        if (k >= w.trips * 2) return false;
        const f = t - k, [p, q] = k % 2 ? [w.b, w.a] : [w.a, w.b];
        e.p.position.lerpVectors(p, q, f);
        e.p.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
        tripPose.set(w.id, 'walk');
      } else {
        const work = CHOP / w.leg, trip = Math.floor(t / (2 + work)), u = t - trip * (2 + work);      // out, one full swing of the axe, back
        if (trip >= w.trips) return false;
        if (u < 1) { e.p.position.lerpVectors(w.b, w.a, u); e.p.rotation.y = Math.atan2(w.a.x - w.b.x, w.a.z - w.b.z); tripPose.set(w.id, 'walk'); this.showProp(w.id, null); }
        else if (u < 1 + work) { e.p.position.copy(w.a); tripPose.set(w.id, 'chop'); }
        else { e.p.position.lerpVectors(w.a, w.b, u - 1 - work); e.p.rotation.y = Math.atan2(w.b.x - w.a.x, w.b.z - w.a.z); tripPose.set(w.id, 'walk'); this.showProp(w.id, w.prop); }
      }
      this.need = Math.max(this.need, 2);
      return true;
    });
    for (const [id, e] of this.people) {
      const u = e.p.userData, waving = now < e.wave;
      const pose = tripPose.get(id);
      const moving = (!!e.route && this.stepRoute(e.route, e.p, now)) || pose === 'walk' || (id === 'kid' && this.drive(e.p, now));
      const hop = id === 'kid' ? (now - this.hopAt) / 1000 : 9, up = jumpHeight(hop) / e.p.scale.y, hopping = hop < (moving ? JUMP.crouch + JUMP.air : JUMP.all);
      if (hopping) this.need = Math.max(this.need, 2);
      if (u.adult) {
        const load = !!this.props.get(id)?.visible, tool = pose === 'chop' ? this.walks.find((w) => w.id === id)?.prop : undefined;
        u.adult.root.position.y = up;
        if (hopping) { this.speedOf(e.p, T); u.adult.play('jump', T); } else if (moving) u.adult.go(this.speedOf(e.p, T) / e.p.scale.x, T, load ? 'carry' : 'walk'); else { this.speedOf(e.p, T); u.adult.play(tool === 'reeds' ? 'fix' : pose === 'chop' ? 'chop' : waving ? 'wave' : e.hold ?? 'idle', T); }
        this.axe(id, u.adult, tool === 'log');
        u.adult.pose(T);
        if (moving || waving || pose) this.need = Math.max(this.need, 2);
        if (id === 'kid') { if (moving) this.camAfter(e.p); this.petFollow(e.p, now, T); this.donkeyFollow(e.p, now, T); }
        continue;
      }
      if (pose === 'chop') {
        const sw = Math.sin(T * 9);
        u.arms[0].rotation.x = -1.6 + sw * 1.1; u.arms[1].rotation.x = -1.6 + sw * 1.1;
        u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0;
        u.body.position.y = 0;
      } else if (moving) {
        const sw = Math.sin(T * 12);
        u.legs[0].rotation.x = sw * 0.7; u.legs[1].rotation.x = -sw * 0.7;
        u.arms[0].rotation.x = -sw * 0.6; u.arms[1].rotation.x = sw * 0.6;
        u.body.position.y = Math.abs(Math.cos(T * 12)) * 0.06;
        if (id === 'kid') this.camAfter(e.p);
        this.need = Math.max(this.need, 2);
      } else {
        u.legs[0].rotation.x = 0; u.legs[1].rotation.x = 0; u.arms[0].rotation.x = 0;
        u.arms[1].rotation.x = 0;
        u.body.position.y = Math.abs(Math.sin(T * 2.4)) * 0.03;
      }
      u.body.position.y += up;
      u.arms[1].rotation.z = waving ? 2.6 + Math.sin(T * 9) * 0.3 : 0.14;
      u.head.rotation.y = Math.sin(T * 0.7 + e.p.position.x) * 0.2;
      if (waving) this.need = Math.max(this.need, 2);
      if (id === 'kid') { this.petFollow(e.p, now, T); this.donkeyFollow(e.p, now, T); }
    }
    if (this.clouds.tick(now)) this.need = Math.max(this.need, 2);
    if (this.beaconG && (idle || this.need > 0)) { this.beaconG.position.y = this.beaconG.userData.y + Math.abs(Math.sin(T * 3)) * 0.25; this.beaconG.rotation.y = T; this.need = Math.max(this.need, 1); }
    this.placeCam();
    this.rn.render(this.scene, this.cam);
    this.placeAnchors();
    this.frames++;
    this.need--;
    if (idle || this.need > 0) this.raf = requestAnimationFrame((n) => this.loop(n));
  }

  /** Move along a route; returns true while still walking. */
  private stepRoute(r: Route, o: THREE.Object3D, now: number): boolean {
    const t = Math.max(0, (now - r.t0) / r.ms), k = Math.floor(t);      // the frame time can be a little before the walk began
    while (r.k < Math.min(k, r.tiles.length)) {
      const i = r.tiles[r.k]; r.k++; r.step?.(i);
      if (r.ended) { o.position.copy(r.pts[r.k]); return false; }      // stopped on this tile (a find)
    }
    if (r.ended) return false;
    if (k >= r.pts.length - 1) { o.position.copy(r.pts[r.pts.length - 1]); r.done(); return false; }
    const a = r.pts[k], b = r.pts[k + 1], f = t - k;
    o.position.lerpVectors(a, b, f);
    const ford = r.tiles[k] === FORD || (k > 0 && r.tiles[k - 1] === FORD);
    o.position.y = ford ? a.y + (b.y - a.y) * f : this.land.at(o.position.x, o.position.z);   // feet follow the slope
    if (a.x !== b.x || a.z !== b.z) { const want = Math.atan2(b.x - a.x, b.z - a.z), d = Math.atan2(Math.sin(want - o.rotation.y), Math.cos(want - o.rotation.y)); o.rotation.y += d * 0.3; }
    return true;
  }
  private petFollow(kid: THREE.Object3D, now: number, T: number) {
    const p = this.pet; if (!p) return;
    const a = p.a, u = a.userData;
    const own = !p.route && !this.mates.pet.called && !this.mates.pet.needed;                  // its own quiet life does not keep the phone awake
    const moving = p.route ? this.stepRoute(p.route, a, now) : this.roam('pet', a, kid, now, T);
    const joy = now < p.joy;
    if (u.beast) {
      this.gait(a, u.beast, moving, 'idle', T); u.beast.root.position.y = joy ? Math.abs(Math.sin(T * 10)) * 0.08 : 0;
      if ((moving && !own) || joy) this.need = Math.max(this.need, 2);
      return;
    }
    const sw = Math.sin(T * 16);
    u.legs.forEach((l, i) => { l.rotation.x = moving ? (i % 3 === 0 ? sw : -sw) * 0.6 : 0; });
    u.tail.rotation.y = Math.sin(T * (joy ? 20 : 6)) * (joy || !moving ? 0.6 : 0.2);
    u.head.rotation.y = moving ? 0 : Math.sin(T * 0.9) * 0.4;
    const hop = joy ? Math.abs(Math.sin(T * 10)) * 0.08 : 0;
    a.children.forEach((c) => { c.userData.y0 ??= c.position.y; c.position.y = c.userData.y0 + hop; });
    if ((moving && !own) || joy) this.need = Math.max(this.need, 2);
  }

  /** Dusty the donkey: she joins when the child has a rope for a halter. She grazes, and walks along when called. */
  setDonkey(on: boolean, tile?: number) {
    if (this.donkey) { drop(this.donkey.a); this.donkey = null; }
    Object.assign(this.mates.donkey, { home: null, to: null, route: undefined });
    if (on) {
      const a = buildDonkey(); this.scene.add(a); if (a.userData.beast) this.ground0(a, 0.6); this.donkey = { a };
      const k = this.people.get('kid')?.p;
      if (tile !== undefined) a.position.copy(this.at(tile)); else if (k) a.position.set(k.position.x - 0.6, k.position.y, k.position.z - 0.3);
      a.rotation.y = this.yawGoal;
    }
    this.kick();
  }
  private donkeyFollow(kid: THREE.Object3D, now: number, T: number) {
    const d0 = this.donkey; if (!d0) return;
    const a = d0.a, u = a.userData;
    const moving = this.roam('donkey', a, kid, now, T);
    if (u.beast) { this.gait(a, u.beast, moving, T % 14 < 9 ? 'eat' : 'idle', T); return; }                       // grazes when still
    const sw = Math.sin(T * 11);
    u.legs.forEach((l, i) => { l.rotation.x = moving ? (i % 3 === 0 ? sw : -sw) * 0.45 : 0; });
    u.tail.rotation.z = Math.sin(T * 3) * 0.3;
    u.head.rotation.x = moving ? Math.sin(T * 11) * 0.06 : 0.25 + Math.sin(T * 0.8) * 0.1;      // grazes when still
  }

  private damG: THREE.Object3D | null = null;
  /** S4: the dam across the stream at a river tile, with its pond upstream (north). */
  setDam(tile: number | null) {
    if (this.damG) { drop(this.damG); this.damG = null; }
    if (tile !== null) {
      const o = dam(), x = tile % N, z = (tile / N) | 0, c = tileCenter(x, z);
      o.position.set(c.x, TOP[this.t.h[tile] as Level] - 0.12, c.z); this.damG = o; this.scene.add(o);
    }
    this.rn.shadowMap.needsUpdate = true; this.kick();
  }
  /** Two yoked oxen plough a field, row by row. */
  ploughField(x: number, z: number, w: number, d: number): Promise<void> { return plough(this.scene, this.at(idx(x, z)), w, d, () => this.kick()); }

  private placeAnchors() {
    const r = this.canvas.getBoundingClientRect(), lr = this.layer.getBoundingClientRect(), v = new THREE.Vector3();
    for (const a of this.anchors.values()) {
      a.obj.getWorldPosition(v); v.y += a.y; v.project(this.cam);
      const x = r.left - lr.left + ((v.x + 1) / 2) * r.width, y = r.top - lr.top + ((1 - v.y) / 2) * r.height;
      a.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      a.el.hidden = v.z > 1 || x < 0 || y < 0 || x > r.width || y > r.height;
    }
  }

  info() {
    const by: Record<string, number> = {};
    this.scene.children.forEach((c, i) => { let n = 0; c.traverseVisible((o) => { if ((o as THREE.Mesh).isMesh) n++; }); if (n) by[c.name || c.type + i] = n; });
    return { calls: this.rn.info.render.calls, tris: this.rn.info.render.triangles, frames: this.frames, light: look.light, meshes: by, sky: this.light0.k, stars: this.light0.starry };
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.ro.disconnect();
    this.off.forEach((f) => f());
    for (const a of this.anchors.values()) a.el.remove();
    this.home?.dispose(); this.rn.dispose(); this.rn.forceContextLoss();
    this.canvas.remove();
  }
}

export function hasWebGL(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** The pack's rocks are dark; ours are warm grey limestone. */
const STONE = new THREE.Color(3.4, 2.9, 2.5);
/** A place behind and to the side of someone, seen from where they look. */
const beside = (o: THREE.Object3D, back: number, side: number) => { const s = Math.sin(o.rotation.y), c = Math.cos(o.rotation.y); return new THREE.Vector3(o.position.x - s * back + c * side, o.position.y, o.position.z - c * back - s * side); };
/** One swing of the axe (ms): the length of the chop movement. */
const CHOP = 1400;
/** Turn something toward an angle, the short way round. */
const turn = (o: THREE.Object3D, to: number, k: number) => { o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * k; };
/** The player asked their device for less movement. */
const still = () => !!matchMedia?.('(prefers-reduced-motion: reduce)').matches;
