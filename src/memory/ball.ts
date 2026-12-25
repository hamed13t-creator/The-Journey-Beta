/** The star ball and the light it plays with: every small mirror throws its own spot into the room (the maths is in light.ts). */
import * as THREE from 'three';
import { softRound } from '../stage/light';
import { lands, mirrors, reflect, turned, unit, type Box, type V3 } from './light';

const SIZE = 0.17, ROWS = 20, OUT = new THREE.Vector3(0, 0, 1);
const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };

/** A spot of light with four thin rays, like a star in a drawing. */
export function starPicture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.95)'); r.addColorStop(0.36, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,.75)'; for (const [w, h] of [[30, 1.6], [1.6, 30]]) { g.beginPath(); g.ellipse(32, 32, w, h, 0, 0, Math.PI * 2); g.fill(); }
  return new THREE.CanvasTexture(c);
}

export class StarBall {
  readonly obj = new THREE.Group(); readonly stars: THREE.InstancedMesh;
  /** Around its string (radians), and turns per second. */
  angle = 0; speed = 0; /** Under the open sky only a floor catches its stars, where there is one. */ floor: ((x: number, z: number) => boolean) | null = null;
  private tiles: THREE.InstancedMesh; private look = mirrors(ROWS); private grey = this.look.map((_, i) => 0.42 + ((i * 7919) % 100) / 260); private picture = starPicture(); private tint = this.look.map((_, i) => new THREE.Color().setHSL(0.09 + ((i * 131) % 100) / 900, 0.55, 0.72));
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private c = new THREE.Color(); private v = new THREE.Vector3(); private s = new THREE.Vector3(); private n = new THREE.Vector3();

  /** Hangs from (x, y, z) on a string. */
  constructor(readonly nail: V3, private string = 0.36) {
    const core = new THREE.Mesh(own(new THREE.SphereGeometry(SIZE * 0.97, 20, 14)), new THREE.MeshStandardMaterial({ color: '#2B2E33', roughness: 0.6 })), thread = new THREE.Mesh(own(new THREE.CylinderGeometry(0.004, 0.004, string, 5)), new THREE.MeshStandardMaterial({ color: '#8A7B62' }));
    const tile = Math.PI * SIZE / ROWS * 0.88; this.tiles = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(tile, tile)), new THREE.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), this.look.length);
    thread.position.y = SIZE + string / 2; this.obj.add(core, thread, this.tiles); this.obj.position.set(...this.middle);
    this.stars = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: this.picture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), this.look.length);
    this.stars.frustumCulled = false; this.stars.renderOrder = 4; this.stars.count = 0;
  }
  get middle(): V3 { return [this.nail[0], this.nail[1] - this.string - SIZE, this.nail[2]]; }

  /** Turn for `dt` seconds. The lamp stands at `lamp`; `bright` is how much of its light meets the ball (0..1). */
  update(dt: number, lamp: V3, bright: number, room: Box, eye: THREE.Vector3) {
    this.angle += this.speed * Math.PI * 2 * dt; const at = this.middle, ray = unit([at[0] - lamp[0], at[1] - lamp[1], at[2] - lamp[2]]), see = this.v.copy(eye).sub(this.obj.position).normalize(), sx = see.x, sy = see.y, sz = see.z;
    let k = 0;
    this.look.forEach((n0, i) => {
      const n = turned(n0, this.angle), out = reflect(ray, n);
      this.n.set(...n); this.q.setFromUnitVectors(OUT, this.n); this.m.compose(this.v.set(n[0] * SIZE, n[1] * SIZE, n[2] * SIZE), this.q, this.s.set(1, 1, 1)); this.tiles.setMatrixAt(i, this.m);
      const flash = out && bright ? Math.max(0, out[0] * sx + out[1] * sy + out[2] * sz) ** 40 * bright : 0, dim = this.grey[i] * (0.16 + 0.12 * n[1] + (out ? 0.75 * bright : 0)); this.tiles.setColorAt(i, this.c.setRGB(dim * 0.98 + flash * 2, dim + flash * 1.8, dim * 1.05 + flash * 1.4));
      if (!out || bright <= 0.02) return;
      const h = lands(at, out, room); if (this.floor && (h.wall[1] < 0.5 || !this.floor(h.at[0], h.at[2]))) return; const size = 0.05 + h.far * 0.042; this.n.set(...h.wall); this.q.setFromUnitVectors(OUT, this.n);
      this.m.compose(this.v.set(h.at[0] + h.wall[0] * 0.02, h.at[1] + h.wall[1] * 0.02, h.at[2] + h.wall[2] * 0.02), this.q, this.s.set(size, size, 1)); this.stars.setMatrixAt(k, this.m); this.stars.setColorAt(k, this.c.copy(this.tint[i]).multiplyScalar(bright * Math.min(1.25, 2.1 / (0.7 + h.far * 0.42)))); k++;
    });
    this.stars.count = k; for (const o of [this.tiles, this.stars]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
  dispose() { this.picture.dispose(); this.tiles.dispose(); this.stars.dispose(); }
}

/** The light of a lamp in dusty air: a cone from the lamp, and the round spot where it lands. */
export class LampBeam {
  readonly group = new THREE.Group(); private cone: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private spot: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  constructor(colour: string, private half: number) {
    const g = own(new THREE.CylinderGeometry(0.02, 1, 1, 28, 1, true)); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2);
    this.cone = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(colour) }, uK: { value: 0 } },
      vertexShader: 'varying float vL; varying float vF; void main(){ vL = position.z; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uC; uniform float uK; varying float vL; varying float vF; void main(){ gl_FragColor = vec4(uC, uK * (0.12 + 0.88 * pow(1.0 - vL, 1.6)) * vF * vF); }' }));
    this.spot = new THREE.Mesh(own(new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: softRound(), color: colour, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.cone.frustumCulled = false; this.cone.renderOrder = 5; this.spot.renderOrder = 3; this.group.add(this.cone, this.spot);
  }
  /** Shine from `from` along `d`; `stop` is how far the light goes when something is in the way. */
  shine(from: V3, d: V3, room: Box, power: number, stop?: number) {
    const h = lands(from, d, room), far = stop ?? h.far, w = Math.tan(this.half) * far; this.group.visible = power > 0.01;
    this.cone.position.set(...from); this.cone.quaternion.setFromUnitVectors(OUT, new THREE.Vector3(...d)); this.cone.scale.set(w, w, far); this.cone.material.uniforms.uK.value = power * 0.5;
    const k = Math.tan(this.half) * h.far * 4.4; this.spot.position.set(h.at[0] + h.wall[0] * 0.03, h.at[1] + h.wall[1] * 0.03, h.at[2] + h.wall[2] * 0.03); this.spot.quaternion.setFromUnitVectors(OUT, new THREE.Vector3(...h.wall)); this.spot.scale.set(k, k, 1); this.spot.material.opacity = power * (stop ? 0.3 : 0.85);
  }
}
