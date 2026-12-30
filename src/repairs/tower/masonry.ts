/** The inside of the lighthouse, made in Blender (scripts/art/lighthouse.py). */
import * as THREE from 'three';
import { zone } from '../../stage/zone';
import { FLOORS, R, spot } from './plan';

const RAD = Math.PI / 180;
/** A place at the wall: x runs along it, z goes out. */
export const wallAt = (deg: number, r = R, y = 0) => new THREE.Matrix4().makeRotationY(deg * RAD).setPosition(...((p) => [p[0], y, p[1]] as const)(spot(deg, r)));
/** Where the light falls in: from a window to the floor. */
export const LIGHT: [number, number, number][][] = [[[-6.4, 2.6, -4.8], [-5.6, 0.1, -1]], [[-3.8, 2.6, -4.8], [-3.2, 0.1, -1.2]], [[6.4, 2.6, -4.8], [7.2, 0.1, -1]], [[3.8, 2.6, -4.8], [4.5, 0.1, -1.2]], [[0, 6.7, -2.4], [-0.3, FLOORS[1] + 0.1, 0.6]], [[-2.4, 8.3, 0], [1, FLOORS[1] + 0.1, 0.3]]];

/** `front` is the near half of the landing: it can be opened, so that the player sees the stairs under it. */
export const buildTower = () => ({ house: zone('lighthouse', (p) => p === 'body' || p === 'in'), front: zone('lighthouse', (p) => p === 'landing') });
