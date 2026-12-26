/** Four rows of earth in the old field, and what grows on them: one drawing for the leaves of a row and one for its fruit. */
import * as THREE from 'three';
import { chance } from '../stage/outdoors';
import type { Ground } from '../terrain/ground';
import { ROW, ROWS, size, sort, type Crop, type Row } from './garden';
import { BEDS } from './places';
import { joined, tinted } from './tackle';

const leaf = (r: number, wide: number, up: number, turn: number, y: number, c: string) => { const g = new THREE.SphereGeometry(r, 7, 5); g.scale(1, 0.13, wide); g.translate(r * 0.95, 0, 0); g.rotateZ(up); g.rotateY(turn); g.translate(0, y, 0); return tinted(g, c); }, many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i)), ball = (r: number, x: number, y: number, z: number, c: string, sy = 1) => tinted(new THREE.SphereGeometry(r, 8, 6).scale(1, sy, 1).translate(x, y, z), c), stem = (r: number, tall: number, x = 0, z = 0, c = '#7C9A4E') => tinted(new THREE.CylinderGeometry(r * 0.7, r, tall, 5).translate(x, tall / 2, z), c);
/** The leaves of a grown plant in metres, and its fruit (with the flowers of the strawberry as a little white). */
const LOOK: Record<Crop, { green: () => THREE.BufferGeometry; fruit: () => THREE.BufferGeometry }> = {
  radish: { green: () => joined(many(5, (i) => leaf(0.045, 0.42, 1, i * 1.26, 0.01, i % 2 ? '#5F9A45' : '#74AD52'))), fruit: () => joined([ball(0.019, 0, 0.006, 0, '#D0355A')]) },
  lettuce: { green: () => joined([...many(9, (i) => leaf(0.07, 0.8, 0.28, i * 0.7, 0.01, i % 2 ? '#8CC05A' : '#A2CF68')), ...many(6, (i) => leaf(0.052, 0.8, 0.75, i * 1.05 + 0.3, 0.02, '#BBDD7E'))]), fruit: () => joined([ball(0.038, 0, 0.055, 0, '#CDE896', 0.85)]) },
  bean: { green: () => joined([stem(0.007, 0.44), ...many(9, (i) => leaf(0.07, 0.75, 0.25, i * 2.2, 0.1 + i * 0.038, i % 2 ? '#5C9150' : '#6FA45C'))]), fruit: () => joined(many(7, (i) => tinted(new THREE.CapsuleGeometry(0.007, 0.085, 2, 5).rotateZ(0.2).translate(Math.cos(i * 2.1) * 0.075, 0.14 + i * 0.032, Math.sin(i * 2.1) * 0.075), '#8FC24A'))) },
  tomato: { green: () => joined([stem(0.012, 1.02, 0.03, 0, '#A98658'), stem(0.012, 0.9), ...many(16, (i) => leaf(0.115, 0.5, 0.12, i * 2.4, 0.16 + i * 0.047, i % 2 ? '#47803B' : '#5A9448'))]), fruit: () => joined(many(11, (i) => ball(0.034, Math.cos(i * 2.4) * 0.12, 0.2 + i * 0.058, Math.sin(i * 2.4) * 0.12, i % 4 === 3 ? '#E8863A' : '#D8392B', 0.88))) },
  strawberry: { green: () => joined([...many(12, (i) => leaf(0.062, 0.8, 0.45, i * 2.1, 0.03 + (i % 3) * 0.022, i % 2 ? '#4C8A40' : '#62A04E')), ...many(3, (i) => ball(0.014, Math.cos(i * 2 + 0.5) * 0.08, 0.12, Math.sin(i * 2 + 0.5) * 0.08, '#FFFFFF', 0.4))]), fruit: () => joined(many(7, (i) => tinted(new THREE.ConeGeometry(0.02, 0.044, 7).rotateX(Math.PI).translate(Math.cos(i * 0.9) * 0.105, 0.035, Math.sin(i * 0.9) * 0.105), '#D92F38'))) },
};
/** A patch of wild strawberries under the trees. */
export function wildBerries(g: Ground, x: number, z: number, n = 26): THREE.Group {
  const o = new THREE.Group(), l = LOOK.strawberry, m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); for (const make of [l.green, l.fruit]) { const s = new THREE.InstancedMesh(make(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), n); s.castShadow = s.receiveShadow = true; for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.3 + Math.sqrt(i / n) * 1.9, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, k = 0.9 + chance(i) * 0.5; s.setMatrixAt(i, m.compose(new THREE.Vector3(px, g.land(px, pz), pz), q.setFromAxisAngle(Y, i), new THREE.Vector3(k, k, k))); } s.computeBoundingSphere(); o.add(s); } return o;
}
const DRY = new THREE.Color('#A98B63'), RICH = new THREE.Color('#6E4C31'), DARK = new THREE.Color('#38261A');
export class Beds {
  readonly group = new THREE.Group(); private earth: THREE.InstancedMesh; private grown: (THREE.InstancedMesh[] | null)[] = Array(ROWS).fill(null); private y: number[]; private mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }); private pail: THREE.Group;
  constructor(g: Ground) {
    this.y = BEDS.map((b) => g.land(b.x, b.z)); const hill = new THREE.PlaneGeometry(ROW + 0.35, 0.86, 48, 14).rotateX(-Math.PI / 2), p = hill.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / (ROW / 2 + 0.175), z = Math.abs(p.getZ(i)) / 0.43, e = Math.min(1, (1 - x) * 9) * Math.min(1, (1 - z) * 2.6); p.setY(i, e * 0.11 - 0.012 + (chance(i * 3) - 0.5) * 0.03 * e); } hill.computeVertexNormals(); hill.userData.own = true;
    this.earth = new THREE.InstancedMesh(hill, new THREE.MeshStandardMaterial({ roughness: 0.95 }), ROWS); this.earth.receiveShadow = true; BEDS.forEach((b, i) => { this.earth.setMatrixAt(i, new THREE.Matrix4().makeTranslation(b.x, this.y[i], b.z)); this.earth.setColorAt(i, RICH); }); this.earth.computeBoundingSphere(); this.group.add(this.earth);
    this.pail = new THREE.Group(); const tin = new THREE.Mesh(joined([tinted(new THREE.CylinderGeometry(0.17, 0.125, 0.3, 16, 1, true), '#8FA0A6'), tinted(new THREE.CircleGeometry(0.155, 16).rotateX(-Math.PI / 2).translate(0, 0.09, 0), '#5C8F9A')]), this.mat); tin.position.y = 0.15; tin.castShadow = true; this.pail.add(tin); this.pail.visible = false; this.group.add(this.pail);
  }
  /** The middle of a row, and the place of one plant on it. */
  mid(i: number) { return new THREE.Vector3(BEDS[i].x, this.y[i] + 0.1, BEDS[i].z); }
  private spot(i: number, k: number, n: number) { return this.mid(i).add(new THREE.Vector3(-ROW / 2 + ((k + 0.5) * ROW) / n, -0.005, (n > 24 ? (k % 2 ? 0.075 : -0.075) : 0) + (chance(k * 7 + i) - 0.5) * 0.03)); }
  bucket(at: THREE.Vector3 | null) { this.pail.visible = !!at; if (at) this.pail.position.copy(at); }
  soil(i: number, r: Row) { this.earth.setColorAt(i, new THREE.Color().copy(DRY).lerp(RICH, Math.min(1, r.food * 1.1)).lerp(DARK, Math.min(1, r.wet) * 0.85)); this.earth.instanceColor!.needsUpdate = true; }
  /** Show a row as it stands; `k` = how far it has grown (0..1), taken from the row unless it is given. */
  show(i: number, r: Row, k = r.crop ? r.grown / sort(r.crop).nights : 0) {
    this.soil(i, r); const crop = r.crop, old = this.grown[i]; if (old && old[0].userData.crop !== crop) { for (const m of old) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } this.grown[i] = null; } if (!crop) return;
    const set = (this.grown[i] ??= [LOOK[crop].green, LOOK[crop].fruit].map((f) => { const m = new THREE.InstancedMesh(f(), this.mat, sort(crop).max); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.crop = crop; this.group.add(m); return m; })), m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), full = size(r), s = (0.16 + 0.84 * k) * (0.35 + 0.65 * full), thin = 0.75 + 0.25 * full;
    set.forEach((o, w) => { o.count = w && k < 0.99 ? 0 : r.n; o.visible = o.count > 0; for (let j = 0; j < o.count; j++) { const v = s * (0.88 + chance(j * 5 + i) * 0.24); o.setMatrixAt(j, m.compose(this.spot(i, j, r.n), q.setFromAxisAngle(Y, chance(j * 3 + i) * 6.28), new THREE.Vector3(v * thin, v, v * thin))); } o.instanceMatrix.needsUpdate = true; });
  }
}
