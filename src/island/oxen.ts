/** Two yoked oxen pull a plough up and down a field's rows, then leave. */
import * as THREE from 'three';
import { BOX, CYL, M, add, drop, grp } from './kit';
import { buildOx } from './animals';

/** `corner` = the middle of the field's first tile; `w` x `d` tiles. `moved` is called after every step (draw a new picture). */
export function plough(scene: THREE.Scene, corner: THREE.Vector3, w: number, d: number, moved: () => void, rowMs = 1600): Promise<void> {
  const team = grp(); team.name = 'oxen';
  const a = buildOx(false), b = buildOx(true); a.position.x = -0.2; b.position.x = 0.2; team.add(a, b);
  add(CYL(0.025, 0.025, 0.62, 6), M('#7A4A26'), 0, 0.6, 0.22, team).rotation.z = Math.PI / 2;      // the yoke
  const pole = add(CYL(0.018, 0.018, 0.7, 5), M('#7A4A26'), 0, 0.35, -0.45, team); pole.rotation.x = Math.PI / 2 - 0.35;
  add(BOX(0.06, 0.18, 0.14), M('#5B5B5B'), 0, 0.1, -0.85, team);                                    // the plough share
  scene.add(team);
  const rows = Math.max(2, d * 2), x0 = corner.x - 0.8, x1 = corner.x + w - 0.2, pts: THREE.Vector3[] = [];
  for (let r = 0; r < rows; r++) { const z = corner.z + (r + 0.5) * (d / rows) - 0.5; pts.push(new THREE.Vector3(r % 2 ? x1 : x0, corner.y, z), new THREE.Vector3(r % 2 ? x0 : x1, corner.y, z)); }
  const t0 = performance.now(), segs = pts.length - 1;
  return new Promise((done) => {
    const leave = () => { setTimeout(() => { drop(team); moved(); done(); }, 300); };
    const step = () => {
      const k = Math.min(segs, (performance.now() - t0) / rowMs), i = Math.min(segs - 1, Math.floor(k)), p = pts[i], q = pts[i + 1];
      team.position.lerpVectors(p, q, Math.min(1, k - i)); team.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
      const sw = Math.sin(performance.now() / 120), T = performance.now() / 1000;
      for (const ox of [a, b]) {
        if (ox.userData.beast) { ox.userData.beast.go(p.distanceTo(q) / (rowMs / 1000), T); ox.userData.beast.pose(T); }
        ox.userData.legs.forEach((l, j) => { l.rotation.x = (j % 3 === 0 ? sw : -sw) * 0.35; });
      }
      moved();
      if (k >= segs) leave(); else requestAnimationFrame(step);
    };
    if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) leave(); else requestAnimationFrame(step);
  });
}
