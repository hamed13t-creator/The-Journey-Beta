/**
 * The stage: draws one scene at a time that is not the open island (the boat at sea, the rooms of the old house, the
 * manga panels). It owns the renderer, the clock and the size of the picture; a `Set` owns everything in the scene.
 */
import * as THREE from 'three';
import { look } from '../island/kit';
import { naturalColours } from '../island/natural';
import { wind } from '../island/gear';
import { Pace, tooSlow } from '../island/quality';

/** The sharpest picture a scene draws; when the phone cannot keep up it becomes softer, step by step. */
const SHARP = [2, 1.25, 0.85];

/** One scene: what to draw, and what moves. */
/** Another scene that is drawn first, as seen from the same place. */
export interface Behind { readonly scene: THREE.Scene; readonly camera: THREE.PerspectiveCamera; follow(eye: THREE.PerspectiveCamera, dt: number, time: number): void; dispose(): void }
export interface Set3D {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly behind?: Behind | null;
  /** Seconds since the frame before, and since the stage opened. */
  update(dt: number, time: number): void;
  /** The picture has a new shape (width / height). */
  shape?(aspect: number): void;
  /** Somebody touched the picture (-1..1, up is positive). */
  tap?(at: THREE.Vector2): void;
  /** A finger moves over the picture (parts of its width; up is positive). */
  drag?(dx: number, dy: number): void;
  dispose(): void;
}

export class Stage {
  /** Everything stands still, for example behind the page that says the play time is over. */
  private static held = false; private static all = new Set<Stage>();
  static hold(on: boolean) { Stage.held = on; if (!on) for (const s of Stage.all) { s.last = 0; s.wake(); } }
  readonly canvas: HTMLCanvasElement;
  readonly rn: THREE.WebGLRenderer;
  private set: Set3D | null = null;
  private raf = 0; private last = 0; private t = 0; private dead = false;
  private ro: ResizeObserver;
  private timers: { at: number; done: () => void }[] = [];
  private readonly seen = () => { this.last = 0; this.wake(); };
  private pace = new Pace(); private softer = look.light ? 2 : 0;
  frames = 0;
  /** Seconds between the last two pictures. */
  /** Seconds since the first picture. */
  get time() { return this.t; }
  /** Called after every picture (signs over things follow them). */
  onFrame: () => void = () => {};

  constructor(private host: HTMLElement) {
    this.rn = new THREE.WebGLRenderer({ antialias: !look.light, powerPreference: 'low-power' });
    this.rn.info.autoReset = false; this.rn.outputColorSpace = THREE.SRGBColorSpace; naturalColours(this.rn);
    this.rn.shadowMap.enabled = !look.light; this.rn.shadowMap.type = THREE.PCFShadowMap;
    this.canvas = this.rn.domElement; this.canvas.className = 'stage3d';
    host.prepend(this.canvas);
    type Touch = { x: number; y: number; t: number }; let from: Touch | null = null, last: Touch | null = null; const down = new Set<number>();                // one finger turns the picture; two fingers belong to whoever zooms
    this.canvas.addEventListener('pointerdown', (e) => { if (e.isPrimary) down.clear(); down.add(e.pointerId); if (down.size > 1) { from = last = null; return; } from = last = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener('pointermove', (e) => { if (!last || !e.buttons) return; const w = this.canvas.clientWidth || 1; this.set?.drag?.((e.clientX - last.x) / w, (last.y - e.clientY) / w); last = { x: e.clientX, y: e.clientY, t: 0 }; });
    this.canvas.addEventListener('pointercancel', (e) => { down.delete(e.pointerId); from = last = null; });
    this.canvas.addEventListener('pointerup', (e) => {
      down.delete(e.pointerId);
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 12 || performance.now() - from.t > 700) return;
      const r = this.canvas.getBoundingClientRect();
      this.set?.tap?.(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2));
    });
    Stage.all.add(this); this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host);
    document.addEventListener('visibilitychange', this.seen);
  }

  /** `keep`: the scene before is not over, and comes back. */
  show(set: Set3D | null, keep = false) {
    if (!keep) this.set?.dispose(); this.set = set; this.canvas.hidden = !set;
    if (set) { this.fit(); this.last = 0; this.wake(); }
  }
  get current() { return this.set; }

  /** Resolves after this many seconds of the scene's own time (it stands still while the page is hidden). */
  wait(seconds: number): Promise<void> { return new Promise((done) => { this.timers.push({ at: this.t + seconds, done }); this.wake(); }); }

  /** Where a point of the scene is on the screen (CSS pixels inside the host), or null when it is behind the camera. */
  project(p: THREE.Vector3): { x: number; y: number } | null {
    if (!this.set) return null;
    const v = p.clone().project(this.set.camera); if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * this.host.clientWidth, y: ((1 - v.y) / 2) * this.host.clientHeight };
  }

  /** Where a thing is seen, or, when it is outside the picture, the place on its edge that is nearest to it. `room` = left free there (left, top, right, bottom). */
  within(p: THREE.Vector3, room: [number, number, number, number]): { x: number; y: number; edge: boolean } | null {
    if (!this.set) return null; const w = this.host.clientWidth, h = this.host.clientHeight, q = p.clone().applyMatrix4(this.set.camera.matrixWorldInverse), behind = q.z > -0.05, v = p.clone().project(this.set.camera);
    const x = behind ? (q.x < 0 ? 0 : w) : ((v.x + 1) / 2) * w, y = behind ? h / 2 : ((1 - v.y) / 2) * h, X = Math.min(w - room[2], Math.max(room[0], x)), Y = Math.min(h - room[3], Math.max(room[1], y)); return { x: X, y: Y, edge: behind || X !== x || Y !== y };
  }

  private fit() {
    const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return;
    this.rn.setPixelRatio(Math.min(devicePixelRatio || 1, SHARP[this.softer])); this.rn.setSize(w, h, false);
    if (this.set) { const c = this.set.camera; c.aspect = w / h; c.updateProjectionMatrix(); this.set.shape?.(w / h); }
    this.wake();
  }
  private wake() { if (!this.raf && !this.dead && this.set && !document.hidden && !Stage.held) this.raf = requestAnimationFrame((n) => this.frame(n)); }
  private frame(now: number) {
    this.raf = 0; const set = this.set; if (!set || this.dead) return;
    if (this.last && this.softer < 2 && this.pace.add(now - this.last)) this.ease(set);
    const dt = this.last ? Math.min(0.1, Math.max(0, (now - this.last) / 1000)) : 0.016; this.last = now; this.t += dt;
    wind.time.value = this.t;
    set.update(dt, this.t);
    for (const w of this.timers.slice()) if (this.t >= w.at) { this.timers.splice(this.timers.indexOf(w), 1); w.done(); }
    if (this.set === set) { this.draw(set, dt); this.frames++; this.onFrame(); }
    this.wake();
  }
  private draw(set: Set3D, dt: number) {
    const r = this.rn, b = set.behind; r.info.reset(); if (b) { b.follow(set.camera, dt, this.t); r.render(b.scene, b.camera); r.autoClear = false; r.clearDepth(); }
    r.render(set.scene, set.camera); r.autoClear = true;
  }
  /** Pictures come too slowly: fewer pixels and no shadows, unless the player asked for the full look. */
  private ease(set: Set3D) {
    if (!this.softer && !tooSlow()) return;
    this.softer++; this.pace = new Pace(); for (const s of [set.scene, set.behind?.scene]) s?.traverse((o) => { if (o instanceof THREE.Light) o.castShadow = false; }); this.fit();
  }
  info() { return { calls: this.rn.info.render.calls, tris: this.rn.info.render.triangles, frames: this.frames, light: this.softer > 0 }; }

  destroy() {
    this.dead = true; Stage.all.delete(this); cancelAnimationFrame(this.raf); this.ro.disconnect(); document.removeEventListener('visibilitychange', this.seen);
    this.set?.dispose(); this.set = null; this.rn.dispose(); this.rn.forceContextLoss(); this.canvas.remove();
  }
}

/** Free what a finished scene made for itself (shared geometries and materials stay for the next one). */
export function freeScene(s: THREE.Scene) {
  s.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh && !(o as THREE.Points).isPoints) return; if (m.geometry.userData.own) m.geometry.dispose(); if (m.isSkinnedMesh) m.skeleton.dispose(); });
}
/** Move a number toward another one, softly and at the same speed on every phone. */
export const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
/** The same for an angle, the short way round. */
export const easeTurn = (from: number, to: number, rate: number, dt: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-rate * dt));
