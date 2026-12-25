/** The stars over the island: real ones that can be touched, faint ones behind them, and the lines that people draw between them. The whole sky turns around the pole. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import type { Stage } from '../stage/stage';
import { chance } from '../stage/outdoors';
import { AXIS, EVENING, PAN, POLE, STARS, beyond, star, turned, where, type Vec } from './stars';

/** Hours of the longest way. */
const LONGEST = 2;
const FAR = 780, POLAR = new THREE.Vector3(...AXIS);
const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };
/** These are bright enough to choose; the faint ones only fill the sky. */
export const CHOICE = STARS.filter((q) => q.mag < 3.4 && q.dec > 20);

export class Heaven {
  readonly group = new THREE.Group(); readonly el = h('div.st-layer'); private turning = new THREE.Group(); private points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; private pan: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>; private hint: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>; private signs = new Map<string, HTMLElement>(); private ring = h('i.st-ring', { hidden: true });
  /** The hour on the clock of the stars. */ hour = EVENING; chosen: string | null = null; onStar: (id: string) => void = () => {};
  /** How bright the sky is (0..1), the lines of the pan, and the dotted line from its front edge. */ bright = 0; lines = 0; ahead = 0; /** So many hours of its way every star draws behind itself, and how clearly. */ trail = 0; drawn = 0;
  private v = new THREE.Vector3(); private ways: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(host: HTMLElement, private stage: Stage) {
    const P: number[] = [], S: number[] = [], C: number[] = [], c = new THREE.Color(), put = ([x, y, z]: Vec, size: number, hue: number, light: number) => { P.push(x * FAR, y * FAR, z * FAR); S.push(size); c.setHSL(hue, 0.35, light); C.push(c.r, c.g, c.b); };
    for (const q of STARS) put(where(q, EVENING), 7.4 - q.mag * 1.25, q.id === 'arcturus' || q.id === 'dubhe' || q.id === 'kochab' ? 0.08 : 0.58, 0.95 - q.mag * 0.06);
    for (let i = 0; i < 900; i++) { const y = chance(i) * 2 - 1, a = chance(i * 3 + 1) * Math.PI * 2, r = Math.sqrt(1 - y * y); put([Math.sin(a) * r, y, Math.cos(a) * r], 1.1 + chance(i * 7) ** 3 * 1.7, 0.1 + chance(i * 5) * 0.5, 0.3 + chance(i * 11) * 0.32); }
    const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 }, uP: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: 'attribute float size; attribute vec3 color; uniform float uP, uT; varying vec3 vC; varying float vS; void main(){ vC = color * (0.86 + 0.14 * sin(uT * 2.3 + position.x * 0.37 + position.y)); vS = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (size * 3.4 + 2.0) * uP; }',
      fragmentShader: 'uniform float uK; varying vec3 vC; varying float vS; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), core = smoothstep(0.34, 0.08, r), halo = pow(max(0.0, 1.0 - r), 2.6) * 0.55; gl_FragColor = vec4(vC * (core + halo), uK); }' }));
    const line = (pairs: Vec[]) => { const q = own(new THREE.BufferGeometry()); q.setAttribute('position', new THREE.Float32BufferAttribute(pairs.flatMap(([x, y, z]) => [x * FAR * 0.995, y * FAR * 0.995, z * FAR * 0.995]), 3)); return q; };
    this.pan = new THREE.LineSegments(line(PAN.flatMap(([a, b]) => [where(star(a), EVENING), where(star(b), EVENING)])), new THREE.LineBasicMaterial({ color: '#9FC4E6', transparent: true, opacity: 0, fog: false, depthWrite: false }));
    const dots: Vec[] = []; for (let k = 0.12; k < 4.85; k += 0.24) dots.push(beyond(k, EVENING), beyond(k + 0.12, EVENING)); this.hint = new THREE.LineSegments(line(dots), new THREE.LineBasicMaterial({ color: '#FFD98A', transparent: true, opacity: 0, fog: false, depthWrite: false }));
    // the way of the last two hours, for every star: pieces of circles, and in their middle one star that has none
    const W: number[] = [], A: number[] = [], L: number[] = [], bit = LONGEST / 14, trace = (at: (hour: number) => Vec, light: number) => { for (let i = 0; i < 14; i++) for (const k of [i, i + 1]) { W.push(...at(EVENING - k * bit).map((x) => x * FAR * 0.998)); A.push(k * bit); L.push(light); } };
    for (const q of STARS) trace((hour) => where(q, hour), 1.05 - q.mag * 0.14); for (let i = 0; i < 260; i++) { const f = { ra: chance(i * 13 + 2) * 24, dec: 12 + chance(i * 17 + 5) * 74 }; trace((hour) => where(f, hour), 0.16 + chance(i) * 0.2); }
    const w = own(new THREE.BufferGeometry()); w.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); w.setAttribute('age', new THREE.Float32BufferAttribute(A, 1)); w.setAttribute('light', new THREE.Float32BufferAttribute(L, 1));
    this.ways = new THREE.LineSegments(w, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uLong: { value: 0 } },
      vertexShader: 'attribute float age, light; varying float vA, vL; void main(){ vA = age; vL = light; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uK, uLong; varying float vA, vL; void main(){ if (vA > uLong) discard; gl_FragColor = vec4(vec3(0.72, 0.84, 1.0) * vL, uK * (1.0 - 0.75 * vA / max(uLong, 0.01))); }' }));
    for (const o of [this.points, this.ways, this.pan, this.hint]) { o.frustumCulled = false; o.renderOrder = -9; this.turning.add(o); } this.group.add(this.turning);
    for (const q of CHOICE) { const b = h('button.st-star', { type: 'button', 'data-star': q.id, 'aria-label': q.id === POLE ? 'A star, alone' : 'A star', onclick: () => { sfx.tap(); this.onStar(q.id); } }); this.signs.set(q.id, b); this.el.append(b); } this.el.append(this.ring); host.firstElementChild!.after(this.el); this.open(false);
  }
  /** Can the stars be touched now? */
  open(on: boolean) { this.el.classList.toggle('on', on); }
  /** Where a star stands now, from the eye. */
  way(id: string): THREE.Vector3 { return new THREE.Vector3(...where(star(id), this.hour)); }
  update(time: number, eye: THREE.Vector3) {
    this.group.position.copy(eye); this.turning.quaternion.setFromAxisAngle(POLAR, turned(this.hour)); this.points.material.uniforms.uK.value = this.bright; this.points.material.uniforms.uT.value = time; this.ways.visible = this.drawn > 0.01; this.ways.material.uniforms.uK.value = this.drawn * this.bright * 0.8; this.ways.material.uniforms.uLong.value = this.trail; this.pan.material.opacity = this.lines * this.bright * 0.75; this.hint.material.opacity = this.ahead * this.bright * 0.9;
    const place = (el: HTMLElement, id: string) => { const p = this.stage.project(this.v.copy(this.way(id)).multiplyScalar(FAR).add(eye)); el.style.visibility = p ? '' : 'hidden'; if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; };
    for (const [id, el] of this.signs) place(el, id); this.ring.hidden = !this.chosen; if (this.chosen) place(this.ring, this.chosen);
  }
  dispose() { this.el.remove(); }
}
