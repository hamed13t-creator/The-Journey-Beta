/** The real island behind a building of the stage: whoever looks out of the workshop, down from the lighthouse or around at the well sees the land as it is. It is drawn first, and the building over it. */
import * as THREE from 'three';
import type { Look } from '../island/people';
import type { Behind } from '../stage/stage';
import { OpenIsland, type Built } from './island';
import { loadIsland, type IslandData } from './load';
import { CORE, HOUSE } from './lighthouse';
import { WELL } from '../repairs/well/rules';

type Seen = 'light' | 'shop' | 'well';
const V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3();
export class Vista implements Behind {
  readonly isle: OpenIsland; private place = new THREE.Matrix4(); private turned = new THREE.Quaternion();
  /** `where` = from the building of the island to the zero of the stage; the building itself is left away here, because the stage has its own. */
  constructor(d: IslandData, look: Look, which: Seen, where: THREE.Matrix4, built: Built = {}) {
    this.isle = new OpenIsland(d, look, built); const b = this.isle.buildings, g = { light: b.light.group, shop: b.shop, well: b.wellhead }[which]; this.isle.scene.updateMatrixWorld(true); this.place.copy(g.matrixWorld).multiply(where); this.turned.setFromRotationMatrix(this.place); g.visible = false; this.isle.hero.obj.visible = this.isle.pal.dog.obj.visible = false;
  }
  get scene() { return this.isle.scene; }
  get camera() { return this.isle.camera; }
  /** From the stage to the island. */
  out(p: THREE.Vector3) { return p.applyMatrix4(this.place); }
  /** Where something of the island lies for the stage. */
  back(p: THREE.Vector3) { return p.applyMatrix4(M.copy(this.place).invert()); }
  /** See the island with the eyes of the stage. */
  follow(eye: THREE.PerspectiveCamera, dt: number, t: number) {
    const c = this.camera; eye.updateMatrixWorld(); eye.matrixWorld.decompose(V, Q, S); c.position.copy(this.out(V)); c.quaternion.copy(this.turned).multiply(Q);
    if (c.fov !== eye.fov || c.aspect !== eye.aspect) { c.fov = eye.fov; c.aspect = eye.aspect; c.updateProjectionMatrix(); } this.isle.watch(dt, t);
  }
  dispose() { this.isle.dispose(); }
}
const M = new THREE.Matrix4();
/** What is seen from the lighthouse or from the workshop. */
export async function viewOf(which: Seen, look: Look, built?: Built): Promise<Vista> { return new Vista(await loadIsland(), look, which, new THREE.Matrix4().makeTranslation(0, which === 'light' ? HOUSE.base : 0, { light: CORE, shop: 0, well: -WELL.z }[which]), built); }
