/** Everything that grows, and the rocks: the full models near the hero, simple shapes far away, and grass only around the feet. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Nature, dropNature, type ModelName, type Spot } from '../island/nature';
import { look } from '../island/kit';
import type { Ground } from './ground';

export type Row = [ModelName, number, number, number, number, number?];
const PINE = new Set(['pine1', 'pine2']);
const TINTS = ['#ffffff', '#f3f0dc', '#e9f2e0', '#fff4dc', '#e4ecd8'];

/** Some shapes as one, for the many trees far away. */
function heaps(l: THREE.BufferGeometry[]): THREE.BufferGeometry { const g = mergeGeometries(l.map((o) => (o.index ? o.toNonIndexed() : o))); for (const o of l) o.dispose(); return g; }

export class Green {
  readonly group = new THREE.Group(); private full: THREE.Group; private far: THREE.InstancedMesh[] = []; private grass: THREE.InstancedMesh; private at = new THREE.Vector3(1e9, 0, 0); private gx = 1e9; private gz = 1e9;
  private spots: { list: Spot[]; round: THREE.InstancedMesh; pine: THREE.InstancedMesh; trunk: THREE.InstancedMesh };
  constructor(nature: Nature, private g: Ground, trees: Row[], low: Row[], rocks: Row[], ground: ImageData, time: { value: number }) {
    const tint = (i: number) => new THREE.Color(TINTS[i % TINTS.length]), y = (r: Row) => g.land(r[1], r[2]);
    const T: Spot[] = trees.map((r, i) => ({ m: r[0], x: r[1], y: y(r) - 0.05, z: r[2], s: r[3], ry: r[4], tint: tint(i) }));
    const L: Spot[] = low.map((r, i) => ({ m: r[0], x: r[1], y: y(r) - 0.03, z: r[2], s: r[3], ry: r[4], tint: tint(i) })), R: Spot[] = rocks.map((r, i) => ({ m: r[0], x: r[1], y: g.bed(r[1], r[2], r[3], r[5] ?? 0.18), z: r[2], s: r[3], ry: r[4], tint: new THREE.Color(['#d9cfbd', '#cfc5b4', '#e2d8c6'][i % 3]) }));
    this.full = nature.build([...T, ...L, ...R]); this.group.add(this.full);
    // in the open light: grey stones instead of dark ones, and trunks that are brown and not red
    for (const o of this.full.children) { const im = o as THREE.InstancedMesh, c = im.userData.tint as Float32Array, k = im.name.startsWith('rock') ? [2.15, 1.95, 2.0] : (im.material as THREE.MeshLambertMaterial).vertexColors ? [0.95, 1.25, 1.35] : null; if (k) for (let i = 0; i < c.length; i++) c[i] *= k[i % 3]; }
    // far trees: a crown of four round heaps or three skirts, and a trunk, in the colours of the real ones
    const crown = heaps([[0, -0.1, 0, 0.72], [0.45, 0.02, 0.2, 0.52], [-0.4, 0.12, -0.26, 0.56], [0.02, 0.45, 0.08, 0.5]].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z))), cone = heaps([[-0.72, 1, 1.05], [0.02, 0.76, 0.95], [0.7, 0.5, 1]].map(([y, r, h]) => new THREE.ConeGeometry(r, h, 8, 1, true).translate(0, y, 0))), stem = new THREE.CylinderGeometry(0.09, 0.13, 1, 5);
    const leaf = (a: string, b: string) => { const m = new THREE.MeshLambertMaterial(); m.onBeforeCompile = (s) => { s.uniforms.uA = { value: new THREE.Color(a) }; s.uniforms.uB = { value: new THREE.Color(b) }; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;'); s.fragmentShader = 'uniform vec3 uA, uB; varying vec3 vL;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float q = fract(sin(dot(floor(vL * 5.0), vec3(12.9, 78.2, 37.7))) * 43758.5); diffuseColor.rgb = mix(uA, uB, clamp(vL.y * 0.45 + 0.42 + (q - 0.5) * 0.28, 0.0, 1.0));\n#include <color_fragment>'); }; return m; };
    const mk = (geo: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.InstancedMesh(geo, m, T.length); o.frustumCulled = false; this.group.add(o); this.far.push(o); return o; };
    this.spots = { list: T, round: mk(crown, leaf('#2F6B2C', '#96B457')), pine: mk(cone, leaf('#1F5138', '#5F9E54')), trunk: mk(stem, new THREE.MeshLambertMaterial({ color: '#6b5138' })) };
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
  dispose() { dropNature(this.full); for (const o of [...this.far, this.grass]) { o.dispose(); o.geometry.dispose(); } }
  /** Draw what fits this place: called every frame, works only after a few metres. */
  update(hero: THREE.Vector3, cam: THREE.Vector3) {
    if (Math.hypot(hero.x - this.gx, hero.z - this.gz) > 2.5) { this.gx = hero.x; this.gz = hero.z; this.sow(hero.x, hero.z); }
    if (cam.distanceTo(this.at) < 3) return; this.at.copy(cam);
    const R = look.light ? 20 : 46, r2 = R * R, small = look.light ? 18 : 40;
    for (const o of this.full.children) {
      const im = o as THREE.InstancedMesh, all = im.userData.all as Float32Array, tint = im.userData.tint as Float32Array, rock = im.name.startsWith('rock'), low = !rock && !/tree|pine|dead/.test(im.name), M = im.instanceMatrix.array as Float32Array, C = im.instanceColor!.array as Float32Array; let n = 0;
      for (let k = 0; k * 16 < all.length; k++) { const dx = all[k * 16 + 12] - cam.x, dz = all[k * 16 + 14] - cam.z, d2 = dx * dx + dz * dz; if (rock ? d2 > 260 * 260 : low ? d2 > small * small : d2 > r2) continue; M.set(all.subarray(k * 16, k * 16 + 16), n * 16); C.set(tint.subarray(k * 3, k * 3 + 3), n * 3); n++; }
      im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true;
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), S = this.spots, cnt = { round: 0, pine: 0, trunk: 0 }, up = new THREE.Vector3(0, 1, 0);
    for (const t of S.list) {
      const dx = t.x - cam.x, dz = t.z - cam.z; if (dx * dx + dz * dz <= r2 || t.m === 'dead') continue; q.setFromAxisAngle(up, t.ry); const pine = PINE.has(t.m), k = pine ? 0.72 : 0.82;
      const o = pine ? S.pine : S.round; o.setMatrixAt(pine ? cnt.pine++ : cnt.round++, m.compose(new THREE.Vector3(t.x, t.y + t.s * (pine ? 1.65 : 1.62), t.z), q, new THREE.Vector3(t.s * k, t.s * (pine ? 1.02 : 0.8), t.s * k)));
      S.trunk.setMatrixAt(cnt.trunk++, m.compose(new THREE.Vector3(t.x, t.y + t.s * 0.5, t.z), q, new THREE.Vector3(t.s, t.s * 1.1, t.s)));
    }
    S.round.count = cnt.round; S.pine.count = cnt.pine; S.trunk.count = cnt.trunk; for (const o of this.far) o.instanceMatrix.needsUpdate = true;
  }
}
