/** Behind the curved rock: a room of stone without a roof, as big as a kitchen. An old fig tree, a pool, and one wall that is too straight. */
import * as THREE from 'three';
import { SPH, add, look as quality, M } from '../island/kit';
import type { Look } from '../island/people';
import { Mason } from '../stage/mason';
import { beam, blobShadow, lightPatch } from '../stage/light';
import { chance, plantsOf } from '../stage/outdoors';
import { Place } from '../stage/place';
import { freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';

const W = 2.7, D = 2.3, HIGH = 3.3;
export const POOL = { x: -0.95, z: -1.45, w: 1.9, d: 1.1 }, TREE = { x: 1.55, z: -0.55 }, WALL = { x: 0.75, y: 1.15, z: -D }, GAP = { x: -2.0, z: 1.75 };
export const greenSolids = (): Rect[] => [POOL, { ...TREE, w: 0.4, d: 0.4 }];

/** Old lava, bent and rough; seen from inside. */
function lava(w: number, h: number, seed: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(w, h, 14, 9), p = g.attributes.position, C: number[] = [], c = new THREE.Color(); g.userData.own = true;
  for (let i = 0; i < p.count; i++) { const r = chance(seed + i * 1.7), y = p.getY(i) / h + 0.5; p.setZ(i, (r - 0.3) * 0.34 - y * y * 0.3); c.set('#77736A').lerp(new THREE.Color('#5E7A3E'), Math.max(0, chance(seed + i * 3.1) - 0.55) * 1.4 * y).multiplyScalar(0.62 + 0.45 * y); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const flat = g.toNonIndexed(); flat.computeVertexNormals(); flat.userData.own = true; g.dispose(); const m = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
/** Black earth, and moss where the water is near. */
function floor(): THREE.Mesh {
  const g = new THREE.PlaneGeometry(W * 2 + 0.8, D * 2 + 0.8, 40, 34).rotateX(-Math.PI / 2), p = g.attributes.position, C: number[] = [], earth = new THREE.Color('#5B5140'), moss = new THREE.Color('#5F7F3A'), c = new THREE.Color(); g.userData.own = true;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), wet = 1.5 - Math.hypot((x - POOL.x) / 1.5, z - POOL.z) * 0.62, soft = Math.sin(x * 2.3 + Math.sin(z * 3.1)) * 0.3 + Math.sin(z * 2.7 - x) * 0.2; c.copy(earth).lerp(moss, Math.min(1, Math.max(0, wet + soft))).multiplyScalar(0.85 + chance(i * 1.3) * 0.25); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(0, 0, 0.1); m.receiveShadow = true; return m;
}
export class Green extends Place {
  readonly wet: THREE.MeshBasicMaterial; private pool: THREE.Mesh; private dust: THREE.Mesh;
  constructor(look: Look) {
    super(look, { half: { w: W, d: D }, yaw: 0.22, pitch: 0.5, dist: 7.2, y: 1.0, x: [-1.0, 1.0], z: [-0.7, 0.7] });
    const s = this.scene; s.background = new THREE.Color('#0D1510'); s.fog = new THREE.Fog('#0D1510', 9, 19); s.add(new THREE.HemisphereLight('#CFE8C4', '#4C5A3C', 2.1));
    const m = new Mason(); s.add(floor());
    // the back wall: big stones, each one cut for its place
    for (let row = 0, y = 0; row < 5; row++) { const h = [0.72, 0.62, 0.7, 0.58, 0.68][row]; for (let x = -W - (row % 2) * 0.5, k = 0; x < W; k++) { const w = 0.95 + chance(row * 9 + k) * 0.45, x1 = Math.min(W, x + w); m.box('stone', Math.max(-W, x), y, -D - 0.3, x1 - 0.008, y + h - 0.008, -D + chance(row * 7 + k * 3) * 0.012, { tint: ['#9AA08E', '#8E9684', '#A2A694'][(row + k) % 3] }); x += w; } y += h; }
    const side = (x: number, turn: number, seed: number) => { const l = lava(D * 2 + 0.8, HIGH, seed); l.position.set(x, HIGH / 2, 0); l.rotation.y = turn; s.add(l); }; side(-W - 0.12, Math.PI / 2, 3); side(W + 0.12, -Math.PI / 2, 71);
    // the edge towards us: low broken rocks, with the gap on the left
    s.add(m.build(), plantsOf([...Array.from({ length: 8 }, (_, i) => ({ m: (['rock1', 'rock2', 'rock3'] as const)[i % 3], x: -1.0 + i * 0.52, y: -0.08, z: D + 0.35, ry: i * 2, s: 0.42 + chance(i) * 0.2 })), ...Array.from({ length: 16 }, (_, i) => ({ m: (['pebble1', 'rock3', 'pebble2'] as const)[i % 3], x: POOL.x + Math.cos(i * 0.393) * (POOL.w / 2 + 0.05), y: -0.02, z: Math.max(-D + 0.1, POOL.z + Math.sin(i * 0.393) * (POOL.d / 2 + 0.06)), ry: i, s: i % 3 === 1 ? 0.14 : 0.5 }))]));
    // the pool, and the water that comes through the wall
    const disc = new THREE.CircleGeometry(1, 28); disc.userData.own = true; this.pool = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: '#3F9C94', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88, emissive: '#1B5A52', emissiveIntensity: 0.5 })); this.pool.rotation.x = -Math.PI / 2; this.pool.scale.set(POOL.w / 2, POOL.d / 2, 1); this.pool.position.set(POOL.x, 0.03, POOL.z); s.add(this.pool);
    this.wet = new THREE.MeshBasicMaterial({ color: '#CDEFE6', transparent: true, opacity: 0.4, depthWrite: false }); for (const [x, y, w] of [[-1.3, 1.34, 0.05], [-0.85, 0.72, 0.09], [-0.4, 1.34, 0.04]]) { const q = new THREE.PlaneGeometry(w, y); q.userData.own = true; const t = new THREE.Mesh(q, this.wet); t.position.set(x, y / 2, -D + 0.03); s.add(t); }
    // the fig tree
    s.add(plantsOf([{ m: 'tree2', x: TREE.x, y: 0, z: TREE.z, ry: 1.1, s: 0.52 }, { m: 'fern', x: -2.25, y: 0, z: -1.9, ry: 0, s: 0.7 }, { m: 'fern', x: 0.35, y: 0, z: -1.95, ry: 2, s: 0.55 }, { m: 'fern', x: 2.3, y: 0, z: 1.3, ry: 4, s: 0.7 }, { m: 'clover', x: 1.0, y: 0, z: 0.4, ry: 1, s: 0.6 }, { m: 'clover', x: -0.2, y: 0, z: -0.6, ry: 3, s: 0.6 }, { m: 'plant', x: -2.3, y: 0, z: 0.2, ry: 2, s: 0.6 }]));
    for (let i = 0; i < 7; i++) { const a = i * 2.4; add(SPH(0.045, 8, 6), M('#5B3A66'), TREE.x + Math.cos(a) * 0.62, 1.42 + chance(i) * 0.3, TREE.z + 0.35 + Math.sin(a) * 0.4, s); }
    const shade = blobShadow(1.6, 1.3); shade.position.set(TREE.x, 0.012, TREE.z); s.add(shade);
    // the sun through the hole where a roof was
    const top = new THREE.Vector3(1.1, 5.4, -1.0), to = new THREE.Vector3(-0.1, 0, 0.3), l = new THREE.SpotLight('#FFF0C4', 62, 12, 0.5, 0.8, 1.3); l.position.copy(top); l.target.position.copy(to); l.castShadow = !quality.light; l.shadow.mapSize.set(512, 512); l.shadow.normalBias = 0.03; s.add(l, l.target);
    this.dust = beam(top, to, 0.5, 1.5, '#F4F0C0', 0.13); const p = lightPatch('#FFF0C4', 3.4, 3, 0.3); p.position.set(to.x, 0.02, to.z); s.add(this.dust, p);
    this.hero.put(GAP.x, GAP.z, 2.4); this.dog.put(-0.6, -0.5, 0.4); this.cut();
  }
  sitDown(x: number, z: number) { this.hero.put(x, z, -0.9, -0.27); this.hero.hold('sit'); }
  protected solidRects() { return greenSolids(); }
  protected live(_: number, t: number) { this.wet.opacity = 0.36 + 0.1 * Math.sin(t * 5); this.pool.position.y = 0.03 + Math.sin(t * 1.4) * 0.004; (this.dust.material as THREE.ShaderMaterial).uniforms.uK.value = 0.13 + 0.02 * Math.sin(t * 0.8); }
  dispose() { freeScene(this.scene); this.scene.traverse((o) => { if (o instanceof THREE.SpotLight) o.shadow.map?.dispose(); }); }
}
