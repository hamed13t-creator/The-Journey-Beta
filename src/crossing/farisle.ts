/**
 * Our island as it looks from the sea: the same heights, colours and trees as the island he will walk on, seen from the
 * south, with the lighthouse, the house and the pier. Everything is one mesh with painted corners (one draw call). The air
 * between us and the island is `haze`.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Ground } from '../terrain/ground';
import { HOUSE, TOWER } from '../terrain/lighthouse';
import { loadIsland, type IslandData } from '../terrain/load';
import { HOUSE_AT, LIGHTHOUSE_AT, PIER } from '../terrain/places';

/** Metres between two points of the land, and how small the island is drawn. */
const EVERY = 3, SMALL = 1 / 8.5;
const ROCK = new THREE.Color('#8A8176'), WOOD = '#6B523C', TREE = ['#44593A', '#53683F', '#3B5040'];

/** One colour on every corner, and nothing but place, light direction and colour, so that all parts can be one mesh. */
function paint(g: THREE.BufferGeometry, colour: string): THREE.BufferGeometry {
  const f = g.index ? g.toNonIndexed() : g, c = new THREE.Color(colour), n = f.attributes.position.count; f.deleteAttribute('uv'); f.computeVertexNormals();
  f.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3])), 3)); if (f !== g) g.dispose(); return f;
}
function land({ plan, pixels }: IslandData, ground: Ground): THREE.BufferGeometry {
  const w = Math.floor(plan.w / EVERY), d = Math.floor(plan.h / EVERY), g = new THREE.PlaneGeometry(1, 1, w, d), p = g.attributes.position, colour = new Float32Array(p.count * 3), mix = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = plan.x0 + (i % (w + 1)) * EVERY, z = plan.z0 + Math.floor(i / (w + 1)) * EVERY; p.setXYZ(i, x, ground.land(x, z), z);
    const px = Math.min(pixels.width - 1, Math.floor(((x - plan.x0) / plan.w) * pixels.width)), pz = Math.min(pixels.height - 1, Math.floor(((z - plan.z0) / plan.h) * pixels.height)), k = (pz * pixels.width + px) * 4;
    mix.setRGB(pixels.data[k] / 255, pixels.data[k + 1] / 255, pixels.data[k + 2] / 255, THREE.SRGBColorSpace); const [a, b] = ground.rise(x, z); mix.lerp(ROCK, Math.min(1, Math.max(0, Math.hypot(a, b) - 0.75) * 1.6) * 0.6); mix.toArray(colour, i * 3);
  }
  // nothing of what lies under the sea is ever seen
  g.setIndex(Array.from(g.index!.array).reduce<number[]>((l, _, i, all) => { if (i % 3 === 0 && [0, 1, 2].some((k) => p.getY(all[i + k]) > -0.6)) l.push(all[i], all[i + 1], all[i + 2]); return l; }, []));
  g.setAttribute('color', new THREE.BufferAttribute(colour, 3)); g.computeVertexNormals(); g.deleteAttribute('uv'); const f = g.toNonIndexed(); g.dispose(); return f;
}

function build(data: IslandData): THREE.BufferGeometry {
  const { plan } = data, ground = new Ground(plan.w, plan.h, plan.x0, plan.z0, data.heights), parts = [land(data, ground)], put = (g: THREE.BufferGeometry, x: number, y: number, z: number, colour: string) => { g.translate(x, y, z); parts.push(paint(g, colour)); };
  // the lighthouse: the terrace, the long house, and the square tower with its gallery, glass room and green dome
  const L = LIGHTHOUSE_AT, foot = plan.levels[2], roof = HOUSE.base + HOUSE.h, top = TOWER.top, box = (w: number, y0: number, y1: number, d: number, z: number, c: string, x = 0) => put(new THREE.BoxGeometry(w, y1 - y0, d), L.x + x, foot + (y0 + y1) / 2, L.z + z, c);
  box(HOUSE.w + 3.6, -4, HOUSE.base, HOUSE.d + 6.2, 1.5, '#CDBE9E'); box(HOUSE.w, HOUSE.base, roof, HOUSE.d, 0, '#E3CFA3'); box(HOUSE.w + 0.5, roof - 0.3, roof + 0.75, HOUSE.d + 0.5, 0, '#B9654A'); for (const x of [-9.1, -6.5, -3.9, 3.9, 6.5, 9.1]) box(1.1, 2.4, 4, 0.2, HOUSE.d / 2, '#4F7770', x);
  box(TOWER.w, HOUSE.base, top - 0.9, TOWER.w, 1.4, '#E8D6AE'); for (const x of [-TOWER.w / 2, TOWER.w / 2]) box(0.55, HOUSE.base, top - 1, 0.3, 3.95, '#B9654A', x); for (const y of [6.6, 10.2]) box(1.1, y, y + 1.8, 0.2, 3.95, '#4F7770'); box(TOWER.gallery - 1, top - 1.1, top - 0.3, TOWER.gallery - 1, 1.4, '#B9654A'); box(TOWER.gallery, top - 0.3, top + 0.9, TOWER.gallery, 1.4, '#EFE4C8');
  put(new THREE.CylinderGeometry(1.8, 1.8, 2.6, 10), L.x, foot + top + 1.3, L.z + 1.4, '#6F8D8E'); put(new THREE.SphereGeometry(2, 12, 6, 0, 6.2832, 0, Math.PI / 2), L.x, foot + top + 2.6, L.z + 1.4, '#76B49C');
  // the house above the pier, and the pier
  const H = HOUSE_AT, floor = plan.levels[0]; put(new THREE.BoxGeometry(10.3, 4, 8.3), H.x, floor + 1.5, H.z, '#CFC0A2'); put(new THREE.CylinderGeometry(5.6, 5.6, 11.2, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 0.62, 0.95), H.x, floor + 4.9, H.z, '#8E4D39'); put(new THREE.BoxGeometry(1.2, 3, 1.2), H.x - 3.6, floor + 7.4, H.z, '#8B8478');
  put(new THREE.BoxGeometry(PIER.wide, 0.3, PIER.end - PIER.z + 4), PIER.x, PIER.y, (PIER.z + PIER.end) / 2 - 2, WOOD); for (let z = PIER.z; z <= PIER.end; z += 3.6) for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.3, 3, 0.3), PIER.x + s * PIER.wide / 2, 0.2, z, WOOD);
  // every tree of the island, as a simple shape
  plan.trees.forEach(([kind, x, z, s], i) => { const pine = kind.startsWith('pine'), r = s * (pine ? 0.9 : 1.15); if (kind !== 'dead') put(pine ? new THREE.ConeGeometry(r, r * 3.4, 6) : new THREE.IcosahedronGeometry(r, 0).scale(1, 1.15, 1), x, ground.land(x, z) + r * (pine ? 1.7 : 1.3), z, TREE[i % TREE.length]); });
  const g = mergeGeometries(parts); for (const p of parts) p.dispose(); g.translate(-PIER.x, 0, -PIER.end); g.scale(SMALL, SMALL, SMALL); g.userData.own = true; return g;
}

export class FarIsle {
  /** The end of the pier is the middle of the group. */
  readonly obj = new THREE.Group(); readonly haze = { value: 0.7 }; readonly air = { value: new THREE.Color() };
  constructor() {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false });
    m.onBeforeCompile = (s) => { s.uniforms.uHaze = this.haze; s.uniforms.uAir = this.air; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHaze; uniform vec3 uAir;').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uAir, uHaze);'); };
    void loadIsland().then((d) => { this.obj.add(new THREE.Mesh(build(d), m)); }, () => { /* the landing asks for it again */ });
  }
}
