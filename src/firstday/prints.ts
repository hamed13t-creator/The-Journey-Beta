/** The third morning in front of the house: over the hero's own steps there are other ones, and the dog has already had breakfast. */
import * as THREE from 'three';
import { hear } from '../stage/sound';
import { DOORSTEP, type Spot2 } from '../terrain/places';
import type { Outside } from './outside';

/** From the door to the south-west, where the way to the tower begins. */
const WAY: Spot2[] = [{ x: DOORSTEP.x - 0.4, z: DOORSTEP.z + 1.4 }, { x: -41.5, z: 69 }, { x: -46, z: 70 }], STEP = 0.62;
/** One line of prints along the way: `k` = how big, `side` = how far beside it (metres), `opacity` = how much the rain has left of it. */
function trail(o: Outside, k: number, side: number, color: string, opacity: number): THREE.InstancedMesh {
  const curve = new THREE.CatmullRomCurve3(WAY.map((p) => new THREE.Vector3(p.x, 0, p.z))), n = Math.floor(curve.getLength() / STEP), g = new THREE.CircleGeometry(0.5, 10); g.rotateX(-Math.PI / 2); g.userData.own = true;
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity, polygonOffset: true, polygonOffsetFactor: -3 }), n), q = new THREE.Object3D(); m.receiveShadow = true;
  for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n), d = curve.getTangentAt(i / n), s = side + (i % 2 ? 0.1 : -0.1); q.position.set(p.x + d.z * s, 0, p.z - d.x * s); q.position.y = o.isle.ground.land(q.position.x, q.position.z) + 0.03; q.rotation.y = Math.atan2(d.x, d.z); q.scale.set(0.12 * k, 1, 0.3 * k); q.updateMatrix(); m.setMatrixAt(i, q.matrix); } return m;
}
export async function freshPrints(o: Outside): Promise<void> {
  const { isle, hud, narrow } = o, dog = isle.pal.dog, at = WAY[1], y = isle.ground.land(at.x, at.z); isle.scene.add(trail(o, 1, 0, '#5A4A36', 0.32), trail(o, 0.78, 0.12, '#2E2418', 0.85)); hud.air.set({ birds: 0.9, wind: 0.1, sea: 0.25 }); o.stand(DOORSTEP, at); isle.pal.free = false; dog.put(at.x - 1.6, at.z + 1.2, 0, y); dog.face(at.x, at.z); isle.follow.cut(); void hud.dim(false, 1200); hear.bark(2); await o.wait(1.2);
  await isle.walk([{ x: at.x + 1.5, z: at.z - 0.5 }]); isle.hero.face(at.x, at.z); void isle.film.shot({ eye: [at.x + (narrow ? 2.4 : 2.8), y + 2.3, at.z + 3], look: [at.x - 0.3, y + 0.2, at.z], s: 1.4 }); await o.wait(1.6);
  isle.pal.dog.joy(0.6);
  void isle.film.shot({ eye: [dog.at.x + 1.7, y + 0.9, dog.at.z + 1.7], look: [dog.at.x, y + 0.35, dog.at.z], s: 1.2 }); await o.wait(1); hear.munch(); hud.word('mnch mnch', dog.at.clone().setY(y + 0.8), { ms: 1200 }); await o.wait(1);
  hear.hiss(); await o.talk('prints');
  isle.pal.free = true; await hud.dim(true, 800);
}
