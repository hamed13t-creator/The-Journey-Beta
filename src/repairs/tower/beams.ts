/** Everything that shines: the lamp in its turning lens, two beams over land and sea, stars, and what answers from far away. */
import * as THREE from 'three';
import { BOX, CYL, M, TOR, add, bake, grp } from '../../island/kit';
import { mirrors, type V3 } from '../../memory/light';
import { starPicture } from '../../memory/ball';
import { chance } from '../../stage/outdoors';
import { glow, softRound } from '../../stage/light';
import { ease } from '../../stage/stage';

const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; }, LONG = 58;
/** Turns per second of the big lens: two beams, so a flash every seven seconds. */
export const TURNS = 1 / 14;

/** A cone of light that begins in the lamp and falls a little towards the land. */
function coneOf(long: number, wide: number, fall: number, turn: number) { const g = own(new THREE.CylinderGeometry(0.16, wide, long, 30, 1, true)); g.translate(0, -long / 2, 0); g.rotateX(-Math.PI / 2 + fall); g.rotateY(turn); return g; }
/** Its picture: brightest near the lamp, and soft at its edges. */
function coneMesh(g: THREE.BufferGeometry, long: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const c = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uL: { value: long } },
        vertexShader: 'varying float vD; varying float vF; void main(){ vD = length(position.xz); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uK, uL; varying float vD; varying float vF; void main(){ float a = pow(1.0 - clamp(vD / uL, 0.0, 1.0), 1.25) * smoothstep(0.3, 1.6, vD); gl_FragColor = vec4(1.0, 0.89, 0.62, uK * a * vF * vF * 0.5); }' })); c.frustumCulled = false; c.renderOrder = 5; return c;
}
export class BigLamp {
  /** Turns: the lens and its two beams. The light looks along +z and -z. */
  readonly obj = grp(); readonly old = grp(); readonly lens = grp(); /** A new bulb in clear glass, as the island sees it from far away. */ readonly fresh = grp();
  angle = 0; speed = 0; power = 0; private now = 0;
  private core = glow('#FFE6B0', 1.6, 0); private bulb: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>; private cones: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = []; readonly spots: THREE.SpotLight[] = []; private near = new THREE.PointLight('#FFD998', 0, 9, 1.3);
  constructor(at: THREE.Vector3) {
    this.obj.position.copy(at); const iron = M('#3E3B38'), brass = M('#A9823F', { roughness: 0.4, metalness: 0.45 }), pane = new THREE.MeshStandardMaterial({ color: '#D8E8E4', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    add(CYL(0.1, 0.14, 0.2, 12), iron, 0, -0.34, 0, this.old); const egg = own(new THREE.SphereGeometry(0.3, 18, 14)); egg.scale(1, 1.25, 1); add(egg, M('#D6CDB2', { roughness: 0.25 }), 0, 0.1, 0, this.old); const burnt = own(new THREE.SphereGeometry(0.302, 18, 8, 0, Math.PI * 2, 0, 0.9)); burnt.scale(1, 1.25, 1); add(burnt, M('#6B5F4C', { roughness: 0.5 }), 0, 0.1, 0, this.old); bake(this.old);          // the big old lamp, brown at its top where it burnt out
    const frame = grp(); for (const y of [-0.42, 0.42]) add(TOR(0.4, 0.022, 6, 28), brass, 0, y, 0, frame).rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const a = (i / 8 + 1 / 16) * Math.PI * 2; add(BOX(0.03, 0.86, 0.03), brass, Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4, frame); }
    for (const k of [0, Math.PI]) { const eye = grp(0, 0, 0, frame); eye.rotation.y = k; for (const r of [0.09, 0.15, 0.21, 0.27]) add(TOR(r, 0.012, 6, 28), M('#CFE4DF', { roughness: 0.08, metalness: 0.1 }), 0, 0, 0.4, eye); }          // a bull's eye on each side: rings of glass that make a thin beam
    bake(frame); const glass = new THREE.Mesh(own(new THREE.CylinderGeometry(0.385, 0.385, 0.82, 24, 1, true)), pane); glass.renderOrder = 3; this.bulb = new THREE.Mesh(own(new THREE.SphereGeometry(0.075, 14, 10)), new THREE.MeshBasicMaterial({ color: '#5A5648' })); this.core.userData.keep = true; this.lens.add(frame, glass, this.bulb); this.lens.visible = false; this.obj.add(this.old, this.lens, this.core, this.near);
    { const shell = own(new THREE.SphereGeometry(0.3, 20, 16)); shell.scale(1, 1.25, 1); const skin = new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ color: '#EAF1EA', transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false })); skin.position.y = 0.1; skin.renderOrder = 3; const neck = grp(); add(CYL(0.1, 0.14, 0.2, 12), iron, 0, -0.34, 0, neck); add(CYL(0.05, 0.07, 0.12, 12), brass, 0, -0.18, 0, neck); bake(neck); const b = new THREE.Mesh(own(new THREE.SphereGeometry(0.13, 16, 12)), this.bulb.material); this.fresh.add(neck, b, skin); this.fresh.visible = false; this.obj.add(this.fresh); }
    for (const k of [0, Math.PI]) {
      const g = coneOf(LONG, 3.4, 0.035, k);
      const c = coneMesh(g, LONG); this.cones.push(c); this.obj.add(c);
      const l = new THREE.SpotLight('#FFE2A6', 0, 0, 0.13, 0.7, 0); l.target.position.set(Math.sin(k) * 40, -4.6, Math.cos(k) * 40); this.spots.push(l); this.obj.add(l, l.target);
    }
  }
  /** The new bulb is in. */
  screwIn() { this.old.visible = this.lens.visible = false; this.fresh.visible = true; }
  /** Which way the first beam looks (radians, 0 = south, over the east). */
  get heading() { return this.angle; }
  update(dt: number, night: number) {
    this.now = ease(this.now, this.power, 2.4, dt); this.angle += this.speed * Math.PI * 2 * dt; this.obj.rotation.y = this.angle; this.bulb.material.color.set('#5A5648').lerp(HOT, this.now); this.core.material.opacity = this.now * (0.45 + night * 0.5); this.core.scale.setScalar(1.1 + this.now * (0.6 + night * 1.6));
    for (const c of this.cones) { c.visible = this.now > 0.02; c.material.uniforms.uK.value = this.now * (0.1 + night * 0.9); } for (const l of this.spots) l.intensity = this.now * night * 7; this.near.intensity = this.now * (0.8 + night * 7);
  }
}
const HOT = new THREE.Color('#FFF3D0');

/** A sky full of stars that comes with the night. */
export function nightStars(n = 260): THREE.Points {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), k = new THREE.Color(); for (let i = 0; i < n; i++) { const a = chance(i) * Math.PI * 2, y = 0.08 + chance(i * 3) * 0.9, r = Math.sqrt(1 - Math.min(0.99, y) ** 2) * 72; p.set([Math.sin(a) * r, y * 72, Math.cos(a) * r], i * 3); k.setHSL(0.1 + chance(i * 5) * 0.5, 0.3, 0.75).multiplyScalar(0.45 + chance(i * 7) * 0.9).toArray(c, i * 3); }
  const g = own(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const o = new THREE.Points(g, new THREE.PointsMaterial({ map: softRound(), size: 5, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); o.frustumCulled = false; o.renderOrder = -9; return o;
}

/** Far away something round and bright meets the light, and sends it back as a shower of little stars. */
export class FarGlow {
  readonly group = new THREE.Group(); private stars: THREE.InstancedMesh; private heart = glow('#FFF1CC', 3.4, 0); private picture = starPicture(); private dirs: V3[]; private m = new THREE.Matrix4(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color(); private spin = 0;
  /** How bright it is now; it fades by itself. */
  private lit = 0; private out = 0;
  /** `big` = how many times larger, for something that is farther away. */
  constructor(readonly at: THREE.Vector3, private big = 1) {
    this.dirs = mirrors(16).filter((d) => d[1] > -0.28); this.stars = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: this.picture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), this.dirs.length); this.stars.frustumCulled = false; this.stars.renderOrder = 7; this.stars.count = 0; this.heart.position.copy(at); this.group.add(this.stars, this.heart);
  }
  get bright() { return this.lit; }
  /** The beam meets it; `shower` lets all the stars fly. */
  meet(k: number, shower: boolean) { this.lit = Math.max(this.lit, k); if (shower) this.out = Math.max(this.out, 0.01); }
  update(dt: number, t: number, eye: THREE.Camera) {
    this.lit *= Math.exp(-dt * 0.55); if (this.out) this.out = Math.min(1, this.out + dt / 2.6); this.spin += dt * 0.16; if (this.lit < 0.02) this.out = 0;
    this.heart.material.opacity = Math.min(1, this.lit * 1.2); this.heart.scale.setScalar((1.6 + this.lit * 3.2) * this.big); let n = 0; const go = 1 - (1 - this.out) ** 2.4;
    if (this.out) this.dirs.forEach((d, i) => {
      const a = this.spin + d[1] * 0.4, x = d[0] * Math.cos(a) + d[2] * Math.sin(a), z = d[2] * Math.cos(a) - d[0] * Math.sin(a), r = (2.6 + chance(i) * 10.5) * go * this.big, y = this.at.y + d[1] * r * 0.85; if (y < this.at.y - 3 * this.big) return;
      const twinkle = 0.55 + 0.45 * Math.sin(t * (1.6 + chance(i * 3) * 2.4) + i), size = (0.4 + chance(i * 7) * 0.75) * (0.75 + twinkle * 0.35) * this.big; this.m.compose(this.v.set(this.at.x + x * r, y, this.at.z + z * r), eye.quaternion, this.s.set(size, size, size)); this.stars.setMatrixAt(n, this.m); this.stars.setColorAt(n, this.c.setHSL(0.09 + chance(i * 11) * 0.09, 0.5, 0.75).multiplyScalar(Math.min(1, this.lit * 1.7) * twinkle * 1.25)); n++;
    });
    this.stars.count = n; this.stars.instanceMatrix.needsUpdate = true; if (this.stars.instanceColor) this.stars.instanceColor.needsUpdate = true;
  }
  dispose() { this.picture.dispose(); this.stars.dispose(); }
}

/** Two beams that turn over a whole island. Its first beam looks to `angle` (radians, 0 = south, over the east). */
export class Sweep {
  readonly group = new THREE.Group(); angle = 0; speed = 0; power = 0; /** Somebody stands beside the lamp: no beams, only a light that swells when it looks at them. */ inside = false; private now = 0; private cones: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]; private core = glow('#FFE6B0', 1, 0);
  constructor(at: THREE.Vector3, long = 330) { this.group.position.copy(at); this.cones = [0, Math.PI].map((k) => coneMesh(coneOf(long, long * 0.05, 0.02, k), long)); this.core.userData.keep = true; this.group.add(...this.cones, this.core); }
  update(dt: number) { this.now = ease(this.now, this.power, 2, dt); this.angle += this.speed * Math.PI * 2 * dt; this.group.rotation.y = this.angle; for (const c of this.cones) { c.visible = this.now > 0.02 && !this.inside; c.material.uniforms.uK.value = this.now; } this.core.material.opacity = this.now * (this.inside ? 0.4 + 0.5 * Math.cos(this.angle) ** 6 : 0.9); this.core.material.depthTest = !this.inside; this.core.scale.setScalar(1 + this.now * (this.inside ? 3.4 : 6)); }
  /** How far the nearer beam is from this direction (radians). */
  off(way: number) { return Math.abs(Math.asin(Math.sin(this.angle - way))); }
}
