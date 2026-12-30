/**
 * The open sea on the stage. The boat stays in the middle and the water runs past. The camera looks north to the island.
 * What happens (the wind, the hour, the great waves) is decided by the crossing.
 */
import * as THREE from 'three';
import { wind } from '../island/gear';
import { skyDome } from '../island/sky';
import { look as quality } from '../island/kit';
import type { Look } from '../island/people';
import { capModel } from '../island/gear';
import { Actor } from '../stage/actor';
import { glow } from '../stage/light';
import { ease, easeTurn, freeScene, type Set3D } from '../stage/stage';
import { FarIsle } from './farisle';
import { OUTSIDE, Sailboat } from './sailboat';
import { Dolphin } from '../thirdday/water';
import { openWater, swellAt, waveAt, type Swell } from './water';
import { Puffs, rainAround } from '../house/weather';

const RAD = Math.PI / 180;
/** The west: a dark line on the sea that grows into a wall of cloud, and under it the last red of the sun. */
function westWall() {
  const g = new THREE.CylinderGeometry(150, 150, 90, 40, 1, true, -Math.PI / 2 - 1.15, 2.3); g.translate(0, 44, 0); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { uTall: { value: 0 }, uStrip: { value: 0 }, uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vU; uniform float uTall, uStrip, uK; float h(float p){ return fract(sin(p * 127.1) * 43758.5); } float n(float p){ float i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
      void main(){ float y = vU.y - 0.012, side = smoothstep(0.0, 0.3, vU.x) * smoothstep(1.0, 0.7, vU.x), top = uTall * (0.72 + 0.4 * n(vU.x * 9.0) + 0.16 * n(vU.x * 31.0) + 0.07 * n(vU.x * 90.0) + 0.05 * n(vU.x * 210.0 + y * 40.0)) * side, foot = 0.03 * uStrip;
        float cloud = smoothstep(top + 0.02, top - 0.02 * min(1.0, uTall * 6.0) - 0.004, y) * smoothstep(foot - 0.008, foot + 0.008, y); vec3 c = mix(vec3(0.16, 0.21, 0.27), vec3(0.30, 0.36, 0.42), clamp(y / max(top, 0.01), 0.0, 1.0));
        float red = uStrip * (1.0 - smoothstep(foot - 0.004, foot + 0.012, y)) * side; gl_FragColor = vec4(mix(c, vec3(0.86, 0.26, 0.12), red), max(cloud * 0.94, red) * uK);
        #include <colorspace_fragment>
      }` })); m.renderOrder = OUTSIDE; m.frustumCulled = false; return m;
}

export class Sea implements Set3D {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
  readonly boat = new Sailboat(); readonly hero: Actor; readonly dog = Actor.dog(); private rock = new THREE.Group();
  /** What the scene decides: where the bow points (degrees, 0 = north), how fast she runs, how the tiller is held, the wind in the sail (0..1), how far she leans, how high the waves go. */
  head = 0; speed = 4; helm = 0; wind = 0.8; heel = 0.05; rise = 0.5;
  /** 0 = midday, 1 = the sun is down; the storm; the rain; how near the island is; the cloud in the west and the red under it (each 0..1). */
  dusk = 0; storm = 0; wet = 0; near = 0; front = 0; strip = 0; readonly swell: Swell = { dir: 0, far: 99, high: 0 }; after: (t: number) => void = () => {};
  private west = westWall(); private rain = rainAround({ w: 0, d: 0 }, quality.light ? 450 : 800); private spray = new Puffs(60, '#E8F0EE', 1.5); private lean = 0;
  private sky = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, night: { value: 0 } }; private time = { value: 0 };
  private water: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private hemi = new THREE.HemisphereLight(); private sun = new THREE.DirectionalLight('#fff', 2.5); private lamp = glow('#FFC27A', 1.1, 0); private far = new FarIsle(); private isle = this.far.obj;
  private weed: THREE.InstancedMesh; private bits: { x: number; z: number; s: number; r: number }[] = []; private gulls: THREE.Group[] = []; private wake: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private trail: { x: number; z: number }[] = [];
  private headNow = 0; private wide = 1;
  /** The camera: distance, height and side; scenes may change it. */ shot = { dist: 9.5, up: 3.4, side: 1.2, look: 1.5, /** To the right (radians). */ turn: 0 }; private cam = { ...this.shot };
  /** The camera is there at once. */ cut() { this.cam = { ...this.shot }; }

  /** The dolphin that comes along for a while. */ readonly friend = new Dolphin(); /** Water in the boat (0..1), and a knock that shakes her. */ flood = 0; jolt = 0;

  /** On the head of the hero, until a great wave takes it (seconds since then). */ private cap = capModel(); private lost = -1;
  /** The light of a storm behind the clouds (1 = now). */ flash = 0;
  takeCap() { this.lost = 0; }

  constructor(look: Look) {
    const s = this.scene; s.add(this.friend.obj, this.friend.foam, this.west, this.rain, this.spray.points); s.fog = new THREE.Fog('#CFE3E4', 35, 125); this.hero = Actor.person({ ...look, hat: look.hat === 'hijab' ? 'hijab' : 'none' }); wind.gust.value = 0.75;
    s.add(skyDome(this.time, this.sky), this.hemi, this.sun, this.isle); this.sun.castShadow = !quality.light; this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -4, right: 4, top: 6, bottom: -4, near: 1, far: 30 }); this.sun.shadow.normalBias = 0.03;
    this.water = openWater(this.time, this.sky); s.add(this.water); this.wake = this.makeWake(); s.add(this.wake);
    this.rock.add(this.boat.obj); this.boat.obj.add(this.hero.obj, this.dog.obj, this.lamp); this.hero.put(-0.28, -1.5, 0, 0.12); this.hero.hold('steer'); this.hero.pack(true); this.dog.put(0.05, 1.75, 0, 0.13); this.lamp.position.set(0.4, 1.56, -2.3); s.add(this.rock);
    for (const a of [this.hero, this.dog]) for (const c of a.obj.children) if ((c as THREE.Mesh).isMesh && (c as THREE.Mesh).renderOrder === 1) c.visible = false;      // no round shadows on the planks
    const g = new THREE.CircleGeometry(0.5, 7); g.rotateX(-Math.PI / 2); g.userData.own = true; this.weed = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#6B7A3A', roughness: 1 }), 46); this.weed.frustumCulled = false; this.weed.renderOrder = OUTSIDE; s.add(this.weed);
    for (let i = 0; i < 46; i++) this.bits.push({ x: (Math.random() - 0.5) * 80, z: (Math.random() - 0.7) * 80, s: 0.3 + Math.random() * 0.75, r: Math.random() * 6 });
    for (let i = 0; i < 4; i++) { const b = gull(); this.gulls.push(b); s.add(b); }
    this.set(0, 0);
  }

  /** The foam behind the boat: it stays where the water was cut, so it bends when the boat turns. */
  private makeWake() {
    const n = 40, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const U: number[] = [], I: number[] = []; for (let i = 0; i < n; i++) { U.push(0, i / (n - 1), 1, i / (n - 1)); if (i < n - 1) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.userData.own = true;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: this.time, uL: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 vU; uniform float uT, uL; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float e = abs(vU.x - 0.5) * 2.0, edge = smoothstep(0.55, 0.9, e) * (1.0 - smoothstep(0.93, 1.0, e)), f = n(vec2(vU.x * 9.0, vU.y * 60.0)) * 0.6 + n(vec2(vU.x * 23.0, vU.y * 150.0)) * 0.4, side = 1.0 - smoothstep(0.7, 1.0, e); float a = (edge * 0.9 + 0.6 * (1.0 - vU.y) * side) * smoothstep(0.4 + vU.y * 0.28, 0.6 + vU.y * 0.28, f) * pow(1.0 - vU.y, 1.3); gl_FragColor = vec4(vec3(0.95, 0.97, 0.93) * uL, a * 0.72); }' }));
    m.frustumCulled = false; m.renderOrder = OUTSIDE; return m;
  }

  private set(k: number, s: number) {
    const mix = (a: string, b: string, c: string, grey: string) => { const A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(c); return (k < 0.6 ? A.lerp(B, k / 0.6) : B.lerp(C, (k - 0.6) / 0.4)).lerp(new THREE.Color(grey), s); };
    this.sky.top.value = mix('#5E9CC2', '#6D7FA6', '#2E3A5C', '#27313B'); this.sky.low.value = mix('#CFE3E4', '#E9C79C', '#B8765E', '#56656E'); this.sky.glow.value = mix('#6E5A34', '#B9742F', '#8A3F22', '#12100E'); this.sky.night.value = Math.max(k * 0.6, s * 0.95);
    if (this.flash) for (const c of [this.sky.top.value, this.sky.low.value]) c.lerp(new THREE.Color('#C6D3E4'), this.flash * 0.45);
    const u = this.water.material.uniforms; u.uDeep.value = mix('#1F5868', '#2F4F63', '#1C2F45', '#17262E'); u.uTop.value = mix('#4F97A3', '#7E8D93', '#566080', '#4C5F68'); u.uFar.value = this.sky.low.value; u.uGlow.value = this.sky.glow.value; u.uFoam.value = 1 - k * 0.5 * (1 - s); this.wake.material.uniforms.uL.value = 1 - Math.max(k * 0.45, s * 0.35);
    this.hemi.color.copy(mix('#E8F2F5', '#E9CFB4', '#8C8FB0', '#A9BAC6')); this.hemi.groundColor.copy(mix('#5C8088', '#5F6670', '#3A3F55', '#4A5458')); this.hemi.intensity = 1.9 - k * 0.45 + this.flash * 1.4; this.sun.color.copy(mix('#FFF3DC', '#FFB877', '#FF8A55', '#9FB8CC')); this.sun.intensity = 3 - k * 1.2 - s * 1.2;
    // the sun goes west while the player steers: from high on the right, over the boat, down to the left
    this.sun.position.set(4 - k * 15, 10 - k * 6.5, 1 - k * 2); (u.uSun.value as THREE.Vector3).set(-0.75, 0.3 - k * 0.2, -0.45);
    (this.scene.fog as THREE.Fog).color.copy(this.sky.low.value); this.far.air.value.copy(this.sky.low.value).lerp(new THREE.Color('#5F7F92').lerp(new THREE.Color('#1E2830'), s), 0.35); (this.lamp.material as THREE.SpriteMaterial).opacity = Math.max(k - 0.35, s * 0.6, 0) * 1.1;
    const w = this.west.material.uniforms; w.uTall.value = this.front; w.uStrip.value = this.strip; w.uK.value = 1 - s * 0.85; this.west.visible = this.front > 0.001;
  }
  /** Where the bow points far ahead: for the sign that says where to go. */
  get north() { return new THREE.Vector3(this.isle.position.x, 7, this.isle.position.z); }
  /** The top of the great wave, for its sign. */
  get crest() { const s = this.swell, d = Math.max(9, s.far); return new THREE.Vector3(Math.sin(s.dir) * d, s.high + 1.2, -Math.cos(s.dir) * d); }
  shape(a: number) { this.wide = a < 0.8 ? 1.35 : 1; this.camera.fov = a < 0.8 ? 52 : 42; this.camera.updateProjectionMatrix(); }

  update(dt: number, t: number) {
    this.time.value = t; this.flash = Math.max(0, this.flash - dt * (this.flash > 0.6 ? 7 : 1.7)); this.set(this.dusk, this.storm); const a = this.head * RAD, run = this.speed * dt, lift = this.rise;
    // what the boat cuts through
    const sx = Math.sin(a) * run, sz = -Math.cos(a) * run, u = this.water.material.uniforms, off = u.uOff.value as THREE.Vector2; off.x += sx; off.y += sz; u.uRise.value = lift; (u.uSwell.value as THREE.Vector4).set(Math.sin(this.swell.dir), -Math.cos(this.swell.dir), this.swell.far, this.swell.high);
    const x = off.x, z = off.y, high = (dx: number, dz: number) => waveAt(x + dx, z + dz, t) * lift + swellAt(this.swell, dx, dz), h = high(0, 0), hb = high(Math.sin(a) * 2, -Math.cos(a) * 2), hs = high(Math.cos(a) * 0.8, Math.sin(a) * 0.8);
    this.headNow = easeTurn(this.headNow, -a + Math.PI, 5, dt); const turn = Math.atan2(Math.sin(-a + Math.PI - this.headNow), Math.cos(-a + Math.PI - this.headNow));
    this.jolt = Math.max(0, this.jolt - dt * 1.1); this.friend.update(dt, 0, 0, this.head + 16); this.friend.foam.position.x -= sx; this.friend.foam.position.z -= sz;      // the boat sails on, the white water stays behind
    this.lean = ease(this.lean, this.heel, 1.6, dt);
    this.rock.position.y = h * 0.92 - 0.14 - this.flood * 0.42; this.rock.rotation.y = this.headNow; const tilt = Math.atan2(hs - h, 0.8) * 0.5 + this.lean + turn * 0.5 + Math.sin(t * 13) * this.jolt * 0.22; this.boat.obj.rotation.x = -Math.atan2(hb - h, 2) * 0.85; this.boat.obj.rotation.z = tilt; this.boat.blow(t, this.wind); this.boat.tiller.rotation.y = ease(this.boat.tiller.rotation.y, this.helm * 0.5 - turn * 1.2, 5, dt);
    this.hero.obj.rotation.z = ease(this.hero.obj.rotation.z, -tilt * 0.9, 3, dt); this.hero.update(dt, t); this.dog.update(dt, t); this.wear(dt); this.spray.update(dt);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); this.bits.forEach((b, i) => { b.x -= sx; b.z -= sz; if (b.z > 22) { b.z -= 82; b.x = (Math.random() - 0.5) * 80; } if (Math.abs(b.x) > 46) b.x = -Math.sign(b.x) * 44; const y = high(b.x, b.z) + 0.03; q.setFromEuler(new THREE.Euler(0, b.r, 0)); m.compose(new THREE.Vector3(b.x, y, b.z), q, new THREE.Vector3(b.s, 1, b.s * 0.45)); this.weed.setMatrixAt(i, m); }); this.weed.instanceMatrix.needsUpdate = true;
    this.moveWake(sx, sz, a, high);
    // the island: first a thin line in the haze, then two mountains
    const near = this.near; this.isle.visible = near > 0.02; this.isle.position.set(5, 0, -(118 - near * 42)); this.isle.scale.setScalar((0.75 + near * near * 1.9) * (this.wide > 1 ? 0.62 : 1)); this.far.haze.value = Math.max(0.45, 1 - near * 1.15);
    this.gulls.forEach((g, i) => { g.visible = near > 0.45 && this.storm < 0.3; const p = t * (0.16 + i * 0.02) + i * 1.9, r = 9 + i * 3; g.position.set(Math.cos(p) * r, 6.5 + i * 1.1 + Math.sin(t * 0.7 + i), -14 + Math.sin(p) * r); g.rotation.y = -p; const f = Math.sin(t * 7 + i * 2) * (0.25 + 0.35 * Math.max(0, Math.sin(t * 0.5 + i))); g.children[0].rotation.z = f; g.children[1].rotation.z = -f; });
    this.rain.material.uniforms.uT.value = t; this.rain.material.uniforms.uK.value = this.wet * 0.3; this.rain.visible = this.wet > 0.02;
    for (const k of ['dist', 'up', 'side', 'look', 'turn'] as const) this.cam[k] = ease(this.cam[k], this.shot[k], 1.3, dt);
    const c = this.cam, r = c.dist * this.wide, yaw = c.turn, shake = this.jolt * 0.12, sea = Math.max(this.rock.position.y * 0.35, swellAt(this.swell, -Math.sin(yaw) * r, Math.cos(yaw) * r));
    this.camera.position.set(-Math.sin(yaw) * r + Math.cos(yaw) * c.side + Math.sin(t * 37) * shake, c.up * this.wide + sea, Math.cos(yaw) * r + Math.sin(yaw) * c.side + Math.sin(t * 31) * shake); this.camera.lookAt(Math.sin(yaw) * 3, c.look + this.rock.position.y * 0.5, -Math.cos(yaw) * 3); this.rain.position.set(this.camera.position.x, this.camera.position.y - 5, this.camera.position.z);
    this.after(t);
  }
  /** White water flies over the side the wave comes from. */
  burst(n: number) { const d = this.swell.dir; for (let i = 0; i < n; i++) this.spray.puff(new THREE.Vector3(Math.sin(d) * 1.4, this.rock.position.y + 0.7, -Math.cos(d) * 1.4), 1.1, 3.4, 2.6); }
  /** The mast breaks (0..1): it falls away from the wave, and the sails go with it. */
  snap(k: number) { this.boat.hurt(0, 1, k); if (k > 0.45) this.boat.strike(); }
  private wear(dt: number) {
    const c = this.cap, head = this.hero.adult?.bone.Head; if (this.lost < 0) { if (head && c.parent !== this.scene) this.scene.add(c); if (head) { head.getWorldPosition(c.position); c.position.y += 0.17; c.rotation.y = this.rock.rotation.y; } else c.visible = false; return; }
    this.lost += dt; const k = this.lost; c.position.x += dt * 2.6; c.position.z += dt * 1.1; c.position.y = Math.max(0.15, c.position.y + dt * (1.5 - k * 2.4)); c.rotation.x += dt * 5; c.rotation.z += dt * 3;
  }
  private moveWake(sx: number, sz: number, a: number, high: (x: number, z: number) => number) {
    for (const p of this.trail) { p.x -= sx; p.z -= sz; } const stern = { x: -Math.sin(a) * 1.9, z: Math.cos(a) * 1.9 }, l = this.trail[0]; if (!l || Math.hypot(l.x - stern.x, l.z - stern.z) > 0.55) this.trail.unshift({ ...stern }); if (this.trail.length > 40) this.trail.pop();
    const p = this.wake.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 40; i++) { const q = this.trail[Math.min(i, this.trail.length - 1)], b = this.trail[Math.min(i + 1, this.trail.length - 1)] ?? q, f = this.trail[Math.max(0, Math.min(i, this.trail.length) - 1)] ?? q, dx = b.x - f.x, dz = b.z - f.z, n = Math.hypot(dx, dz) || 1, w = 0.6 + i * 0.075; for (const [k, s] of [[0, 1], [1, -1]]) { const X = q.x + (dz / n) * w * s, Z = q.z - (dx / n) * w * s; p.setXYZ(i * 2 + k, X, high(X, Z) + 0.06, Z); } } p.needsUpdate = true;
  }
  dispose() { freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
function gull(): THREE.Group { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#E9E6DC', side: THREE.DoubleSide }); for (const s of [1, -1]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, s * 0.7, 0.08, -0.12, s * 0.35, 0.1, 0.1], 3)); q.setIndex([0, 1, 3, 1, 2, 3]); q.computeVertexNormals(); q.userData.own = true; const w = new THREE.Group(); w.add(new THREE.Mesh(q, m)); g.add(w); } return g; }
