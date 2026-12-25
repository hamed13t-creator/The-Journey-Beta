/** What one sees when somebody fishes: a rod that bends, the line, the float, rings on the water where fish eat, and the fish itself. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rope } from '../stage/rope';
import type { Kind } from './fish';

const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };
/** Paint a shape in one colour and hand it on. */
export const tinted = (g: THREE.BufferGeometry, c: string): THREE.BufferGeometry => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); const n = q.attributes.position.count, col = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(col, i * 3); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); q.deleteAttribute('uv'); return q; };
export const joined = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => { const g = mergeGeometries(parts)!; parts.forEach((p) => p.dispose()); return own(g); };
const LONG = 2.7;

export class Tackle {
  readonly group = new THREE.Group(); private rod = new Rope(12, 0.013, '#8A5F38'); private line = new Rope(26, 0.004, '#F2F4F0'); private float: THREE.Mesh; private rings: THREE.Mesh[] = []; private mark: THREE.Mesh; private fish: THREE.Mesh | null = null; private school: THREE.InstancedMesh; private heart = new THREE.Vector3();
  /** How far the rod leans back (0 = it points over the water, 1 = behind the shoulder), how much it bends, and which way it is pulled. */ lean = 0.25; bend = 0; side = 0;
  /** Where the float is (null = the line is wound up), and where fish eat now. */ at: THREE.Vector3 | null = null; shoal: THREE.Vector3 | null = null; /** Where the throw would land. */ aim: THREE.Vector3 | null = null; /** How deep the float is pulled under. */ dip = 0; slack = 0.4;
  constructor() {
    this.float = new THREE.Mesh(joined([tinted(new THREE.SphereGeometry(0.075, 12, 9, 0, 7, 0, Math.PI / 2), '#D2422E'), tinted(new THREE.SphereGeometry(0.075, 12, 6, 0, 7, Math.PI / 2, Math.PI / 2), '#F6F2E6'), tinted(new THREE.CylinderGeometry(0.009, 0.009, 0.17, 5).translate(0, 0.12, 0), '#2B2523')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
    const ring = own(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2)); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#F4FBFA', transparent: true, depthWrite: false })); r.renderOrder = 4; this.rings.push(r); }
    this.mark = new THREE.Mesh(own(new THREE.RingGeometry(0.26, 0.4, 28).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: '#F2BD6D', transparent: true, opacity: 0.95, depthWrite: false })); this.mark.renderOrder = 5;
    const back = own(new THREE.ShapeGeometry(new THREE.Shape([[0.2, 0], [0.13, 0.045], [0, 0.055], [-0.13, 0.015], [-0.2, 0.05], [-0.17, 0], [-0.2, -0.05], [-0.13, -0.015], [0, -0.055], [0.13, -0.045]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2));
    this.school = new THREE.InstancedMesh(back, new THREE.MeshBasicMaterial({ color: '#123B47', transparent: true, opacity: 0.42, depthWrite: false }), 6); this.school.renderOrder = 3; this.school.frustumCulled = false; this.group.add(this.school);
    this.group.add(this.rod.mesh, this.line.mesh, this.float, this.mark, ...this.rings);
  }
  /** The tip of the rod: the line begins here. */
  readonly tip = new THREE.Vector3();
  update(time: number, hand: THREE.Vector3) {
    const a = -0.35 + this.lean * 2.5, up = Math.max(0.12, Math.sin(Math.PI * 0.27 + a * 0.62)), out = Math.cos(Math.PI * 0.27 + a * 0.62) * (1 - this.bend * 0.18); this.tip.set(hand.x + this.side * this.bend * 0.8, hand.y + up * LONG * (1 - this.bend * 0.42), hand.z + out * LONG); this.rod.hang(hand, this.tip, -0.05 - this.bend * 0.42);
    const f = this.at; this.float.visible = !!f && !this.fish; if (f) { this.float.position.set(f.x, 0.02 + Math.sin(time * 2.1) * 0.025 - this.dip * 0.24, f.z); this.float.rotation.set(Math.sin(time * 1.4) * 0.12 + this.dip * 0.5, 0, Math.sin(time * 1.1) * 0.12); }
    const end = this.fish ? this.fish.position.clone() : f ? this.float.position.clone().setY(this.float.position.y + 0.16) : this.tip.clone().add(new THREE.Vector3(Math.sin(time * 1.7) * 0.06, -1.2, 0.1)); this.line.hang(this.tip, end, f && !this.fish ? this.slack : 0.02);
    const s = this.shoal; this.rings.forEach((r, i) => { r.visible = !!s; if (!s) return; const k = (time * 0.42 + i / 3) % 1, d = 0.3 + k * 1.7; r.position.set(s.x + Math.sin(i * 2.4) * 0.6, 0.07, s.z + Math.cos(i * 2.4) * 0.6); r.scale.set(d, 1, d); (r.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.95; });
    this.swim(time);
    this.mark.visible = !!this.aim; if (this.aim) this.mark.position.copy(this.aim).setY(0.09);
  }
  /** Dark backs under the rings. They come to a bait that falls near them, and take no notice of one that falls far away. */
  private swim(time: number) {
    this.school.visible = !!this.shoal; if (!this.shoal) return; const near = this.at && this.at.distanceTo(this.shoal) < 3.4, to = near ? this.at! : this.shoal; if (this.heart.distanceTo(this.shoal) > 6) this.heart.copy(this.shoal); this.heart.lerp(to, 0.025); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3();
    for (let i = 0; i < this.school.count; i++) { const turn = i % 2 ? 1 : -1, a = time * (0.55 + (i % 3) * 0.12) * turn + i * 1.9, r = 0.55 + (i % 4) * 0.28 + Math.sin(time * 0.7 + i) * 0.15, big = 1.1 + (i % 3) * 0.3; this.school.setMatrixAt(i, m.compose(new THREE.Vector3(this.heart.x + Math.cos(a) * r, 0.045, this.heart.z + Math.sin(a) * r), q.setFromAxisAngle(Y, -a - (turn * Math.PI) / 2 + Math.sin(time * 7 + i * 2) * 0.12), one.set(big, 1, big))); } this.school.instanceMatrix.needsUpdate = true;
  }
  /** The fish hangs on the line, or is gone again. */
  hang(k: Kind | null, cm = 0): THREE.Mesh | null { this.fish?.removeFromParent(); this.fish = null; if (!k) return null; const m = (this.fish = new THREE.Mesh(fishShape(k), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.15, side: THREE.DoubleSide }))); m.scale.setScalar(cm / 100); m.rotation.set(0, 0, Math.PI / 2); m.castShadow = true; this.group.add(m); return m; }
}
/** One metre from nose to tail, the nose at 0; it swims towards +x. */
function fishShape(k: Kind): THREE.BufferGeometry {
  const slim = k.id === 'bass' || k.id === 'mullet', high = slim ? 0.13 : 0.21, body = new THREE.SphereGeometry(0.5, 24, 14).toNonIndexed(), p = body.attributes.position, col = new Float32Array(p.count * 3), back = new THREE.Color(k.back), belly = new THREE.Color(k.belly), dark = new THREE.Color('#2B3034'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = x + 0.5, thin = t < 0.3 ? 0.45 + (t / 0.3) * 0.55 : 1; c.copy(belly).lerp(back, Math.min(1, Math.max(0, y * 2.1 + 0.42))); if (k.bands && k.bands < 3 && (Math.abs(x - 0.24) < 0.035 || Math.abs(x + 0.3) < 0.04)) c.lerp(dark, 0.8); if (k.bands > 3 && Math.sin((x + 0.5) * k.bands * 6.28) > 0.45 && y > -0.2) c.lerp(dark, 0.35); if (k.id === 'gilthead' && x > 0.33 && x < 0.38 && y > 0.05) c.set('#E8C35A'); c.toArray(col, i * 3); p.setXYZ(i, -0.42 + x * 0.84, y * 2 * high * thin, z * high * 0.85 * thin); }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3)); body.deleteAttribute('uv'); body.computeVertexNormals();
  const flat = (pts: number[][], tint: string) => { const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))); return tinted(g, tint); };
  return joined([body, flat([[-0.8, 0], [-1, 0.17], [-0.94, 0], [-1, -0.17]], k.back), flat([[-0.2, high * 0.9], [-0.42, high * 1.45], [-0.64, high * 0.62]], k.back), flat([[-0.5, -high * 0.8], [-0.6, -high * 1.25], [-0.66, -high * 0.5]], k.back), ...[1, -1].map((s) => tinted(new THREE.SphereGeometry(0.018, 8, 6).translate(-0.1, high * 0.25, s * high * 0.52), '#15181A'))]);
}
