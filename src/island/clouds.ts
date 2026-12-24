/** The clouds over every part of the island that nobody has seen yet. One draw call; they melt as the explorer comes near. */
import * as THREE from 'three';
import { look, hash } from './kit';
import { TOP } from './land';
import { isSeen } from './explore';
import { N, type Level, type Terrain } from './world';

const DAY = new THREE.Color('#FFFFFF'), NIGHT = new THREE.Color('#7F8C98');

export class Clouds {
  private mesh: THREE.InstancedMesh | null = null;
  private at = new Map<number, number>();                 // tile -> instance
  private base: THREE.Matrix4[] = [];
  private melting: { k: number; t0: number }[] = [];
  constructor(private scene: THREE.Scene, private t: Terrain) {}

  /** Clouds for everything the saved fog still hides (null = none). */
  set(fog: string | null) {
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); this.mesh = null; }
    this.at.clear(); this.base = []; this.melting = [];
    if (!fog) return;
    const tiles: number[] = [];
    for (let i = 0; i < N * N; i++) if (this.t.h[i] > 0 && !isSeen(fog, i)) tiles.push(i);
    if (!tiles.length) return;
    const geom = new THREE.SphereGeometry(0.8, look.light ? 9 : 14, look.light ? 6 : 9);
    const mat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 1, emissive: '#DCE8F2', emissiveIntensity: 0.55 });
    const m = new THREE.InstancedMesh(geom, mat, tiles.length), q = new THREE.Quaternion(), e = new THREE.Euler();
    tiles.forEach((i, k) => {
      const x = (i % N) + 0.5 - N / 2, z = ((i / N) | 0) + 0.5 - N / 2, l = this.t.h[i] as Level, r = hash(i * 3 + 11);
      e.set(r * 3, r * 5, 0); q.setFromEuler(e);
      const mx = new THREE.Matrix4().compose(new THREE.Vector3(x + (r - 0.5) * 0.3, Math.max(TOP[l], 0.2) + 0.5 + r * 0.3, z + (hash(i) - 0.5) * 0.3), q, new THREE.Vector3(1 + r * 0.3, 0.55 + r * 0.25, 1 + r * 0.3));
      m.setMatrixAt(k, mx); this.base.push(mx); this.at.set(i, k);
    });
    m.name = 'fog'; this.mesh = m; this.scene.add(m);
    this.dusk(this.night);
  }
  private night = 0;
  /** Clouds have no light of their own: they turn grey-blue in the evening. */
  dusk(k: number) { this.night = k; const m = this.mesh?.material as THREE.MeshStandardMaterial | undefined; if (!m) return; const d = Math.min(1, k * 1.6); m.emissiveIntensity = 0.55 * (1 - d); m.color.copy(DAY).lerp(NIGHT, d); }

  /** Melt the clouds over these tiles (they were just seen). */
  clear(tiles: number[], atOnce: boolean) {
    if (!this.mesh) return;
    const now = performance.now();
    for (const i of tiles) {
      const k = this.at.get(i); if (k === undefined) continue;
      this.at.delete(i);
      if (atOnce) { this.mesh.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0)); this.mesh.instanceMatrix.needsUpdate = true; }
      else this.melting.push({ k, t0: now });
    }
  }
  /** One frame; true while something still melts. */
  tick(now: number): boolean {
    if (!this.melting.length || !this.mesh) return false;
    const m4 = new THREE.Matrix4(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), qq = new THREE.Quaternion(), mesh = this.mesh;
    this.melting = this.melting.filter((f) => {
      const k = Math.min(1, (now - f.t0) / 700);
      this.base[f.k].decompose(ps, qq, sc); ps.y += k * 0.6; sc.multiplyScalar(Math.max(0, 1 - k * k));
      mesh.setMatrixAt(f.k, m4.compose(ps, qq, sc));
      return k < 1;
    });
    mesh.instanceMatrix.needsUpdate = true;
    return true;
  }
}
