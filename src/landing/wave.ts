/** The great wave: a wall of green water with a torn white top that rolls in from the south-east and breaks at the pier. */
import * as THREE from 'three';
import { NOISE } from '../terrain/surface';
import { CREST, SPEED } from './rules';

/** The way it runs (it pushes the boat against the pier), and the place where it meets the boat. */
const TO = new THREE.Vector2(-0.8, -0.6).normalize();
export class GreatWave {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 1 = it throws the boat to the west, -1 = to the east. */ private side = 1;
  constructor(private at: { x: number; z: number }, low: { value: THREE.Color }) {
    const g = new THREE.PlaneGeometry(46, 17, 46, 40); g.rotateX(-Math.PI / 2); g.userData.own = true;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uH: { value: 0 }, uBreak: { value: 0 }, uLow: low },
      vertexShader: `uniform float uT, uH; varying vec3 vP; varying float vK; varying vec3 vN; ${NOISE}
float top(vec2 p){ float side = smoothstep(23.0, 9.0, abs(p.x)), f = p.y + (n21(vec2(p.x * 0.22, uT * 0.4)) - 0.5) * 1.6, w = f > 0.0 ? 2.7 : 1.5; return exp(-f * f / (w * w)) * side * (0.86 + 0.28 * n21(vec2(p.x * 0.35 + 5.0, uT * 0.5))); }
void main(){ vec2 p = vec2(position.x, position.z); float a = top(p), b = top(p + vec2(0.0, 0.25)), c = top(p + vec2(0.25, 0.0)); vK = a; vN = normalize(vec3((a - c) * uH * 4.0, 1.0, (a - b) * uH * 4.0)); vec4 w = modelMatrix * vec4(position.x, a * uH - 0.02, position.z - a * a * uH * 0.45, 1.0); vP = vec3(p.x, w.y, p.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT, uBreak, uH; uniform vec3 uLow; varying vec3 vP; varying float vK; varying vec3 vN; ${NOISE}
void main(){ float a = n21(vec2(vP.x * 0.9, vP.z * 2.2 - uT * 2.4)), b = n21(vec2(vP.x * 3.1, vP.z * 5.0 - uT * 4.0)); vec3 deep = vec3(0.020, 0.060, 0.078), thin = vec3(0.085, 0.215, 0.205); vec3 c = mix(deep, thin, smoothstep(0.35, 1.0, vK) * 0.8 + (a - 0.5) * 0.3); c += uLow * max(0.0, vN.z * 0.25 + 0.12) * 0.7;
  float foam = smoothstep(0.80 - uBreak * 0.5, 1.02 - uBreak * 0.35, vK + (a - 0.5) * 0.34 + (b - 0.5) * 0.24); foam = max(foam, smoothstep(0.62, 0.72, a * 0.55 + b * 0.45) * smoothstep(0.15, 0.6, vK) * 0.55); c = mix(c, vec3(0.62, 0.68, 0.70), foam * 0.9 * mix(1.0, smoothstep(0.30, 0.62, a * 0.5 + b * 0.5 + uH * 0.22), uBreak));
  // after it broke, only torn white water is left, and it runs out on the beach
  float lace = smoothstep(0.30, 0.62, a * 0.5 + b * 0.5 + uH * 0.22); foam *= mix(1.0, lace, uBreak); gl_FragColor = vec4(mix(c, mix(c, vec3(0.62, 0.68, 0.70), 0.75), foam * uBreak), smoothstep(0.02, 0.22, vK) * smoothstep(0.0, 0.9, uH) * mix(1.0, 0.25 + 0.75 * foam, uBreak));
#include <colorspace_fragment>
}` })); this.mesh.renderOrder = 3; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.rotation.y = Math.atan2(-TO.x, -TO.y);
  }
  /** She lies on the other side of the pier, and the wave comes from there. */
  turn(side: 1 | -1, x: number) { this.side = side; this.at = { ...this.at, x }; this.mesh.rotation.y = Math.atan2(-TO.x * side, -TO.y); }
  /** `t` = seconds after it was first seen (before 0 there is no wave). */
  update(t: number, time: number) {
    const m = this.mesh, u = m.material.uniforms, past = Math.max(0, t - CREST), h = Math.min(1, Math.max(0, t) / 0.9) * Math.max(0, 1 - past / 1.7); m.visible = t > 0 && h > 0.01; if (!m.visible) return;
    const s = (t - CREST) * SPEED * (past ? 0.75 : 1); m.position.set(this.at.x + TO.x * this.side * s, 0, this.at.z + TO.y * s); u.uT.value = time; u.uH.value = 2.15 * h; u.uBreak.value = Math.min(1, past / 0.6);
  }
}
