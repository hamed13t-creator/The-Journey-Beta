/** A rope between two points: it hangs through a little, or is pulled tight. */
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
export class Rope {
  readonly mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private q = new THREE.Quaternion();
  constructor(private links = 14, thick = 0.022, colour = '#CDB684') {
    const g = new THREE.CylinderGeometry(thick, thick, 1, 5); g.userData.own = true;
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 1 }), links); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
  }
  hang(a: THREE.Vector3, b: THREE.Vector3, sag = 0) {
    this.mesh.visible = true; const n = this.links, at = (i: number) => { const k = i / n; return a.clone().lerp(b, k).setY(a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k)); };
    for (let i = 0; i < n; i++) { const p = at(i), d = at(i + 1).sub(p), l = d.length(); this.mesh.setMatrixAt(i, this.m.compose(p.addScaledVector(d, 0.5), this.q.setFromUnitVectors(UP, d.divideScalar(l || 1)), new THREE.Vector3(1, l * 1.04, 1))); } this.mesh.instanceMatrix.needsUpdate = true;
  }
  hide() { this.mesh.visible = false; }
}
