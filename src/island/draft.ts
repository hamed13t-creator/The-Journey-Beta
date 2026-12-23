/** The plan of a hut on the real ground: pegs and rope, the floor squares, each wall's length, the door and the windows. */
import * as THREE from 'three';
import { BOX, CYL, M, SPH, add, bake, grp } from './kit';
import { cellsOf, edgeKey, edgesOf, STEP, type Shape, type Side } from './shape';
import { textSprite } from './sprites';

/** The hut as it is marked out on the ground: the floor squares so far, the door and the windows. */
export interface Draft { x: number; z: number; shape: Shape; door?: string; wins: string[]; labels: boolean }

export function draftModel(d: Draft): THREE.Group {
  const g = grp(), seen = new Set<string>();
  for (const [i, j] of cellsOf(d.shape)) add(BOX(0.94, 0.03, 0.94), M('#D9B878'), i + 0.5, 0.02, j + 0.5, g);
  for (const e of edgesOf(d.shape)) {
    const [sx, sz] = STEP[e.s], x = e.i + 0.5 + sx * 0.5, z = e.j + 0.5 + sz * 0.5, flat = sz !== 0, key = edgeKey(e);
    if (d.door === key) { add(BOX(flat ? 0.56 : 0.1, 0.62, flat ? 0.1 : 0.56), M('#8A5A30'), x, 0.31, z, g); add(SPH(0.03, 6, 5), M('#F2C14E'), x + (flat ? 0.17 : sx * 0.07), 0.31, z + (flat ? sz * 0.07 : 0.17), g); }
    else if (d.wins.includes(key)) add(BOX(flat ? 0.5 : 0.08, 0.3, flat ? 0.08 : 0.5), M('#6FB7D6'), x, 0.36, z, g);
    add(BOX(flat ? 1 : 0.035, 0.035, flat ? 0.035 : 1), M('#FFF3D0'), x, 0.16, z, g);
    for (const s of [-0.5, 0.5]) { const px = x + (flat ? s : 0), pz = z + (flat ? 0 : s), k = `${px},${pz}`; if (!seen.has(k)) { seen.add(k); add(CYL(0.03, 0.022, 0.3, 6), M('#7A4A26'), px, 0.12, pz, g); } }
  }
  bake(g, false);
  if (d.labels) for (const run of runsOf(d.shape)) { const [sx, sz] = STEP[run.s], t = textSprite(`${run.len} m`); t.position.set(run.x + sx * 0.42, 0.42, run.z + sz * 0.42); g.add(t); }
  return g;
}

/** Straight wall runs of a shape, with the middle and the length of each (for the labels). */
function runsOf(p: Shape): { x: number; z: number; len: number; s: Side }[] {
  const out: { x: number; z: number; len: number; s: Side }[] = [], has = new Set(edgesOf(p).map(edgeKey));
  for (const e of edgesOf(p)) {
    const [sx, sz] = STEP[e.s], ax = sz !== 0 ? 1 : 0, az = sz !== 0 ? 0 : 1;
    if (has.has(edgeKey({ i: e.i - ax, j: e.j - az, s: e.s }))) continue;                       // not the start of a run
    let len = 1; while (has.has(edgeKey({ i: e.i + ax * len, j: e.j + az * len, s: e.s }))) len++;
    out.push({ x: e.i + 0.5 + sx * 0.5 + (ax * (len - 1)) / 2, z: e.j + 0.5 + sz * 0.5 + (az * (len - 1)) / 2, len, s: e.s });
  }
  return out;
}
