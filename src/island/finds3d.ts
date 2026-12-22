/**
 * Story beta S1: models for the places to discover (code-built, low-poly). Each is centred on its tile.
 * Journal pages float and turn (one moving part each); everything else is baked with the island.
 */
import * as THREE from 'three';
import { RB, BOX, SPH, CYL, CONE, M, grp, add, part, bake, hash } from './kit';
import type { FindId, KeepsakeKind } from './explore';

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
    case 'windmill': return windmill(false);
    default: return siteModel(id, seed, g);
  }
  return g;
}
/** The mill: broken as it was found, or with four good sails that turn. */
export function windmill(fixed: boolean): THREE.Group {
  const g = grp();
  {
      add(CYL(0.28, 0.38, 1.3, 8), M('#CFC6B4'), 0, 0.65, 0, g);
      add(CONE(0.36, 0.35, 8), M('#8E5B3A'), 0, 1.47, 0, g);
      add(BOX(0.18, 0.28, 0.04), M('#5B3A1E'), 0, 0.15, 0.36, g);                        // door
      const hub = grp(0, 1.15, 0.36, g); hub.rotation.z = 0.35; hub.name = 'sails'; if (fixed) part(hub);
      add(CYL(0.05, 0.05, 0.1, 8), M('#5B3A1E'), 0, 0, 0, hub).rotation.x = Math.PI / 2;
      (fixed ? [0, 1, 2, 3] : [0, 1, 3]).forEach((k) => {      // three sails left, one torn off
        const s = grp(0, 0, 0.04, hub); s.rotation.z = (k * Math.PI) / 2;
        add(BOX(0.04, 0.75, 0.03), M('#6E4B2A'), 0, 0.4, 0, s);
        add(BOX(0.18, 0.5, 0.01), M('#EDE4CF'), 0.1, 0.48, 0.01, s);
      });
      if (fixed) return bake(g, false) as THREE.Group;
      const lying = add(BOX(0.04, 0.75, 0.03), M('#6E4B2A'), -0.55, 0.03, 0.4, g); lying.rotation.set(Math.PI / 2, 0, 0.8);
      add(BOX(0.18, 0.45, 0.01), M('#EDE4CF'), -0.5, 0.02, 0.5, g).rotation.set(Math.PI / 2, 0, 0.8);
  }
  return g;
}

/** The far parts of the island: one landmark for each place where something can be gathered. */
function siteModel(id: FindId, seed: number, g: THREE.Group): THREE.Group | null {
  const crate = (x: number, z: number, r: number) => { const c = grp(x, 0.11, z, g); c.rotation.y = r; add(RB(0.3, 0.22, 0.24, 0.02), M('#9A6A3C'), 0, 0, 0, c); add(BOX(0.31, 0.03, 0.25), M('#6E4B2A'), 0, 0.05, 0, c); };
  switch (id) {
    case 'bamboo':
      for (let i = 0; i < 11; i++) {
        const x = (hash(seed + i) - 0.5) * 0.85, z = (hash(seed + i * 3) - 0.5) * 0.85, t = 1.1 + hash(seed + i * 5) * 0.8, s = grp(x, 0, z, g);
        s.rotation.set((hash(i + seed) - 0.5) * 0.2, i, (hash(i * 9) - 0.5) * 0.2);
        add(CYL(0.026, 0.034, t, 6), M(i % 3 ? '#8DB255' : '#B5BD5E'), 0, t / 2, 0, s);
        for (let k = 1; k < 4; k++) add(CYL(0.038, 0.038, 0.02, 6), M('#6E8F3E'), 0, (t * k) / 4, 0, s);
        for (let k = 0; k < 3; k++) { const l = add(CONE(0.05, 0.34, 4), M(k % 2 ? '#6FA544' : '#8CC152'), Math.cos(k * 2.1) * 0.13, t - 0.05 - k * 0.14, Math.sin(k * 2.1) * 0.13, s); l.rotation.set(Math.sin(k * 2.1) * 1.9, 0, -Math.cos(k * 2.1) * 1.9); }
      }
      break;
    case 'olives':
      [[-0.25, -0.2, 1], [0.28, 0.15, 0.85]].forEach(([x, z, s], j) => {
        add(CYL(0.07 * s, 0.12 * s, 0.5 * s, 7), M('#7A6B58'), x, 0.25 * s, z, g).rotation.z = j ? 0.2 : -0.15;
        for (let i = 0; i < 5; i++) add(SPH(0.2 * s, 8, 6), M(i % 2 ? '#8FA37A' : '#74896A'), x + Math.cos(i * 1.3) * 0.2 * s, (0.62 + (i % 3) * 0.12) * s, z + Math.sin(i * 1.3) * 0.2 * s, g);
        for (let i = 0; i < 8; i++) add(SPH(0.025, 5, 4), M('#3F4A2B'), x + Math.cos(i * 0.8) * 0.36 * s, (0.55 + (i % 3) * 0.1) * s, z + Math.sin(i * 0.8) * 0.36 * s, g);
      });
      break;
    case 'lookout':
      for (let i = 0; i < 5; i++) add(SPH(0.24 - i * 0.04, 7, 5), M(i % 2 ? C.stone : C.stoneD), 0.3, 0.08 + i * 0.15, -0.3, g).scale.y = 0.55;
      add(BOX(0.6, 0.06, 0.2), M('#8B5A2B'), -0.1, 0.2, 0.2, g); add(BOX(0.06, 0.2, 0.18), M('#6E4B2A'), -0.32, 0.1, 0.2, g); add(BOX(0.06, 0.2, 0.18), M('#6E4B2A'), 0.12, 0.1, 0.2, g);
      break;
    case 'quarry':
      for (let i = 0; i < 4; i++) add(RB(0.95 - i * 0.16, 0.2, 0.55 - i * 0.07, 0.03), M(i % 2 ? '#E9E2D0' : '#D5CCB6'), (hash(seed + i) - 0.5) * 0.1, 0.1 + i * 0.2, -0.22, g).rotation.y = (hash(seed + i * 4) - 0.5) * 0.15;
      for (let i = 0; i < 5; i++) add(RB(0.2, 0.09, 0.16, 0.02), M(i % 2 ? '#F1EBDC' : '#D5CCB6'), -0.3 + (i % 3) * 0.26, 0.05 + (i > 2 ? 0.09 : 0), 0.3, g).rotation.y = hash(seed + i * 7);
      break;
    case 'clay':
      add(SPH(0.55, 10, 6), M('#B5623A'), 0, 0, -0.1, g).scale.set(1, 0.5, 0.75);
      add(SPH(0.3, 8, 5), M('#C97648'), 0.28, 0.02, 0.22, g).scale.set(1.1, 0.4, 0.8);
      add(CYL(0.2, 0.2, 0.02, 12), M('#7FA9B5'), -0.25, 0.02, 0.32, g);
      break;
    case 'salt':
      [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.24], [0.24, 0.24]].forEach(([x, z], i) => {
        add(RB(0.45, 0.05, 0.43, 0.02), M('#B9A37C'), x, 0.02, z, g); add(BOX(0.37, 0.02, 0.35), M(i % 2 ? '#DCEBEE' : '#F4F6F4'), x, 0.045, z, g);
      });
      add(CONE(0.16, 0.2, 9), M('#FFFFFF'), -0.24, 0.13, 0.24, g); add(CONE(0.12, 0.15, 9), M('#FFFFFF'), 0.26, 0.11, -0.2, g);
      break;
    case 'bees': {
      add(CYL(0.17, 0.24, 1.0, 8), M('#7A5B40'), 0, 0.5, 0, g); add(SPH(0.18, 8, 5), M('#6A4D35'), 0, 1.0, 0, g).scale.y = 0.4;   // an old hollow trunk
      add(SPH(0.11, 8, 6), M('#2B1D12'), 0, 0.62, 0.17, g).scale.z = 0.5; add(SPH(0.07, 8, 6), M('#E2A63B'), 0.02, 0.58, 0.21, g);
      for (let i = 0; i < 8; i++) add(SPH(0.018, 5, 4), M(i % 2 ? '#E8B52E' : '#3A2A18'), Math.cos(i * 0.9) * (0.28 + (i % 3) * 0.07), 0.55 + (i % 4) * 0.12, Math.sin(i * 0.9) * 0.3 + 0.1, g);
      break;
    }
    case 'dates':
      [[-0.2, -0.1, 1.5, 0.12], [0.3, 0.2, 1.15, -0.14]].forEach(([x, z, t, lean]) => {
        const p = grp(x, 0, z, g); p.rotation.z = lean;
        for (let i = 0; i < 6; i++) add(CYL(0.055, 0.075, t / 6, 7), M(i % 2 ? '#8E6E4C' : '#7B5D3F'), 0, (t * (i + 0.5)) / 6, 0, p);
        for (let i = 0; i < 9; i++) { const f = grp(0, t, 0, p); f.rotation.y = i * 0.7; const a = add(BOX(0.42, 0.02, 0.1), M(i % 2 ? '#5F9A3C' : '#77B04A'), 0.2, 0.06, 0, f); a.rotation.z = 0.25; const b = add(BOX(0.34, 0.018, 0.08), M(i % 2 ? '#5F9A3C' : '#77B04A'), 0.53, 0.03, 0, f); b.rotation.z = -0.5; }
        for (let i = 0; i < 3; i++) add(SPH(0.07, 6, 5), M('#B5622A'), Math.cos(i * 2.1) * 0.12, t - 0.12, Math.sin(i * 2.1) * 0.12, p).scale.y = 1.4;
      });
      break;
    case 'wreck': {
      const s = grp(0, 0.05, 0, g); s.rotation.set(0.1, 0.5, 0.22); s.scale.setScalar(1.25);
      add(RB(0.12, 0.12, 1.7, 0.03), M('#4A3526'), 0, 0.05, 0, s);
      for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { if (i === 3 && k > 0) continue; const w = 0.38 - Math.abs(i - 2.5) * 0.07, r = add(BOX(0.05, 0.6, 0.06), M('#5B4231'), k * w, 0.28, -0.7 + i * 0.28, s); r.rotation.z = -k * 0.35; }
      for (let j = 0; j < 3; j++) add(BOX(0.03, 0.12, 1.35), M(j % 2 ? '#7A5B40' : '#6A4D35'), -0.34 - j * 0.05, 0.14 + j * 0.16, 0, s).rotation.z = 0.35;
      const mast = add(CYL(0.035, 0.045, 1.3, 7), M('#6A4D35'), 0.1, 0.65, 0.1, s); mast.rotation.z = -0.35;
      add(BOX(0.45, 0.5, 0.02), M('#D9CFB8'), 0.36, 0.8, 0.12, s).rotation.set(0.2, 0.2, -0.4);
      crate(-0.42, 0.42, 0.4); crate(0.5, -0.3, 1.1);
      break;
    }
    default: return null;
  }
  return g;
}

/** What the first mission left at the camp. */
export function keepsakeModel(kind: KeepsakeKind, colour = '#D8483C'): THREE.Group {
  const g = grp(), wood = '#6E4B2A';
  switch (kind) {
    case 'tracks':                                            // a water bowl for whoever left the hoof prints
      add(CYL(0.2, 0.14, 0.1, 12), M('#9A6A3C'), 0, 0.05, 0, g); add(CYL(0.17, 0.17, 0.015, 12), M('#6FB7D6'), 0, 0.095, 0, g);
      for (let i = 0; i < 4; i++) add(CYL(0.045, 0.045, 0.012, 8), M('#8E7B5A'), 0.28 + i * 0.13, 0.01, 0.12 + (i % 2) * 0.12, g);
      break;
    case 'lamp':
      add(CYL(0.03, 0.04, 0.8, 6), M(wood), 0, 0.4, 0, g); add(BOX(0.24, 0.03, 0.03), M(wood), 0.1, 0.76, 0, g);
      add(CYL(0.06, 0.07, 0.12, 8), M('#FFE9A8', { emissive: '#FFC24A', emissiveIntensity: 0.8 }), 0.2, 0.64, 0, g); add(CONE(0.08, 0.06, 8), M('#B9772A'), 0.2, 0.73, 0, g);
      break;
    case 'figs':
      add(CYL(0.2, 0.15, 0.16, 10), M('#B98B4E'), 0, 0.08, 0, g);
      for (let i = 0; i < 7; i++) add(SPH(0.055, 7, 5), M(C.fruit), Math.cos(i) * 0.1, 0.18 + (i % 2) * 0.03, Math.sin(i) * 0.1, g);
      break;
    case 'sundial':
      add(CYL(0.018, 0.022, 0.5, 6), M(wood), 0, 0.25, 0, g);
      for (let i = 0; i < 7; i++) { const a = -0.3 + i * 0.6; add(SPH(0.05, 6, 4), M(i % 2 ? C.stone : '#E9E2D0'), Math.cos(a) * 0.32, 0.03, Math.sin(a) * 0.32, g).scale.y = 0.6; }
      break;
    case 'cairn':
      for (let i = 0; i < 5; i++) add(SPH(0.2 - i * 0.034, 7, 5), M(i % 2 ? C.stone : C.stoneD), (hash(i) - 0.5) * 0.04, 0.07 + i * 0.13, 0, g).scale.y = 0.55;
      break;
    case 'flag':
      add(CYL(0.022, 0.03, 1.1, 6), M(wood), 0, 0.55, 0, g);
      add(BOX(0.42, 0.26, 0.015), M(colour), 0.23, 0.92, 0, g); add(SPH(0.05, 8, 6), M('#FFF4D6'), 0.22, 0.92, 0.01, g).scale.z = 0.3;
      break;
  }
  return bake(g) as THREE.Group;
}

/** The sea cave: an arch of rock over dark water. */
export function seaCave(): THREE.Group {
  const g = grp();
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(SPH(0.3 - i * 0.03, 7, 5), M(i % 2 ? '#8B8578' : '#756F64'), s * (0.52 - i * 0.1), 0.18 + i * 0.27, -0.18, g).scale.set(1, 1.1, 1.3);
  add(SPH(0.4, 8, 6), M('#8B8578'), 0, 0.92, -0.2, g).scale.set(1.35, 0.55, 1.1);
  add(BOX(0.7, 0.75, 0.06), M('#1E2A30'), 0, 0.36, -0.42, g);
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
