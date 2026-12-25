/** Who lives here on the free days: hens that have found the bridge, and butterflies that come to what flowers. */
import * as THREE from 'three';
import { wind } from '../island/gear';
import { hear } from '../stage/sound';
import { chance } from '../stage/outdoors';
import type { Ground } from '../terrain/ground';
import { Herd } from '../terrain/wild';
import type { Free } from './free';
import { BEDS, BERRIES } from './places';
import { joined, tinted } from './tackle';

/** The first morning after the bridge they stand before the house. */
export const hensHere = (f: Free) => f.seen.includes('hens') || (f.bridge && f.seen.includes('called') && f.time === 0);
const HOMES = [[-26.5, 69.5], [-24, 71.5], [-28.6, 72], [-25.6, 74]] as const, PER_ROW = 4;
const WINGS = ['#F4E3A1', '#F2F0E6', '#E9A24B', '#9CC3E6'];

export class Life {
  readonly group = new THREE.Group(); private hens: Herd | null = null; private wings = wing(); private spots: { x: number; y: number; z: number }[] = [];
  constructor(private g: Ground, f: Free) { this.group.add(this.wings); this.garden(f); if (hensHere(f)) { this.hens = new Herd(g, 'hen', 0.42, HOMES, { wide: 2.6, seen: 80, rest: 2.2, call: (loud) => hear.cluck(3, 0.6 * loud) }); this.group.add(this.hens.group); } }
  /** The more rows grow, the more of them come. */
  garden(f: Free) { const at = (x: number, z: number, up: number) => ({ x, y: this.g.land(x, z) + up, z }); this.spots = [at(BERRIES.x, BERRIES.z, 0.55), at(BERRIES.x + 1.5, BERRIES.z - 1, 0.7), at(-22, 78, 0.8), at(6, 70, 0.8), ...f.rows.flatMap((r, i) => (r.crop && r.grown > 0 ? Array.from({ length: PER_ROW }, (_, k) => at(BEDS[i].x + (k - 1.5) * 0.7, BEDS[i].z, r.crop === 'tomato' ? 1.15 : 0.6)) : []))]; this.wings.count = this.spots.length; }
  update(dt: number, time: number, x: number, z: number) {
    this.hens?.update(dt, time, x, z); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), w = this.wings;
    this.spots.forEach((s, i) => { const a = time * (0.5 + chance(i) * 0.5) + i * 2.4, r = 0.35 + 0.35 * Math.sin(time * 0.37 + i * 1.9), px = s.x + Math.cos(a) * r + Math.sin(time * 1.7 + i) * 0.12, pz = s.z + Math.sin(a) * r; w.setMatrixAt(i, m.compose(new THREE.Vector3(px, s.y + Math.sin(time * 1.9 + i * 3) * 0.14, pz), q.setFromEuler(e.set(-0.35, -a, 0, 'YXZ')), one)); }); w.instanceMatrix.needsUpdate = true;
  }
}
/** All butterflies in one draw call; the graphics chip beats their wings. */
function wing(): THREE.InstancedMesh {
  const lobe = (s: number, x: number, z: number, rx: number, rz: number) => tinted(new THREE.CircleGeometry(1, 9).scale(rx, rz, 1).rotateX(-Math.PI / 2).rotateY(s * 0.5).translate(s * x, 0, z), '#FFFFFF'), half = (s: number) => joined([lobe(s, 0.03, -0.018, 0.034, 0.021), lobe(-s, -0.023, 0.018, 0.025, 0.018)]), g = joined([half(1), half(-1), tinted(new THREE.CapsuleGeometry(0.004, 0.04, 2, 5).rotateX(Math.PI / 2), '#3A2C22')]), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.uniforms.uT = wind.time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat id = float(gl_InstanceID) * 1.7; float fold = sin(uT * 19.0 + id * 5.0) * 0.55 + 0.5; transformed.y += abs(position.x) * fold * 1.5; transformed.x *= 1.0 - fold * 0.35;'); };
  const o = new THREE.InstancedMesh(g, mat, 4 + PER_ROW * BEDS.length); o.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < o.count; i++) o.setColorAt(i, c.set(WINGS[i % WINGS.length])); return o;
}
