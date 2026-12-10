/**
 * Story beta S1: models for the places to discover (code-built, low-poly). Each is centred on its tile.
 * Journal pages float and turn (one moving part each); everything else is baked with the island.
 */
import * as THREE from 'three';
import { RB, BOX, SPH, CYL, CONE, M, grp, add, part, bake, hash } from './kit';
import type { FindId } from './explore';

const C = { stone: '#A9A9A2', stoneD: '#7E7E78', trunk: '#8B6B4A', fig: '#5C8F3A', figD: '#4A7A2E', fruit: '#6B3A6B', soil: '#4A3020', sprout: '#7CC453', paper: '#FFF4D6', ink: '#7A5A3A' };

function boulders(seed: number, n: number, r: number, spread: number, col = C.stone, g = grp()): THREE.Group {
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i) * 6.28, d = hash(seed + i * 3) * spread, s = r * (0.6 + hash(seed + i * 5) * 0.6);
    add(SPH(s, 6, 4), M(i % 2 ? col : C.stoneD), Math.cos(a) * d, s * 0.45, Math.sin(a) * d, g).scale.set(1.2, 0.8, 1);
  }
  return g;
}

export function findModel(id: FindId, seed: number): THREE.Group | null {
  const g = grp();
  if (id.startsWith('page')) {
    const p = part(grp(0, 0.12, 0, g));
    add(RB(0.22, 0.01, 0.28, 0.005), M(C.paper), 0, 0, 0, p).rotation.z = 0.15;
    for (let i = 0; i < 3; i++) add(BOX(0.14, 0.012, 0.015), M(C.ink), 0, 0.004, -0.07 + i * 0.05, p);
    add(CYL(0.18, 0.18, 0.012, 14), M('#FFE27A', { emissive: '#FFD23F', emissiveIntensity: 0.6 }), 0, -0.1, 0, p);
    bake(g, false);
    return g;
  }
  switch (id) {
    case 'figs':
      [[-0.2, -0.15, 1], [0.25, 0.2, 0.85]].forEach(([x, z, s]) => {
        add(CYL(0.05 * s, 0.08 * s, 0.45 * s, 6), M(C.trunk), x, 0.22 * s, z, g);
        add(SPH(0.32 * s, 8, 6), M(C.fig), x, 0.62 * s, z, g).scale.set(1.15, 0.75, 1.1);
        add(SPH(0.22 * s, 8, 6), M(C.figD), x + 0.15 * s, 0.55 * s, z + 0.1, g);
        for (let i = 0; i < 6; i++) { const a = i * 1.05; add(SPH(0.035, 6, 4), M(C.fruit), x + Math.cos(a) * 0.28 * s, 0.5 * s + (i % 2) * 0.08, z + Math.sin(a) * 0.28 * s, g); }
      });
      break;
    case 'rocks':
      boulders(seed, 6, 0.17, 0.32, C.stone, g);
      for (let i = 0; i < 3; i++) add(CONE(0.04, 0.09, 4), M('#5A5F66'), -0.3 + i * 0.12, 0.03, 0.35, g).rotation.z = Math.PI / 2;   // sharp flint pieces
      break;
    case 'fishing':
      boulders(seed, 4, 0.16, 0.25, '#6F7378', g);
      add(CYL(0.025, 0.03, 0.7, 5), M('#B79A70'), 0.15, 0.05, 0.25, g).rotation.set(0, 0.6, Math.PI / 2);     // driftwood
      break;
    case 'soil':
      add(RB(0.9, 0.04, 0.9, 0.02), M(C.soil), 0, 0.02, 0, g);
      for (let i = 0; i < 5; i++) add(CONE(0.03, 0.08, 4), M(C.sprout), -0.3 + hash(seed + i) * 0.6, 0.07, -0.3 + hash(seed + i * 7) * 0.6, g);
      break;
    case 'oldwell': {
      for (let i = 0; i < 9; i++) {                         // a broken ring of stones: 3 missing
        if (i === 2 || i === 6 || i === 7) continue;
        const a = (i / 9) * Math.PI * 2;
        add(RB(0.18, 0.16 + hash(seed + i) * 0.12, 0.12, 0.03), M(i % 2 ? C.stone : C.stoneD), Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3, g).rotation.y = -a;
      }
      add(CYL(0.24, 0.24, 0.02, 10), M('#2B2B2B'), 0, 0.03, 0, g);
      add(BOX(0.06, 0.06, 0.8), M('#6E4B2A'), 0.35, 0.04, 0.35, g).rotation.y = 0.7;   // fallen post
      break;
    }
    case 'windmill': {
      add(CYL(0.28, 0.38, 1.3, 8), M('#CFC6B4'), 0, 0.65, 0, g);
      add(CONE(0.36, 0.35, 8), M('#8E5B3A'), 0, 1.47, 0, g);
      add(BOX(0.18, 0.28, 0.04), M('#5B3A1E'), 0, 0.15, 0.36, g);                        // door
      const hub = grp(0, 1.15, 0.36, g); hub.rotation.z = 0.35;
      add(CYL(0.05, 0.05, 0.1, 8), M('#5B3A1E'), 0, 0, 0, hub).rotation.x = Math.PI / 2;
      [0, 1, 3].forEach((k) => {                            // three sails left, one torn off
        const s = grp(0, 0, 0.04, hub); s.rotation.z = (k * Math.PI) / 2;
        add(BOX(0.04, 0.75, 0.03), M('#6E4B2A'), 0, 0.4, 0, s);
        if (k !== 3) add(BOX(0.18, 0.5, 0.01), M('#EDE4CF'), 0.1, 0.48, 0.01, s);
      });
      const lying = add(BOX(0.04, 0.75, 0.03), M('#6E4B2A'), -0.55, 0.03, 0.4, g); lying.rotation.set(Math.PI / 2, 0, 0.8);
      add(BOX(0.18, 0.45, 0.01), M('#EDE4CF'), -0.5, 0.02, 0.5, g).rotation.set(Math.PI / 2, 0, 0.8);
      break;
    }
    default: return null;
  }
  return g;
}

/** The stepping stones across the river (east-west). */
export function steppingStones(): THREE.Group {
  const g = grp();
  [-0.32, 0, 0.32].forEach((x, i) => add(CYL(0.15, 0.17, 0.12, 7), M(i % 2 ? C.stone : C.stoneD), x, 0.06, (i - 1) * 0.08, g));
  return g;
}

/** A bouncing "go here" arrow. */
export function beacon(): THREE.Group {
  const g = grp();
  const m = new THREE.MeshBasicMaterial({ color: '#FFD23F' });
  add(CONE(0.16, 0.32, 4), m, 0, 0, 0, g).rotation.x = Math.PI;
  return g;
}
