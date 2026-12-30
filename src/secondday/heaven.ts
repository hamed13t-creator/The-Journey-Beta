/** The stars over the island: real ones at their places, and faint ones behind them. */
import * as THREE from 'three';
import { chance } from '../stage/outdoors';
import { EVENING, STARS, where, type Vec } from './stars';

const FAR = 780;

export class Heaven {
  readonly group = new THREE.Group(); private points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** How bright the sky is (0..1). */ bright = 0;

  constructor() {
    const P: number[] = [], S: number[] = [], C: number[] = [], c = new THREE.Color(), put = ([x, y, z]: Vec, size: number, hue: number, light: number) => { P.push(x * FAR, y * FAR, z * FAR); S.push(size); c.setHSL(hue, 0.35, light); C.push(c.r, c.g, c.b); };
    for (const q of STARS) put(where(q, EVENING), 7.4 - q.mag * 1.25, q.id === 'arcturus' || q.id === 'dubhe' || q.id === 'kochab' ? 0.08 : 0.58, 0.95 - q.mag * 0.06);
    for (let i = 0; i < 900; i++) { const y = chance(i) * 2 - 1, a = chance(i * 3 + 1) * Math.PI * 2, r = Math.sqrt(1 - y * y); put([Math.sin(a) * r, y, Math.cos(a) * r], 1.1 + chance(i * 7) ** 3 * 1.7, 0.1 + chance(i * 5) * 0.5, 0.3 + chance(i * 11) * 0.32); }
    const g = new THREE.BufferGeometry(); g.userData.own = true; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uP: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: 'attribute float size; attribute vec3 color; uniform float uP, uT; varying vec3 vC; varying float vS; void main(){ vC = color * (0.86 + 0.14 * sin(uT * 2.3 + position.x * 0.37 + position.y)); vS = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (size * 3.4 + 2.0) * uP; }',
      fragmentShader: 'uniform float uK; varying vec3 vC; varying float vS; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), core = smoothstep(0.34, 0.08, r), halo = pow(max(0.0, 1.0 - r), 2.6) * 0.55; gl_FragColor = vec4(vC * (core + halo), uK); }' }));
    this.points.frustumCulled = false; this.points.renderOrder = -9; this.group.add(this.points);
  }
  update(time: number, eye: THREE.Vector3) { this.group.position.copy(eye); this.points.material.uniforms.uK.value = this.bright; this.points.material.uniforms.uT.value = time; }
}
