/** What can be seen from the windows: wet grass around the house, mist, and far away on its hill the old tower. */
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
  const at = new THREE.Vector3(-4.2, -0.4, -36), put = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(own(g), far); o.position.set(at.x + x, y, at.z + z); o.scale.set(sx, sy, sz); group.add(o); return o; };
  put(new THREE.SphereGeometry(1, 24, 12), 1, -2.4, -2, 17, 4.6, 6); put(new THREE.SphereGeometry(1, 20, 10), 15, -2.4, -5, 15, 3.4, 5); put(new THREE.SphereGeometry(1, 20, 10), -15, -2.4, -6, 13, 3.1, 5);
  const box = (x: number, y: number, w: number, h: number) => put(new THREE.BoxGeometry(w, h, 2), x, y, 0);          // the long low house with the square tower in its middle
  box(0, 2.9, 9.4, 1.9); box(0, 3.95, 9.9, 0.22); box(0, 5.4, 2.1, 6); box(0, 8.4, 3.1, 0.3); box(0, 8.75, 2.9, 0.08); for (const x of [-1.4, -0.7, 0.7, 1.4]) box(x, 8.6, 0.09, 0.5); put(new THREE.CylinderGeometry(0.72, 0.72, 1.1, 10), 0, 9.1, 0); put(new THREE.SphereGeometry(0.85, 14, 8), 0, 9.65, 0, 1, 0.75, 1); put(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5), 0, 10.5, 0);
  const mists: THREE.Sprite[] = [];
  for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softRound(), color: '#8FA2B5', transparent: true, opacity: 0.2, depthWrite: false, fog: false })); s.position.set(at.x + (i - 2.5) * 6, 2 + (i % 2) * 1.4, at.z + 3 + i); s.scale.set(15, 3.6, 1); mists.push(s); group.add(s); }
  return {
    group,
    show(k, morning) { far.color.set(morning ? '#7E93A0' : '#141d27').lerp(new THREE.Color('#0a0e13'), morning ? 0 : k); for (const s of mists) { s.material.color.set(morning ? '#E9E4D6' : '#6F8296'); s.material.opacity = morning ? 0.34 : 0.16 + k * 0.3; } },
    drift(t) { mists.forEach((s, i) => { s.position.x = at.x + (i - 2.5) * 6 + Math.sin(t * 0.13 + i) * 2.2; }); },
  };
}
