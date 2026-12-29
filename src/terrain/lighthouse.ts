/**
 * The lighthouse of our island: a long low house on a terrace, the square tower in its middle, corners of brick,
 * balustrades and a green lantern (scripts/art/lighthouse.py). What can be walked on is here. Built around zero, with the front to the south; the island turns it to the bay.
 */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import { zone } from '../stage/zone';
import { windWheel } from '../stage/windwheel';
import { AT, WINDWARD, spot } from '../repairs/tower/plan';
import type { Deck, Wall } from './ground';

export const HOUSE = { w: 21, d: 7, h: 3.2, base: 1.1 }, TOWER = { w: 5, top: 13.9, gallery: 7.9 };
/** From the middle of the long house to the middle of the tower. */
export const CORE = HOUSE.d / 2 + 0.35 - TOWER.w / 2;
/** The glass room on top: big enough to stand in, with a door (half as wide as `gap`, in radians) to the south. */
export const ROOM = { r: 2.12, gap: Math.PI / 8, high: 2.34 };
type Flat = Omit<Deck, 'turn'>; type Solid = Omit<Wall, 'turn'> & { turn?: number };
export interface Lighthouse { group: THREE.Group; lamp: THREE.Group; /** The lamp burns, or it has been dark for years. */ shine(on: boolean): void; /** The wind wheel on its railing. */ mill: THREE.Object3D; /** Somebody has screwed a new, clear bulb in. */ renew(): void; /** Its door, hung on the left side (0 = shut; it opens outwards). */ leaf: THREE.Group; decks: Flat[]; walls: Solid[]; /** In front of its door, and the middle of the gallery. */ door: [number, number]; up: [number, number, number] }

export function buildLighthouse(): Lighthouse {
  const { w, d, h, base } = HOUSE, W = w / 2, D = d / 2, top = TOWER.top, G = TOWER.gallery / 2, z1 = D + 0.35, cz = CORE, tx = W + 1.8, tz0 = -D - 1.6, tz1 = D + 4.6;
  const decks: Flat[] = [{ x: 0, z: (tz0 + tz1) / 2, w: tx * 2, d: tz1 - tz0, y: base + 0.02, solid: true }, { x: 0, z: cz, w: G * 2, d: G * 2, y: top }], walls: Solid[] = [];
  for (let i = 0; i < 6; i++) decks.push({ x: 0, z: tz1 + 0.23 + i * 0.36, w: 3.8, d: 0.46, y: base - (i + 1) * 0.18, solid: true });
  for (const s of [-1, 1]) walls.push({ x: s * (tx + 1.9) / 2, z: tz1 - 0.2, w: tx - 1.9, d: 0.25, y: 0, y1: base + 0.9 }, { x: s * (tx - 0.2), z: (tz0 + tz1) / 2, w: 0.25, d: tz1 - tz0, y: 0, y1: base + 0.9 }, { x: s * 2.05, z: tz1 + 1.1, w: 0.34, d: 2.3, y: 0, y1: 0.9 });
  walls.push({ x: 0, z: tz0 + 0.2, w: tx * 2, d: 0.25, y: 0, y1: base + 0.9 }, { x: 0, z: 0, w, d, y: 0, y1: base + h }, { x: 0, z: cz, w: TOWER.w, d: TOWER.w, y: 0, y1: top - 1 });
  const r = G - 0.14; for (const [x, z, ww, dd] of [[0, cz - r, 2 * r, 0.25], [0, cz + r, 2 * r, 0.25], [-r, cz, 0.25, 2 * r], [r, cz, 0.25, 2 * r]]) walls.push({ x, z, w: ww, d: dd, y: top - 0.5, y1: top + 3 });
  // the glass room: eight sides, the one to the south is its door
  const { r: R, gap, high } = ROOM, mid = R * Math.cos(gap); for (let i = 1; i < 8; i++) { const a = i * gap * 2; walls.push({ x: Math.sin(a) * mid, z: cz + Math.cos(a) * mid, w: 2 * R * Math.sin(gap), d: 0.12, y: top - 0.5, y1: top + 3, turn: a }); }
  walls.push({ x: 0, z: cz, w: 0.7, d: 0.7, y: top - 0.5, y1: top + 3 });
  const group = zone('lighthouse', (p) => p === 'body' || p === 'out' || p === 'shut'); for (const o of group.children) o.position.set(0, base, cz);
  const mill = windWheel(), [mx, mz] = spot(...AT.wheel); mill.obj.position.set(mx, top, cz + mz); mill.obj.rotation.y = WINDWARD; group.add(mill.obj);
  const m = new Mason(); m.box('wood', 0, 0, 0, 1.24, 2.13, 0.06, { tint: '#7FA89E', grain: 'dark' }); for (const y of [0.35, 1.65]) m.box('wood', 0.06, y, 0.06, 1.18, y + 0.16, 0.085, { tint: '#6B9288', grain: 'dark' }); m.box('wood', 1.04, 1, 0.06, 1.12, 1.1, 0.14, { tint: '#3b3026' });
  const leaf = m.build(); leaf.position.set(-0.62, base + 0.01, z1 + 0.014); group.add(leaf); const glass = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, high - 0.5, 7, 1, true, gap, Math.PI * 2 - gap * 2), new THREE.MeshStandardMaterial({ color: '#dfe9e4', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, top + 0.5 + (high - 0.5) / 2, cz); group.add(glass);
  const lamp = new THREE.Group(); lamp.position.set(0, top + 1.55, cz); const bulb = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#ffd98a', emissiveIntensity: 0.9, roughness: 0.2 }), glassy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16).scale(1, 1.25, 1), bulb); lamp.add(glassy); group.add(lamp);
  const renew = () => { const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), bulb), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 0.36, 12), new THREE.MeshStandardMaterial({ color: '#B99A5B', roughness: 0.45, metalness: 0.4 })); foot.position.y = -0.32; glassy.material = new THREE.MeshStandardMaterial({ color: '#F4FAF6', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }); lamp.add(core, foot); };
  return { group, lamp, mill: mill.wheel, shine: (on) => { bulb.emissiveIntensity = on ? 0.9 : 0; }, renew, leaf, decks, walls, door: [0, z1 + 0.9], up: [0, cz, top] };
}
