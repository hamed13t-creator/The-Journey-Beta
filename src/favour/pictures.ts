/** The five pictures of the favour: who stands where, the light and the camera. The words are in index.ts. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, TOR, add, bake, grp } from '../island/kit';
import { MIRA, TAMO, type Look } from '../island/people';
import { lookOf } from '../island/mentor';
import { wind } from '../island/gear';
import { Actor } from '../stage/actor';
import { freeScene } from '../stage/stage';
import type { InkStyle } from './ink';

export interface Picture { scene: THREE.Scene; camera: THREE.PerspectiveCamera; style: InkStyle; tick: (dt: number, t: number) => void; dispose: () => void }
const TALL = { tamo: 1.74, mira: 1.62, hero: 1.72, cousin: 1.7 };

function picture(fov: number, side: number, from: [number, number, number], to: [number, number, number], style: InkStyle, actors: Actor[], also: THREE.Object3D[] = [], extra?: (t: number) => void): Picture {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 60), sun = new THREE.DirectionalLight('#FFF0D8', 2.7), at = new THREE.Vector3(...to);
  sun.position.set(-3, 4.5, 4); scene.add(new THREE.HemisphereLight('#EAF2F4', '#8A7A66', 1.25), sun, ...actors.map((a) => a.obj), ...also);
  for (const a of actors) for (const c of a.obj.children) if (c.renderOrder === 1) c.visible = false;           // the ink draws the shadows
  camera.userData.side = side; camera.position.set(...from); camera.lookAt(at);
  return { scene, camera, style, tick: (dt, t) => { wind.time.value = t; for (const a of actors) a.update(dt, t); camera.position.set(from[0] + Math.sin(t * 0.5) * 0.03, from[1] + Math.sin(t * 0.7) * 0.015, from[2] - Math.min(0.35, t * 0.05)); camera.lookAt(at); extra?.(t); }, dispose: () => freeScene(scene) };
}
const person = (l: Look, tall: number, x: number, z: number, turn: number, move: Parameters<Actor['hold']>[0] = null) => { const a = Actor.person(l, tall).put(x, z, turn); a.hold(move); return a; };

/** The room of the grandparents: a table with the old chart on it, a window to the sea, plants and tools. */
function home(): THREE.Object3D {
  const g = grp(), wood = M('#A8794E'), dark = M('#6E4B30'), wall = M('#EBD9B0');
  add(BOX(9, 0.05, 6), M('#C79A66'), 0, -0.025, 0, g); for (let i = -8; i <= 8; i++) add(BOX(0.02, 0.012, 6), dark, i * 0.5, 0.004, 0, g);
  add(BOX(3.0, 3.2, 0.1), wall, -3.1, 1.6, -2, g); add(BOX(3.0, 3.2, 0.1), wall, 3.1, 1.6, -2, g); add(BOX(3.4, 1.0, 0.1), wall, 0, 0.5, -2, g); add(BOX(3.4, 0.6, 0.1), wall, 0, 2.9, -2, g);
  for (const x of [-1.62, 0, 1.62]) add(BOX(0.09, 1.7, 0.14), dark, x, 1.8, -1.98, g); for (const y of [1.0, 2.6]) add(BOX(3.4, 0.1, 0.18), dark, 0, y, -1.96, g);
  add(RB(2.0, 0.08, 1.0, 0.02), wood, 0, 0.78, 0, g); for (const x of [-0.85, 0.85]) for (const z of [-0.38, 0.38]) add(BOX(0.09, 0.76, 0.09), dark, x, 0.38, z, g);
  add(BOX(0.95, 0.012, 0.62), M('#F1E2BC'), 0.05, 0.828, 0.05, g).rotation.y = 0.08; add(BOX(0.3, 0.014, 0.2), M('#8FAE84'), 0.15, 0.831, -0.05, g).rotation.y = 0.3; add(CYL(0.035, 0.028, 0.09, 12), M('#C4553A'), -0.75, 0.865, 0.22, g); add(CYL(0.035, 0.028, 0.09, 12), M('#2F7480'), 0.8, 0.865, 0.26, g);
  for (const [x, c] of [[-1.35, '#C4553A'], [1.4, '#B9774A']] as const) { add(CYL(0.11, 0.08, 0.18, 12), M(c), x, 1.14, -1.86, g); for (let i = 0; i < 7; i++) { const l = add(SPH(0.09, 8, 6), M(i % 2 ? '#5F8A4A' : '#76A055'), x + Math.cos(i * 0.9) * 0.1, 1.32 + (i % 3) * 0.08, -1.86 + Math.sin(i * 0.9) * 0.08, g); l.scale.set(0.6, 1.5, 0.6); l.rotation.z = Math.cos(i * 0.9) * -0.7; } }
  add(BOX(1.3, 0.06, 0.24), dark, -3.0, 2.05, -1.84, g); for (let i = 0; i < 9; i++) add(BOX(0.08, 0.3 + (i % 3) * 0.05, 0.18), M(['#7A3B2E', '#2F5D62', '#8A6A34', '#4B5B3A'][i % 4]), -3.5 + i * 0.1, 2.25, -1.84, g); add(TOR(0.24, 0.035, 8, 24), dark, 3.0, 2.0, -1.92, g); add(CYL(0.22, 0.22, 0.02, 24), M('#F1E2BC'), 3.0, 2.0, -1.93, g).rotation.x = Math.PI / 2;
  return bake(g);
}
/** The star ball as Mira tells it: small mirrors on a ball. */
export function starBall(r = 0.16): THREE.Object3D {
  const g = grp(); add(SPH(r * 0.93, 16, 12), M('#5E6B74'), 0, 0, 0, g);
  for (let i = 1; i < 9; i++) { const p = (i / 9) * Math.PI, n = Math.max(3, Math.round(Math.sin(p) * 15)); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i, t = add(BOX(r * 0.33, r * 0.33, 0.012), M((i + k) % 3 ? ((i * k) % 4 ? '#DCEBF0' : '#F6D58A') : '#A9C7D2'), Math.sin(p) * Math.cos(a) * r, Math.cos(p) * r, Math.sin(p) * Math.sin(a) * r, g); t.lookAt(t.position.x * 3, t.position.y * 3, t.position.z * 3); } }
  return bake(g);
}

/** Every picture leaves its upper left side to the words: people stand to the right of it or below it. */
export const PICTURES: ((hero: Look) => Picture)[] = [
  (hero) => picture(30, 44, [0.3, 1.75, 4.9], [0, 1.42, 0], { back: 'glow', a: '#7FB4BF', b: '#FFE2A6', x: 0.5, y: 0.45 }, [person(TAMO, TALL.tamo, -1.2, 0.05, 1.0, 'talk'), person(MIRA, TALL.mira, -0.35, -0.8, 0.35), person(hero, TALL.hero, 1.3, 0.5, -1.45), person(lookOf('cousin'), TALL.cousin, 0.78, -0.72, -0.75), Actor.dog().put(1.98, -0.55, -1.2)], [home()]),
  () => { const ball = starBall(0.13), hang = grp(); add(CYL(0.004, 0.004, 1.2, 4), M('#14222A'), 0, 0.7, 0, hang); hang.add(ball); hang.position.set(0.15, 1.42, 0.3); return picture(24, 34, [0.1, 1.5, 2.7], [0, 1.4, 0], { back: 'dots', a: '#F3DDA9', b: '#E9B96A', x: 0.5, y: 0.5 }, [person(MIRA, TALL.mira, 0.52, 0, -0.35, 'talk')], [hang], (t) => { ball.rotation.y = t * 0.8; hang.rotation.z = Math.sin(t * 1.3) * 0.05; }); },
  () => picture(33, 24, [0.1, 1.3, 2.7], [0.05, 1.62, 0], { back: 'speed', a: '#CFE0E2', b: '#17303A', x: 0.5, y: 0.35 }, [person(lookOf('cousin'), TALL.cousin, 0, 0, 0.75, 'run')]),
  (hero) => { const d = Actor.dog().put(0.84, 0.3, -0.2, 0.72), crate = grp(); d.joy(99); add(BOX(0.62, 0.72, 0.8), M('#A8794E'), 0, 0.36, 0, crate); for (const y of [0.06, 0.66]) add(BOX(0.66, 0.1, 0.84), M('#6E4B30'), 0, y, 0, crate); crate.position.set(0.84, 0, 0.3); const p = picture(30, 26, [0.35, 1.0, 3.3], [0.45, 1.36, 0], { back: 'rays', a: '#F2BD6D', b: '#F9DE9A', x: 0.55, y: 0.5 }, [person(hero, TALL.hero, 0.16, 0, 0.15, 'idle'), d], [bake(crate)]); p.camera.userData.shift = 0.12; return p; },
  () => picture(15, 24, [0.1, 1.55, 3.0], [0.02, 1.54, 0], { back: 'dots', a: '#2F7480', b: '#1F525C', x: 0.5, y: 0.5 }, [person(TAMO, TALL.tamo, 0.06, 0, 0.95), person(MIRA, TALL.mira, 0.5, 0.05, -0.95)]),
];
