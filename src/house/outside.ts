/** What can be seen from the house, in the directions of the map: wet grass around it, the mountain in the north, and in the south-west, on the right for who looks out of the door, the lighthouse on its hill. */
import * as THREE from 'three';
import { softRound } from '../stage/light';

export interface Outside { group: THREE.Group; /** 0 = black night, 1 = a flash of lightning, or the morning. */ show(k: number, morning: boolean): void; drift(t: number): void }
export function buildOutside(): Outside {
  const group = new THREE.Group(), far = new THREE.MeshBasicMaterial({ color: '#0f161d', fog: false }), own = <T extends THREE.BufferGeometry>(g: T) => { g.userData.own = true; return g; };
  const ground = new THREE.Mesh(own(new THREE.CircleGeometry(26, 40)), new THREE.MeshStandardMaterial({ color: '#39452F', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.09; ground.receiveShadow = true; group.add(ground);
  // tufts of grass around the walls, so that the house stands in a garden that went wild
  const tuft = own(new THREE.ConeGeometry(0.05, 0.5, 4)), tufts = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: '#53623A', roughness: 1 }), 320), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 320; i++) { const a = i * 2.399, e = 0.4 + ((i * 37) % 100) / 100 * 5, side = i % 4, u = ((i * 61) % 200) / 100 - 1, x = side < 2 ? u * 7 : (side === 2 ? 1 : -1) * (5 + e), z = side < 2 ? (side ? 1 : -1) * (4 + e) : u * 6; q.setFromEuler(new THREE.Euler(Math.sin(a) * 0.35, a, Math.cos(a) * 0.35)); m.compose(new THREE.Vector3(x, 0.1, z), q, new THREE.Vector3(1.4, 0.6 + ((i * 13) % 10) / 12, 1.4)); tufts.setMatrixAt(i, m); }
  group.add(tufts);
  // the hill and the lighthouse: only dark shapes
  const at = new THREE.Vector3(-20.5, -0.4, 29.6), hill = new THREE.Group(), put = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(own(g), far); o.position.set(x, y, z); o.scale.set(sx, sy, sz); hill.add(o); return o; };
  hill.position.copy(at); hill.lookAt(0, at.y, 0); group.add(hill);
  put(new THREE.SphereGeometry(1, 24, 12), 1, -2.4, -2, 17, 4.6, 6); put(new THREE.SphereGeometry(1, 20, 10), 15, -2.4, -5, 15, 3.4, 5); put(new THREE.SphereGeometry(1, 20, 10), -15, -2.4, -6, 13, 3.1, 5);
  // the long low house with the square tower in its middle, its foot in the ground of the hill
  const box = (x: number, y: number, w: number, h: number) => put(new THREE.BoxGeometry(w, h, 2), x, y - 0.6, 0);
  box(0, 2.6, 9.4, 2.5); box(0, 3.95, 9.9, 0.22); box(0, 5.4, 2.1, 6); box(0, 8.4, 3.1, 0.3); box(0, 8.75, 2.9, 0.08); for (const x of [-1.4, -0.7, 0.7, 1.4]) box(x, 8.6, 0.09, 0.5); put(new THREE.CylinderGeometry(0.72, 0.72, 1.1, 10), 0, 8.5, 0); put(new THREE.SphereGeometry(0.85, 14, 8), 0, 9.05, 0, 1, 0.75, 1); put(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5), 0, 9.9, 0);
  // the mountain in the north, which hides the other side of the island
  for (const [x, z, w, h] of [[2, -44, 17, 19], [-14, -42, 14, 11], [18, -43, 15, 12]] as const) { const o = new THREE.Mesh(own(new THREE.ConeGeometry(1, 1, 9, 1)), far); o.position.set(x, h / 2 - 2, z); o.scale.set(w, h, 9); group.add(o); }
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softRound(), color: '#8FA2B5', transparent: true, opacity: 0.2, depthWrite: false, fog: false })); s.position.set((i - 2.5) * 6, 2 + (i % 2) * 1.4, 3 + i); s.scale.set(15, 3.6, 1); mists.push(s); hill.add(s); }
  return {
    group,
    show(k, morning) { far.color.set(morning ? '#7E93A0' : '#141d27').lerp(new THREE.Color('#0a0e13'), morning ? 0 : k); for (const s of mists) { s.material.color.set(morning ? '#E9E4D6' : '#6F8296'); s.material.opacity = morning ? 0.34 : 0.16 + k * 0.3; } },
    drift(t) { mists.forEach((s, i) => { s.position.x = (i - 2.5) * 6 + Math.sin(t * 0.13 + i) * 2.2; }); },
  };
}
