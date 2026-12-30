/** What the sea shows around a boat that sails: the foam behind her, the wind on the water, the way that no sail can take, and a dolphin that knows a better one. */
import * as THREE from 'three';
import { bake, grp, add, M } from '../island/kit';
import { chance } from '../stage/outdoors';
import { Puffs } from '../house/weather';
import { ease, easeTurn } from '../stage/stage';

const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; }, RAD = Math.PI / 180;
/** Two white lines that spread out behind the boat and fade away. */
export class Wake {
  readonly mesh: THREE.Mesh; private pts: { x: number; z: number; nx: number; nz: number; k: number }[] = []; private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute; private static N = 46;
  constructor() {
    const n = Wake.N, g = own(new THREE.BufferGeometry()), I: number[] = []; this.pos = new THREE.BufferAttribute(new Float32Array(n * 6 * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(n * 6 * 4), 4); g.setAttribute('position', this.pos); g.setAttribute('color', this.col);
    for (let i = 0; i < n - 1; i++) for (const s of [0, 3]) for (const q of [0, 1]) { const a = i * 6 + s + q, b = a + 6; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  update(x: number, z: number, head: number, power: number) {
    const a = head * RAD, dx = Math.sin(a), dz = -Math.cos(a), last = this.pts[0], here = { x: x + dx * 1.9, z: z + dz * 1.9, nx: -dz, nz: dx, k: power }; if (!last || Math.hypot(last.x - here.x, last.z - here.z) > 0.8) { this.pts.unshift(here); if (this.pts.length > Wake.N - 1) this.pts.pop(); }
    const list = [here, ...this.pts], n = Wake.N; for (let i = 0; i < n; i++) { const p = list[Math.min(i, list.length - 1)], t = i / n, off = 0.32 + Math.min(1, i / 4) * 0.55 + t * 2.7, w = 0.1 + t * 0.75, alpha = i >= list.length ? 0 : p.k * (1 - t) ** 1.6 * 0.85 * (0.75 + 0.25 * chance(Math.round((p.x + p.z) * 3))); for (const [s, k] of [[1, 0], [-1, 3]]) for (let q = 0; q < 3; q++) { const o = (off + (q - 1) * w) * s, j = i * 6 + k + q; this.pos.setXYZ(j, p.x + p.nx * o, 0.05, p.z + p.nz * o); this.col.setXYZW(j, 0.95, 0.98, 0.97, q === 1 ? alpha : 0); } }
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}
/** Gusts that run over the water from the north, and the part of the sea into which no sail pulls. */
export class WindSigns {
  readonly group = new THREE.Group(); private streaks: THREE.InstancedMesh; private fan: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private at: { x: number; z: number; v: number }[]; private m = new THREE.Matrix4(); /** How clearly the closed part is drawn (0..1). */ closed = 0; private now = 0;
  constructor(dead: number) {
    const n = 34; this.streaks = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(0.1, 5).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#F4FBFA', transparent: true, opacity: 0.34, depthWrite: false }), n); this.streaks.frustumCulled = false; this.streaks.renderOrder = 3; this.at = Array.from({ length: n }, (_, i) => ({ x: (chance(i * 3) - 0.5) * 76, z: (chance(i * 5 + 1) - 0.5) * 76, v: 13 + chance(i * 7) * 7 }));
    const P = [0, 0, 0], C = [0.95, 0.2, 0.1, 0.85], I: number[] = [], k = 22; for (let i = 0; i <= k; i++) { const a = (-dead + (2 * dead * i) / k) * RAD; P.push(Math.sin(a) * 17, 0, -Math.cos(a) * 17); C.push(0.95, 0.2, 0.1, 0.16); if (i) I.push(0, i, i + 1); }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); this.fan = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); this.fan.renderOrder = 3; this.group.add(this.streaks, this.fan);
  }
  update(dt: number, x: number, z: number) {
    this.at.forEach((p, i) => { p.z += p.v * dt; const dx = p.x - x, dz = p.z - z; if (dz > 38) p.z -= 76; if (dz < -38) p.z += 76; if (dx > 38) p.x -= 76; if (dx < -38) p.x += 76; const s = Math.max(0.01, 1 - Math.hypot(p.x - x, p.z - z) / 40); this.streaks.setMatrixAt(i, this.m.makeScale(1, 1, 0.4 + s).setPosition(p.x, 0.07, p.z)); }); this.streaks.instanceMatrix.needsUpdate = true;
    this.now = ease(this.now, this.closed, 3, dt); this.fan.visible = this.now > 0.02; this.fan.material.opacity = this.now; this.fan.position.set(x, 0.09, z);
  }
}
/** It swims ahead on the course that brings the boat on, and jumps out of the water again and again. */
export class Dolphin {
  /** The water that it throws up, and the white ring that stays for a moment. */ readonly foam = new THREE.Group(); private drops = new Puffs(70, '#F4FBFC', 0.5, 7); private ring = new THREE.Mesh(own(new THREE.RingGeometry(0.55, 1, 30).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#F4FBFC', transparent: true, opacity: 0, depthWrite: false }));
  readonly obj = new THREE.Group(); private body: THREE.Object3D; private way = 0; private k = 0; private far = 40; /** Does it come along? */ here = false; onJump: () => void = () => {}; onDive: (at: THREE.Vector3) => void = () => {};
  constructor() {
    const b = grp(), back = M('#5F7480', { roughness: 0.35 }), belly = M('#D5DDDC', { roughness: 0.4 }), shape = (r: [number, number][], m: THREE.Material, sy: number, y: number) => { const g = own(new THREE.LatheGeometry(r.map(([x, z]) => new THREE.Vector2(x, z)), 14)); g.rotateX(Math.PI / 2); g.scale(1, sy, 1); add(g, m, 0, y, 0, b); };
    shape([[0.001, -1.15], [0.05, -1.1], [0.1, -0.8], [0.22, -0.3], [0.29, 0.15], [0.27, 0.5], [0.2, 0.76], [0.1, 0.9], [0.07, 1.0], [0.05, 1.16], [0.001, 1.2]], back, 0.95, 0); shape([[0.001, -0.7], [0.12, -0.45], [0.235, 0.05], [0.24, 0.42], [0.16, 0.72], [0.06, 0.95], [0.04, 1.12], [0.001, 1.15]], belly, 0.85, -0.055);
    const fin = (p: number[][], x: number, y: number, z: number, turn: [number, number, number]) => { const s = new THREE.Shape(p.map(([u, v]) => new THREE.Vector2(u, v))), g = own(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false })); g.translate(0, 0, -0.015); const f = add(g, back, x, y, z, b); f.rotation.set(...turn); }, tri = [[0, 0], [0.34, 0], [0.02, 0.32]];
    fin(tri, 0, 0.2, 0.16, [0, Math.PI / 2, 0]); fin(tri, 0.18, -0.12, 0.42, [Math.PI / 2 + 0.5, 0, -0.5]); fin(tri.map(([u, v]) => [-u, v]), -0.18, -0.12, 0.42, [Math.PI / 2 + 0.5, 0, 0.5]); for (const s of [1, -1]) fin([[0, 0], [0.42 * s, -0.16], [0.02 * s, 0.24]], 0, 0, -1.02, [Math.PI / 2, 0, 0]);
    this.body = bake(b); this.obj.add(this.body); this.obj.visible = false; this.foam.add(this.drops.points, this.ring); this.ring.renderOrder = 4;
  }
  private splash(n: number, up: number) { const p = this.obj.position; this.foam.position.set(0, 0, 0); this.ring.position.set(p.x, 0.12, p.z); this.ring.scale.setScalar(0.5); this.ring.material.opacity = 0.75; for (let i = 0; i < n; i++) this.drops.puff(new THREE.Vector3(p.x, 0.1, p.z), 0.35, up, 1.5); }
  /** The boat is here; it leads towards `course` (degrees from north). */
  update(dt: number, x: number, z: number, course: number) {
    this.drops.update(dt); const m = this.ring.material; m.opacity = Math.max(0, m.opacity - dt * 0.6); this.ring.visible = m.opacity > 0; this.ring.scale.addScalar(dt * 1.6);
    this.far = ease(this.far, this.here ? 13 : 46, 0.9, dt); this.obj.visible = this.far < 40; if (!this.obj.visible) { this.way = course * RAD; return; }
    this.way = easeTurn(this.way, course * RAD, 1.3, dt); const was = this.k; this.k = (this.k + dt / 1.9) % 1; const up = Math.sin(this.k * Math.PI * 2), dive = Math.cos(this.k * Math.PI * 2); this.obj.position.set(x + Math.sin(this.way) * this.far, up * 1.15 - 0.42, z - Math.cos(this.way) * this.far); this.obj.rotation.set(-dive * 0.75, Math.PI - this.way, 0, 'YXZ');
    if (was < 0.05 && this.k >= 0.05) this.splash(14, 2.4); if (was < 0.44 && this.k >= 0.44) this.splash(30, 3.6);
    if (this.here && was < 0.03 && this.k >= 0.03) this.onJump(); if (this.here && was < 0.5 && this.k >= 0.5) this.onDive(this.obj.position.clone().setY(0.3));
  }
}
