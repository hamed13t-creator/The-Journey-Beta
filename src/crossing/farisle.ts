/**
 * The old island as it looks from the sea: hills with rocks at the water and trees on the slopes, the tower, the house and
 * the pier. Everything is one mesh with painted corners (one draw call). The air between us and the island is `haze`.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const HILLS: [number, number, number, number, number][] = [[-6, -1.4, 11, 4, 4], [7, -1.4, 9, 4, 2.9], [15, -1, 6.5, 3.2, 1.6], [-15, -1, 7, 3.2, 1.9], [1, 0.8, 16, 3.2, 1.1]];   // middle, half size, height
const rough = (x: number, z: number) => Math.sin(x * 1.7 + z * 2.3) * 0.5 + Math.sin(x * 3.9 - z * 3.1 + 1.3) * 0.3 + Math.sin(x * 7.3 + z * 6.1) * 0.2;
/** How high the ground is above the water (negative: sea). */
const ground = (x: number, z: number) => HILLS.reduce((h, [a, b, w, d, t]) => { const r = 1 - ((x - a) / w) ** 2 - ((z - b) / d) ** 2; return Math.max(h, r <= 0 ? -0.4 : t * Math.pow(r, 0.8)); }, -0.4) + rough(x, z) * 0.17;
const GRASS = new THREE.Color('#6F7F4C'), DRY = new THREE.Color('#9A8F5E'), ROCK = new THREE.Color('#8B8478'), SAND = new THREE.Color('#C9B88F'), WOOD = '#6B523C', TREE = ['#44593A', '#53683F', '#3B5040'];

/** One colour on every corner, and nothing but place, light direction and colour, so that all parts can be one mesh. */
function paint(g: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const f = g.index ? g.toNonIndexed() : g, c = new THREE.Color(colour), n = f.attributes.position.count; f.deleteAttribute('uv'); f.computeVertexNormals();
  f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3])), 3)); if (f !== g) g.dispose(); return f;
}
function land(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(46, 11, 150, 30); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)));
  const f = paint(g, '#fff'), q = f.attributes.position, c = f.attributes.color, mix = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const at = (k: 'getX' | 'getY' | 'getZ') => (q[k](i) + q[k](i + 1) + q[k](i + 2)) / 3, x = at('getX'), y = at('getY'), z = at('getZ'), steep = 1 - Math.abs(f.attributes.normal.getY(i)), v = rough(x * 0.8, z * 1.4);
    mix.copy(GRASS).lerp(DRY, 0.5 + v * 0.5); if (steep > 0.36 + v * 0.1) mix.lerp(ROCK, 0.85); if (y < 0.34 + v * 0.12) mix.copy(v > 0.05 ? ROCK : SAND);
    for (let k = 0; k < 3; k++) c.setXYZ(i + k, mix.r, mix.g, mix.b);
  }
  return f;
}
const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, colour: string, turn = 0) => { g.rotateY(turn); g.translate(x, y, z); return paint(g, colour); };

export class FarIsle {
  readonly obj = new THREE.Group(); readonly haze = { value: 0.7 }; readonly air = { value: new THREE.Color() };
  constructor() {
    const parts = [land()];
    // the tower: three drums of stone with a dark band, the gallery, the lamp room without light, a roof that leans
    const T = { x: -6.5, z: -0.6 }, foot = ground(T.x, T.z) - 0.3;
    for (const [a, b, h, y, c] of [[0.52, 0.47, 1.7, 0.85, '#D8CFBC'], [0.47, 0.42, 1.3, 2.35, '#A9604C'], [0.42, 0.36, 1.7, 3.85, '#D8CFBC'], [0.56, 0.44, 0.16, 4.78, '#6E675C'], [0.26, 0.28, 0.62, 5.15, '#4B5A60']] as [number, number, number, number, string][]) parts.push(put(new THREE.CylinderGeometry(b, a, h, 14), T.x, foot + y, T.z, c));
    parts.push(put(new THREE.ConeGeometry(0.44, 0.45, 12).rotateZ(0.1), T.x + 0.02, foot + 5.66, T.z, '#7C4335'));
    for (const y of [1.2, 2.6, 3.9]) parts.push(put(new THREE.BoxGeometry(0.12, 0.26, 0.1), T.x + 0.12, foot + y, T.z + 0.45, '#3A3A3C'));
    // the house above the pier
    const H = { x: 3.1, z: 2.4 }, floor = ground(H.x, H.z); parts.push(put(new THREE.BoxGeometry(1.5, 0.85, 0.9), H.x, floor + 0.3, H.z, '#CFC0A2'), put(new THREE.CylinderGeometry(0.62, 0.62, 1.7, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 6 + Math.PI / 3).scale(1, 0.75, 1), H.x, floor + 0.9, H.z, '#8E4D39'), put(new THREE.BoxGeometry(0.2, 0.5, 0.2), H.x - 0.5, floor + 1.4, H.z, '#8B8478'));
    for (const d of [-0.42, 0.42]) parts.push(put(new THREE.BoxGeometry(0.2, 0.24, 0.05), H.x + d, floor + 0.36, H.z + 0.46, '#3A3A3C'));
    for (const x of [-0.7, 0.2, 1.1, 1.9]) parts.push(put(new THREE.BoxGeometry(0.1, 0.8, 0.1), x, 0.15, 4.6, WOOD)); parts.push(put(new THREE.BoxGeometry(3, 0.09, 0.4), 0.6, 0.5, 4.6, WOOD), put(new THREE.BoxGeometry(0.4, 0.09, 1.8), 1.9, 0.5, 3.8, WOOD));
    // trees where the ground is not too low, thick in the woods and thin on the ridge
    for (let i = 0; i < 420; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12543.123, x = ((a - Math.floor(a)) - 0.5) * 38, z = (b - Math.floor(b)) * 6 - 2.4, y = ground(x, z), s = 0.24 + ((a * 7) % 1 + 1) % 1 * 0.22;
      if (y < 0.55 || rough(x * 0.5, z * 0.5) < -0.12 || Math.hypot(x - T.x, z - T.z) < 1.1 || Math.hypot(x - H.x, (z - H.z) * 0.6) < 1.5) continue;
      parts.push(put(i % 3 ? new THREE.IcosahedronGeometry(s, 0).scale(1, 1.15, 1) : new THREE.ConeGeometry(s * 0.7, s * 2.6, 6), x, y + s * (i % 3 ? 0.7 : 1.1), z, TREE[i % TREE.length]));
    }
    const g = mergeGeometries(parts); for (const p of parts) p.dispose(); g.userData.own = true;
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
    m.onBeforeCompile = (s) => { s.uniforms.uHaze = this.haze; s.uniforms.uAir = this.air; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHaze; uniform vec3 uAir;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uAir, uHaze);'); };
    this.obj.add(new THREE.Mesh(g, m));
  }
}
