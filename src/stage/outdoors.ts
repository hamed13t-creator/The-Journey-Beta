/**
 * A piece of the island in real size, for work that is done with both hands: grass or sand under a wide sky, trees and
 * bushes of the island, the sea far away, and a warm sun with soft shadows. Each repair puts its own things into it.
 */
import * as THREE from 'three';
import { wind } from '../island/gear';
import { look as quality } from '../island/kit';
import { skyDome } from '../island/sky';
import { Nature, dropNature, type Spot } from '../island/nature';
import type { Look } from '../island/people';
import { Place, type Frame } from './place';
import { freeScene } from './stage';
import type { Rect } from './walk';

let plants: Promise<Nature | null> | null = null, NATURE: Nature | null = null;
/** The plants of the island, loaded once. */
export const loadNature = () => (plants ??= Nature.load(wind.time).then((n) => { if (!n) plants = null; return (NATURE = n); }));

export const plantsOf = (spots: Spot[]): THREE.Group => (NATURE ? NATURE.build(spots) : new THREE.Group());
/** Numbers that look random and are the same every time. */
export const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export interface Hour { top: string; low: string; glow: string; sun: string; sunK: number; hemi: [string, string, number]; from: [number, number, number]; fog: [number, number] }
export const MORNING: Hour = { top: '#5E95B8', low: '#D2E0E2', glow: '#6A5838', sun: '#FFEBCB', sunK: 3, hemi: ['#D6E5F1', '#8C866A', 2.1], from: [-7, 9, 6], fog: [26.3, 95] };
export const AFTERNOON: Hour = { top: '#5F92B4', low: '#CFDEE2', glow: '#6E5330', sun: '#FFDEB4', sunK: 3.1, hemi: ['#D8E0E8', '#8E8264', 1.95], from: [8, 7, 5], fog: [26.2, 95] };
/** Another light for the same place; `hemi` = its colour, and how much is left of the light from everywhere. */
export interface Dusk { top: string; low: string; glow: string; night: number; hemi: [string, number] }
export const RAINY: Dusk = { top: '#2E3B48', low: '#55636E', glow: '#000000', night: 0.85, hemi: ['#8FA6BC', 0.68] };
export interface Land { hour: Hour; /** Colour of the ground at a place, and its height there. */ paint: (x: number, z: number) => THREE.Color; height?: (x: number, z: number) => number; plants: Spot[]; /** Where the sea begins (z), when it can be seen. */ sea?: number; /** A place without ground (a well). */ hole?: { x: number; z: number; r: number } }

const A = new THREE.Color(), B = new THREE.Color();
/** Grass that is not the same everywhere, with bare earth where `bare` says so (0..1). */
export const meadow = (bare: (x: number, z: number) => number, earth = '#9A7F57') => (x: number, z: number): THREE.Color => {
  const n = 0.5 + 0.25 * Math.sin(x * 0.7 + Math.sin(z * 0.9) * 1.3) + 0.25 * Math.sin(z * 1.1 + x * 0.35); A.set('#6F8544').lerp(B.set('#A3A860'), n * 0.8);
  const k = Math.min(1, Math.max(0, bare(x, z) + (chance(Math.round(x * 5) * 31 + Math.round(z * 5)) - 0.5) * 0.22)); return A.lerp(B.set(earth), k).multiplyScalar(0.94 + chance(Math.round(x * 9) + Math.round(z * 9) * 57) * 0.1);
};
/** Tufts of grass on a piece of land, except where `not` says no. */
export function tufts(n: number, half: { w: number; d: number }, not: (x: number, z: number) => boolean, s = 1): Spot[] {
  if (quality.light) n = Math.round(n * 0.5); const out: Spot[] = []; for (let i = 0; i < n * 3 && out.length < n; i++) { const x = (chance(i * 3 + 1) - 0.5) * 2 * half.w, z = (chance(i * 3 + 2) - 0.5) * 2 * half.d; if (!not(x, z)) out.push({ m: chance(i) > 0.9 ? 'flower1' : chance(i + 9) > 0.86 ? 'clover' : i % 3 ? 'grass1' : 'grass2', x, y: 0, z, ry: chance(i * 7) * 6.28, s: s * (0.7 + chance(i * 5) * 0.8) }); } return out;
}

export abstract class Outdoors extends Place {
  protected readonly sun = new THREE.DirectionalLight('#fff', 3); private hemi = new THREE.HemisphereLight(); private green: THREE.Group | null = null; protected sea: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null; private sky: THREE.Mesh; private air: Record<'top' | 'low' | 'glow' | 'night', { value: THREE.Color | number }>; private hour: Hour;
  readonly solid: Rect[] = [];

  constructor(look: Look, frame: Frame, land: Land) {
    super(look, frame); const s = this.scene, h = this.hour = land.hour, col = (c: string) => ({ value: new THREE.Color(c) }); wind.gust.value = 0.16;
    const air = { top: col(h.top), low: col(h.low), glow: col(h.glow), night: { value: 0 } }; this.air = air; this.sky = skyDome(wind.time, air); this.sky.scale.setScalar(0.7);      // inside what the camera of a stage can see (90 m)
    s.background = new THREE.Color(h.low); s.fog = new THREE.Fog(h.low, ...h.fog); this.hemi.color.set(h.hemi[0]); this.hemi.groundColor.set(h.hemi[1]); this.hemi.intensity = h.hemi[2];
    const L = this.sun; L.color.set(h.sun); L.intensity = h.sunK; L.castShadow = !quality.light; L.shadow.mapSize.set(2048, 2048); L.shadow.normalBias = 0.03; L.shadow.radius = 3; Object.assign(L.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    s.add(this.sky, this.hemi, L, L.target, this.ground(land)); if (land.sea !== undefined) s.add(this.sea = sea(land.sea, h));
    if (NATURE) s.add(this.green = NATURE.build(land.plants.map((p) => ({ ...p, y: p.y + (land.height?.(p.x, p.z) ?? 0) })))); this.light(0, 0);
  }
  /** Plants that can be taken away again (dropNature). */
  protected plant(spots: Spot[]): THREE.Group { const g = plantsOf(spots); this.scene.add(g); return g; }
  /** The sun follows what we look at, so that its shadows stay sharp. */
  protected light(x: number, z: number) { const f = this.hour.from; this.sun.target.position.set(x, 0, z); this.sun.position.set(x + f[0], f[1], z + f[2]); }
  private ground(land: Land): THREE.Mesh {
    const size = 110, n = quality.light ? 104 : 150, g = new THREE.PlaneGeometry(2, 2, n, n); g.rotateX(-Math.PI / 2); g.userData.own = true; const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getZ(i), x = Math.sign(u) * (Math.abs(u) * 9 + Math.abs(u) ** 4 * (size / 2 - 9)), z = Math.sign(v) * (Math.abs(v) * 9 + Math.abs(v) ** 4 * (size / 2 - 9)); p.setXYZ(i, x, land.height?.(x, z) ?? 0, z); land.paint(x, z).toArray(c, i * 3); }          // fine near the work, coarse far away
    if (land.hole) { const o = land.hole, ix = g.getIndex()!, keep: number[] = [], off = (i: number) => Math.hypot(p.getX(i) - o.x, p.getZ(i) - o.z) < o.r; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (!t.some(off)) keep.push(...t); } g.setIndex(keep); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; return m;
  }
  protected solidRects() { return this.solid; }
  /** The light goes over from the hour of this place (0) to another one (1). The sun is for the scene itself. */
  protected dusk(to: Dusk, k: number) {
    const h = this.hour, mix = (a: string, b: string) => new THREE.Color(a).lerp(new THREE.Color(b), k), low = mix(h.low, to.low);
    this.air.top.value = mix(h.top, to.top); this.air.low.value = low; this.air.glow.value = mix(h.glow, to.glow); this.air.night.value = k * to.night; (this.scene.background as THREE.Color).copy(low); this.scene.fog!.color.copy(low); this.hemi.intensity = h.hemi[2] * (1 - k * (1 - to.hemi[1])); this.hemi.color.set(mix(h.hemi[0], to.hemi[0])); if (this.sea) { const u = this.sea.material.uniforms; u.uFar.value = low; u.uDark.value = k * to.night; }
  }
  protected live(_dt: number, _t: number) { this.sky.position.copy(this.camera.position); if (this.sea) this.sea.material.uniforms.uT.value = wind.time.value; }
  dispose() { dropNature(this.green); freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}

/** Water to the horizon: small waves that catch the light, and foam at the shore. */
export function sea(from: number, h: Hour): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const g = new THREE.PlaneGeometry(220, 110); g.rotateX(-Math.PI / 2); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uFar: { value: new THREE.Color(h.low) }, uSun: { value: new THREE.Color(h.glow) }, uDark: { value: 0 } }, transparent: true,
    vertexShader: 'varying vec3 vP; varying float vE; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vE = position.z + 55.0; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uDark; uniform vec3 uFar, uSun; varying vec3 vP; varying float vE;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float far = distance(vP, cameraPosition), e = 110.0 - vE, a = n(vP.xz * vec2(0.7, 1.6) + vec2(uT * 0.25, uT * 0.5)), b = n(vP.xz * vec2(2.3, 4.6) - vec2(uT * 0.4, -uT * 0.7));
        vec3 c = mix(vec3(0.27, 0.52, 0.52), vec3(0.13, 0.33, 0.41), smoothstep(0.0, 16.0, e)); c += (a - 0.5) * 0.1 + (b - 0.5) * 0.07; c = mix(c, uSun, smoothstep(0.78, 0.95, a * 0.55 + b * 0.5) * 0.45);
        float line = e - 0.5 - 0.45 * sin(uT * 0.8) - n(vec2(vP.x * 0.9, uT * 0.2)) * 0.9; c = mix(c, vec3(0.93, 0.95, 0.92), smoothstep(0.5, 0.0, abs(line)) * 0.7); c *= mix(vec3(1.0), vec3(0.10, 0.15, 0.22), uDark);
        gl_FragColor = vec4(mix(c, uFar, smoothstep(25.0, 95.0, far)), smoothstep(-0.2, 0.7, e) * 0.94);
        #include <colorspace_fragment>
      }` }));
  m.position.set(0, 0.02, from - 55); m.renderOrder = 2; return m;
}
