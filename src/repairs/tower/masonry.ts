/** The inside of the lighthouse, made in Blender (scripts/art/lighthouse.py), and what the story does with its walls. */
import * as THREE from 'three';
import { zone } from '../../stage/zone';
import { FLOORS, R, spot } from './plan';
import { CRACK } from './rules';

const RAD = Math.PI / 180;
/** A place at the wall: x runs along it, z goes out. */
export const wallAt = (deg: number, r = R, y = 0) => new THREE.Matrix4().makeRotationY(deg * RAD).setPosition(...((p) => [p[0], y, p[1]] as const)(spot(deg, r)));
/** Where the light falls in: from a window to the floor. */
export const LIGHT: [number, number, number][][] = [[[-6.4, 2.6, -4.8], [-5.6, 0.1, -1]], [[-3.8, 2.6, -4.8], [-3.2, 0.1, -1.2]], [[6.4, 2.6, -4.8], [7.2, 0.1, -1]], [[3.8, 2.6, -4.8], [4.5, 0.1, -1.2]], [[0, 6.7, -2.4], [-0.3, FLOORS[1] + 0.1, 0.6]], [[-2.4, 8.3, 0], [1, FLOORS[1] + 0.1, 0.3]]];

/** `front` is the near half of the landing: it can be opened, so that the player sees the stairs under it. */
export const buildTower = () => ({ house: zone('lighthouse', (p) => p === 'body' || p === 'in'), front: zone('lighthouse', (p) => p === 'landing') });
const CRACK_LONG = 1.2;
/** The crack in the wall of the landing: a jagged dark line, and behind it the sky. */
export function crack(): THREE.Mesh {
  const s = new THREE.Shape(), n = 9, y0 = 0, y1 = CRACK_LONG; const side = (i: number, k: number) => Math.sin(i * 2.3) * 0.085 + k * (0.012 + 0.032 * Math.sin((i / n) * Math.PI)); s.moveTo(side(0, 0), y0); for (let i = 1; i <= n; i++) s.lineTo(side(i, 1), y0 + ((y1 - y0) * i) / n); for (let i = n; i > 0; i--) s.lineTo(side(i, -1), y0 + ((y1 - y0) * i) / n);
  const g = new THREE.ShapeGeometry(s); g.userData.own = true; const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#D9E6EA', side: THREE.DoubleSide })); o.applyMatrix4(wallAt(CRACK, R - 0.06, FLOORS[1] + 0.85)); return o;
}
