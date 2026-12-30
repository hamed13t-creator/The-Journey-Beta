/** What comes through the roof and what falls outside: rain, drops with their splashes, flames, smoke and steam. */
import * as THREE from 'three';
import { softRound } from '../stage/light';
import { DRIPS, type DripId } from './leaks';

const FALL = 2.55, G = 9.81, AIR = Math.sqrt((2 * FALL) / G);
/** The three drips, each with its real rhythm. `floor` is where the drop lands (the water in a pot is higher). */
export class Drips {
  readonly group = new THREE.Group();
  readonly floor: Record<DripId, number> = { slow: 0.02, steady: 0.02, fast: 0.02 };
  onDrop: (id: DripId) => void = () => {}; on = true;
  private drops: THREE.InstancedMesh; private rings: THREE.InstancedMesh; private clock: Record<string, number> = {}; private m = new THREE.Matrix4(); private flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); private none = new THREE.Quaternion();
  constructor() {
    const d = new THREE.SphereGeometry(0.012, 8, 6), r = new THREE.RingGeometry(0.8, 1, 24); d.userData.own = r.userData.own = true;
    this.drops = new THREE.InstancedMesh(d, new THREE.MeshBasicMaterial({ color: '#CFE6F2', toneMapped: false, transparent: true, opacity: 0.9 }), 6); this.rings = new THREE.InstancedMesh(r, new THREE.MeshBasicMaterial({ color: '#CFE6F2', transparent: true, opacity: 0.55, depthWrite: false }), 6);
    for (const m of [this.drops, this.rings]) { m.frustumCulled = false; this.group.add(m); }
    DRIPS.forEach((q, i) => { this.clock[q.id] = i * 0.3; });
  }
  update(dt: number) {
    this.group.visible = this.on; if (!this.on) return;
    DRIPS.forEach((q, i) => {
      const every = 60 / q.perMin, before = this.clock[q.id], now = before + dt; this.clock[q.id] = now;
      const fall = Math.sqrt((2 * (FALL - this.floor[q.id])) / G);
      if (Math.floor((now - fall) / every) > Math.floor((before - fall) / every)) this.onDrop(q.id);
      for (let k = 0; k < 2; k++) {
        const t = (now % every) + k * every, y = FALL - (G / 2) * t * t, land = t - fall, falling = t < AIR && y > this.floor[q.id];
        this.m.compose(new THREE.Vector3(q.x, y, q.z), this.none, falling ? new THREE.Vector3(1, 1.6 + t * 2, 1) : new THREE.Vector3(0, 0, 0)); this.drops.setMatrixAt(i * 2 + k, this.m);
        const s = land > 0 && land < 0.32 ? 0.03 + land * 0.42 : 0; this.m.compose(new THREE.Vector3(q.x, this.floor[q.id] + 0.006, q.z), this.flat, new THREE.Vector3(s, s, s)); this.rings.setMatrixAt(i * 2 + k, this.m);
      }
    });
    this.drops.instanceMatrix.needsUpdate = this.rings.instanceMatrix.needsUpdate = true;
  }
}

/** Rain around the house: thin lines that fall in the wind. One draw call; the phone's graphics chip moves it. */
export function rainAround(half: { w: number; d: number }, n = 700): THREE.LineSegments & { material: THREE.ShaderMaterial } {
  const P: number[] = [], K: number[] = [];
  for (let i = 0; i < n; i++) {
    let x = 0, z = 0; do { x = (Math.random() - 0.5) * 34; z = (Math.random() - 0.5) * 30; } while (Math.abs(x) < half.w + 0.5 && Math.abs(z) < half.d + 0.5);
    const y = Math.random() * 9; for (const e of [0, 1]) { P.push(x, y, z); K.push(e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aEnd', new THREE.Float32BufferAttribute(K, 1)); g.userData.own = true;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uK: { value: 0.32 } },
    vertexShader: 'attribute float aEnd; uniform float uT; void main(){ vec3 p = position; p.y = mod(p.y - uT * 9.0, 9.0) + aEnd * 0.42; p.x += aEnd * 0.07 - p.y * 0.12; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: 'uniform float uK; void main(){ gl_FragColor = vec4(0.72, 0.82, 0.92, uK); }' });
  const l = new THREE.LineSegments(g, m) as unknown as THREE.LineSegments & { material: THREE.ShaderMaterial }; l.frustumCulled = false; return l;
}

/** A small fire with drawn edges, like flames in a comic: three flat colours that lick upwards. */
export class Flames {
  readonly mesh: THREE.Mesh; private u = { uT: { value: 0 }, uK: { value: 0 } }; /** 0 = out, 1 = burning well. */ power = 0;
  constructor(w: number, h: number) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); g.userData.own = true;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vU; uniform float uT, uK;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        // five tongues: each one grows and sinks in its own time and swings at the tip
        void main(){ vec2 p = vU; float x = (p.x - 0.5) * 2.0, shape = -1.0;
          for (int i = 0; i < 5; i++) { float k = float(i) - 2.0, tall = (0.98 - 0.2 * abs(k)) * (0.74 + 0.26 * sin(uT * (3.3 + k * 0.45) + k * 2.3)) * uK, y = p.y / max(tall, 0.02);
            float swing = (sin(p.y * 8.0 - uT * 7.0 + k * 1.9) * 0.13 + (n(vec2(p.y * 6.0 - uT * 4.0, k * 7.0)) - 0.5) * 0.22) * p.y, wide = 0.34 * pow(max(1.0 - y, 0.0), 0.8) * (0.72 + 0.5 * sqrt(max(y, 0.0)));
            shape = max(shape, wide - abs(x - k * 0.3 - swing)); }
          if (shape < 0.0) discard;
          vec3 c = mix(vec3(0.80, 0.24, 0.10), vec3(0.98, 0.52, 0.16), smoothstep(0.045, 0.065, shape)); c = mix(c, vec3(1.0, 0.82, 0.42), smoothstep(0.125, 0.15, shape)); c = mix(c, vec3(1.0, 0.95, 0.74), smoothstep(0.215, 0.24, shape));
          gl_FragColor = vec4(c, smoothstep(0.0, 0.02, shape)); }` }));
    this.mesh.renderOrder = 4;
  }
  update(t: number) { this.u.uT.value = t; this.u.uK.value += (this.power - this.u.uK.value) * 0.08; this.mesh.visible = this.u.uK.value > 0.02; }
}

/** Soft puffs that rise and fade: steam from the kettle, smoke from wet wood, dust from the carpet. */
export class Puffs {
  readonly points: THREE.Points; private life: Float32Array; private vel: Float32Array; private next = 0; private n: number;
  /** `fall` = drops, not steam: they come down again (metres per second, every second). */
  constructor(n = 40, colour = '#E6ECEE', size = 0.55, private fall = 0) {
    this.n = n; this.life = new Float32Array(n).fill(9); this.vel = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aLife', new THREE.BufferAttribute(this.life, 1)); g.userData.own = true;
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uMap: { value: softRound() }, uC: { value: new THREE.Color(colour) }, uS: { value: size } },
      vertexShader: 'attribute float aLife; uniform float uS; varying float vA; void main(){ vA = aLife >= 1.0 ? 0.0 : sin(aLife * 3.14159); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aLife >= 1.0 ? 0.0 : uS * (0.4 + aLife) * projectionMatrix[1][1] * 420.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uC; varying float vA; void main(){ gl_FragColor = vec4(uC, texture2D(uMap, gl_PointCoord).a * vA * 0.5); }' }));
    this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  puff(at: THREE.Vector3, spread = 0.04, up = 0.5, side = 0.12) {
    const i = this.next; this.next = (i + 1) % this.n; const p = this.points.geometry.attributes.position, r = () => Math.random() - 0.5;
    p.setXYZ(i, at.x + r() * spread * 2, at.y, at.z + r() * spread * 2); this.life[i] = 0; this.vel.set([r() * side * 2, up * (0.7 + Math.random() * 0.6), r() * side * 2], i * 3);
  }
  update(dt: number) {
    const p = this.points.geometry.attributes.position as THREE.BufferAttribute; let any = false;
    for (let i = 0; i < this.n; i++) if (this.life[i] < 1) { any = true; this.life[i] += dt / 1.6; this.vel[i * 3 + 1] -= this.fall * dt; p.setXYZ(i, p.getX(i) + this.vel[i * 3] * dt, p.getY(i) + this.vel[i * 3 + 1] * dt, p.getZ(i) + this.vel[i * 3 + 2] * dt); }
    this.points.visible = any; if (any) { p.needsUpdate = true; this.points.geometry.attributes.aLife.needsUpdate = true; }
  }
}
