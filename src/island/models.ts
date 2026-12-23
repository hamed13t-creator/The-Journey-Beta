/**
 * Code-built low-poly models (no model files). 1 unit = 1 tile (1 m in the story's numbers; height levels are 1 m too).
 * Each builder returns a group centred on its footprint, facing +z (the front) before it is turned.
 */
import * as THREE from 'three';
import { RB, BOX, SPH, CYL, CONE, TOR, M, grp, add, part, bake, hash } from './kit';
import { cellsOf, edgesOf, edgeKey, hasCell, defaultDoor, depthAt, STEP, type Shape } from './shape';
import type { Piece } from './interior';
import type { Kind } from './world';

/** How a placed thing looks today (water levels, the stand, pipe joints). */
export interface ModelOpts {
  trough?: number;                                    // pen: 0..1 full
  dry?: number;                                       // field: 0 green .. 1 yellow and dry
  tank?: { cap: number; tall: boolean; fill: number; lean: number; broken: boolean };
  arms?: [boolean, boolean, boolean, boolean];        // pipe: joins to +x, -x, +z, -z
  wet?: boolean;                                      // pipe: water flows in it
  house?: HouseLook;                                  // hut: the child's own design, built in stages
  crop?: 'beans' | 'wheat' | 'tomato';                // field: what grows (S4 Land path); carrots when unset
}
/** A drawn hut: size in m, roof slope in degrees, thatch layers, and how far the walls and the roof have come (0..1). */
export interface HouseLook extends Shape { pitch: number; layers: number; walls: number; roof: number; stone?: boolean; door?: string; wins?: string[] }

const C = {
  log: '#A86A3A', logD: '#7A4A26', plank: '#D2A06A', thatch: '#E2B85C', thatchD: '#C99A3E',
  stone: '#A9A9A2', stoneD: '#8C8C86', soil: '#7B5232', leaf: '#4E9A3C', leafD: '#3B7F2E', carrot: '#F08A24',
  goat: '#F3EEE3', goatD: '#CFC6B4', horn: '#8A7C66', hen: '#FFFFFF', henR: '#E53935', beak: '#F5B400',
  water: '#4FB3D9', metal: '#7F8C8D', barrel: '#5E8C61', trunk: '#8B5A2B', sail: '#F5F0E1',
};

export function hut(o?: ModelOpts): THREE.Group {
  if (o?.house) return house(o.house);
  const g = grp();
  add(RB(1.7, 0.12, 1.7, 0.04), M(C.plank), 0, 0.06, 0, g);                      // floor
  for (let i = 0; i < 5; i++) {                                                   // log walls
    const y = 0.18 + i * 0.16;
    add(CYL(0.08, 0.08, 1.6, 8), M(i % 2 ? C.log : C.logD), 0, y, -0.72, g).rotation.z = Math.PI / 2;
    add(CYL(0.08, 0.08, 1.6, 8), M(i % 2 ? C.logD : C.log), -0.72, y, 0, g).rotation.x = Math.PI / 2;
    add(CYL(0.08, 0.08, 1.6, 8), M(i % 2 ? C.logD : C.log), 0.72, y, 0, g).rotation.x = Math.PI / 2;
    if (i > 2) add(CYL(0.08, 0.08, 1.6, 8), M(C.log), 0, y, 0.72, g).rotation.z = Math.PI / 2;
    else { [-0.5, 0.5].forEach((x) => { add(CYL(0.08, 0.08, 0.6, 8), M(C.log), x, y, 0.72, g).rotation.z = Math.PI / 2; }); }
  }
  add(RB(0.44, 0.5, 0.06, 0.03), M('#5B3A1E'), 0, 0.37, 0.74, g);                  // door
  const roof = add(CONE(1.45, 0.9, 4), M(C.thatch), 0, 1.38, 0, g); roof.rotation.y = Math.PI / 4;
  add(CONE(1.5, 0.12, 4), M(C.thatchD), 0, 0.98, 0, g).rotation.y = Math.PI / 4;
  add(CYL(0.07, 0.07, 0.4, 6), M(C.stoneD), 0.45, 1.55, -0.3, g);                  // chimney
  return bake(g) as THREE.Group;
}

export function goat(): THREE.Group {
  const g = part(grp());
  const body = grp(0, 0, 0, g);
  add(RB(0.22, 0.17, 0.34, 0.07), M(C.goat), 0, 0.22, 0, body);
  [[-0.07, -0.11], [0.07, -0.11], [-0.07, 0.11], [0.07, 0.11]].forEach(([x, z]) => add(CYL(0.025, 0.02, 0.15, 6), M(C.goatD), x, 0.08, z, body));
  add(RB(0.12, 0.13, 0.16, 0.05), M(C.goat), 0, 0.33, 0.2, body);
  [-0.035, 0.035].forEach((x) => { add(CONE(0.018, 0.08, 5), M(C.horn), x, 0.42, 0.17, body).rotation.x = -0.5; add(SPH(0.012, 6, 4), M('#222'), x * 1.4, 0.35, 0.28, body); });
  add(CONE(0.02, 0.06, 5), M(C.goatD), 0, 0.25, 0.3, body).rotation.x = Math.PI;   // beard
  return bake(g) as THREE.Group;
}

export function hen(): THREE.Group {
  const g = part(grp());
  add(SPH(0.07, 8, 6), M(C.hen), 0, 0.09, 0, g).scale.set(1, 0.9, 1.3);
  add(SPH(0.045, 8, 6), M(C.hen), 0, 0.17, 0.06, g);
  add(CONE(0.015, 0.04, 4), M(C.beak), 0, 0.165, 0.11, g).rotation.x = Math.PI / 2;
  add(BOX(0.015, 0.035, 0.04), M(C.henR), 0, 0.22, 0.06, g);
  add(CONE(0.04, 0.07, 5), M(C.hen), 0, 0.13, -0.09, g).rotation.x = -0.9;
  return bake(g) as THREE.Group;
}

export function pen(o: ModelOpts = {}): THREE.Group {
  const g = grp(), still = grp(0, 0, 0, g);
  add(BOX(2.9, 0.03, 2.9), M('#B9A36B'), 0, 0.015, 0, still);                       // packed earth
  for (let i = 0; i <= 6; i++) {                                                     // fence posts all round
    const t = -1.4 + i * (2.8 / 6);
    [[t, -1.4], [t, 1.4], [-1.4, t], [1.4, t]].forEach(([x, z]) => { if (!(z === 1.4 && Math.abs(x) < 0.3)) add(CYL(0.04, 0.045, 0.42, 6), M(C.logD), x, 0.21, z, still); });
  }
  [0.18, 0.34].forEach((y) => {
    add(BOX(2.84, 0.04, 0.04), M(C.log), 0, y, -1.4, still);
    add(BOX(0.04, 0.04, 2.84), M(C.log), -1.4, y, 0, still);
    add(BOX(0.04, 0.04, 2.84), M(C.log), 1.4, y, 0, still);
    [-0.9, 0.9].forEach((x) => add(BOX(1.0, 0.04, 0.04), M(C.log), x, y, 1.4, still));
  });
  // a little goat house and the water trough (empty for now: the child must bring the water)
  add(RB(0.8, 0.5, 0.6, 0.04), M(C.plank), -0.85, 0.25, -0.95, still);
  add(BOX(0.95, 0.06, 0.75), M(C.thatch), -0.85, 0.54, -0.95, still).rotation.z = 0.12;
  add(RB(0.7, 0.16, 0.24, 0.03), M(C.logD), 0.75, 0.08, -1.1, still);
  const fill = Math.max(0, Math.min(1, o.trough ?? 0));
  const water = new THREE.MeshStandardMaterial({ color: fill > 0 ? C.water : C.soil, roughness: fill > 0 ? 0.2 : 1, emissive: fill > 0 ? '#1E6F99' : '#000000', emissiveIntensity: 0.2 });
  water.userData.keep = true;
  const trough = add(BOX(0.6, 0.02, 0.16), water, 0.75, 0.07 + 0.09 * Math.max(fill, 0.05), -1.1, g);
  trough.name = 'trough';
  add(BOX(0.4, 0.12, 0.3), M(C.thatch), 0.9, 0.06, 0.6, still);                      // hay
  bake(still);
  const animals = grp(0, 0, 0, g); animals.name = 'animals';
  [[-0.15, 0.5, 0.6], [0.45, -0.4, -2.2]].forEach(([x, z, ry]) => { const a = goat(); a.position.set(x, 0, z); a.rotation.y = ry; a.userData.kind = 'goat'; animals.add(a); });
  [[-0.9, 0.7], [-0.6, 1.0], [0.3, 0.9], [-1.05, 0.25]].forEach(([x, z], i) => { const a = hen(); a.position.set(x, 0, z); a.rotation.y = i * 1.7; a.userData.kind = 'hen'; animals.add(a); });
  return g;
}

export function field(o: ModelOpts = {}): THREE.Group {
  const g = grp(), dry = Math.max(0, Math.min(1, o.dry ?? 0));
  const leaf = '#' + new THREE.Color(C.leaf).lerp(new THREE.Color('#C9B24A'), dry).getHexString();
  const soil = '#' + new THREE.Color(C.soil).lerp(new THREE.Color('#B89870'), dry).getHexString();
  add(BOX(2.8, 0.08, 1.8), M(soil), 0, 0.04, 0, g);
  for (let r = 0; r < 4; r++) {
    const z = -0.66 + r * 0.44;
    add(BOX(2.6, 0.05, 0.16), M('#6A4428'), 0, 0.1, z, g);
    for (let i = 0; i < 7; i++) {
      const x = -1.15 + i * 0.38;
      if (o.crop === 'wheat') { add(CYL(0.012, 0.012, 0.3, 4), M('#C9B24A'), x - 0.06, 0.25, z, g); add(CYL(0.012, 0.012, 0.3, 4), M('#C9B24A'), x + 0.06, 0.25, z, g); add(CYL(0.03, 0.02, 0.08, 5), M('#E2C25C'), x, 0.42, z, g); continue; }
      if (o.crop === 'beans') { add(SPH(0.1, 6, 4), M(leaf), x, 0.2, z, g).scale.set(1, 1.4, 1); add(CYL(0.012, 0.012, 0.08, 4), M('#7FB04F'), x + 0.06, 0.2, z + 0.04, g); continue; }
      if (o.crop === 'tomato') { add(CYL(0.012, 0.012, 0.42, 4), M(C.logD), x, 0.26, z, g); add(SPH(0.09, 6, 4), M(leaf), x, 0.28, z, g); add(SPH(0.035, 6, 4), M('#E53935'), x + 0.06, 0.24, z + 0.05, g); continue; }
      add(CONE(0.07, 0.18 - dry * 0.07, 4), M(leaf), x, 0.2 - dry * 0.035, z, g);
      add(CONE(0.03, 0.06, 4), M(C.carrot), x, 0.11, z, g).rotation.x = Math.PI;
    }
  }
  // a fence on the back and a scarecrow
  add(BOX(2.8, 0.04, 0.04), M(C.log), 0, 0.25, -0.88, g);
  [-1.35, 0, 1.35].forEach((x) => add(CYL(0.035, 0.04, 0.35, 6), M(C.logD), x, 0.17, -0.88, g));
  return bake(g) as THREE.Group;
}

export function well(): THREE.Group {
  const g = grp();
  add(CYL(0.36, 0.38, 0.38, 12, true), M(C.stone), 0, 0.19, 0, g);
  add(TOR(0.36, 0.05, 6, 14), M(C.stoneD), 0, 0.38, 0, g).rotation.x = Math.PI / 2;
  add(CYL(0.3, 0.3, 0.02, 12), M('#2E6F8E'), 0, 0.2, 0, g);
  [-0.33, 0.33].forEach((x) => add(BOX(0.06, 0.75, 0.06), M(C.logD), x, 0.55, 0, g));
  add(CYL(0.04, 0.04, 0.72, 6), M(C.log), 0, 0.78, 0, g).rotation.z = Math.PI / 2;
  const roof = add(CONE(0.55, 0.3, 4), M(C.thatch), 0, 1.06, 0, g); roof.rotation.y = Math.PI / 4;
  add(CYL(0.07, 0.06, 0.1, 8), M(C.metal), 0.1, 0.55, 0, g);                          // bucket
  return bake(g) as THREE.Group;
}

export function tank(o: ModelOpts = {}): THREE.Group {
  const t = o.tank ?? { cap: 100, tall: false, fill: 0, lean: 0, broken: false };
  const g = grp(), sh = t.broken ? 0 : t.tall ? 1.2 : 0.6, big = t.cap > 100 ? 1.25 : 1, r = 0.29 * big, hgt = 0.6 * big;
  const stand = grp(0, 0, 0, g);
  if (t.broken) {                                    // a cracked stand: broken legs on the ground
    [[-0.3, 0.1, 0.9], [0.25, -0.2, -0.6], [0.05, 0.3, 1.3]].forEach(([x, z, ry]) => { const l = add(BOX(0.07, 0.07, 0.6), M(C.logD), x, 0.04, z, stand); l.rotation.y = ry; });
  } else {
    [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(([x, z]) => add(BOX(0.07, sh, 0.07), M(C.logD), x, sh / 2, z, stand));
    for (let y = 0.3; y < sh; y += 0.45) { add(BOX(0.6, 0.05, 0.05), M(C.log), 0, y, 0.25, stand); add(BOX(0.6, 0.05, 0.05), M(C.log), 0, y, -0.25, stand); }
    add(RB(0.66 * big, 0.06, 0.66 * big, 0.02), M(C.plank), 0, sh + 0.02, 0, stand);
  }
  const top = part(grp(0, sh + 0.05, 0, g));
  top.rotation.z = (t.lean ?? 0) * 0.18;
  add(CYL(r, r, hgt, 14, true), M(C.barrel, { side: THREE.DoubleSide }), 0, hgt / 2, 0, top);
  add(CYL(r, r, 0.02, 14), M('#4A7350'), 0, 0.01, 0, top);
  [hgt * 0.25, hgt * 0.8].forEach((y) => add(CYL(r + 0.01, r + 0.01, 0.04, 14), M(C.metal), 0, y, 0, top));
  const f = Math.max(0, Math.min(1, t.fill));
  if (f > 0) { const wm = new THREE.MeshStandardMaterial({ color: C.water, roughness: 0.2, emissive: '#1E6F99', emissiveIntensity: 0.25 }); wm.userData.keep = true; add(CYL(r - 0.02, r - 0.02, hgt * f, 14), wm, 0, (hgt * f) / 2 + 0.02, 0, top); }
  add(CYL(0.03, 0.03, 0.2, 6), M(C.metal), r + 0.02, 0.12, 0, top).rotation.z = Math.PI / 2;  // tap
  return bake(g) as THREE.Group;
}

/** A pipe tile: a joint in the middle and an arm toward each joined neighbour; blue tint when water flows. */
export function pipe(o: ModelOpts = {}): THREE.Group {
  const g = grp(), m = M(o.wet ? '#5FA8C8' : '#9AA3A8'), arms = o.arms ?? [false, false, false, false];
  add(SPH(0.1, 8, 6), m, 0, 0.1, 0, g);
  ([[0.25, 0, 'x'], [-0.25, 0, 'x'], [0, 0.25, 'z'], [0, -0.25, 'z']] as [number, number, string][]).forEach(([x, z, a], i) => {
    if (!arms[i]) return;
    const c = add(CYL(0.065, 0.065, 0.5, 8), m, x, 0.1, z, g);
    if (a === 'x') c.rotation.z = Math.PI / 2; else c.rotation.x = Math.PI / 2;
  });
  if (!arms.some(Boolean)) add(CYL(0.065, 0.065, 0.6, 8), m, 0, 0.1, 0, g).rotation.z = Math.PI / 2;
  return bake(g) as THREE.Group;
}

/** The workshop: a plank shed with an open front, a workbench with a clamp, tools hung on the back wall. */
export function shed(): THREE.Group {
  const g = grp();
  add(RB(1.8, 0.1, 1.8, 0.03), M(C.plank), 0, 0.05, 0, g);                        // floor
  add(RB(1.8, 0.9, 0.08, 0.02), M(C.log), 0, 0.55, -0.86, g);                      // back wall
  [-0.86, 0.86].forEach((x) => add(RB(0.08, 0.9, 1.8, 0.02), M(C.logD), x, 0.55, 0, g));
  const roof = add(RB(2.05, 0.08, 2.1, 0.02), M('#8E5B3A'), 0, 1.08, 0.02, g); roof.rotation.x = -0.18;
  add(RB(1.0, 0.07, 0.4, 0.02), M(C.plank), 0.1, 0.45, -0.55, g);                  // workbench
  [[-0.32, -0.38], [0.52, -0.38], [-0.32, -0.72], [0.52, -0.72]].forEach(([x, z]) => add(BOX(0.06, 0.4, 0.06), M(C.logD), x, 0.22, z, g));
  add(BOX(0.12, 0.1, 0.1), M(C.metal), 0.45, 0.53, -0.45, g);                       // clamp
  add(BOX(0.6, 0.04, 0.12), M('#E8C88E'), 0.0, 0.5, -0.5, g);                       // plank on the bench
  add(BOX(0.28, 0.08, 0.02), M(C.metal), -0.35, 0.8, -0.8, g);                      // saw on the wall
  add(BOX(0.04, 0.22, 0.02), M(C.logD), 0.05, 0.78, -0.8, g);                       // hammer handle
  add(BOX(0.12, 0.05, 0.03), M(C.metal), 0.05, 0.89, -0.8, g);
  add(SPH(0.07, 8, 6), M('#FFD54F'), 0.45, 0.82, -0.78, g);                         // goggles and gloves hook
  add(BOX(0.1, 0.12, 0.03), M('#FF8A65'), 0.62, 0.78, -0.8, g);
  [[-0.55, 0.45], [-0.45, 0.6]].forEach(([x, z]) => add(CYL(0.05, 0.05, 0.9, 6), M('#9CB85A'), x, 0.12, z, g).rotation.z = Math.PI / 2); // bamboo poles
  return bake(g) as THREE.Group;
}

/**
 * The child's hut: any joined floor shape. Log walls rise row by row as logs arrive (0.72 of model wall stands for
 * the 2 m real wall), with the door and windows where the child put them. The roof is a hip roof found from the shape
 * itself: each point is as high as its distance from the nearest wall x tan(slope), so an L or a T gets proper
 * ridges and valleys. Thatch goes on from the eaves up. The roof is a separate part, so it can lift off.
 */
export const WALL_H = 0.72;
export function house(hs: HouseLook): THREE.Group {
  const g = grp(), ROWS = 6, gap = WALL_H / ROWS, ox = -hs.w / 2, oz = -hs.d / 2, IN = 0.12;
  const door = hs.door ?? defaultDoor(hs), wins = new Set(hs.wins ?? []), edges = edgesOf(hs);
  for (const [i, j] of cellsOf(hs)) for (let k = 0; k < 3; k++) add(BOX(0.99, 0.08, 0.31), M(k % 2 ? C.plank : '#B98A54'), ox + i + 0.5, 0.04, oz + j + 0.17 + k * 0.33, g);
  const rows = Math.round(ROWS * Math.min(1, hs.walls));
  for (const e of edges) {
    const [sx, sz] = STEP[e.s], flat = sz !== 0;                                       // flat = the wall runs east-west
    const px = ox + e.i + 0.5 + sx * (0.5 - IN), pz = oz + e.j + 0.5 + sz * (0.5 - IN), key = edgeKey(e);
    // at an inner corner the wall runs a little further, to meet the next one
    const ext = (sg: number) => { const ax = flat ? sg : 0, az = flat ? 0 : sg; return hasCell(hs, e.i + ax, e.j + az) && hasCell(hs, e.i + ax + sx, e.j + az + sz) ? IN + 0.07 : 0; };
    const a = -0.5 - ext(-1), b = 0.5 + ext(1);
    const log = (from: number, to: number, y: number, c: string) => {
      const m = add(CYL(0.065, 0.065, to - from, 7), M(c), px + (flat ? (from + to) / 2 : 0), y, pz + (flat ? 0 : (from + to) / 2), g);
      if (flat) m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2;
    };
    /** Stone house: the lowest rows are blocks of limestone. */
    const block = (from: number, to: number, i: number) => {
      const n = Math.max(1, Math.round((to - from) / 0.24)), L = (to - from) / n;
      for (let k = 0; k < n; k++) { const at = from + (k + 0.5) * L, o = add(RB(L - 0.015, gap - 0.01, 0.17, 0.02), M((k + i + e.i) % 2 ? '#E4DCC8' : '#CFC5AE'), px + (flat ? at : 0), 0.13 + i * gap, pz + (flat ? 0 : at), g); if (!flat) o.rotation.y = Math.PI / 2; }
    };
    const isDoor = key === door, isWin = wins.has(key) && !isDoor;
    for (let i = 0; i < rows; i++) {
      if (hs.stone && i < 2) { if (isDoor) { block(a, -0.26, i); block(0.26, b, i); } else block(a, b, i); continue; }
      const y = 0.14 + i * gap + (flat ? 0 : gap / 2 - 0.02), c = (i + (flat ? 0 : 1)) % 2 ? C.log : C.logD;
      if ((isDoor && i < 5) || (isWin && (i === 2 || i === 3))) { const o = isDoor ? 0.26 : 0.2; log(a, -o, y, c); log(o, b, y, c); }
      else log(a, b, y, c);
    }
    if (rows < ROWS) continue;
    const out = (o: number, y: number, along: number, w: number, h: number, t: number, c: string) =>
      add(BOX(flat ? w : t, h, flat ? t : w), M(c), px + sx * o + (flat ? along : 0), y, pz + sz * o + (flat ? 0 : along), g);
    if (isDoor) { out(0.03, 0.36, 0, 0.5, 0.56, 0.05, '#5B3A1E'); out(0.065, 0.36, 0.15, 0.05, 0.05, 0.03, '#C9A23F'); out(0.02, 0.67, 0, 0.62, 0.06, 0.12, C.logD); }
    if (isWin) { for (const s of [-1, 1]) out(0.07, 0.43, s * 0.3, 0.17, 0.27, 0.03, '#4F7A6B'); out(0.03, 0.285, 0, 0.44, 0.04, 0.12, C.plank); }
  }
  // the woodpile shrinks as the walls rise
  const pile = Math.max(0, Math.round(6 * (1 - hs.walls)));
  for (let i = 0; i < pile; i++) add(CYL(0.07, 0.07, 0.9, 8), M(C.log), hs.w / 2 + 0.45, 0.08 + Math.floor(i / 3) * 0.13, -0.3 + (i % 3) * 0.16, g).rotation.z = Math.PI / 2;
  if (hs.stone) {                                            // a clay chimney against the back wall
    const [ci, cj] = cellsOf(hs)[0], x = ox + ci + 0.25, z = oz + cj - 0.16;
    for (let k = 0; k < 8; k++) add(RB(0.3 - k * 0.008, 0.2, 0.26, 0.03), M(k % 2 ? '#B5623A' : '#C97648'), x, 0.12 + k * 0.2, z, g);
    add(RB(0.36, 0.06, 0.32, 0.02), M('#8E4B2B'), x, 1.7, z, g);
  }
  if (hs.walls >= 1) { const r = roofOf(hs); r.position.y = 0.14 + ROWS * gap - 0.02; r.name = 'roof'; g.add(part(r)); }
  return bake(g) as THREE.Group;
}

/** The hip roof over any floor shape: a fine grid of points, each at its distance from the eaves x tan(slope). */
function roofOf(hs: HouseLook): THREE.Group {
  const g = grp(), OVER = 0.24, q = 0.125, tan = Math.tan((hs.pitch * Math.PI) / 180), ox = -hs.w / 2, oz = -hs.d / 2, th = 0.05 + 0.04 * hs.layers;
  const nx = Math.round((hs.w + 2) / q), nz = Math.round((hs.d + 2) / q), D: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) D.push(depthAt(hs, i * q - 1 + 1e-6, j * q - 1 + 1e-6) + OVER);
  const at = (i: number, j: number) => D[j * (nx + 1) + i], top = Math.max(...D), full = hs.roof >= 1, limit = full ? Infinity : top * Math.min(1, hs.roof);
  // rafters: one up from the middle of every wall, to the ridge
  if (!full) for (const e of edgesOf(hs)) {
    const [sx, sz] = STEP[e.s], x0 = e.i + 0.5 + sx * 0.5, z0 = e.j + 0.5 + sz * 0.5;
    let t = 0; while (t < 4 && depthAt(hs, x0 - sx * (t + 0.25) + 1e-6, z0 - sz * (t + 0.25) + 1e-6) > t + 0.2) t += 0.25;
    const run = t + OVER, len = run / Math.cos(Math.atan(tan));
    const m = add(CYL(0.028, 0.034, len, 5), M(C.logD), ox + x0 - sx * (t - run / 2), (run * tan) / 2, oz + z0 - sz * (t - run / 2), g);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-sx * run, run * tan, -sz * run).normalize());
  }
  if (hs.roof <= 0.02) return bake(g) as THREE.Group;
  const tones = [C.thatch, '#D3A64C', C.thatchD], P: number[][] = [[], [], []];
  const v = (i: number, j: number): [number, number, number] => [ox + i * q - 1, at(i, j) * tan + th, oz + j * q - 1];
  const ok = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < nz && [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)].every((x) => x >= -1e-3 && x <= limit + 0.13);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!ok(i, j)) continue;
    const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), d = v(i + 1, j + 1), mid = (at(i, j) + at(i + 1, j + 1)) / 2;
    const course = Math.floor(mid / 0.25 + hash(i * 91 + j * 17) * 0.5), out = P[mid < 0.14 ? 2 : course % 2 ? 1 : 0];
    if (Math.abs(a[1] - d[1]) <= Math.abs(b[1] - c[1])) out.push(...a, ...c, ...d, ...a, ...d, ...b); else out.push(...a, ...c, ...b, ...b, ...c, ...d);
    const rim = (ni: number, nj: number, p: [number, number, number], r: [number, number, number]) => { if (!ok(ni, nj)) { const lo = (w: [number, number, number]) => [w[0], w[1] - th - 0.02, w[2]] as const; P[2].push(...p, ...lo(p), ...r, ...r, ...lo(p), ...lo(r)); } };
    rim(i, j + 1, d, c); rim(i, j - 1, a, b); rim(i + 1, j, b, d); rim(i - 1, j, c, a);
  }
  P.forEach((pos, k) => {
    if (!pos.length) return;
    const geom = new THREE.BufferGeometry(); geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geom.computeVertexNormals();
    add(geom, M(tones[k], { side: THREE.DoubleSide }), 0, 0, 0, g);
  });
  return bake(g) as THREE.Group;
}

/** A piece of furniture inside the hut (half-metre squares; sizes from interior.ts). */
export function pieceModel(p: Piece, hs: Shape): THREE.Group {
  const g = grp(), l = p.l / 2 - 0.06, w = p.w / 2 - 0.06, wood = M('#9A6A3C'), woodD = M('#7A4F2A');
  switch (p.kind) {
    case 'bed': add(RB(l, 0.1, w, 0.03), wood, 0, 0.09, 0, g); add(RB(l - 0.06, 0.08, w - 0.06, 0.03), M(C.thatch), 0, 0.17, 0, g);
      add(RB(l * 0.62, 0.05, w - 0.02, 0.02), M('#B5483A'), l * 0.17, 0.215, 0, g); add(RB(0.16, 0.07, w * 0.7, 0.03), M('#F4ECD8'), -l / 2 + 0.13, 0.235, 0, g); add(BOX(0.05, 0.26, w), woodD, -l / 2, 0.17, 0, g); break;
    case 'table': add(RB(l, 0.05, w, 0.02), wood, 0, 0.29, 0, g); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(CYL(0.022, 0.026, 0.27, 6), woodD, a * (l / 2 - 0.05), 0.14, b * (w / 2 - 0.05), g);
      add(CYL(0.05, 0.035, 0.05, 10), M('#C98F4D'), l * 0.2, 0.34, 0, g); add(CYL(0.02, 0.02, 0.07, 6), M('#F4ECD8'), -l * 0.2, 0.35, 0.04, g); break;
    case 'stool': add(CYL(0.13, 0.13, 0.05, 10), wood, 0, 0.18, 0, g); for (let i = 0; i < 3; i++) add(CYL(0.016, 0.02, 0.17, 5), woodD, Math.cos(i * 2.1) * 0.08, 0.09, Math.sin(i * 2.1) * 0.08, g); break;
    case 'shelf': for (const y of [0.12, 0.3, 0.48]) add(BOX(l, 0.03, w), wood, 0, y, 0, g); for (const s of [-1, 1]) add(BOX(0.03, 0.56, w), woodD, s * (l / 2 - 0.015), 0.28, 0, g);
      ['#B5483A', '#4F7A6B', '#C9A23F', '#5C7FA8'].forEach((c, i) => add(BOX(0.05, 0.12, w * 0.6), M(c), -l / 2 + 0.09 + i * 0.065, 0.375, 0, g)); add(CYL(0.06, 0.05, 0.09, 8), M('#C98F4D'), l * 0.2, 0.18, 0, g); break;
    case 'rug': add(BOX(l, 0.014, w), M('#A8503C'), 0, 0.09, 0, g); add(BOX(l * 0.8, 0.018, w * 0.76), M('#E2B85C'), 0, 0.09, 0, g); add(BOX(l * 0.55, 0.022, w * 0.5), M('#4F7A6B'), 0, 0.09, 0, g); break;
    case 'lamp': add(CYL(0.09, 0.11, 0.16, 10), woodD, 0, 0.12, 0, g); add(CYL(0.05, 0.07, 0.05, 10), M('#C9A23F'), 0, 0.22, 0, g); add(SPH(0.05, 8, 6), M('#FFE9A8', { emissive: '#FFC04D', emissiveIntensity: 1 }), 0, 0.28, 0, g); break;
    case 'petbed': add(CYL(0.2, 0.22, 0.07, 14), M('#A8773C'), 0, 0.1, 0, g); add(CYL(0.15, 0.15, 0.075, 14), M('#F0D9A8'), 0, 0.105, 0, g); break;
  }
  g.position.set(-hs.w / 2 + p.x / 2 + (p.r ? p.w : p.l) / 4, 0.04, -hs.d / 2 + p.z / 2 + (p.r ? p.l : p.w) / 4);
  if (p.r) g.rotation.y = -Math.PI / 2;
  return g;
}

/**
 * The lean-to of night 1: a ridge pole on two forked posts, branches leaned on it at about 60 degrees
 * (steep, so rain runs off), in 4 sections; then leaves and grass on top. `parts` fill 0..1. Centred on 2 x 2.
 */
export function leanto(parts: number[] = [1, 1, 1, 1], leaves = true, fire = true): THREE.Group {
  const g = grp(), H = 0.95, ang = (60 * Math.PI) / 180, run = H / Math.tan(ang), zr = 0.35, len = H / Math.sin(ang) + 0.1;
  [-0.88, 0.88].forEach((x) => { add(CYL(0.045, 0.05, H + 0.1, 6), M(C.logD), x, (H + 0.1) / 2, zr, g); add(CYL(0.02, 0.02, 0.18, 5), M(C.logD), x + 0.05, H + 0.08, zr, g).rotation.z = -0.5; });
  add(CYL(0.05, 0.05, 1.95, 7), M(C.log), 0, H, zr, g).rotation.z = Math.PI / 2;                     // ridge pole
  parts.forEach((f, s) => {
    const n = Math.round(5 * Math.min(1, f));
    for (let i = 0; i < n; i++) {
      const x = -0.84 + s * 0.42 + 0.04 + i * 0.085;
      const b = add(CYL(0.032, 0.04, len, 5), M(i % 2 ? C.log : C.logD), x, H / 2, zr - run / 2, g); b.rotation.x = -(Math.PI / 2 - ang);
    }
  });
  if (leaves) {
    const l = add(BOX(1.9, 0.09, len * 0.92), M(C.leafD), 0, H / 2 + 0.06, zr - run / 2 - 0.05, g); l.rotation.x = -(Math.PI / 2 - ang);
    const t = add(BOX(1.94, 0.05, len * 0.5), M(C.thatchD), 0, H * 0.75 + 0.07, zr - run * 0.25 - 0.06, g); t.rotation.x = -(Math.PI / 2 - ang);
  }
  // a bed of dry grass inside
  add(RB(1.5, 0.05, 0.5, 0.02), M(C.thatch), 0, 0.03, zr - run / 2 + 0.05, g);
  if (fire) {
    [0, 1, 2].forEach((i) => add(CYL(0.03, 0.03, 0.35, 6), M(C.logD), 1.2, 0.05, 1.3, g).rotation.set(Math.PI / 2, i * 1.05, 0));
    for (let i = 0; i < 6; i++) add(SPH(0.06, 5, 4), M(C.stoneD), 1.2 + Math.cos(i) * 0.2, 0.03, 1.3 + Math.sin(i) * 0.2, g);
  }
  return bake(g) as THREE.Group;
}

/** A channel tile: a ditch lined with stones, water in it when the stream reaches it; joins its neighbours. */
export function channel(o: ModelOpts = {}): THREE.Group {
  const g = grp(), arms = o.arms ?? [false, false, false, false], soil = M(C.soil), stone = M(C.stoneD), water = M(o.wet ? C.water : '#8A6A4A');
  add(BOX(0.36, 0.04, 0.36), soil, 0, 0.02, 0, g);
  add(BOX(0.26, 0.02, 0.26), water, 0, 0.045, 0, g);
  ([[0.32, 0, 'x'], [-0.32, 0, 'x'], [0, 0.32, 'z'], [0, -0.32, 'z']] as [number, number, string][]).forEach(([x, z, a], i) => {
    if (!arms[i]) return;
    add(BOX(a === 'x' ? 0.36 : 0.36, 0.04, a === 'x' ? 0.36 : 0.36), soil, x, 0.02, z, g);
    add(BOX(a === 'x' ? 0.4 : 0.26, 0.02, a === 'x' ? 0.26 : 0.4), water, x, 0.045, z, g);
  });
  [[-0.2, -0.2], [0.2, 0.2], [0.2, -0.2], [-0.2, 0.2]].forEach(([x, z]) => add(SPH(0.05, 5, 4), stone, x, 0.04, z, g));
  return bake(g) as THREE.Group;
}

/** The raft: five pine logs tied with rope, a short mast and a paddle. Centred on 1 x 2. */
export function raft(): THREE.Group {
  const g = grp();
  for (let i = 0; i < 5; i++) add(CYL(0.08, 0.08, 1.6, 8), M(i % 2 ? C.log : C.logD), -0.32 + i * 0.16, 0.09, 0, g).rotation.x = Math.PI / 2;
  [-0.55, 0.55].forEach((z) => add(BOX(0.82, 0.04, 0.06), M('#8A6A2E'), 0, 0.18, z, g));
  add(CYL(0.025, 0.025, 0.8, 6), M(C.logD), 0, 0.55, -0.2, g);
  add(BOX(0.02, 0.4, 0.36), M(C.sail), 0.02, 0.62, -0.05, g);
  const p = add(BOX(0.05, 0.03, 0.7), M(C.plank), 0.3, 0.2, 0.3, g); p.rotation.y = 0.3;
  return bake(g) as THREE.Group;
}

/** A small earth-and-stone dam across the stream (thick at the bottom, a low spillway notch) and its pond. */
export function dam(): THREE.Group {
  const g = grp();
  add(BOX(1.1, 0.22, 0.34), M(C.stoneD), 0, 0.11, 0, g);
  add(BOX(1.0, 0.14, 0.2), M(C.stone), 0, 0.29, 0, g);
  add(BOX(0.22, 0.06, 0.36), M(C.water), 0, 0.37, 0, g);                       // the spillway notch
  const pond = add(CYL(0.85, 0.85, 0.04, 16), M(C.water, { roughness: 0.3 }), 0, 0.12, -0.75, g); pond.scale.z = 0.8;
  return bake(g) as THREE.Group;
}

export const BUILD: Record<Kind, (o?: ModelOpts) => THREE.Group> = { hut, pen, field, well, tank, pipe, shed, channel, raft, leanto: () => leanto([1, 1, 1, 1], true, false) };

/* ---------- decoration ---------- */
export function tree(seed: number, pine: boolean): THREE.Group {
  const g = grp(), s = 0.75 + hash(seed) * 0.5;
  add(CYL(0.06 * s, 0.09 * s, 0.5 * s, 6), M(C.trunk), 0, 0.25 * s, 0, g);
  if (pine) {
    add(CONE(0.36 * s, 0.6 * s, 7), M(C.leafD), 0, 0.65 * s, 0, g);
    add(CONE(0.27 * s, 0.5 * s, 7), M(C.leafD), 0, 0.95 * s, 0, g);
  } else {                                   // round tree
    add(SPH(0.34 * s, 8, 6), M(C.leaf), 0, 0.72 * s, 0, g);
    add(SPH(0.24 * s, 8, 6), M(C.leaf), 0.18 * s, 0.6 * s, 0.1 * s, g);
  }
  return g;
}

export function palm(seed: number): THREE.Group {
  const g = grp(), s = 1.25 + hash(seed) * 0.5, lean = (hash(seed + 3) - 0.5) * 0.9 + 0.15, n = 9;
  const at = (k: number) => ({ x: lean * k * k * 0.55 * s, y: k * 1.25 * s });
  for (let i = 0; i < n; i++) {                                                   // a ringed trunk that curves towards the light
    const a = at(i / n), b = at((i + 1) / n), l = Math.hypot(b.x - a.x, b.y - a.y), r = 0.075 - i * 0.004;
    add(CYL(r * 0.86, r * 1.12, l * 1.12, 7), M(i % 2 ? '#8A6B48' : '#9C7C56'), (a.x + b.x) / 2, (a.y + b.y) / 2, 0, g).rotation.z = -Math.atan2(b.x - a.x, b.y - a.y);
  }
  const top = at(1), leaves = 9;
  for (let i = 0; i < leaves; i++) add(frond(), M(i % 3 ? '#6FA63C' : '#558B35', { side: THREE.DoubleSide }), top.x, top.y - 0.02, 0, g).rotation.set(0, (i / leaves) * 6.283 + hash(seed + i) * 0.4, (i % 2 ? 0.28 : -0.12) + hash(seed + i * 3) * 0.2, 'YXZ');
  [0, 2.1, 4.2].forEach((a) => add(SPH(0.055, 7, 5), M('#6B4A2A'), top.x + Math.cos(a) * 0.07, top.y - 0.08, Math.sin(a) * 0.07, g));
  return g;
}
let FROND: THREE.BufferGeometry | null = null;
/** One palm leaf: a drooping spine with cut leaflets on both sides. */
function frond(): THREE.BufferGeometry {
  if (FROND) return FROND;
  const P: number[] = [], n = 9, L = 0.95, sp = (k: number) => [k * L, 0.24 * Math.sin(k * 2.2) - k * k * 0.42, 0];
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
    const a = sp(i / n), b = sp((i + 0.85) / n), k = (i + 0.5) / n, w = 0.24 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.12)), tip = [a[0] + 0.17, a[1] - w * 0.45, sd * w];
    const tri = sd > 0 ? [a, tip, b] : [a, b, tip]; for (const v of tri) P.push(...v);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return (FROND = g);
}

export function rock(seed: number): THREE.Group {
  const g = grp(), s = 0.12 + hash(seed) * 0.12;
  add(SPH(s, 5, 4), M(C.stone), 0, s * 0.5, 0, g).scale.set(1.3, 0.8, 1);
  return g;
}

export function boat(): THREE.Group {
  const g = grp();
  add(RB(0.5, 0.22, 1.3, 0.1), M('#8B5A2B'), 0, 0.14, 0, g);
  add(RB(0.4, 0.06, 1.1, 0.04), M(C.plank), 0, 0.24, 0, g);
  const mast = add(CYL(0.025, 0.025, 0.9, 6), M(C.logD), 0, 0.6, 0.1, g); mast.rotation.z = 0.5;
  const sail = add(BOX(0.02, 0.45, 0.4), M(C.sail), 0.18, 0.62, 0.1, g); sail.rotation.z = 0.5;
  g.rotation.z = 0.18;                       // washed up, a bit tilted
  return bake(g) as THREE.Group;
}

export function springRock(): THREE.Group {
  const g = grp();
  [[0.25, -0.2], [-0.25, -0.15], [0, -0.32]].forEach(([x, z], i) => add(SPH(0.16 + i * 0.03, 6, 4), M(C.stoneD), x, 0.08, z, g));
  return bake(g) as THREE.Group;
}

/** The night-1 lean-to while it is built (4 sections of branches, then the leaves), with the branch pile and the campfire. */
export function shelter(parts: number[], roof: boolean): THREE.Group {
  const g = leanto(parts, roof, true);
  const left = Math.max(0, 6 - Math.round(parts.reduce((a, b) => a + b, 0) * 1.5));
  const pile = grp(0, 0, 0, g);
  for (let i = 0; i < left; i++) add(CYL(0.04, 0.05, 0.9, 6), M(C.log), 1.35, 0.06 + Math.floor(i / 3) * 0.09, -0.4 + (i % 3) * 0.12 + Math.floor(i / 3) * 0.06, pile).rotation.z = Math.PI / 2;
  const flame = part(grp(1.2, 0.12, 1.3, g));
  add(CONE(0.1, 0.25, 6), new THREE.MeshBasicMaterial({ color: '#FFB347' }), 0, 0.08, 0, flame);
  return bake(g) as THREE.Group;
}

/**
 * Noor's lighthouse on the hill (story "The Last Light"). A weathered stone tower with a red band, a gallery and a
 * glass lamp room. The lamp itself and its beam are separate parts: the view lights them as the story goes on.
 */
export function lighthouse(): THREE.Group & { userData: { lamp: THREE.Mesh; beam: THREE.Group } } {
  const g = grp(), S = '#E9E2D0', S2 = '#CFC6B0', R = '#B5483A', D = '#4A4038';
  add(CYL(0.6, 0.72, 0.16, 12), M('#8F8878'), 0, 0.04, 0, g);
  for (let i = 0; i < 11; i++) { const a = i * 0.571; add(SPH(0.12 + hash(i + 40) * 0.09, 6, 4), M(i % 2 ? '#8B8578' : '#9C9588'), Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7, g); }
  const at = (y: number) => 0.46 - y * 0.075;                                       // the tower narrows upwards
  for (let i = 0; i < 6; i++) { const y = 0.1 + i * 0.44; add(CYL(at(y + 0.44), at(y), 0.44, 14), M(i === 2 || i === 4 ? R : i % 2 ? S : S2), 0, y + 0.22, 0, g); }
  for (let i = 0; i < 14; i++) { const y = 0.25 + hash(i + 9) * 2.2, a = hash(i + 77) * 6.28; add(BOX(0.13, 0.07, 0.05), M(i % 3 ? S2 : '#B9AF98'), Math.cos(a) * at(y), y, Math.sin(a) * at(y), g).rotation.y = -a + Math.PI / 2; }
  add(RB(0.24, 0.42, 0.08, 0.03), M('#6B4426'), 0.27, 0.34, 0.36, g).rotation.y = 0.64;     // door
  for (const [y, a] of [[1.05, 0.3], [1.75, 1.1]] as const) { add(BOX(0.13, 0.18, 0.06), M(D), Math.sin(a) * at(y), y, Math.cos(a) * at(y), g).rotation.y = a; }
  add(CYL(0.44, 0.36, 0.1, 14), M(S2), 0, 2.78, 0, g);                                 // gallery
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; add(CYL(0.012, 0.012, 0.2, 4), M(D), Math.cos(a) * 0.4, 2.92, Math.sin(a) * 0.4, g); }
  add(TOR(0.4, 0.014, 5, 20), M(D), 0, 3.02, 0, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; add(CYL(0.018, 0.018, 0.42, 4), M(D), Math.cos(a) * 0.22, 3.04, Math.sin(a) * 0.22, g); }
  add(CONE(0.34, 0.3, 14), M(R), 0, 3.4, 0, g); add(SPH(0.05, 8, 6), M(D), 0, 3.57, 0, g);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: '#3B3A38' })); lamp.position.y = 3.04; lamp.userData.keep = true;
  const beam = part(grp(0, 3.04, 0));
  bake(g);
  g.add(lamp, beam);
  g.userData = { lamp, beam };
  g.name = 'lighthouse';
  return g as THREE.Group & { userData: { lamp: THREE.Mesh; beam: THREE.Group } };
}
