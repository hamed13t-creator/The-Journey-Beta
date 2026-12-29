/** The ground as a picture: pieces that are fine near the camera and coarse far away, painted from above, with rock where it is steep. */
import * as THREE from 'three';
import { earth } from '../island/earth';
import { look } from '../island/kit';
import type { Ground } from './ground';

const Q = 120, FINE = 46, MID = 135;
export const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`;

/** What covers the island: three pictures side by side (dry, forest, soil | gravel, sand, wet | moss, loose stones). */
const COVER = `vec3 cover(vec2 u, float k){ return texture2D(tCover, vec2((clamp(u.x, 0.0008, 0.9992) + k) / 3.0, u.y)).rgb; }`;
/** Ground with a painted map and its covers, or (without them) bare rock whose points have colours. The paint says the colour; the tiles give it grain, small light and shade, and tell which surface wins where two of them meet. */
export function groundMaterial(map: THREE.Texture | null = null, covers: THREE.Texture | null = null): THREE.MeshPhongMaterial {
  const m = new THREE.MeshPhongMaterial({ map, specular: '#5B666E', shininess: 48 }), fine = !look.light;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tTiles: earth.tiles, tRelief: earth.relief, tCover: { value: covers } });
    s.vertexShader = 'varying vec3 vW; varying vec3 vWN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normal;');
    s.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray tTiles, tRelief; uniform sampler2D tCover; varying vec3 vW; varying vec3 vWN; vec3 lean = vec3(0.0); float wet = 0.0;\n${NOISE}\n${covers ? COVER : ''}
const float METRES[8] = float[8](2.0, 2.0, 2.0, 2.2, 2.4, 3.0, 8.0, 3.4);
/** Grain (rgb) and height (a) of a surface here; adds to the lean of the ground. */
vec4 layer(int k, vec3 N, float part, float close){
  float s = 1.0 / METRES[k], z = float(k); if (k < 6) { vec2 u = vW.xz * s; vec3 t = texture(tTiles, vec3(u, z)).rgb; ${fine ? 'vec3 r = texture(tRelief, vec3(u, z)).rgb; vec2 q = r.rg * 2.0 - 1.0; lean += vec3(q.x, 0.0, -q.y) * part * close; return vec4(t * t / 0.42, r.b);' : 'return vec4(t * t / 0.42, 0.5);'} }
  float a = smoothstep(0.35, 0.65, abs(N.x) / (abs(N.x) + abs(N.z) + 0.001)); vec2 u = vec2(vW.z, -vW.y) * s, v = vec2(vW.x, -vW.y) * s; vec3 t = texture(tTiles, vec3(u, z)).rgb * a + texture(tTiles, vec3(v, z)).rgb * (1.0 - a);
  ${fine ? 'vec3 r = texture(tRelief, vec3(u, z)).rgb, w = texture(tRelief, vec3(v, z)).rgb; vec2 q = r.rg * 2.0 - 1.0, p = w.rg * 2.0 - 1.0; lean += (vec3(0.0, q.y, q.x) * a + vec3(p.x, p.y, 0.0) * (1.0 - a)) * part * (0.35 + 0.65 * close) * 1.2; return vec4(t * t / 0.42, mix(w.b, r.b, a));' : 'return vec4(t * t / 0.42, 0.5);'} }
` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ float far = distance(vW, cameraPosition), close = 1.0 - smoothstep(30.0, 110.0, far), mid = 1.0 - smoothstep(60.0, 260.0, far), wide = 1.0 - smoothstep(180.0, 480.0, far); vec3 N = normalize(vWN); float steep = ${covers ? 'smoothstep(0.84, 0.70, N.y)' : '1.0'};
  float w[8]; ${covers ? 'vec3 a = cover(vMapUv, 0.0), b = cover(vMapUv, 1.0), c = cover(vMapUv, 2.0); w[0] = 0.30; w[1] = a.r; w[2] = a.g * 1.05; w[3] = a.b; w[4] = max(b.r, c.g * 0.9) * 1.15; w[5] = b.g; w[6] = steep * 1.6 * (1.0 - c.r * 0.5); w[7] = steep * c.r * 1.7; wet = b.b; diffuseColor.rgb *= 1.0 + a.g * 0.9;' : 'w[0] = w[1] = w[2] = w[3] = w[4] = w[5] = w[7] = 0.0; w[6] = 1.0;'}
  int i = 0, j = 1; if (w[1] > w[0]) { i = 1; j = 0; } for (int k = 2; k < 8; k++) { if (w[k] > w[i]) { j = i; i = k; } else if (w[k] > w[j]) j = k; }
  float k = 0.0; vec3 keep = lean; vec4 A = layer(i, N, 1.0, close), B = A; vec3 la = lean; if (w[i] - w[j] < 0.5 && w[j] > 0.02) { lean = keep; B = layer(j, N, 1.0, close); k = clamp(0.5 - (w[i] - w[j]) * 2.2 - (A.a - B.a) * 1.1, 0.0, 1.0) * 1.0; lean = mix(la, lean, k); }
  vec3 grain = mix(A.rgb, B.rgb, k); grain = mix(vec3(dot(grain, vec3(0.3, 0.6, 0.1))), grain, 0.35); diffuseColor.rgb *= mix(vec3(1.0), grain, mix(0.8, 0.52, steep));
  float soft = 1.0 + mid * (n21(vW.xz * 0.9) - 0.5) * 0.16;
  // rock from far away: beds that dip a little, and dark streaks where the rain runs down
  vec2 side = abs(N.x) > abs(N.z) ? vW.zy : vW.xy; float bed = vW.y + vW.x * 0.10 + vW.z * 0.05 + n21(side * 0.05) * 5.0, hard = 1.0 + wide * ((n21(vec2(bed * 0.42, side.x * 0.012)) - 0.5) * 0.50 + (n21(vec2(bed * 1.3, side.x * 0.03 + 5.0)) - 0.5) * 0.26) - wide * smoothstep(0.52, 0.85, n21(vec2(side.x * 0.55, side.y * 0.035))) * 0.22;
  diffuseColor.rgb *= mix(soft, hard, steep); }`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(lean * 0.85, 0.0)).xyz);').replace('#include <specularmap_fragment>', 'float specularStrength = 0.03 + wet;');
  };
  m.customProgramCacheKey = () => `ground${covers ? 1 : 0}${fine ? 1 : 0}`; return m;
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
