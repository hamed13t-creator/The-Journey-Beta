/** The little cupboard over the switch: a door that creaks, wires that somebody has taken off neatly, and a folded paper. */
import * as THREE from 'three';
import { BOX, CYL, M, add, bake, grp } from '../../island/kit';

const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };
export class Cupboard {
  readonly obj = grp(); private door = grp(-0.27, 0, 0.1); readonly paper: THREE.Mesh; private loose = grp(); private laid = grp();
  /** At a place (its back to the wall), `turn` = where it looks. */
  constructor(x: number, y: number, z: number, turn: number) {
    const g = this.obj, wood = M('#8F6B42'), dark = M('#5E4428'), box = grp(); g.position.set(x, y, z); g.rotation.y = turn;
    add(BOX(0.56, 0.52, 0.03), dark, 0, 0, -0.07, box); for (const s of [-1, 1]) { add(BOX(0.03, 0.52, 0.17), wood, s * 0.265, 0, 0.01, box); add(BOX(0.56, 0.03, 0.17), wood, 0, s * 0.245, 0.01, box); } add(BOX(0.06, 0.3, 0.05), M('#6E5030'), 0, -0.4, -0.08, box);
    for (const [a, b] of [[-0.16, 0.12], [0.16, 0.12], [-0.16, -0.12], [0.16, -0.12]]) add(CYL(0.02, 0.02, 0.04, 8), M('#C9A24C'), a, b, -0.03, box).rotation.x = Math.PI / 2; bake(box);
    add(BOX(0.55, 0.51, 0.025), M('#A07A4C'), 0.27, 0, 0, this.door); add(BOX(0.4, 0.36, 0.012), M('#8F6B42'), 0.27, 0, 0.016, this.door); add(BOX(0.03, 0.08, 0.04), M('#3E3B38'), 0.49, 0, 0.025, this.door); bake(this.door);
    // three wires: loose they hang out of it, later they run from screw to screw
    const wire = (c: string, p: [number, number, number][], to: THREE.Group) => to.add(new THREE.Mesh(own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 14, 0.011, 6)), M(c)));
    wire('#C4553A', [[-0.16, 0.12, 0], [-0.1, 0.02, 0.07], [-0.13, -0.16, 0.11], [-0.05, -0.31, 0.14]], this.loose); wire('#E0A53A', [[0.02, 0.2, -0.02], [0.05, 0.04, 0.08], [0.0, -0.1, 0.12], [0.06, -0.2, 0.15]], this.loose); wire('#3E7FA0', [[0.16, -0.12, 0], [0.2, -0.05, 0.08], [0.13, -0.2, 0.12], [0.16, -0.34, 0.13]], this.loose);
    wire('#C4553A', [[-0.16, 0.12, 0], [0, 0.17, 0.02], [0.16, 0.12, 0]], this.laid); wire('#E0A53A', [[0.16, 0.12, 0], [0.19, 0, 0.02], [0.16, -0.12, 0]], this.laid); wire('#3E7FA0', [[0.16, -0.12, 0], [0, -0.17, 0.02], [-0.16, -0.12, 0]], this.laid); this.laid.visible = false;
    this.paper = new THREE.Mesh(own(new THREE.PlaneGeometry(0.15, 0.19)), new THREE.MeshStandardMaterial({ color: '#F4EAD0', side: THREE.DoubleSide, roughness: 1 })); this.paper.position.set(0, 0.0, -0.05); this.paper.rotation.z = 0.12; g.add(box, this.door, this.loose, this.laid, this.paper);
  }
  /** 0 = shut, 1 = wide open. */
  open(k: number) { this.door.rotation.y = -2.0 * k; }
  /** Every wire is where it belongs. */
  tidy() { this.loose.visible = this.paper.visible = false; this.laid.visible = true; }
}
