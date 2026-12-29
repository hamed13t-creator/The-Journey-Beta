/**
 * The open sea on the stage. The boat stays in the middle; the water, the foam and the island move the way they would
 * for real: the bow cuts through the water, while the current carries water and boat together to the east.
 * The camera looks north to the island, so that a boat which points one way and goes another is easy to see.
 */
import * as THREE from 'three';
import { wind } from '../island/gear';
import { skyDome } from '../island/sky';
import { M, add, bake, grp, look as quality } from '../island/kit';
import type { Look } from '../island/people';
import { capModel } from '../island/gear';
import { Actor } from '../stage/actor';
import { glow } from '../stage/light';
import { ease, easeTurn, freeScene, type Set3D } from '../stage/stage';
import { REEFS, STONES } from './course';
import { FarIsle } from './farisle';
import { OUTSIDE, Sailboat } from './sailboat';
import { Dolphin } from '../thirdday/water';

/** Metres of play in one square of the chart: the rocks come as fast as the water runs by. */
export const SQUARE = 30;

const WAVES: [number, number, number, number][] = [[0.8, 0.5, 9, 0.17], [-0.35, 1, 5.3, 0.08], [1, -0.2, 14, 0.13]];   // direction, length, height
const waveAt = (x: number, z: number, t: number) => WAVES.reduce((h, [a, b, l, k]) => { const n = Math.hypot(a, b), w = (Math.PI * 2) / l; return h + Math.sin(((a * x + b * z) / n) * w - t * Math.sqrt(9.81 * w) * 0.62) * k; }, 0);
const RAD = Math.PI / 180;
export interface Voyage { x: number; y: number; head: number; /** Where the boat really goes (degrees). */ track: number; /** Direction and distance (squares) of the port. */ toPort: number; far: number; speed: number }

export class Sea implements Set3D {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  readonly boat = new Sailboat(); readonly hero: Actor; readonly dog = Actor.dog(); private rock = new THREE.Group();
  /** 0 = bright midday, 1 = the sun is down. */ dusk = 0; at: Voyage = { x: 0, y: 0, head: 0, track: 0, toPort: 0, far: 8, speed: 4 }; arrows = 0; good = false;
  private sky = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, night: { value: 0 } }; private time = { value: 0 };
  private water: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private hemi = new THREE.HemisphereLight(); private sun = new THREE.DirectionalLight('#fff', 2.5); private lamp = glow('#FFC27A', 1.1, 0); private far = new FarIsle(); private isle = this.far.obj;
  private weed: THREE.InstancedMesh; private bits: { x: number; z: number; s: number; r: number }[] = []; private gulls: THREE.Group[] = []; private bow: THREE.Mesh; private way: THREE.Mesh; private wake: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private trail: { x: number; z: number }[] = [];
  private yaw = 0; private headNow = 0; private wide = 1;
  /** The camera: distance, height and side; scenes may change it. */ shot = { dist: 11, up: 4.6, side: 1.2, look: 1.5 }; private cam = { ...this.shot };

  /** The rocks of the chart, and the dolphin that comes along on the first part of the way. */ private teeth = teeth(); readonly friend = new Dolphin(); /** Water in the boat (0..1), and a knock that shakes her. */ flood = 0; jolt = 0;

  /** On the head of the hero, until the great wave takes it (seconds since then). */ private cap = capModel(); private lost = -1;
  takeCap() { this.lost = 0; }

  constructor(look: Look) {
    const s = this.scene; s.add(this.teeth, this.friend.obj); s.fog = new THREE.Fog('#CFE3E4', 35, 125); this.hero = Actor.person({ ...look, hat: look.hat === 'hijab' ? 'hijab' : 'none' }); wind.gust.value = 0.75;
    s.add(skyDome(this.time, this.sky), this.hemi, this.sun, this.isle); this.sun.castShadow = !quality.light; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -4, right: 4, top: 6, bottom: -4, near: 1, far: 30 }); this.sun.shadow.normalBias = 0.03;
    this.water = this.makeWater(); s.add(this.water); this.wake = this.makeWake(); s.add(this.wake);
    this.rock.add(this.boat.obj); this.boat.obj.add(this.hero.obj, this.dog.obj, this.lamp); this.hero.put(-0.28, -1.5, 0, 0.12); this.hero.hold('sit'); this.hero.pack(true); this.dog.put(0.05, 1.75, 0, 0.13); this.lamp.position.set(0.4, 1.56, -2.3); s.add(this.rock);
    for (const a of [this.hero, this.dog]) for (const c of a.obj.children) if ((c as THREE.Mesh).isMesh && (c as THREE.Mesh).renderOrder === 1) c.visible = false;      // no round shadows on the planks
    const g = new THREE.CircleGeometry(0.5, 7); g.rotateX(-Math.PI / 2); g.userData.own = true; this.weed = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#6B7A3A', roughness: 1 }), 46); this.weed.frustumCulled = false; this.weed.renderOrder = OUTSIDE; s.add(this.weed);
    for (let i = 0; i < 46; i++) this.bits.push({ x: (Math.random() - 0.5) * 80, z: (Math.random() - 0.7) * 80, s: 0.3 + Math.random() * 0.75, r: Math.random() * 6 });
    this.bow = arrow('#FFF8E6', 3.6, 0.34); this.way = arrow('#F2BD6D', 4.6, 0.6); s.add(this.way, this.bow);
    for (let i = 0; i < 4; i++) { const b = gull(); this.gulls.push(b); s.add(b); }
    this.set(0);
  }

  private makeWater() {
    const g = new THREE.PlaneGeometry(260, 260, quality.light ? 90 : 150, quality.light ? 90 : 150); g.rotateX(-Math.PI / 2); g.userData.own = true;
    const sum = WAVES.map(([a, b, l, k]) => { const n = Math.hypot(a, b), w = (Math.PI * 2) / l; return `h += sin(dot(p, vec2(${(a / n).toFixed(4)}, ${(b / n).toFixed(4)})) * ${w.toFixed(4)} - uT * ${(Math.sqrt(9.81 * w) * 0.62).toFixed(4)}) * ${k.toFixed(3)};`; }).join(' ');
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT: this.time, uOff: { value: new THREE.Vector2() }, uDeep: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uFar: this.sky.low, uGlow: this.sky.glow, uFoam: { value: 1 } },
      vertexShader: `uniform float uT; uniform vec2 uOff; varying vec2 vP; varying float vH; varying float vD; varying vec3 vW; void main(){ vec3 q = position; float r = length(q.xz); q.xz *= mix(0.25, 1.0, smoothstep(0.0, 130.0, r)); vec2 p = q.xz + uOff; float h = 0.0; ${sum} float calm = 1.0 - smoothstep(25.0, 90.0, length(q.xz)); q.y = h * calm; vP = p; vH = h; vW = q; vec4 mv = modelViewMatrix * vec4(q, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uT, uFoam; uniform vec3 uDeep, uTop, uFar, uGlow; varying vec2 vP; varying float vH; varying float vD; varying vec3 vW;
        float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float a = n(vP * 0.55 + vec2(uT * 0.12, 0.0)), b = n(vP * vec2(1.7, 1.1) - vec2(0.0, uT * 0.22));
          float crest = vH * 1.7 + (a - 0.5) * 0.6 + (b - 0.5) * 0.35;
          vec3 c = mix(uDeep, uTop, smoothstep(-0.55, 0.62, crest)); c = mix(c, uTop * 1.18, step(0.30, crest) * 0.45);
          float lace = smoothstep(0.045, 0.0, abs(n(vP * 1.15 + vec2(uT * 0.1, uT * 0.05)) - 0.52)) * smoothstep(0.12, 0.5, crest); c = mix(c, vec3(0.93, 0.95, 0.9) * (0.45 + 0.55 * uFoam), lace * 0.8 * smoothstep(75.0, 12.0, vD));
          vec3 d = normalize(vW - vec3(0.0, 6.0, 12.0)); float s = max(dot(normalize(vec3(d.x, -d.y, d.z)), normalize(vec3(-0.62, 0.22, -0.55))), 0.0); // the low sun: a road of small broken lights on the water, wide and soft far away
          float br = n(vec2(vP.x * 1.1 + uT * 0.25, vP.y * 4.2 - uT * 0.5)) * 0.65 + n(vP * vec2(2.6, 9.0)) * 0.35; c += uGlow * (pow(s, 40.0) * 0.9 * smoothstep(0.5, 0.72, br + smoothstep(30.0, 90.0, vD) * 0.2) + pow(s, 7.0) * 0.12);
          c = mix(c, uFar, smoothstep(30.0, 125.0, vD)); gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }));
    m.frustumCulled = false; m.renderOrder = OUTSIDE; return m;
  }
  /** The foam behind the boat: it stays where the water was cut, so it bends when the boat turns. */
  private makeWake() {
    const n = 40, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const U: number[] = [], I: number[] = []; for (let i = 0; i < n; i++) { U.push(0, i / (n - 1), 1, i / (n - 1)); if (i < n - 1) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.userData.own = true;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: this.time, uL: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vU; uniform float uT, uL; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float e = abs(vU.x - 0.5) * 2.0, edge = smoothstep(0.55, 0.9, e) * (1.0 - smoothstep(0.93, 1.0, e)), f = n(vec2(vU.x * 9.0, vU.y * 60.0)) * 0.6 + n(vec2(vU.x * 23.0, vU.y * 150.0)) * 0.4, side = 1.0 - smoothstep(0.7, 1.0, e); float a = (edge * 0.9 + 0.6 * (1.0 - vU.y) * side) * smoothstep(0.4 + vU.y * 0.28, 0.6 + vU.y * 0.28, f) * pow(1.0 - vU.y, 1.3); gl_FragColor = vec4(vec3(0.95, 0.97, 0.93) * uL, a * 0.72); }' }));
    m.frustumCulled = false; m.renderOrder = OUTSIDE; return m;
  }

  private set(k: number) {
    const mix = (a: string, b: string, c: string) => { const A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(c); return k < 0.6 ? A.lerp(B, k / 0.6) : B.lerp(C, (k - 0.6) / 0.4); };
    this.sky.top.value = mix('#5E9CC2', '#6D7FA6', '#2E3A5C'); this.sky.low.value = mix('#CFE3E4', '#F0C08E', '#B8765E'); this.sky.glow.value = mix('#6E5A34', '#C9772F', '#8A3F22'); this.sky.night.value = k * 0.7;
    const u = this.water.material.uniforms; u.uDeep.value = mix('#1F5868', '#2F4F63', '#1C2F45'); u.uTop.value = mix('#4F97A3', '#7E8D93', '#566080'); u.uFar.value = this.sky.low.value; u.uGlow.value = this.sky.glow.value; u.uFoam.value = 1 - k * 0.6; this.wake.material.uniforms.uL.value = 1 - k * 0.45;
    this.hemi.color.copy(mix('#E8F2F5', '#E9CFB4', '#8C8FB0')); this.hemi.groundColor.copy(mix('#5C8088', '#5F6670', '#3A3F55')); this.hemi.intensity = 1.9 - k * 0.45; this.sun.color.copy(mix('#FFF3DC', '#FFB877', '#FF8A55')); this.sun.intensity = 3 - k * 1.6; this.sun.position.set(-7 - k * 3, 10 - k * 6.5, -2 + k * 4);
    (this.scene.fog as THREE.Fog).color.copy(this.sky.low.value); this.far.air.value = mix('#A9C6CB', '#B99C98', '#5B4F68'); (this.lamp.material as THREE.SpriteMaterial).opacity = Math.max(0, k - 0.35) * 1.1;
  }
  /** Just above the port, for its sign. */
  get port() { return new THREE.Vector3(0, 1.6, 0).applyMatrix4(this.isle.matrixWorld); }
  shape(a: number) { this.wide = a < 0.8 ? 1.35 : 1; this.camera.fov = a < 0.8 ? 52 : 42; this.camera.updateProjectionMatrix(); }

  update(dt: number, t: number) {
    this.time.value = t; this.set(this.dusk); const v = this.at, a = v.head * RAD, squares = v.speed * dt;                       // seconds of play, not of the sea
    // what the boat cuts through, and what the current carries
    const sx = Math.sin(a) * squares, sz = -Math.cos(a) * squares; const off = this.water.material.uniforms.uOff.value as THREE.Vector2; off.x += sx; off.y += sz;
    const x = off.x, z = off.y, h = waveAt(x, z, t), hb = waveAt(x + Math.sin(a) * 2, z - Math.cos(a) * 2, t), hs = waveAt(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, t);
    this.headNow = easeTurn(this.headNow, -a + Math.PI, 5, dt); const turn = Math.atan2(Math.sin(-a + Math.PI - this.headNow), Math.cos(-a + Math.PI - this.headNow));
    this.jolt = Math.max(0, this.jolt - dt * 1.4); this.teeth.position.set(-v.x * SQUARE, 0, v.y * SQUARE); this.teeth.children.forEach((c, i) => { c.visible = Math.hypot(REEFS[i].x - v.x, REEFS[i].y - v.y) < 4.6; }); this.friend.update(dt, 0, 0, v.head + 16);
    this.rock.position.y = h * 0.8 - 0.14 - this.flood * 0.42; this.rock.rotation.y = this.headNow; this.boat.obj.rotation.x = -Math.atan2(hb - h, 2) * 0.8; this.boat.obj.rotation.z = Math.atan2(hs - h, 0.8) * 0.35 + 0.05 + turn * 0.5 + Math.sin(t * 31) * this.jolt * 0.16; this.boat.blow(t, 0.8); this.boat.tiller.rotation.y = ease(this.boat.tiller.rotation.y, -turn * 2.4, 6, dt);
    this.hero.update(dt, t); this.dog.update(dt, t); this.wear(dt);
    // foam and seaweed: they swim in the water, so they slide east together with the boat
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); this.bits.forEach((b, i) => { b.x -= sx; b.z -= sz; if (b.z > 22) { b.z -= 82; b.x = (Math.random() - 0.5) * 80; } if (Math.abs(b.x) > 46) b.x = -Math.sign(b.x) * 44; const y = waveAt(b.x + x, b.z + z, t) + 0.03; q.setFromEuler(new THREE.Euler(0, b.r, 0)); m.compose(new THREE.Vector3(b.x, y, b.z), q, new THREE.Vector3(b.s, 1, b.s * 0.45)); this.weed.setMatrixAt(i, m); }); this.weed.instanceMatrix.needsUpdate = true;
    this.moveWake(sx, sz, a, t, x, z);
    // the island: in its true direction, bigger when it is near
    const near = Math.max(0, 1 - v.far / 8), D = 118 - near * 42, dir = v.toPort * RAD, size = (0.7 + near * near * 2.4) * (this.wide > 1 ? 0.62 : 1); this.isle.position.set(Math.sin(dir) * D, 0, -Math.cos(dir) * D); this.isle.scale.setScalar(size); this.isle.rotation.y = -dir; this.far.haze.value = 0.8 - near * 0.5;
    // the two arrows on the water: where the bow points, and where the boat really goes
    const show = (o: THREE.Mesh, deg: number, y: number) => { const r = deg * RAD; o.visible = this.arrows > 0.02; const from = this.wide > 1 ? 0.8 : 3.2; o.scale.setScalar(this.wide > 1 ? 0.62 : 1); o.position.set(Math.sin(r) * from, y, -Math.cos(r) * from); o.rotation.y = -r + Math.PI; (o.material as THREE.MeshBasicMaterial).opacity = this.arrows * 0.92; };
    show(this.bow, v.head, 0.42); show(this.way, v.track, 0.38); ((this.way.material as THREE.MeshBasicMaterial).color as THREE.Color).set(this.good ? '#9CCB6B' : '#F2A44E');
    this.gulls.forEach((g, i) => { const p = t * (0.16 + i * 0.02) + i * 1.9, r = 9 + i * 3; g.position.set(Math.cos(p) * r, 6.5 + i * 1.1 + Math.sin(t * 0.7 + i), -8 + Math.sin(p) * r); g.rotation.y = -p; const f = Math.sin(t * 7 + i * 2) * (0.25 + 0.35 * Math.max(0, Math.sin(t * 0.5 + i))); g.children[0].rotation.z = f; g.children[1].rotation.z = -f; });
    for (const k of ['dist', 'up', 'side', 'look'] as const) this.cam[k] = ease(this.cam[k], this.shot[k], 1.5, dt);
    const look = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(dir), Math.cos(dir)))); this.yaw = easeTurn(this.yaw, look, 1.1, dt); const c = this.cam, r = c.dist * this.wide;
    this.camera.position.set(-Math.sin(this.yaw) * r + Math.cos(this.yaw) * c.side, c.up * this.wide + this.rock.position.y * 0.3, Math.cos(this.yaw) * r + Math.sin(this.yaw) * c.side); this.camera.lookAt(Math.sin(this.yaw) * 3, c.look, -Math.cos(this.yaw) * 3);
  }
  private wear(dt: number) {
    const c = this.cap, head = this.hero.adult?.bone.Head; if (this.lost < 0) { if (head && c.parent !== this.scene) this.scene.add(c); if (head) { head.getWorldPosition(c.position); c.position.y += 0.17; c.rotation.y = this.rock.rotation.y; } else c.visible = false; return; }
    this.lost += dt; const k = this.lost; c.position.x += dt * 2.6; c.position.z += dt * 1.1; c.position.y = Math.max(0.15, c.position.y + dt * (1.5 - k * 2.4)); c.rotation.x += dt * 5; c.rotation.z += dt * 3;
  }
  private moveWake(sx: number, sz: number, a: number, t: number, ox: number, oz: number) {
    for (const p of this.trail) { p.x -= sx; p.z -= sz; } const stern = { x: -Math.sin(a) * 1.9, z: Math.cos(a) * 1.9 }, l = this.trail[0]; if (!l || Math.hypot(l.x - stern.x, l.z - stern.z) > 0.55) this.trail.unshift({ ...stern }); if (this.trail.length > 40) this.trail.pop();
    const p = this.wake.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 40; i++) { const q = this.trail[Math.min(i, this.trail.length - 1)], b = this.trail[Math.min(i + 1, this.trail.length - 1)] ?? q, f = this.trail[Math.max(0, Math.min(i, this.trail.length) - 1)] ?? q, dx = b.x - f.x, dz = b.z - f.z, n = Math.hypot(dx, dz) || 1, w = 0.6 + i * 0.075; for (const [k, s] of [[0, 1], [1, -1]]) { const X = q.x + (dz / n) * w * s, Z = q.z - (dx / n) * w * s; p.setXYZ(i * 2 + k, X, waveAt(X + ox, Z + oz, t) + 0.06, Z); } } p.needsUpdate = true;
  }
  dispose() { freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
/** Every reef is one model: worn black rocks with foam around them. */
function teeth(): THREE.Group {
  const all = new THREE.Group(), dark = ['#3B4146', '#4A4F52', '#33393F'].map((c) => M(c)), foam = M('#E9F0EC'), own = <T extends THREE.BufferGeometry>(g: T) => { g.userData.own = true; return g; };
  for (const q of REEFS) {
    const g = grp(); STONES.filter((o) => Math.hypot(o.x - q.x, o.y - q.y) < q.r).forEach((o, i) => {
      const r = o.r * SQUARE, x = o.x * SQUARE, z = -o.y * SQUARE;
      for (let k = 0; k < 3; k++) { const a = i * 2 + k * 2.1, w = r * (k ? 0.6 : 0.95), geo = own(new THREE.IcosahedronGeometry(1, 1)); geo.computeVertexNormals(); const s = add(geo, dark[(i + k) % 3], x + (k ? Math.sin(a) * r * 0.5 : 0), k ? -0.2 : 0, z + (k ? Math.cos(a) * r * 0.5 : 0), g); s.scale.set(w, w * (k ? 0.8 : 1.15), w); s.rotation.set(a, a * 1.7, 0.4); }
      add(own(new THREE.RingGeometry(r * 0.9, r * 1.4, 18).rotateX(-Math.PI / 2)), foam, x, 0.24, z, g);
    }); all.add(bake(g));
  }
  return all;
}
function arrow(colour: string, len: number, w: number): THREE.Mesh {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, len - w * 1.5); s.lineTo(-w * 1.1, len - w * 1.5); s.lineTo(0, len); s.lineTo(w * 1.1, len - w * 1.5); s.lineTo(w / 2, len - w * 1.5); s.lineTo(w / 2, 0);
  const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); g.userData.own = true; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, transparent: true, side: THREE.DoubleSide, depthTest: false, toneMapped: false })); m.renderOrder = 7; m.visible = false; return m;
}
function gull(): THREE.Group { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#E9E6DC', side: THREE.DoubleSide }); for (const s of [1, -1]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, s * 0.7, 0.08, -0.12, s * 0.35, 0.1, 0.1], 3)); q.setIndex([0, 1, 3, 1, 2, 3]); q.computeVertexNormals(); q.userData.own = true; const w = new THREE.Group(); w.add(new THREE.Mesh(q, m)); g.add(w); } return g; }
