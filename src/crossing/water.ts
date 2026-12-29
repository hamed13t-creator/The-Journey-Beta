/** The open water: three long waves on top of each other, drawn by the graphics chip, and the same waves as maths for whatever swims on them. */
import * as THREE from 'three';
import { look as quality } from '../island/kit';
import { OUTSIDE } from './sailboat';

const WAVES: [number, number, number, number][] = [[0.8, 0.5, 9, 0.17], [-0.35, 1, 5.3, 0.08], [1, -0.2, 14, 0.13]];   // direction, length, height
/** How high the water stands at a place. */
export const waveAt = (x: number, z: number, t: number) => WAVES.reduce((h, [a, b, l, k]) => { const n = Math.hypot(a, b), w = (Math.PI * 2) / l; return h + Math.sin(((a * x + b * z) / n) * w - t * Math.sqrt(9.81 * w) * 0.62) * k; }, 0);
/** One great wave: `dir` = where it comes from (radians, 0 = north, to the east), `far` = metres between it and the boat, `high` = metres. */
export interface Swell { dir: number; far: number; high: number }
const LONG = 5.5;
/** How high the great wave lifts the water at a place beside the boat. */
export const swellAt = (s: Swell, x: number, z: number) => { const d = Math.sin(s.dir) * x - Math.cos(s.dir) * z - s.far; return s.high * Math.exp(-(d * d) / (2 * LONG * LONG)); };
/** Water up to the horizon: `uSwell` = the great wave (its direction, how far, how high), `uRise` = how high the waves go (1 = open sea), `uOff` = how far it has run past the middle, `uSun` = where the low sun stands. */
export function openWater(time: { value: number }, sky: { low: { value: THREE.Color }; glow: { value: THREE.Color } }): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const g = new THREE.PlaneGeometry(260, 260, quality.light ? 90 : 150, quality.light ? 90 : 150); g.rotateX(-Math.PI / 2); g.userData.own = true;
  const sum = WAVES.map(([a, b, l, k]) => { const n = Math.hypot(a, b), w = (Math.PI * 2) / l; return `h += sin(dot(p, vec2(${(a / n).toFixed(4)}, ${(b / n).toFixed(4)})) * ${w.toFixed(4)} - uT * ${(Math.sqrt(9.81 * w) * 0.62).toFixed(4)}) * ${k.toFixed(3)};`; }).join(' ');
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: time, uOff: { value: new THREE.Vector2() }, uDeep: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uFar: sky.low, uGlow: sky.glow, uFoam: { value: 1 }, uRise: { value: 1 }, uSwell: { value: new THREE.Vector4(0, -1, 99, 0) }, uSun: { value: new THREE.Vector3(-0.62, 0.22, -0.55) } },
    vertexShader: `uniform float uT, uRise; uniform vec4 uSwell; uniform vec2 uOff; varying vec2 vP; varying float vH; varying float vD; varying vec3 vW; void main(){ vec3 q = position; float r = length(q.xz); q.xz *= mix(0.25, 1.0, smoothstep(0.0, 130.0, r)); vec2 p = q.xz + uOff; float h = 0.0; ${sum} float calm = 1.0 - smoothstep(25.0, 90.0, length(q.xz)); h *= uRise; float s = dot(q.xz, uSwell.xy) - uSwell.z, big = uSwell.w * exp(-s * s / ${(2 * LONG * LONG).toFixed(1)}); q.y = h * calm + big; h += big * 0.34; vP = p; vH = h; vW = q; vec4 mv = modelViewMatrix * vec4(q, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uT, uFoam, uRise; uniform vec3 uDeep, uTop, uFar, uGlow, uSun; varying vec2 vP; varying float vH; varying float vD; varying vec3 vW;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float a = n(vP * 0.55 + vec2(uT * 0.12, 0.0)), b = n(vP * vec2(1.7, 1.1) - vec2(0.0, uT * 0.22));
        float crest = vH * 1.7 / max(1.0, uRise) + (a - 0.5) * 0.6 + (b - 0.5) * 0.35;
        vec3 c = mix(uDeep, uTop, smoothstep(-0.55, 0.62, crest)); c = mix(c, uTop * 1.18, step(0.30, crest) * 0.45);
        float torn = smoothstep(0.8, 1.6, uRise), lace = smoothstep(0.045, 0.0, abs(n(vP * 1.15 + vec2(uT * 0.1, uT * 0.05)) - 0.52)) * smoothstep(0.12, 0.5, crest) * (1.0 - torn); // small waves carry a lace of foam, high ones have torn white tops\n        lace = max(lace, torn * smoothstep(0.62, 0.78, n(vP * vec2(0.9, 2.6) + uT * 0.2) * 0.6 + n(vP * vec2(3.1, 7.0)) * 0.4 + crest * 0.22 - 0.06)); c = mix(c, vec3(0.93, 0.95, 0.9) * (0.45 + 0.55 * uFoam), lace * 0.8 * smoothstep(75.0, 12.0, vD));
        vec3 d = normalize(vW - vec3(0.0, 6.0, 12.0)); float s = max(dot(normalize(vec3(d.x, -d.y, d.z)), normalize(uSun)), 0.0); // the low sun: a road of small broken lights on the water, wide and soft far away
        float br = n(vec2(vP.x * 1.1 + uT * 0.25, vP.y * 4.2 - uT * 0.5)) * 0.65 + n(vP * vec2(2.6, 9.0)) * 0.35; c += uGlow * (pow(s, 40.0) * 0.9 * smoothstep(0.5, 0.72, br + smoothstep(30.0, 90.0, vD) * 0.2) + pow(s, 7.0) * 0.12);
        c = mix(c, uFar, smoothstep(30.0, 125.0, vD)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = OUTSIDE; return m;
}
