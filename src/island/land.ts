/**
 * The ground as one smooth, painted surface instead of blocks: rounded beaches, grassy banks, rocky slopes and a
 * river that winds. The rules still live on the tiles of world.ts: every tile is flat in its middle at the
 * height the rules use, only the edges between two heights are rounded.
 */
import * as THREE from 'three';
import { N, idx, inside, type Terrain, type Level } from './world';
import { hash, look } from './kit';

export const TOP: Record<Level, number> = { 0: -0.35, 1: 0.18, 2: 0.48, 3: 0.88 };
export const SEA_Y = 0.05;
const DEEP = -0.75, HALF = N / 2;
/** River: half the width of the water, and how deep its bed lies under the banks. */
const RIVER_W = 0.4, RIVER_D = 0.26;

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function vnoise(x: number, z: number): number {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const h = (a: number, b: number) => hash(((a + 512) * 2048 + (b + 512)) | 0);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
}

export class Land {
  /** The river's middle line, in tile units, from the spring to the sea. */
  readonly line: [number, number][] = [];
  private box = [0, 0, 0, 0];
  constructor(private t: Terrain) {
    const c = t.riverPath.map((i) => [i % N + 0.5, ((i / N) | 0) + 0.5] as [number, number]);
    // the line runs through the middle of each shared edge, so the corners of the tile path become curves
    const pts: [number, number][] = [c[0]];
    for (let k = 1; k < c.length; k++) pts.push([(c[k - 1][0] + c[k][0]) / 2, (c[k - 1][1] + c[k][1]) / 2]);
    const last = c[c.length - 1], prev = c[c.length - 2] ?? last;
    pts.push(last, [last[0] + (last[0] - prev[0]) * 0.9, last[1] + (last[1] - prev[1]) * 0.9]);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.5);
    for (const p of curve.getPoints(pts.length * 5)) this.line.push([p.x, p.z]);
    const xs = this.line.map((p) => p[0]), zs = this.line.map((p) => p[1]); this.box = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1];
  }

  private level(x: number, z: number): number { return inside(x, z) ? this.t.h[idx(x, z)] : 0; }

  /** Distance (tiles) from a point to the river's middle line. */
  riverDist(x: number, z: number): number {
    if (x < this.box[0] || x > this.box[1] || z < this.box[2] || z > this.box[3]) return 9;   // nowhere near it
    let best = 1e9;
    for (let k = 1; k < this.line.length; k++) {
      const [ax, az] = this.line[k - 1], [bx, bz] = this.line[k], dx = bx - ax, dz = bz - az;
      const u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = (x - ax - dx * u) ** 2 + (z - az - dz * u) ** 2;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  /** Height without the river, at tile coordinates (tile 3 covers 3..4). */
  private dry(x: number, z: number): number {
    // blend the four nearest tile middles; the blend is sharp, so most of a tile stays flat
    const gx = x - 0.5, gz = z - 0.5, x0 = Math.floor(gx), z0 = Math.floor(gz);
    const wob = (vnoise(x * 1.7, z * 1.7) - 0.5) * 0.22;
    const fx = sm(0.26, 0.74, gx - x0 + wob), fz = sm(0.26, 0.74, gz - z0 - wob);
    const l = [this.level(x0, z0), this.level(x0 + 1, z0), this.level(x0, z0 + 1), this.level(x0 + 1, z0 + 1)];
    const w = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz];
    const y = (k: number) => (k === 0 ? -0.2 : TOP[k as Level]);
    return l.reduce((a, k, i) => a + y(k) * w[i], 0);
  }
  /** Distance from a sea point to the nearest land tile (0 on land). */
  private offshore(x: number, z: number): number {
    if (this.level(Math.floor(x), Math.floor(z)) > 0) return 0;
    let best = 9;
    const X = Math.floor(x), Z = Math.floor(z);
    for (let r = 0; r <= 5 && best > r - 1; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || this.level(X + dx, Z + dz) === 0) continue;
      const ex = Math.max(X + dx - x, 0, x - X - dx - 1), ez = Math.max(Z + dz - z, 0, z - Z - dz - 1);
      best = Math.min(best, Math.hypot(ex, ez));
    }
    return best;
  }

  /** Ground height at world coordinates (what feet and wheels stand on). */
  at(wx: number, wz: number): number {
    const x = wx + HALF, z = wz + HALF;
    let y = this.dry(x, z);
    const off = this.offshore(x, z);
    if (off > 0) y = Math.min(y, TOP[1] - sm(0, 1, off) * 0.3) - sm(0.4, 4.5, off) * (0.6);
    const d = this.riverDist(x, z);
    if (d < RIVER_W + 0.3) y -= RIVER_D * (1 - sm(RIVER_W * 0.55, RIVER_W + 0.22, d));
    return Math.max(DEEP, y);
  }
  /** The river's surface at a point of its middle line. */
  private riverY(x: number, z: number): number { return Math.max(SEA_Y + 0.004, this.dry(x, z) - 0.075); }

  /** The painted ground mesh. */
  mesh(): THREE.Mesh {
    const per = look.light ? 2.5 : 4, pad = 5, n = (N + pad * 2) * per, g = new THREE.BufferGeometry();
    const P = new Float32Array((n + 1) * (n + 1) * 3), C = new Float32Array((n + 1) * (n + 1) * 3);
    const col = (h: string) => new THREE.Color(h);
    const sand = col('#EBCF95'), wet = col('#B99763'), sea = col('#A9A07A'), g1 = col('#74934A'), g2 = col('#90A85B'), g3 = col('#5C7A41'), dry = col('#B7B152'), hill = col('#66834A'), earth = col('#8C6A45'), rock = col('#8B8578'), mud = col('#7A6A48'), c = new THREE.Color();
    const Y = (i: number, j: number) => P[(j * (n + 1) + i) * 3 + 1];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const o = (j * (n + 1) + i) * 3, wx = i / per - pad - HALF, wz = j / per - pad - HALF;
      P[o] = wx; P[o + 2] = wz; P[o + 1] = this.at(wx, wz) + (vnoise(wx * 2.3 + 40, wz * 2.3) - 0.5) * 0.035;
    }
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const o = (j * (n + 1) + i) * 3, x = P[o], y = P[o + 1], z = P[o + 2];
      const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(n, j + 1);
      const steep = Math.hypot((Y(i1, j) - Y(i0, j)) * per / (i1 - i0), (Y(i, j1) - Y(i, j0)) * per / (j1 - j0));
      const a = vnoise(x * 0.55 + 9, z * 0.55 + 3), b = vnoise(x * 1.9 + 70, z * 1.9);
      c.copy(g1).lerp(g2, sm(0.35, 0.75, a)).lerp(g3, sm(0.62, 0.95, b) * 0.6).lerp(dry, sm(0.7, 0.98, 1 - a) * 0.35);
      c.lerp(hill, sm(0.6, 0.85, y) * 0.6);
      const sandy = 1 - sm(0.27, 0.41, y + (b - 0.5) * 0.12);
      c.lerp(sand, sandy);
      c.lerp(wet, (1 - sm(0.06, 0.15, y)) * 0.75);
      c.lerp(sea, 1 - sm(-0.4, 0.0, y));
      if (y > 0.2) c.lerp(b > 0.5 ? rock : earth, sm(0.45, 0.95, steep) * 0.9);
      const rd = this.riverDist(x + HALF, z + HALF);
      if (y > 0) c.lerp(mud, 1 - sm(RIVER_W * 0.8, RIVER_W + 0.24, rd + (b - 0.5) * 0.15));
      const v = 0.94 + vnoise(x * 5, z * 5) * 0.12;
      C[o] = c.r * v; C[o + 1] = c.g * v; C[o + 2] = c.b * v;
    }
    const I = new Uint32Array(n * n * 6); let k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; if ((i + j) % 2) { I[k++] = a; I[k++] = d; I[k++] = b; I[k++] = b; I[k++] = d; I[k++] = e; } else { I[k++] = a; I[k++] = d; I[k++] = e; I[k++] = a; I[k++] = e; I[k++] = b; } }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.mat()); m.receiveShadow = true; m.name = 'land';
    return m;
  }
  /** 1 while the child is placing or drawing something: the ground shows its 1 m squares. */
  readonly grid = { value: 0 };
  /** 0 rainy season, 1 dry season. */
  readonly season = { value: 0 };
  private mat() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (look.light) m.defines = { LOW: 1 };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uGrid = this.grid; sh.uniforms.uDry = this.season;
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
      sh.fragmentShader = `varying vec3 vW; uniform float uGrid; uniform float uDry;
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float green = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 9.0, 0.0, 1.0);
  float blades = 0.5, fine = 0.5;
#ifndef LOW
  blades = n21(vW.xz * vec2(31.0, 17.0) + n21(vW.xz * 6.0) * 1.5); fine = n21(vW.xz * 34.0);
#endif
  diffuseColor.rgb *= mix(0.95 + fine * 0.1, 0.9 + blades * 0.2, green);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.12, 0.62), uDry * green * 0.75);
  if (uGrid > 0.01 && vW.y > 0.1) { vec2 q = abs(fract(vW.xz) - 0.5), w = fwidth(vW.xz) * 1.2; float l = max(smoothstep(0.5 - w.x - 0.012, 0.5, q.x), smoothstep(0.5 - w.y - 0.012, 0.5, q.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.98, 0.86), l * 0.5 * uGrid); }`);
    };
    return m;
  }

  /** Ground heights as a small texture (for the shore foam and the colour of shallow water). 0 = DEEP, 1 = 0.35. */
  heightMap(size = 256, span = N + 10): THREE.DataTexture {
    const d = new Uint8Array(size * size);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) d[j * size + i] = Math.max(0, Math.min(255, ((this.at(((i + 0.5) / size - 0.5) * span, ((j + 0.5) / size - 0.5) * span) - DEEP) / (0.35 - DEEP)) * 255));
    const t = new THREE.DataTexture(d, size, size, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    return t;
  }

  /** The river's surface: a ribbon along its line that follows the ground down, with foam where it falls. */
  river(time: { value: number }, sky: { value: THREE.Color }, lit: { value: number }): THREE.Mesh {
    const L = this.line, n = L.length, P: number[] = [], U: number[] = [], I: number[] = []; let len = 0;
    const ys = L.map(([x, z]) => this.riverY(x, z));
    for (let k = 1; k < n; k++) ys[k] = Math.min(ys[k], ys[k - 1]);                       // water never climbs
    for (let k = 0; k < n; k++) {
      const [ax, az] = L[Math.max(0, k - 1)], [bx, bz] = L[Math.min(n - 1, k + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l;
      if (k) len += Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]);
      const fall = Math.min(1, Math.max(0, ((ys[Math.max(0, k - 1)] - ys[Math.min(n - 1, k + 1)]) / l) * 1.6)), start = Math.min(1, k / 4 + 0.35), wide = (RIVER_W + 0.14) * start * (1 + sm(n - 14, n, k) * 0.5);
      for (const s of [-1, 1]) { P.push(L[k][0] - HALF + nx * wide * s, ys[k], L[k][1] - HALF + nz * wide * s); U.push(s * 0.5 + 0.5, len, fall); }
      if (k) { const a = (k - 1) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: true, defines: { LEN: len.toFixed(2) },
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: time, uSky: sky, uLit: lit },
      vertexShader: `attribute vec3 aU; varying vec3 vU; varying float vEnd;
#include <fog_pars_vertex>
void main(){ vU = aU; vEnd = 1.0 - smoothstep(LEN - 1.9, LEN - 0.7, aU.y); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float uT; uniform vec3 uSky; uniform float uLit; varying vec3 vU; varying float vEnd;
#include <fog_pars_fragment>
${NOISE}
void main(){
  float e = abs(vU.x - 0.5) * 2.0;
  float a = n21(vec2(vU.x * 5.0, vU.y * 2.2 - uT * 1.1)), b = n21(vec2(vU.x * 9.0 + 3.0, vU.y * 4.5 - uT * 1.7));
  vec3 c = mix(vec3(0.16, 0.50, 0.58), vec3(0.30, 0.68, 0.70), a);
  c = mix(c, uSky, 0.06 + 0.1 * b);
  float foam = smoothstep(0.70, 0.86, e + (b - 0.5) * 0.4) * 0.45 + smoothstep(0.62, 0.8, a * b * 1.5) * 0.3 + vU.z * smoothstep(0.35, 0.65, b);
  c = mix(c, vec3(0.97, 1.0, 0.99), clamp(foam, 0.0, 0.9)) * uLit;
  gl_FragColor = vec4(c, mix(0.86, 0.0, smoothstep(0.86, 1.0, e)) * vEnd);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` }));
    m.name = 'river'; m.renderOrder = 2;
    return m;
  }

  /** The sea: clear and turquoise near the beach, deep blue further out, foam that comes and goes on the sand. */
  sea(time: { value: number }, sky: { value: THREE.Color }, lit: { value: number }): THREE.Mesh {
    const span = N + 10;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true, defines: look.light ? { LOW: 1 } : {},
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: time, uSky: sky, uLit: lit, uH: { value: this.heightMap(256, span) } },
      vertexShader: `varying vec2 vP; varying vec3 vV;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; vV = cameraPosition - w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float uT; uniform vec3 uSky; uniform float uLit; uniform sampler2D uH; varying vec2 vP; varying vec3 vV;
#include <fog_pars_fragment>
${NOISE}
void main(){
  vec2 uv = vP / ${span.toFixed(1)} + 0.5;
  float inMap = step(abs(uv.x - 0.5), 0.499) * step(abs(uv.y - 0.5), 0.499);
  float ground = mix(${DEEP.toFixed(2)}, texture2D(uH, uv).r * ${(0.35 - DEEP).toFixed(3)} + ${DEEP.toFixed(2)}, inMap);
  float wave = sin(uT * 0.8 + n21(vP * 0.6) * 5.0) * 0.022;
  float depth = ${SEA_Y.toFixed(2)} + wave - ground;
  float a = n21(vP * 0.9 + vec2(uT * 0.16, uT * 0.1)), b = n21(vP * 2.3 - vec2(uT * 0.22, -uT * 0.12)), r = a * 0.6 + b * 0.4;
  vec3 c = mix(vec3(0.36, 0.78, 0.74), vec3(0.10, 0.50, 0.62), smoothstep(0.02, 0.45, depth));
  c = mix(c, vec3(0.035, 0.27, 0.45), smoothstep(0.35, 0.8, depth + (r - 0.5) * 0.12));
  vec3 V = normalize(vV); float fres = pow(1.0 - max(V.y, 0.0), 3.0);
  c = mix(c, uSky, clamp(fres * 0.8 + 0.06, 0.0, 0.75));
  c += vec3(0.05, 0.075, 0.07) * smoothstep(0.52, 0.8, r);
  float glint = 0.0;
#ifndef LOW
  glint = smoothstep(0.86, 0.93, n21(vP * vec2(7.0, 11.0) + uT * 0.6) * 0.62 + b * 0.42); c += glint * 0.3;
#endif
  float edge = depth + (n21(vP * 5.0 + uT * 0.25) - 0.5) * 0.05;
  float foam = (1.0 - smoothstep(0.015, 0.06, edge)) * 0.95;
  float ring = depth - 0.13 - sin(uT * 0.55 + a * 2.0) * 0.05; foam = max(foam, (1.0 - smoothstep(0.0, 0.028, abs(ring) + (b - 0.5) * 0.03)) * 0.5);
  c = mix(c, vec3(0.98, 1.0, 0.98), foam * inMap) * uLit;
  float al = mix(0.35, 0.96, smoothstep(0.0, 0.42, depth)); al = max(al, foam); al *= smoothstep(-0.012, 0.012, depth);
  gl_FragColor = vec4(c, al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` }));
    m.rotation.x = -Math.PI / 2; m.position.y = SEA_Y; m.name = 'sea'; m.renderOrder = 1;
    return m;
  }
}
const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;

/** Sky dome: deeper blue above, haze at the horizon, soft clouds that drift. */
export function skyDome(time: { value: number }, u: { top: { value: THREE.Color }; low: { value: THREE.Color }; glow: { value: THREE.Color }; night: { value: number }; /** How many clouds there are (1 = as always). */ clouds?: { value: number } }): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 14), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { uT: time, uTop: u.top, uLow: u.low, uGlow: u.glow, uNight: u.night, uClouds: u.clouds ?? { value: 1 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT; uniform vec3 uTop, uLow, uGlow; uniform float uNight, uClouds; varying vec3 vD;
${NOISE}
float fbm(vec2 p){ return n21(p) * 0.55 + n21(p * 2.1 + 7.0) * 0.28 + n21(p * 4.3 + 3.0) * 0.17; }
void main(){
  vec3 d = normalize(vD); float h = max(d.y, 0.0);
  vec3 c = mix(uLow, uTop, pow(smoothstep(0.0, 0.55, h), 0.7));
  float s = max(dot(d, normalize(vec3(-0.62, 0.22, -0.55))), 0.0); c += uGlow * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.5);
  vec2 q = d.xz / (h + 0.18) * 1.1 + vec2(uT * 0.008, 0.0); float cl = smoothstep(0.52, 0.74, fbm(q * 1.4)) * smoothstep(0.02, 0.16, h);
  c = mix(c, mix(uLow, vec3(1.0), 0.75) * (1.0 - uNight * 0.8), cl * 0.75 * uClouds);
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  m.renderOrder = -10; m.frustumCulled = false; m.name = 'sky';
  return m;
}
