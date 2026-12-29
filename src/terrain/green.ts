/** Everything that grows, and the rocks: the full models near the hero, simple shapes far away, and grass only around the feet. */
import * as THREE from 'three';
import { Nature, dropNature, type ModelName, type Spot } from '../island/nature';
import { look } from '../island/kit';
import type { Ground } from './ground';

export type Row = [ModelName, number, number, number, number, number?];
const PINE = new Set(['pine1', 'pine2']);
const TINTS = ['#ffffff', '#f3f0dc', '#e9f2e0', '#fff4dc', '#e4ecd8'];

export class Green {
  readonly group = new THREE.Group(); private full: THREE.Group; private far: THREE.InstancedMesh[] = []; private grass: THREE.InstancedMesh; private at = new THREE.Vector3(1e9, 0, 0); private gx = 1e9; private gz = 1e9; private seen = new THREE.Matrix4().makeScale(0, 0, 0);
  private spots: { list: Spot[]; round: THREE.InstancedMesh; pine: THREE.InstancedMesh };
  constructor(nature: Nature, private g: Ground, trees: Row[], low: Row[], rocks: Row[], ground: ImageData, time: { value: number }) {
    const tint = (i: number) => new THREE.Color(TINTS[i % TINTS.length]), y = (r: Row) => g.land(r[1], r[2]);
    const T: Spot[] = trees.map((r, i) => ({ m: r[0], x: r[1], y: y(r) - 0.05, z: r[2], s: r[3], ry: r[4], tint: tint(i) }));
    const L: Spot[] = low.map((r, i) => ({ m: r[0], x: r[1], y: y(r) - 0.03, z: r[2], s: r[3], ry: r[4], tint: tint(i) })), R: Spot[] = rocks.map((r, i) => ({ m: r[0], x: r[1], y: g.bed(r[1], r[2], r[3], r[5] ?? 0.18), z: r[2], s: r[3], ry: r[4], tint: new THREE.Color(['#f4ece0', '#e4ded6', '#fff8ec'][i % 3]) }));
    this.full = nature.build([...T, ...L, ...R]); this.group.add(this.full);
    // far trees: three pictures of a crown that cross, and a trunk
    const crowd = (name: 'farA' | 'farP') => { const o = nature.crowd(name, T.length); this.group.add(o); this.far.push(o); return o; };
    this.spots = { list: T, round: crowd('farA'), pine: crowd('farP') };
    for (const t of T) g.addPost({ x: t.x, z: t.z, r: 0.11 * t.s });
    this.grass = this.makeGrass(ground, time); this.group.add(this.grass);
  }
  private makeGrass(ground: ImageData, time: { value: number }): THREE.InstancedMesh {
    const P: number[] = [], K: number[] = [], I: number[] = [];                       // a tuft: nine blades that lean outwards
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.055, h = 0.2 + ((i * 7) % 5) * 0.035, c = Math.cos(a), s = Math.sin(a), w = 0.017, b = P.length / 3; for (const [u, v, o] of [[-w, 0, 0], [w, 0, 0], [-w * 0.75, h * 0.55, 0.035], [w * 0.75, h * 0.55, 0.035], [0, h, 0.11]]) { P.push(c * (r + o) - s * u, v, s * (r + o) + c * u); K.push(v / 0.34); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { s.uniforms.uTime = time; s.vertexShader = 'uniform float uTime; attribute float aK; varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vK = aK; vec2 org = vec2(instanceMatrix[3][0], instanceMatrix[3][2]); float gust = sin(uTime * 1.6 + org.x * 0.5 + org.y * 0.35) + 0.6 * sin(uTime * 3.1 + org.x * 1.7); transformed.xz += vec2(0.05, 0.03) * gust * aK * aK;`); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.74 + 0.62 * vK;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);'); };
    const o = new THREE.InstancedMesh(g, m, look.light ? 1300 : 3600); o.frustumCulled = false; o.receiveShadow = !look.light; o.setColorAt(0, new THREE.Color()); this.pix = ground; return o;
  }
  private pix!: ImageData;
  /** The colour of the painted ground here (0..1 each). */
  private paint(x: number, z: number): [number, number, number] { const g = this.g, i = Math.floor(((x - g.x0) / g.w) * this.pix.width), j = Math.floor(((z - g.z0) / g.d) * this.pix.height), k = (Math.min(this.pix.height - 1, Math.max(0, j)) * this.pix.width + Math.min(this.pix.width - 1, Math.max(0, i))) * 4, d = this.pix.data; return [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255]; }
  private sow(x: number, z: number) {
    const R = look.light ? 13 : 24, D = look.light ? 0.75 : 0.64, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), rnd = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }; let n = 0; const max = this.grass.instanceMatrix.count;
    for (let a = Math.floor((x - R) / D); a <= (x + R) / D; a++) for (let b = Math.floor((z - R) / D); b <= (z + R) / D; b++) {
      if (n >= max) break; const px = (a + rnd(a, b)) * D, pz = (b + rnd(b, a + 7)) * D, d = Math.hypot(px - x, pz - z); if (d > R) continue; const [r, g, bl] = this.paint(px, pz); if (g < r * 1.03 || g < bl * 1.25) continue; const y = this.g.land(px, pz); if (y < 0.9 || this.g.rock(px, pz) > y || rnd(a + 3, b) > 0.35 + (g - r) * 9) continue;
      const s = (0.6 + rnd(a, b + 5) * 0.75) * Math.min(1, (R - d) / 5 + 0.05); q.setFromAxisAngle(up, rnd(a + 1, b) * 6.28); this.grass.setMatrixAt(n, m.compose(new THREE.Vector3(px, y - 0.02, pz), q, new THREE.Vector3(s, s, s)));
      const fl = rnd(a + 11, b + 3); c.setRGB(r, g, bl, THREE.SRGBColorSpace); if (fl > 0.975) c.lerp(new THREE.Color(['#e8d37a', '#d98a6a', '#efe9dc'][Math.floor(fl * 4000) % 3]), 0.75); else c.multiplyScalar(1.25 + rnd(a, b) * 0.3); this.grass.setColorAt(n++, c);
    }
    this.grass.count = n; this.grass.instanceMatrix.needsUpdate = true; this.grass.instanceColor!.needsUpdate = true;
  }
  dispose() { dropNature(this.full); for (const o of [...this.far, this.grass]) o.dispose(); this.grass.geometry.dispose(); }
  /** Draw what fits this place: called every frame, works only when the camera moves. */
  update(hero: THREE.Vector3, camera: THREE.PerspectiveCamera) {
    if (Math.hypot(hero.x - this.gx, hero.z - this.gz) > 2.5) { this.gx = hero.x; this.gz = hero.z; this.sow(hero.x, hero.z); }
    const cam = camera.position, R = look.light ? 20 : 46, r2 = R * R, small = look.light ? 18 : 40, moved = cam.distanceTo(this.at) >= 3; if (moved) this.at.copy(cam);
    camera.updateMatrixWorld(); const now = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (!now.equals(this.seen)) { this.seen.copy(now); Nature.show(this.full, new THREE.Frustum().setFromProjectionMatrix(now), this.at, (m, d2) => d2 < (m.startsWith('rock') ? 260 * 260 : /tree|pine|dead/.test(m) ? r2 : small * small)); }
    if (!moved) return;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), S = this.spots, cnt = { round: 0, pine: 0 }, up = new THREE.Vector3(0, 1, 0);
    for (const t of S.list) {
      const dx = t.x - cam.x, dz = t.z - cam.z; if (dx * dx + dz * dz < r2 || t.m === 'dead') continue; const pine = PINE.has(t.m), o = pine ? S.pine : S.round;
      o.setMatrixAt(pine ? cnt.pine++ : cnt.round++, m.compose(new THREE.Vector3(t.x, t.y, t.z), q.setFromAxisAngle(up, t.ry), new THREE.Vector3(t.s, t.s, t.s)));
    }
    S.round.count = cnt.round; S.pine.count = cnt.pine; for (const o of this.far) o.instanceMatrix.needsUpdate = true;
  }
}
