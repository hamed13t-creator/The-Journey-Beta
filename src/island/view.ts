/**
 * The 3D island view: renderer, terrain, water, decoration, placed things, the fixed-angle camera
 * (one finger pans, two fingers pinch to zoom, no rotation), tile picking, the placement ghost and
 * HTML tap anchors (from MyShop) that follow the 3D things for screen readers and tests.
 * It draws only when something changes or moves, to save battery.
 */
import * as THREE from 'three';
import { look, grp, add, BOX, M, bake, drop, hash } from './kit';
import { BUILD, tree, palm, rock, boat, springRock, shelter, type ModelOpts } from './models';
import { buildPerson, type Look, type Person } from './people';
import { N, idx, inside, footprint, KINDS, type Terrain, type Placed, type Kind, type Turn, type Level } from './world';

export const TOP: Record<Level, number> = { 0: -0.35, 1: 0.18, 2: 0.48, 3: 0.88 };
const BASE = -0.6;
export const tileCenter = (x: number, z: number) => new THREE.Vector3(x + 0.5 - N / 2, 0, z + 0.5 - N / 2);

export interface Ghost { kind: Kind; x: number; z: number; r: Turn; id?: string; ok: boolean }
export interface ViewEvents {
  tapTile(x: number, z: number): void;
  dragGhost(x: number, z: number): void;
  tapItem(id: string): void;
  slow(): void;
}

const PITCH = THREE.MathUtils.degToRad(50), YAW = THREE.MathUtils.degToRad(35);

export class IslandView {
  readonly canvas: HTMLCanvasElement;
  private rn: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(35, 1, 0.5, 160);
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private fire: THREE.PointLight;
  private people = new Map<string, { p: Person; wave: number }>();
  private shelterG: THREE.Object3D | null = null;
  private fly: { from: THREE.Vector3; to: THREE.Vector3; t0: number; ms: number } | null = null;
  private sky = 0;
  private walks: { id: string; a: THREE.Vector3; b: THREE.Vector3; t0: number; leg: number; trips: number }[] = [];
  private target = new THREE.Vector2(0, 1.5);
  private dist = 17;
  private itemsG = grp();
  private decorG = grp();
  private ghostG = grp();
  private water: THREE.MeshStandardMaterial[] = [];
  private animals: THREE.Object3D[] = [];
  private anchors = new Map<string, { el: HTMLButtonElement; obj: THREE.Object3D; y: number }>();
  private need = 2;
  private raf = 0;
  private visible = true;
  private t0 = performance.now();
  private costs: number[] = [];
  private lastFrame = 0;
  private ro: ResizeObserver;
  private off: (() => void)[] = [];
  frames = 0;

  constructor(private host: HTMLElement, private layer: HTMLElement, private t: Terrain, private ev: ViewEvents, light: boolean) {
    look.light = light;
    this.rn = new THREE.WebGLRenderer({ antialias: !light, powerPreference: 'low-power' });
    this.rn.outputColorSpace = THREE.SRGBColorSpace;
    this.rn.toneMapping = THREE.ACESFilmicToneMapping;
    this.rn.shadowMap.enabled = !light;
    this.rn.shadowMap.type = THREE.PCFSoftShadowMap;
    this.rn.shadowMap.autoUpdate = false;
    this.canvas = this.rn.domElement;
    this.canvas.className = 'island3d';
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
    host.prepend(this.canvas);

    this.scene.background = new THREE.Color('#BFE9F7');
    this.scene.fog = new THREE.Fog('#BFE9F7', 30, 60);
    this.hemi = new THREE.HemisphereLight('#FFFFFF', '#6E9A5A', 1.7);
    this.scene.add(this.hemi);
    this.fire = new THREE.PointLight('#FFB060', 0, 6, 1.6);
    this.scene.add(this.fire);
    this.sun = new THREE.DirectionalLight('#FFF1D6', 2.4);
    this.sun.position.set(-8, 14, 6);
    this.sun.castShadow = !light;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
    this.sun.shadow.bias = -0.0015;
    this.scene.add(this.sun);
    this.scene.add(this.itemsG, this.decorG, this.ghostG);
    this.buildGround();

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
    const t = this.t, land = grp();
    const sand = M('#F2D18B'), sandSide = M('#D9B36B'), grass = M('#8FCB5A'), grass2 = M('#86C252'), hill = M('#77B04A'), earth = M('#A87A4F'), bed = M('#6E8F5A');
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = idx(x, z), l = t.h[i];
      if (!l) continue;
      const c = tileCenter(x, z), top = TOP[l] - (t.river[i] ? 0.12 : 0);
      add(BOX(1, top - 0.06 - BASE, 1), l === 1 ? sandSide : earth, c.x, (top - 0.06 + BASE) / 2, c.z, land);
      const skin = t.river[i] ? bed : l === 1 ? sand : l === 3 ? hill : (x + z) % 2 ? grass : grass2;
      add(BOX(1, 0.06, 1), skin, c.x, top - 0.03, c.z, land);
    }
    bake(land, false);
    land.traverse((o) => { o.receiveShadow = true; });
    land.name = 'land';
    this.scene.add(land);

    // the sea and its sandy floor
    const seaFloor = add(BOX(70, 0.1, 70), M('#E6CE8E'), 0, BASE - 0.05, 0, this.scene);
    seaFloor.receiveShadow = false;
    const seaMat = new THREE.MeshStandardMaterial({ color: '#3FA7D6', transparent: true, opacity: 0.82, roughness: 0.3, metalness: 0.05 });
    const sea = add(new THREE.PlaneGeometry(70, 70), seaMat, 0, 0.05, 0, this.scene);
    sea.rotation.x = -Math.PI / 2;
    this.water.push(seaMat);

    // the river: water slabs on its tiles, little falls where it steps down
    const rv = new THREE.MeshStandardMaterial({ color: '#3BA9E0', transparent: true, opacity: 0.95, roughness: 0.2, emissive: '#2A8FD0', emissiveIntensity: 0.25 });
    this.water.push(rv);
    const river = grp();
    t.riverPath.forEach((i, k) => {
      const x = i % N, z = (i / N) | 0, l = t.h[i];
      if (!l) return;
      const c = tileCenter(x, z);
      add(BOX(1, 0.02, 1), rv, c.x, TOP[l] - 0.05, c.z, river);
      const nx = t.riverPath[k + 1];
      if (nx !== undefined && t.h[nx] < l) {                  // a waterfall into the next tile
        const d = tileCenter(nx % N, (nx / N) | 0), mid = c.clone().lerp(d, 0.5), hgt = TOP[l] - TOP[t.h[nx] as Level] + 0.02;
        const fall = add(BOX(Math.abs(d.x - c.x) > 0 ? 0.06 : 0.9, hgt, Math.abs(d.z - c.z) > 0 ? 0.06 : 0.9), rv, mid.x, TOP[l] - 0.05 - hgt / 2, mid.z, river);
        fall.name = 'fall';
      }
    });
    this.scene.add(river);

    const b = boat(), bc = tileCenter(t.boat % N, (t.boat / N) | 0);
    b.position.set(bc.x, TOP[1], bc.z); b.rotation.y = 0.6;
    this.scene.add(b);
    const s = springRock(), sc = tileCenter(t.spring % N, (t.spring / N) | 0);
    s.position.set(sc.x, TOP[3], sc.z);
    this.scene.add(s);
  }

  /** Trees, palms and rocks on every free tile (rebuilt when things are placed, so buildings clear them). */
  private buildDecor(items: Placed[]) {
    drop(this.decorG); this.decorG = grp(); this.scene.add(this.decorG);
    const t = this.t, used = new Set(items.flatMap((p) => footprint(p.kind, p.x, p.z, p.r).map(([x, z]) => idx(x, z))));
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const i = idx(x, z), l = t.h[i];
      if (!l || t.river[i] || used.has(i) || i === t.boat || i === t.spring) continue;
      const near = (j: number) => Math.abs((j % N) - x) + Math.abs(((j / N) | 0) - z) < 3;
      if (near(t.boat)) continue;
      const r = hash(i * 7 + 1), c = tileCenter(x, z);
      let o: THREE.Object3D | null = null;
      if (l === 1 && r < 0.1) o = palm(i);
      else if (l >= 2 && r < (l === 3 ? 0.3 : 0.12)) o = tree(i, l === 3);
      else if (r > 0.95) o = rock(i);
      if (!o) continue;
      o.position.set(c.x + (hash(i) - 0.5) * 0.4, TOP[l], c.z + (hash(i + 3) - 0.5) * 0.4);
      o.rotation.y = hash(i + 5) * 6.28;
      this.decorG.add(o);
    }
    bake(this.decorG);
  }

  /* ---------- placed things ---------- */
  private opts: Record<string, ModelOpts> = {};
  setItems(items: Placed[], opts: Record<string, ModelOpts> = this.opts) {
    this.opts = opts;
    drop(this.itemsG); this.itemsG = grp(); this.scene.add(this.itemsG);
    this.animals = [];
    for (const a of this.anchors.values()) a.el.remove();
    this.anchors.clear();
    for (const p of items) {
      const o = this.model(p.kind, p.x, p.z, p.r, opts[p.id]);
      o.name = p.id;
      this.itemsG.add(o);
      o.traverse((c) => { if (c.parent?.name === 'animals') this.animals.push(c); });
      const el = document.createElement('button');
      el.className = 'anchor';
      el.dataset.id = p.id;
      el.setAttribute('aria-label', KINDS[p.kind].name);
      el.addEventListener('click', (e) => { e.stopPropagation(); this.ev.tapItem(p.id); });
      this.layer.append(el);
      this.anchors.set(p.id, { el, obj: o, y: p.kind === 'hut' ? 1.0 : p.kind === 'tank' ? 1.3 : p.kind === 'pipe' ? 0.1 : 0.4 });
    }
    this.buildDecor(items);
    this.rn.shadowMap.needsUpdate = true;
    this.kick();
  }

  private model(kind: Kind, x: number, z: number, r: Turn, mo?: ModelOpts): THREE.Group {
    const o = BUILD[kind](mo), k = KINDS[kind], w = r % 2 ? k.d : k.w, d = r % 2 ? k.w : k.d;
    const c = tileCenter(x, z);
    o.position.set(c.x - 0.5 + w / 2, TOP[this.t.h[idx(x, z)]] ?? 0, c.z - 0.5 + d / 2);
    o.rotation.y = r * (Math.PI / 2);
    return o;
  }

  setGhost(g: Ghost | null) {
    drop(this.ghostG); this.ghostG = grp(); this.scene.add(this.ghostG);
    if (g) {
      const o = this.model(g.kind, g.x, g.z, g.r);
      const gm = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });
      o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) { m.material = gm; m.castShadow = false; } });
      this.ghostG.add(o);
      const mark = new THREE.MeshBasicMaterial({ color: g.ok ? '#22C55E' : '#EF4444', transparent: true, opacity: 0.55, depthWrite: false });
      for (const [tx, tz] of footprint(g.kind, g.x, g.z, g.r)) {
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
    if (!look) { if (e) { this.scene.remove(e.p); this.people.delete(id); this.kick(); } return; }
    if (!e || JSON.stringify(e.p.userData.look) !== JSON.stringify(look)) {
      if (e) this.scene.remove(e.p);
      const p = buildPerson(look); bake(p, false); p.scale.setScalar(0.24);   // baked: about 15 draw calls a person instead of 48
      e = { p, wave: 0 }; this.people.set(id, e); this.scene.add(p);
    }
    const c = tileCenter(x, z), l = inside(x, z) ? this.t.h[idx(x, z)] : 1;
    e.p.position.set(c.x, TOP[l as Level] ?? TOP[1], c.z);
    // turn halfway between the thing they look at and the camera, so faces stay visible
    const toCam = YAW, toFace = face ? (() => { const f = tileCenter(face[0], face[1]); return Math.atan2(f.x - c.x, f.z - c.z); })() : YAW;
    e.p.rotation.y = toCam + Math.atan2(Math.sin(toFace - toCam), Math.cos(toFace - toCam)) * 0.35;
    this.kick();
  }
  /** Walk a person from one tile to another and back, `trips` times. Resolves when they are home again. */
  walkPerson(id: string, from: [number, number], to: [number, number], trips: number, leg = 800): Promise<void> {
    const e = this.people.get(id);
    if (!e || trips <= 0 || matchMedia?.('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
    const at = (x: number, z: number) => { const c = tileCenter(x, z); c.y = TOP[(inside(x, z) ? this.t.h[idx(x, z)] : 1) as Level]; return c; };
    const home = e.p.position.clone();
    this.walks.push({ id, a: at(to[0], to[1]), b: at(from[0], from[1]), t0: performance.now(), leg, trips });
    this.kick();
    return new Promise((r) => setTimeout(() => { e.p.position.copy(home); this.kick(); r(); }, trips * leg * 2 + 60));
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

  /** The shelter under construction: logs placed per wall (4 walls), each wall full at `perWall` logs, then the roof. */
  setShelter(at: { x: number; z: number } | null, logs: number[] = [], perWall = 1, roof = false) {
    if (this.shelterG) drop(this.shelterG);
    this.shelterG = null;
    if (at) {
      const o = shelter(logs.map((n) => Math.min(1, n / perWall)), roof), c = tileCenter(at.x, at.z);
      o.position.set(c.x + 0.5, TOP[this.t.h[idx(at.x, at.z)]], c.z + 0.5);
      this.shelterG = o; this.scene.add(o);
    }
    this.rn.shadowMap.needsUpdate = true;
    this.kick();
  }

  /** 0 = day, 1 = night (sky, light and a campfire by the shelter). */
  setSky(k: number, fireAt?: { x: number; z: number }) {
    this.sky = Math.min(1, Math.max(0, k));
    const day = new THREE.Color('#BFE9F7'), dusk = new THREE.Color('#F4A97A'), night = new THREE.Color('#1E2A5A');
    const c = this.sky < 0.5 ? day.clone().lerp(dusk, this.sky * 2) : dusk.clone().lerp(night, (this.sky - 0.5) * 2);
    (this.scene.background as THREE.Color).copy(c);
    (this.scene.fog as THREE.Fog).color.copy(c);
    this.hemi.intensity = 1.7 - this.sky * 1.25;
    this.sun.intensity = 2.4 - this.sky * 2.2;
    this.sun.color.set(this.sky > 0.3 ? '#FFC58A' : '#FFF1D6');
    if (fireAt) { const f = tileCenter(fireAt.x, fireAt.z); this.fire.position.set(f.x, TOP[this.t.h[idx(fireAt.x, fireAt.z)]] + 0.4, f.z); }
    this.fire.intensity = this.sky > 0.6 ? 6 * (this.sky - 0.5) : 0;
    this.rn.shadowMap.needsUpdate = true;
    this.kick();
  }

  /** Glide the camera to a tile and distance (ms = 0 jumps). */
  flyTo(x: number, z: number, dist: number, ms = 1200) {
    // portrait screens: further back, and the subject a little higher so the mentor bubble does not cover it
    const tall = this.cam.aspect < 0.8;
    if (tall) dist *= 1.55;
    const c = tileCenter(x, z), to = new THREE.Vector3(c.x, dist, c.z + (tall ? dist * 0.12 : dist * 0.05));
    if (ms <= 0 || matchMedia?.('(prefers-reduced-motion: reduce)').matches) { this.target.set(to.x, to.z); this.dist = dist; this.fly = null; this.kick(); return; }
    this.fly = { from: new THREE.Vector3(this.target.x, this.dist, this.target.y), to, t0: performance.now(), ms };
    this.kick();
  }

  /* ---------- camera ---------- */
  private fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (!w || !h) return;
    this.rn.setPixelRatio(Math.min(devicePixelRatio || 1, look.light ? 1 : 2));
    this.rn.setSize(w, h, false);
    this.cam.aspect = w / h;
    // portrait screens need the camera further back to show the same width of island
    this.cam.updateProjectionMatrix();
    this.kick();
  }

  private placeCam() {
    const clampT = N / 2 - 2;
    this.target.x = THREE.MathUtils.clamp(this.target.x, -clampT, clampT);
    this.target.y = THREE.MathUtils.clamp(this.target.y, -clampT, clampT);
    this.dist = THREE.MathUtils.clamp(this.dist, 6, this.cam.aspect < 0.8 ? 46 : 32);
    const c = Math.cos(PITCH) * this.dist;
    this.cam.position.set(this.target.x + c * Math.sin(YAW), Math.sin(PITCH) * this.dist + 0.5, this.target.y + c * Math.cos(YAW));
    this.cam.lookAt(this.target.x, 0.5, this.target.y);
    const fog = this.scene.fog as THREE.Fog; fog.near = this.dist + 12; fog.far = this.dist + 50;
  }

  zoomBy(k: number) { this.dist *= k; this.kick(); }
  centerOn(x: number, z: number) { const c = tileCenter(x, z); this.target.set(c.x, c.z); this.kick(); }
  /** Show the whole island (first view; portrait needs more distance). */
  overview() {
    // fit about 22 tiles across the screen width (portrait) or 15 tiles of height (landscape)
    const vf = THREE.MathUtils.degToRad(this.cam.fov) / 2, hf = Math.atan(Math.tan(vf) * this.cam.aspect);
    this.target.set(0, 1.5);
    this.dist = Math.max(11 / Math.tan(hf), 7.5 / Math.tan(vf));
    this.kick();
  }
  camState() { return { x: this.target.x, z: this.target.y, dist: this.dist }; }
  setCam(c: { x: number; z: number; dist: number }) { this.fly = null; this.target.set(c.x, c.z); this.dist = c.dist; this.kick(); }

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

  private ground(clientX: number, clientY: number): THREE.Vector3 | null {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.cam);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5), hit) ? hit : null;
  }

  /** Screen position of a tile's centre (for tests and tips). */
  tileToScreen(x: number, z: number): { x: number; y: number } {
    this.placeCam(); this.cam.updateMatrixWorld();
    const c = tileCenter(x, z); c.y = TOP[this.t.h[idx(x, z)]] ?? 0;
    const v = c.project(this.cam), r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }

  /* ---------- input: pan, pinch, wheel, tap, ghost drag ---------- */
  ghostAt: ((x: number, z: number) => boolean) | null = null;

  private bindInput() {
    const el = this.canvas, pts = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; t: number } | null = null, moved = false, grab: THREE.Vector3 | null = null, pinch = 0, dragGhost = false;
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) {
        start = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = false;
        const tile = this.pick(e.clientX, e.clientY);
        dragGhost = !!(tile && this.ghostAt?.(tile[0], tile[1]));
        grab = dragGhost ? null : this.ground(e.clientX, e.clientY);
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); grab = null; dragGhost = false; moved = true;
      }
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) { this.dist *= pinch / d; pinch = d; this.kick(); }
        return;
      }
      if (!start) return;
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) return;
      moved = true;
      if (dragGhost) { const tile = this.pick(e.clientX, e.clientY); if (tile) this.ev.dragGhost(tile[0], tile[1]); return; }
      if (grab) {
        const now = this.ground(e.clientX, e.clientY);
        if (now) { this.target.x -= now.x - grab.x; this.target.y -= now.z - grab.z; this.placeCam(); this.cam.updateMatrixWorld(); this.kick(); }
      }
    };
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size === 0 && start && !moved && performance.now() - start.t < 600) {
        const tile = this.pick(e.clientX, e.clientY);
        if (tile) this.ev.tapTile(tile[0], tile[1]);
      }
      if (pts.size === 0) { start = null; grab = null; dragGhost = false; }
      if (pts.size === 1) { const [p] = [...pts.values()]; grab = this.ground(p.x, p.y); start = { x: p.x, y: p.y, t: 0 }; moved = true; }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 1.1 : 1 / 1.1); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerdown', () => this.kick());
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    el.style.touchAction = 'none';
  }

  /* ---------- drawing ---------- */
  /** Last time anything changed or the child touched the island; gentle idle life sleeps 20 s after it (battery). */
  private woke = performance.now();
  kick() { this.woke = performance.now(); this.need = Math.max(this.need, 2); if (!this.raf) this.raf = requestAnimationFrame((n) => this.loop(n)); }

  private loop(now: number) {
    this.raf = 0;
    if (!this.visible) return;
    const reduce = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const idle = !reduce && (!look.light || this.people.size > 0) && now - this.woke < 20000;   // gentle life, then sleep to save battery
    const gap = this.need > 0 ? 0 : 66;
    if (idle && this.need <= 0 && now - this.lastFrame < gap) { this.raf = requestAnimationFrame((n) => this.loop(n)); return; }
    if (this.need > 0 && this.lastFrame && now - this.lastFrame < 200) this.measure(now - this.lastFrame);
    this.lastFrame = now;
    const T = (now - this.t0) / 1000;
    if (idle) {
      this.water.forEach((m, i) => { m.emissiveIntensity = (i ? 0.25 : 0.1) + Math.sin(T * 1.3 + i) * 0.06; });
      this.animals.forEach((a, i) => { a.position.y = Math.max(0, Math.sin(T * 2.2 + i * 1.7)) * 0.03; a.rotation.y += Math.sin(T * 0.5 + i) * 0.004; });
    }
    if (this.fly) {
      const k = Math.min(1, (now - this.fly.t0) / this.fly.ms), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const v = this.fly.from.clone().lerp(this.fly.to, e);
      this.target.set(v.x, v.z); this.dist = v.y;
      if (k >= 1) this.fly = null; else this.need = Math.max(this.need, 2);
    }
    this.walks = this.walks.filter((w) => {
      const e = this.people.get(w.id); if (!e) return false;
      const t = (now - w.t0) / w.leg, k = Math.floor(t);
      if (k >= w.trips * 2) return false;
      const f = t - k, [p, q] = k % 2 ? [w.b, w.a] : [w.a, w.b];
      e.p.position.lerpVectors(p, q, f);
      e.p.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
      this.need = Math.max(this.need, 2);
      return true;
    });
    for (const [, e] of this.people) {
      const u = e.p.userData, waving = now < e.wave;
      u.body.position.y = Math.abs(Math.sin(T * 2.4)) * 0.03;
      u.arms[1].rotation.z = waving ? 2.6 + Math.sin(T * 9) * 0.3 : 0.14;
      u.head.rotation.y = Math.sin(T * 0.7 + e.p.position.x) * 0.2;
      if (waving) this.need = Math.max(this.need, 2);
    }
    this.placeCam();
    this.rn.render(this.scene, this.cam);
    this.placeAnchors();
    this.frames++;
    this.need--;
    if (idle || this.need > 0) this.raf = requestAnimationFrame((n) => this.loop(n));
  }

  /** Auto look: if busy frames are slow (median over 42 ms, under 24 per second), ask for light mode. */
  private measure(ms: number) {
    if (look.light || this.costs.length > 40) return;
    this.costs.push(ms);
    if (this.costs.length < 30) return;
    const m = this.costs.slice(5).sort((a, b) => a - b)[12];
    this.costs.length = 99;
    if (m > 42) this.ev.slow();
  }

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
    return { calls: this.rn.info.render.calls, tris: this.rn.info.render.triangles, frames: this.frames, light: look.light, meshes: by };
  }

  destroy() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.ro.disconnect();
    this.off.forEach((f) => f());
    for (const a of this.anchors.values()) a.el.remove();
    this.rn.dispose();
    this.canvas.remove();
  }
}

export function hasWebGL(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
