/**
 * The photograph on the kitchen wall: Adam, Amira, two children and the old dog, eleven years ago. The game takes it itself,
 * from the player's own people, and then lets it grow old: black and white, grain, pale edges, a crease.
 */
import * as THREE from 'three';
import { lookOf } from '../island/mentor';
import { naturalColours } from '../island/natural';
import { MIRA, TAMO, normLook, type Look } from '../island/people';
import { Actor } from '../stage/actor';
import { kitchenView } from './rooms';

const W = 672, H = 480; let last: { key: string; pic: HTMLCanvasElement } | null = null;
/** Null when this device cannot take it. */
export function familyPhoto(look: Look): HTMLCanvasElement | null {
  const key = JSON.stringify(look); if (last?.key === key) return last.pic; let rn: THREE.WebGLRenderer | null = null;
  try {
    rn = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.setSize(W, H, false); rn.outputColorSpace = THREE.SRGBColorSpace; naturalColours(rn);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff', 3.1), child = (l: Look) => normLook({ ...l, body: 'kid', top: 'tee', bottom: 'pants', hat: l.hat === 'hijab' ? 'hijab' : 'none' }); sun.position.set(-2.6, 3.4, 5); scene.background = new THREE.Color('#4a4640'); scene.add(kitchenView(), sun, new THREE.HemisphereLight('#fff', '#8a7a68', 1.5));
    const them: [Actor, number, number, number][] = [[Actor.person(MIRA, 1.62), -2.02, 0.62, 0.12], [Actor.person(TAMO, 1.74), -1.36, 0.6, -0.05], [Actor.person(child(look), 1.26), -1.88, 1.12, 0.1], [Actor.person(lookOf('little'), 1.22), -1.42, 1.16, -0.12], [Actor.dog(0.62), -0.95, 1.2, -0.55]];
    for (const [a, x, z, turn] of them) { a.put(x, z, turn); if (a.adult) { a.adult.smile = 1; a.adult.brows = 0.3; } for (let i = 0; i < 4; i++) a.update(0.3, 0.6 + i * 0.3); scene.add(a.obj); }
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 30); cam.position.set(-1.28, 1.25, 3.85); cam.lookAt(-1.34, 0.98, 0.8); rn.render(scene, cam);
    const pic = document.createElement('canvas'); pic.width = W; pic.height = H; const g = pic.getContext('2d')!; g.drawImage(rn.domElement, 0, 0); old(g); last = { key, pic }; return pic;
  } catch (e) { console.warn('The photograph could not be taken.', e); return null; } finally { rn?.dispose(); rn?.forceContextLoss(); }
}
/** Eleven years on a kitchen wall. */
function old(g: CanvasRenderingContext2D) {
  const d = g.getImageData(0, 0, W, H), p = d.data; let seed = 7; const grain = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 26;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const edge = Math.min(x, W - x, y, H - y) / 90, pale = Math.max(0, 1 - edge) ** 2 * 0.75, crease = Math.max(0, 1 - Math.abs(x - 0.31 * W - y * 0.16 + Math.sin(y * 0.05) * 3) / 2.4);
    let v = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; v = 104 + (v - 128) * 0.92 + grain(); v += (214 - v) * Math.max(pale, crease * 0.7); p[i] = v * 1.02; p[i + 1] = v * 0.985; p[i + 2] = v * 0.91;
  }
  g.putImageData(d, 0, 0);
}
