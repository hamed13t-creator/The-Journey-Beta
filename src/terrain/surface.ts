/** The ground as a picture: pieces that are fine near the camera and coarse far away, painted from above, with rock where it is steep. */
import * as THREE from 'three';
import type { Ground } from './ground';

const Q = 64, FINE = 46, MID = 135;
export const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;

export function groundMaterial(map: THREE.Texture | null = null): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normal;');
    s.fragmentShader = `varying vec3 vW; varying vec3 vWN;\n${NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float far = distance(vW, cameraPosition), near = 1.0 - smoothstep(12.0, 60.0, far), mid = 1.0 - smoothstep(60.0, 260.0, far), wide = 1.0 - smoothstep(180.0, 480.0, far); vec3 N = normalize(vWN); float steep = smoothstep(0.80, 0.66, N.y);
  float a = n21(vW.xz * 1.7), b = n21(vW.xz * 6.3 + 9.0), c = n21(vW.xz * 21.0);
  float soft = 1.0 + mid * (a - 0.5) * 0.16 + near * ((b - 0.5) * 0.18 + (c - 0.5) * 0.16);
  // rock: layers that lie a little tilted, with cracks
  vec2 side = abs(N.x) > abs(N.z) ? vW.zy : vW.xy; float warp = n21(side * 0.35) * 1.6, lay = n21(vec2(side.x * 0.22 + 3.0, side.y * 1.5 + side.x * 0.22 + warp)), fine = n21(vec2(side.x * 0.9, side.y * 5.0 + side.x * 0.8 + warp * 3.0)), blocks = n21(side * vec2(2.3, 1.7) + warp);
  float edge = smoothstep(0.10, 0.0, abs(lay - 0.42)) * 0.15 * blocks;
  float hard = 1.04 + wide * (n21(vec2(side.x * 0.05 + 7.0, side.y * 0.42 + side.x * 0.06 + warp * 0.5)) - 0.5) * 0.34 + mid * ((lay - 0.5) * 0.42 - edge + (blocks - 0.5) * 0.16) + near * ((fine - 0.5) * 0.30 + (n21(side * 14.0) - 0.5) * 0.18);
  diffuseColor.rgb *= mix(soft, hard, steep); }`);
  };
  return m;
}

export class Surface {
  readonly group = new THREE.Group(); private list: { x: number; z: number; y: number; mesh: THREE.Mesh; geo: (THREE.BufferGeometry | null)[]; lod: number }[] = [];
  constructor(private g: Ground, mat: THREE.Material) {
    for (let j = 0; j < g.d - 1; j += Q) for (let i = 0; i < g.w - 1; i += Q) {
      let top = -99; for (let b = j; b <= Math.min(g.d - 1, j + Q); b += 2) for (let a = i; a <= Math.min(g.w - 1, i + Q); a += 2) top = Math.max(top, g.h[b * g.w + a]); if (top < -4.5) continue;
      const mesh = new THREE.Mesh(undefined, mat); mesh.receiveShadow = true; this.group.add(mesh); this.list.push({ x: i, z: j, y: Math.max(0, top) / 2, mesh, geo: [null, null, null], lod: -1 });
    }
  }
  /** Choose how fine every piece is, for a camera here. Returns true while pieces are still being made (one in a frame). */
  look(cam: THREE.Vector3, all = false): boolean {
    let made = 0, left = false;
    for (const c of this.list) {
      const x0 = this.g.x0 + c.x, z0 = this.g.z0 + c.z, dx = Math.max(x0 - cam.x, 0, cam.x - x0 - Q), dz = Math.max(z0 - cam.z, 0, cam.z - z0 - Q), d = Math.hypot(dx, dz, Math.max(0, cam.y - c.y * 2)), want = d < FINE ? 0 : d < MID ? 1 : 2; if (want === c.lod) continue;
      if (!c.geo[want]) { if (made && !all) { left = true; if (c.lod >= 0) continue; } c.geo[want] = this.piece(c.x, c.z, [1, 2, 4][want]); made++; }
      c.lod = want; c.mesh.geometry = c.geo[want]!;
    }
    return left;
  }
  private piece(i0: number, j0: number, s: number): THREE.BufferGeometry {
    const { w, d, h, x0, z0 } = this.g, nx = Math.min(Q, w - 1 - i0), nz = Math.min(Q, d - 1 - j0), cols: number[] = [], rows: number[] = []; for (let a = 0; a < nx; a += s) cols.push(a); cols.push(nx); for (let b = 0; b < nz; b += s) rows.push(b); rows.push(nz);
    const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], W = cols.length + 2, H = rows.length + 2, at = (i: number, j: number) => h[Math.min(d - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))], n = new THREE.Vector3();
    // one more row on every side hangs down, so that no gap shows between a fine and a coarse piece
    for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) {
      const i = i0 + cols[Math.min(cols.length - 1, Math.max(0, a - 1))], j = j0 + rows[Math.min(rows.length - 1, Math.max(0, b - 1))], hang = a === 0 || b === 0 || a === W - 1 || b === H - 1 ? s * 1.2 : 0;
      P.push(x0 + i + 0.5, at(i, j) - hang, z0 + j + 0.5); n.set(at(i - 1, j) - at(i + 1, j), 2, at(i, j - 1) - at(i, j + 1)).normalize(); N.push(n.x, n.y, n.z); U.push((i + 0.5) / w, 1 - (j + 0.5) / d);
    }
    for (let b = 0; b < H - 1; b++) for (let a = 0; a < W - 1; a++) { const k = b * W + a, l = k + 1, m = k + W, o = m + 1; if ((a + b) % 2) I.push(k, m, l, l, m, o); else I.push(k, m, o, k, o, l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  dispose() { for (const c of this.list) for (const g of c.geo) g?.dispose(); }
}
