/** The camera of a told moment: it goes softly from where it is to a new place, and later back behind the hero. */
import * as THREE from 'three';

export interface Shot { eye: [number, number, number]; look: [number, number, number]; /** Seconds to get there; 0 = a cut. */ s?: number; /** 2 = everything twice as large. */ zoom?: number }
const soft = (k: number) => k * k * (3 - 2 * k);
export class Film {
  private from = { eye: new THREE.Vector3(), look: new THREE.Vector3() }; private to: { eye: THREE.Vector3; look: THREE.Vector3 } | null = null; private k = 1; private s = 1; private now = new THREE.Vector3(); private back = 0; private z = [1, 1]; private done: (() => void) | null = null;
  constructor(private cam: THREE.PerspectiveCamera) {}
  /** The scene leads the camera now. */
  get on() { return !!this.to; }
  /** Resolves when the camera has arrived. */
  shot(o: Shot): Promise<void> {
    this.from.eye.copy(this.cam.position); this.from.look.copy(this.now); if (!this.to) this.from.look.copy(this.cam.position).add(this.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(6));
    this.to = { eye: new THREE.Vector3(...o.eye), look: new THREE.Vector3(...o.look) }; this.z = [this.cam.zoom, o.zoom ?? 1]; this.s = o.s ?? 1.6; this.k = this.s ? 0 : 1; this.done?.(); this.back = 0; if (!this.s) { this.cam.position.copy(this.to.eye); this.now.copy(this.to.look); return Promise.resolve(); } return new Promise((r) => { this.done = r; });
  }
  /** Give the camera back; it slides behind the hero in this time. */
  release(s = 1.2) { if (!this.to) return; this.from.eye.copy(this.cam.position); this.from.look.copy(this.now); this.to = null; this.done?.(); this.done = null; this.back = this.s = s; this.z = [this.cam.zoom, 1]; }
  private lens(e: number) { const z = this.z[0] + (this.z[1] - this.z[0]) * e; if (z !== this.cam.zoom) { this.cam.zoom = z; this.cam.updateProjectionMatrix(); } }
  /** After the camera of the walk was set: the scene's own view goes over it. `sway` = how far a storm shakes it (metres). */
  update(dt: number, time: number, sway = 0) {
    if (this.to) {
      this.k = this.s ? Math.min(1, this.k + dt / this.s) : 1; const e = soft(this.k); this.lens(e); this.cam.position.lerpVectors(this.from.eye, this.to.eye, e); this.now.lerpVectors(this.from.look, this.to.look, e); if (this.k >= 1) { this.done?.(); this.done = null; }
      if (sway) { this.cam.position.x += Math.sin(time * 1.3) * sway; this.cam.position.y += Math.sin(time * 1.9 + 1) * sway * 0.7; } this.cam.lookAt(this.now);
    } else if (this.back > 0) {
      this.back = Math.max(0, this.back - dt); const e = soft(1 - this.back / this.s); this.lens(e); const dir = this.cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(6).add(this.cam.position);
      this.cam.position.lerpVectors(this.from.eye, this.cam.position.clone(), e); this.cam.lookAt(this.now.lerpVectors(this.from.look, dir, e));
    }
  }
}
