/**
 * A place on the stage where the hero and the dog walk about: the pad and the taps, ways around things, a soft camera
 * that follows the hero or looks at something, and changes that take some seconds. What stands there, its light and its
 * weather belong to the place itself (the rooms of the old house, the children's room, the yard).
 */
import * as THREE from 'three';
import { toWorld } from '../island/steer';
import type { Look } from '../island/people';
import { nearFree, route, slide, type Rect } from './walk';
import { Actor } from './actor';
import { ease, easeTurn, type Set3D } from './stage';

export interface Shot { x: number; y: number; z: number; dist: number; yaw: number; pitch: number; /** On a wide screen: how much lower to look, so that words at the bottom do not cover it. */ low?: number; /** On an upright phone: what is different there. */ tall?: Partial<Record<'x' | 'y' | 'z' | 'dist' | 'yaw' | 'pitch', number>> }
export interface Frame { /** Half the size of the ground that can be walked on. */ half: { w: number; d: number }; /** How the camera follows the hero. */ yaw: number; pitch: number; dist: number; y: number; /** How far its middle may go. */ x: [number, number]; z: [number, number]; fov?: [wide: number, tall: number]; /** Nobody's dog is here. */ noDog?: boolean }

export abstract class Place implements Set3D {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly hero: Actor; readonly dog = Actor.dog();
  /** Told when a foot touches the ground. */
  onStep: () => void = () => {};
  onTap: (at: { x: number; z: number }) => void = () => {};
  protected cam: Shot; protected want: Shot; private shot: Shot | null = null; private narrow = 1; private softness = 2.6;
  protected pad = { x: 0, y: 0 }; private dogBusy = false; private nextDog = 0; private foot = 0; protected now = 0;
  readonly withDog: boolean; /** The dog was told to stay where it is. */ dogStays = false;
  private anim: { until: number; from: number; tick: (k: number) => void; done: () => void }[] = [];

  constructor(look: Look, protected frame: Frame, tall?: number) {
    this.hero = Actor.person(look, tall); this.camera = new THREE.PerspectiveCamera(frame.fov?.[0] ?? 32, 1, 0.1, 90);
    this.cam = { x: 0, y: frame.y, z: 0, dist: frame.dist, yaw: frame.yaw, pitch: frame.pitch }; this.want = { ...this.cam }; this.scene.add(this.hero.obj);
    this.withDog = !frame.noDog; if (this.withDog) this.scene.add(this.dog.obj);
  }
  /** What nobody can walk through now. */
  protected abstract solidRects(): Rect[];
  /** Both hands are full: slower, and the arms stay in front. */
  protected loaded(): boolean { return false; }
  protected speed(push: number): number { return 0.8 + push * 1.1; }
  /** How fast the feet go when the place itself moves the hero (on stairs), in metres per second. */
  protected stride(): number { return 0; }
  /** How high the floor lies on which the hero walks now. */
  protected floor = 0;

  /* ---------- walking ---------- */
  /** The pad: a push to the right and up, as the player sees it. */
  steer(x: number, y: number) { if ((x || y) && this.hero.walking) this.hero.stop(); this.pad = { x, y }; }
  way(from: Actor, x: number, z: number) { return route([from.at.x, from.at.z], [x, z], this.solidRects(), this.frame.half); }
  async walk(x: number, z: number, look?: [number, number]): Promise<void> {
    this.pad = { x: 0, y: 0 }; const w = this.way(this.hero, x, z); if (w) { const held = this.loaded(), g = this.hero.go(w); if (held) this.hero.hold('carry'); await g; } if (look) this.hero.face(...look);
  }
  async dogTo(x: number, z: number, run = false, look?: [number, number]): Promise<void> { this.dogBusy = true; this.dog.dogRest('idle'); const w = this.way(this.dog, x, z); if (w) await this.dog.go(w, run ? 'run' : 'walk'); if (look) this.dog.face(...look); }
  dogFree() { this.dogBusy = false; this.dog.dogRest('idle'); }
  /** Where somebody can stand, as near to (x, z) as possible. */
  nearFree(x: number, z: number) { return nearFree(x, z, this.solidRects()); }
  private groundAt(ndc: THREE.Vector2): { x: number; z: number } | null {
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.camera); const p = new THREE.Vector3(); if (!r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.floor), p)) return null;
    return Math.abs(p.x) < this.frame.half.w && Math.abs(p.z) < this.frame.half.d ? { x: p.x, z: p.z } : null;
  }
  tap(ndc: THREE.Vector2) { const g = this.groundAt(ndc); if (g) this.onTap(g); }

  /* ---------- the camera ---------- */
  /** Look at something (null = follow the hero again). */
  look(s: Partial<Shot> | null, soft = 1.8) { const f = this.frame; this.softness = s ? soft : 2.6; this.shot = s ? { y: 0.7, dist: 5, yaw: f.yaw, pitch: f.pitch, x: this.hero.at.x, z: this.hero.at.z, ...s } : null; }
  /** Jump to where the camera wants to be, without a flight. */
  cut() { this.aim(); Object.assign(this.cam, this.want); this.put(); }
  shape(a: number) { const [wide, tall] = this.frame.fov ?? [32, 40]; this.narrow = a < 0.8 ? 1.42 : a < 1.2 ? 1.18 : 1; this.camera.fov = a < 0.8 ? tall : wide; this.camera.updateProjectionMatrix(); }
  private aim() {
    if (this.shot) { Object.assign(this.want, this.shot, this.narrow > 1.3 ? this.shot.tall : null); this.want.dist *= this.narrow; if (this.narrow === 1) this.want.y -= this.shot.low ?? 0; return; }
    const h = this.hero.at, f = this.frame; Object.assign(this.want, { x: THREE.MathUtils.clamp(h.x + 0.25, ...f.x), y: f.y + h.y, z: THREE.MathUtils.clamp(h.z - 0.35, ...f.z), dist: f.dist * this.narrow, yaw: f.yaw, pitch: f.pitch });
  }
  private put() { const c = this.cam, r = Math.cos(c.pitch) * c.dist; this.camera.position.set(c.x + Math.sin(c.yaw) * r, c.y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(c.yaw) * r); this.camera.lookAt(c.x, c.y, c.z); }

  /** Something that changes from 0 to 1 over some seconds. */
  over(seconds: number, tick: (k: number) => void): Promise<void> { return new Promise((done) => this.anim.push({ from: this.now, until: this.now + seconds, tick, done })); }

  update(dt: number, t: number) {
    this.now = t; const h = this.hero, push = Math.min(1, Math.hypot(this.pad.x, this.pad.y)); h.drive = this.stride();
    if (push > 0.05) {
      const w = toWorld(this.pad.x, this.pad.y, this.cam.yaw), v = this.speed(push), p = slide(h.at.x, h.at.z, w.x / push * v * dt, w.z / push * v * dt, this.solidRects()), moved = Math.hypot(p.x - h.at.x, p.z - h.at.z);
      if (moved > 0.0005) { h.heading = Math.atan2(p.x - h.at.x, p.z - h.at.z); h.drive = v; h.at.x = p.x; h.at.z = p.z; } else h.heading = Math.atan2(w.x, w.z);
      h.hold(this.loaded() ? 'carry' : null);
    }
    h.update(dt, t); if (h.drive > 0 || h.walking) { this.foot += dt * (h.drive || 1.35); if (this.foot > 0.72) { this.foot = 0; this.onStep(); } }
    // the dog follows, unless it has something to do
    if (this.withDog && !this.dogBusy && !this.dogStays && t > this.nextDog) {
      this.nextDog = t + 0.5; const d = Math.hypot(this.dog.at.x - h.at.x, this.dog.at.z - h.at.z);
      if (d > 1.5) { const a = h.obj.rotation.y + Math.PI + 0.6, w = this.way(this.dog, h.at.x + Math.sin(a) * 0.75, h.at.z + Math.cos(a) * 0.75); if (w) void this.dog.go(w, d > 3 ? 'run' : 'walk'); }
      else if (!this.dog.walking && !h.drive && !h.walking) this.dog.face(h.at.x, h.at.z);
    }
    if (this.withDog) this.dog.update(dt, t); this.live(dt, t);
    for (const a of this.anim.slice()) { const k = Math.min(1, (t - a.from) / (a.until - a.from)); a.tick(k); if (k >= 1) { this.anim.splice(this.anim.indexOf(a), 1); a.done(); } }
    this.aim(); for (const k of ['x', 'y', 'z', 'dist', 'pitch'] as const) this.cam[k] = ease(this.cam[k], this.want[k], this.softness, dt); this.cam.yaw = easeTurn(this.cam.yaw, this.want.yaw, this.softness, dt); this.put();
  }
  /** What moves by itself here: weather, light, flames. */
  protected abstract live(dt: number, t: number): void;
  abstract dispose(): void;
}
