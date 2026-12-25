/** The camera behind the hero: it turns with the finger, comes round by itself while walking, and never goes under a hill or into a house. */
import * as THREE from 'three';
import type { Ground } from './ground';

const soft = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
export class Follow {
  yaw = 0; pitch = 0.2; far = 6; private look = new THREE.Vector3(); private ready = false; private lift = 0; private hands = 0; private far0 = 0; private open = 1;
  /** On top of the tower: the middle of the glass room, how wide it is, and where its door is. The camera comes close and looks over the shoulder. */
  room: { x: number; z: number; r: number; gap: number; door: number } | null = null; private near = 1.2;
  /** On a wide view point the camera steps back and looks down over the land by itself, until a finger takes over. */
  wide = false;
  constructor(readonly cam: THREE.PerspectiveCamera, private g: Ground) {}
  drag(dx: number, dy: number) { this.yaw -= dx * 4.2; this.pitch = Math.min(1.25, Math.max(-0.25, this.pitch - dy * 2.4)); this.hands = 1.6; }
  turn(a: number) { this.yaw += a; this.hands = 1.6; }
  zoom(k: number) { this.far = Math.min(24, Math.max(2.6, this.far * k)); }
  cut() { this.ready = false; }
  /** Would the camera stand in the lamp or in the wall of the glass room? It may look through the open door. */
  private inWall(x: number, z: number): boolean { const o = this.room!, a = x - o.x, b = z - o.z, r = Math.hypot(a, b), turn = Math.atan2(Math.sin(Math.atan2(a, b) - o.door), Math.cos(Math.atan2(a, b) - o.door)); return r < 0.62 || (Math.abs(r - o.r) < 0.24 && Math.abs(turn) > o.gap * 0.7); }
  /** How far the camera is from the hero just now: very near, one sees through their eyes. */
  get close(): boolean { return !!this.room && this.near < 0.62; }
  private shoulder(dt: number, p: THREE.Vector3, speed: number, sideways: boolean) {
    const o = this.room!, a = p.x - o.x, b = p.z - o.z;
    // walking along the balustrade one looks out: holding "left" or "right" goes all the way round
    if (this.hands < 0 && sideways && speed > 0.4 && Math.hypot(a, b) > o.r) { const d = Math.atan2(-a, -b) - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-2.4 * dt)); }
    this.pitch = Math.min(0.75, Math.max(-0.35, this.pitch)); const s = Math.sin(this.yaw), c = Math.cos(this.yaw), off = this.cam.aspect < 0.8 ? 0.16 : 0.34, at = (l: number): [number, number] => [p.x + s * l + c * off * Math.min(1, l), p.z + c * l - s * off * Math.min(1, l)];
    let l = 0; while (l < 2.3 && !this.inWall(...at(l + 0.08))) l += 0.08; this.near = this.ready ? soft(this.near, l, l < this.near ? 16 : 3.5, dt) : l; this.ready = true; const [x, z] = at(this.near), up = p.y + 1.62 + Math.min(1, this.near) * 0.2 + Math.sin(this.pitch) * this.near * 0.8;
    this.cam.position.set(x, up, z); this.cam.lookAt(x - s * Math.cos(this.pitch), up - Math.sin(this.pitch), z - c * Math.cos(this.pitch));
  }
  /** How far the camera can stand off (as a part of `L`) before it would be inside a building. */
  private free(x: number, y: number, z: number, yaw: number, L: number): number {
    const dx = Math.sin(yaw) * Math.cos(this.pitch) * L, dy = Math.sin(this.pitch) * L, dz = Math.cos(yaw) * Math.cos(this.pitch) * L; for (let k = 0.05; k <= 1; k += 0.05) if (this.g.indoors(x + dx * k, y + dy * k, z + dz * k)) return k - 0.05; return 1;
  }
  /** Somebody stands with the back to a house: the side from which the camera still sees them, as near to `yaw` as it goes. */
  clear(yaw: number, x: number, y: number, z: number): number { for (let a = 0; a < 2.6; a += 0.2) for (const s of [1, -1]) if (this.free(x, y + 1.45, z, yaw + a * s, this.far * 1.2) >= 0.9) return yaw + a * s; return yaw; }
  update(dt: number, p: THREE.Vector3, heading: number, speed: number, forward: number, sideways: number) {
    this.hands -= dt; const along = !!this.room && Math.abs(sideways) > Math.abs(forward);
    // behind the hero, slowly, and not when they walk towards the camera
    if (this.hands < 0 && speed > 0.8 && forward > -0.35 && !along) { const d = Math.atan2(Math.sin(heading + Math.PI - this.yaw), Math.cos(heading + Math.PI - this.yaw)); this.yaw += d * (1 - Math.exp(-dt * 0.95 * Math.min(1, speed / 3))); if (this.pitch < 0.05 || this.pitch > 0.5 && !this.wide) this.pitch = soft(this.pitch, 0.2, 0.6, dt); }
    if (this.room) { this.shoulder(dt, p, speed, along); return; }
    if (this.wide && this.hands < 0) { this.pitch = soft(this.pitch, 0.44, 0.9, dt); this.far = soft(this.far, 10, 0.9, dt); this.far0 = 6; } else if (!this.wide && this.far0) { this.far = soft(this.far, this.far0, 0.9, dt); if (Math.abs(this.far - this.far0) < 0.1 || this.hands > 0) this.far0 = 0; }
    const eye = new THREE.Vector3(p.x, p.y + 1.45, p.z), fresh = !this.ready; if (fresh) { this.look.copy(eye); this.lift = 0; this.ready = true; } else { this.look.x = soft(this.look.x, eye.x, 14, dt); this.look.z = soft(this.look.z, eye.z, 14, dt); this.look.y = soft(this.look.y, eye.y, 7, dt); }
    const wide = this.cam.aspect < 0.8 ? 1.18 : 1, all = this.far * wide, can = Math.max(1.1 / all, this.free(this.look.x, this.look.y, this.look.z, this.yaw, all)); this.open = fresh ? can : soft(this.open, can, can < this.open ? 16 : 2.5, dt); const L = all * this.open, dx = Math.sin(this.yaw), dz = Math.cos(this.yaw); let need = 0;
    for (let i = 1; i <= 8; i++) { const k = (i / 8) * L * Math.cos(this.pitch), y = this.look.y + Math.sin(this.pitch) * (i / 8) * L, x = this.look.x + dx * k, z = this.look.z + dz * k, h = Math.max(this.g.land(x, z), this.g.rock(x, z), 0) + 0.45; need = Math.max(need, ((h - y) / i) * 8); }
    this.lift = soft(this.lift, need, need > this.lift ? 12 : 2.2, dt);
    this.cam.position.set(this.look.x + dx * L * Math.cos(this.pitch), this.look.y + Math.sin(this.pitch) * L + this.lift, this.look.z + dz * L * Math.cos(this.pitch));
    this.cam.position.y = Math.max(this.cam.position.y, Math.max(this.g.land(this.cam.position.x, this.cam.position.z), 0) + 0.35);
    this.cam.lookAt(this.look);
  }
}
