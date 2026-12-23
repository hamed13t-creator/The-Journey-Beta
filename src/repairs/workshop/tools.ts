/** The tools of Tamo: each one a small model, and its own dark shape on the wall where it belongs. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BOX, CYL, M, RB, TOR, add, bake, grp } from '../../island/kit';
import type { ToolId } from './rules';

const WOOD = '#A97C4C', STEEL = '#A9B0B2', IRON = '#6D7376';
/** Flat on the wall: x to the right, y up, the back at z = 0. */
export function toolModel(id: ToolId, rust = false): THREE.Group {
  const g = grp(), wood = M(WOOD), steel = M(rust ? '#8E5A36' : STEEL, { roughness: rust ? 0.95 : 0.4, metalness: rust ? 0 : 0.35 }), iron = M(IRON, { roughness: 0.5, metalness: 0.3 });
  if (id === 'hammer') { add(CYL(0.016, 0.02, 0.34, 8), wood, 0, -0.05, 0.02, g); add(RB(0.15, 0.045, 0.045, 0.01), iron, 0, 0.13, 0.02, g); add(CYL(0.027, 0.027, 0.03, 12), iron, 0.085, 0.13, 0.02, g).rotation.z = Math.PI / 2; }
  if (id === 'saw') { const s = new THREE.Shape(); s.moveTo(-0.3, 0.02); s.lineTo(0.2, 0.075); s.lineTo(0.2, -0.075); for (let i = 0; i < 24; i++) { const x = 0.2 - (i / 24) * 0.5; s.lineTo(x - 0.0104, -0.063); s.lineTo(x - 0.0208, -0.075); } s.lineTo(-0.3, 0.02); const b = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }); b.userData.own = true; const m = new THREE.Mesh(b, steel); m.position.z = 0.015; m.castShadow = true; g.add(m); const h = add(TOR(0.055, 0.02, 7, 14), wood, 0.255, -0.005, 0.017, g); h.scale.set(0.85, 1.25, 0.8); add(RB(0.05, 0.15, 0.024, 0.01), wood, 0.205, 0, 0.017, g); }
  if (id === 'plane') { add(RB(0.28, 0.06, 0.07, 0.012), wood, 0, -0.03, 0.035, g); add(BOX(0.012, 0.11, 0.05), steel, 0.02, 0.04, 0.035, g).rotation.z = -0.5; add(CYL(0.022, 0.018, 0.05, 10), wood, -0.09, 0.025, 0.035, g); const h = add(TOR(0.034, 0.013, 6, 12), wood, 0.095, 0.03, 0.035, g); h.scale.y = 1.2; }
  if (id === 'square') { add(RB(0.045, 0.2, 0.022, 0.006), wood, -0.12, -0.02, 0.014, g); add(BOX(0.28, 0.04, 0.006), steel, 0.04, 0.062, 0.014, g); }
  return bake(g) as THREE.Group;
}
/** Only its shape, painted on the boards. */
export function shapeOf(id: ToolId): THREE.Mesh {
  const m = toolModel(id), parts: THREE.BufferGeometry[] = []; m.updateMatrixWorld(true); m.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); parts.push(g.applyMatrix4(q.matrixWorld)); });
  const g = mergeGeometries(parts)!; parts.forEach((q) => q.dispose()); const c = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), mid = c.getCenter(new THREE.Vector3()); g.translate(-mid.x, -mid.y, 0); g.scale(1.14, 1.14, 0.02); g.translate(mid.x, mid.y, 0); g.userData.own = true;
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3B2C20' }));
}
/** Goggles for somebody's eyes; the origin is the middle between them. */
export function goggles(): THREE.Group {
  const g = grp(); for (const x of [-0.036, 0.036]) { add(TOR(0.028, 0.008, 6, 14), M('#5B4632'), x, 0, 0.012, g); add(CYL(0.026, 0.026, 0.006, 14), M('#BFD9DC', { transparent: true, opacity: 0.55, roughness: 0.1 }), x, 0, 0.012, g).rotation.x = Math.PI / 2; }
  add(BOX(0.02, 0.008, 0.008), M('#5B4632'), 0, 0, 0.014, g); const b = add(TOR(0.092, 0.007, 5, 20), M('#7A4A34'), 0, 0, -0.082, g); b.rotation.x = Math.PI / 2; b.scale.set(0.98, 1.15, 2); return g;
}
/** Dust from under the saw: it lies in a heap that grows. */
export function dustHeap(): THREE.Mesh { const g = new THREE.ConeGeometry(0.16, 0.08, 18, 4); g.translate(0, 0.045, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + Math.sin(i * 7) * 0.2)); g.computeVertexNormals(); g.userData.own = true; const m = new THREE.Mesh(g, M('#D9B982')); m.receiveShadow = true; return m; }
