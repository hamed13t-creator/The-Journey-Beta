/** The water of the island: the sea around it, and the stream that runs down to it. */
import * as THREE from 'three';
import type { Ground } from './ground';
import { NOISE } from './surface';

/** The sea: light and green where it is shallow, dark where it is deep, foam that comes and goes along the shore. */
/** What the light of the hour does to the water. */
export interface WaterLight { uLow: { value: THREE.Color }; uSun: { value: THREE.Vector3 }; /** 0 = day, 1 = black. */ uDark: { value: number }; /** 0 = small waves, 1 = a storm. */ uWild: { value: number } }
export function seaAround(g: Ground, light: WaterLight, time: { value: number }): THREE.Mesh {
  const n = g.w * g.d, a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = Math.round(Math.min(255, Math.max(0, (g.h[i] + 5.5) / 7 * 255)));
  const t = new THREE.DataTexture(a, g.w, g.d, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  const geo = new THREE.RingGeometry(0.1, 900, 48, 24); geo.rotateX(-Math.PI / 2); geo.userData.own = true;
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: time, uH: { value: t }, uBox: { value: new THREE.Vector4(g.x0, g.z0, g.w, g.d) }, ...light },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; uniform sampler2D uH; uniform vec4 uBox; uniform vec3 uLow, uSun; uniform float uDark, uWild; varying vec3 vP; ${NOISE}
void main(){ vec2 p = vP.xz, u = (p - uBox.xy) / uBox.zw; float inb = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); float deep = mix(5.5, 5.5 - texture2D(uH, clamp(u, 0.0, 1.0)).r * 7.0, inb), far = distance(vP, cameraPosition);
  float k = 1.0 - smoothstep(40.0, 300.0, far); vec2 q = p * 0.35; float w1 = n21(q + uT * vec2(0.22, 0.16)), w2 = n21(q * 2.7 - uT * vec2(0.3, -0.24)), w3 = n21(q * 7.0 + uT * vec2(-0.5, 0.6));
  vec3 c = mix(vec3(0.33, 0.58, 0.55), vec3(0.17, 0.42, 0.47), smoothstep(0.2, 2.2, deep)); c = mix(c, vec3(0.085, 0.27, 0.36), smoothstep(1.8, 5.2, deep)); c += (n21(p * 0.02 + uT * 0.02) - 0.5) * 0.045;
  c += ((w1 - 0.5) * 0.10 + (w2 - 0.5) * 0.07 + (w3 - 0.5) * 0.05) * k;
  // a storm: long swells that roll in from the south, with torn white tops
  float roll = sin(p.y * 0.42 + p.x * 0.09 + uT * 1.5 + w1 * 3.2), top = smoothstep(0.35, 1.0, roll); c *= mix(1.0, 0.80 + 0.34 * (roll * 0.5 + 0.5), uWild * k); float torn = uWild * top * smoothstep(0.50, 0.68, n21(p * vec2(0.55, 1.5) + uT * vec2(0.2, 0.9)) * 0.62 + w3 * 0.38) * (1.0 - smoothstep(60.0, 220.0, far));
  vec3 v = normalize(cameraPosition - vP), nn = normalize(vec3((w2 - 0.5) * 0.5 + (w3 - 0.5) * 0.4, 1.0, (w1 - 0.5) * 0.5 - (w3 - 0.5) * 0.3)); float fr = pow(1.0 - max(dot(v, nn), 0.0), 4.0), gl = pow(max(dot(reflect(-uSun, nn), v), 0.0), 90.0);
  c = mix(c, uLow * 0.92, fr * 0.6); c += vec3(1.0, 0.92, 0.75) * gl * 0.5 * (1.0 - uDark);
  float wave = 0.16 + 0.12 * sin(uT * 0.7 + n21(p * 0.08) * 6.0), line = deep - wave - (n21(p * 0.9 + uT * 0.1) - 0.5) * 0.22; float foam = smoothstep(0.16, 0.0, abs(line)) * 0.8 + smoothstep(0.10, 0.0, abs(deep - 0.75 - 0.2 * sin(uT * 0.5 + p.x * 0.05) - (n21(p * 0.6) - 0.5) * 0.5)) * 0.3; foam *= smoothstep(0.35, 0.6, n21(p * 1.3 + uT * 0.15) + 0.2) * inb;
  foam = max(foam * (1.0 + uWild * 0.6), torn * 0.75);
  c = mix(c, vec3(0.93, 0.95, 0.91), clamp(foam, 0.0, 1.0)); c = mix(c, vec3(dot(c, vec3(0.3, 0.5, 0.2))) * vec3(0.72, 1.0, 1.06), uWild * 0.5); c *= mix(vec3(1.0), vec3(0.10, 0.13, 0.17), min(1.0, uDark * 1.25)); c = mix(c, uLow, smoothstep(230.0, 760.0, far));
  gl_FragColor = vec4(c, max(smoothstep(-0.02, 0.9, deep) * 0.9 + 0.06, clamp(foam, 0.0, 1.0)));
  #include <colorspace_fragment>
}` })); m.renderOrder = 2; return m;
}

/** A piece of this sea with real waves, around a boat: they roll in from the south, and one great wave can come from anywhere. Everywhere else the sea is flat and only painted. */
export class Rough {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private u; /** How high the waves roll (metres). */ amp = 0;
  /** The great wave: how high, where it starts, which way it runs (east, south), and how far its top has come. */ high = 0; readonly from = new THREE.Vector2(); readonly way = new THREE.Vector2(0, 1); top = 0;
  constructor(sea: THREE.Mesh, private g: Ground, light: boolean) {
    const of = sea.material as THREE.ShaderMaterial, n = light ? 80 : 128, geo = new THREE.PlaneGeometry(80, 80, n, n).rotateX(-Math.PI / 2); geo.userData.own = true;
    this.u = { ...(of.uniforms as { uT: { value: number } }), uAmp: { value: 0 }, uHigh: { value: 0 }, uTop: { value: 0 }, uFrom: { value: this.from }, uWay: { value: this.way } };
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, uniforms: this.u,
      // `sea` below is the same sum: the boat has to float on what one sees
      vertexShader: `uniform float uT, uAmp, uHigh, uTop; uniform vec2 uFrom, uWay; uniform sampler2D uH; uniform vec4 uBox; varying vec3 vP, vN; varying float vH, vG, vPh;
float phase(vec2 p){ return p.y * 0.42 + p.x * 0.09 + uT * 1.5 + 0.7 * sin(p.x * 0.17 - uT * 0.3); }
float great(vec2 p){ vec2 q = p - uFrom; float d = dot(q, uWay) - uTop, s = abs(q.x * uWay.y - q.y * uWay.x); return exp(-d * d / (d > 0.0 ? 11.0 : 34.0)) * (1.0 - smoothstep(9.0, 22.0, s)); }
float sea(vec2 p){ float deep = 5.5 - texture2D(uH, clamp((p - uBox.xy) / uBox.zw, 0.0, 1.0)).r * 7.0, s = 0.5 + 0.5 * sin(phase(p)), g = great(p);
  float roll = uAmp * (0.75 + 0.25 * sin(p.x * 0.11 - p.y * 0.07 + uT * 0.2)) * (0.8 * s * s + 0.1 + 0.1 * sin(p.x * 0.8 - p.y * 0.5 + uT * 2.3)); return (roll * (1.0 - 0.5 * g) + uHigh * g) * smoothstep(0.3, 3.0, deep); }
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vec2 p = w.xz; float edge = 1.0 - smoothstep(27.0, 39.0, length(position.xz)), h = sea(p) * edge, e = 0.5; vN = normalize(vec3((h - sea(p + vec2(e, 0.0)) * edge) / e, 1.0, (h - sea(p + vec2(0.0, e)) * edge) / e));
  vH = h; vG = great(p) * uHigh; vPh = phase(p); w.y = 0.03 + h; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: 'varying vec3 vN; varying float vH, vG, vPh;\n' + of.fragmentShader.replace('void main(){', 'void main(){ if (vH < 0.015) discard;').replace('sin(p.y * 0.42 + p.x * 0.09 + uT * 1.5 + w1 * 3.2)', 'sin(vPh)')
        // what leans towards the eye is dark, tops are lighter, and the great wave breaks in torn white
        .replace('gl_FragColor =', 'vec2 eye = normalize(cameraPosition.xz - vP.xz); c *= (0.88 + 0.22 * min(vH, 1.5)) * (1.0 - 0.9 * clamp(dot(normalize(vN).xz, eye), -0.25, 0.55)); c = mix(c, vec3(0.80, 0.86, 0.88) * mix(1.0, 0.42, min(1.0, uDark * 1.25)), smoothstep(0.78, 1.15, vG + (w2 - 0.5) * 0.5 + (w3 - 0.5) * 0.6) * 0.75);\n  gl_FragColor =') }));
    this.mesh.renderOrder = 2.1; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** The waves are drawn around this place. */
  around(x: number, z: number) { const u = this.u; this.mesh.position.set(Math.round(x), 0, Math.round(z)); this.mesh.visible = this.amp + this.high > 0.02; u.uAmp.value = this.amp; u.uHigh.value = this.high; u.uTop.value = this.top; }
  /** How high the water stands here now. */
  sea(x: number, z: number): number {
    const t = this.u.uT.value, soft = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, qx = x - this.from.x, qz = z - this.from.y, d = qx * this.way.x + qz * this.way.y - this.top, g = Math.exp((-d * d) / (d > 0 ? 11 : 34)) * (1 - soft(9, 22, Math.abs(qx * this.way.y - qz * this.way.x)));
    const s = 0.5 + 0.5 * Math.sin(z * 0.42 + x * 0.09 + t * 1.5 + 0.7 * Math.sin(x * 0.17 - t * 0.3)), roll = this.amp * (0.75 + 0.25 * Math.sin(x * 0.11 - z * 0.07 + t * 0.2)) * (0.8 * s * s + 0.1 + 0.1 * Math.sin(x * 0.8 - z * 0.5 + t * 2.3)); return (roll * (1 - 0.5 * g) + this.high * g) * soft(0.3, 3, -this.g.land(x, z));
  }
}

/** The stream: a sheet of water in its bed. Its depth at every point says how much of the ground one sees, where it runs white, and where it ends. */
export function stream(way: [number, number, number][], ground: Ground, light: WaterLight, time: { value: number }): THREE.Mesh {
  const P: number[] = [], U: number[] = [], D: number[] = [], I: number[] = [], N = 13, HALF = 3.6; let run = 0;
  way.forEach(([x, z, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) run += Math.hypot(x - way[i - 1][0], z - way[i - 1][1]);
    const fall = Math.min(1, Math.max(0, (a[2] - b[2]) / l) * 9); for (let j = 0; j < N; j++) { const k = -HALF + (2 * HALF * j) / (N - 1), px = x + nx * k, pz = z + nz * k; P.push(px, y, pz); U.push(k, run); D.push(y - ground.land(px, pz), fall); } if (i) for (let j = 0; j < N - 1; j++) { const q = i * N + j; I.push(q - N, q, q - N + 1, q - N + 1, q, q + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('deep', new THREE.Float32BufferAttribute(D, 2)); g.setIndex(I); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: time, uLow: light.uLow, uSun: light.uSun, uDark: light.uDark },
    vertexShader: 'attribute vec2 deep; varying vec2 vU, vD; varying vec3 vP; void main(){ vU = uv; vD = deep; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uDark; uniform vec3 uLow, uSun; varying vec2 vU, vD; varying vec3 vP; ${NOISE}
float hgt(vec2 p){ return n21(vec2(p.x * 1.6, p.y * 0.7 - uT * 0.9)) * 0.55 + n21(vec2(p.x * 3.7 + 4.0, p.y * 1.9 - uT * 1.7)) * 0.3 + n21(vec2(p.x * 8.0, p.y * 4.6 - uT * 2.9)) * 0.15; }
void main(){ if (vD.x < -0.05) discard; float e = 0.06, h = hgt(vU), far = distance(vP, cameraPosition), calm = 1.0 / (1.0 + far * 0.03); vec2 s = vec2(hgt(vU + vec2(e, 0.0)) - h, hgt(vU + vec2(0.0, e)) - h) / e * calm; vec3 n = normalize(vec3(-s.x * 0.24, 1.0, -s.y * 0.24)), v = normalize(cameraPosition - vP), r = reflect(-v, n);
  float deep = max(vD.x, 0.0), f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 4.5), through = deep / max(0.25, v.y); vec3 body = mix(vec3(0.20, 0.30, 0.22), vec3(0.07, 0.17, 0.15), smoothstep(0.05, 0.6, deep)), c = mix(body, uLow * mix(0.30, 0.8, clamp(r.y * 1.6, 0.0, 1.0)), f * 0.75);
  float a = mix(clamp(1.0 - exp(-through * 1.1), 0.0, 0.82), 1.0, f * 0.6), white = smoothstep(0.66, 0.84, h + vD.y * 0.20 + smoothstep(0.24, 0.02, deep) * 0.10) * (0.35 + 0.65 * vD.y) + smoothstep(0.05, 0.0, abs(deep - 0.03 - h * 0.05)) * 0.25; white *= smoothstep(0.0, 0.03, deep);
  c = mix(c, vec3(0.90, 0.94, 0.92), white * 0.8); a = max(a, white * 0.75) * smoothstep(-0.02, 0.05, vD.x); c += vec3(1.0, 0.93, 0.78) * pow(max(dot(r, uSun), 0.0), 160.0) * 1.3 * (1.0 - uDark); gl_FragColor = vec4(c * mix(vec3(1.0), vec3(0.18, 0.24, 0.31), uDark), a);
  #include <colorspace_fragment>
}` })); m.renderOrder = 1; return m;
}
