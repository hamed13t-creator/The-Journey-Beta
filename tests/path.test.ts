// @ts-expect-error the game has no types for Node; only this test reads files
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Body } from '../src/terrain/body';
import { Ground } from '../src/terrain/ground';
/** The black rocks beside the way to the island, as the ground was made (squares of 30 m). */
const REEFS = [{ x: 3.7, y: 3.9 }, { x: 6.3, y: 5.4 }, { x: 1.3, y: 6.1 }, { x: 4.7, y: 6.35 }, { x: 6.1, y: 6.4 }];
import { DRAUGHT } from '../src/thirdday/wind';
import { unpack, type Plan } from '../src/terrain/load';
import { path, search, straight, type No } from '../src/terrain/path';
import { DOORSTEP, HOUSE_WALLS, PIER, type Spot2 } from '../src/terrain/places';

const plan = JSON.parse(readFileSync('public/art/isle-plants.json', 'utf8')) as Plan, raw = readFileSync('public/art/isle-heights.bin'), heights = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
/** The real island with its trunks, the house and the pier (no rocks). */
const island = () => { const g = new Ground(plan.w, plan.h, plan.x0, plan.z0, heights); for (const [, x, z, s] of plan.trees) g.addPost({ x, z, r: 0.11 * s }); g.addWall({ ...HOUSE_WALLS, turn: 0, y: 5, y1: 12 }); g.addDeck({ x: PIER.x, z: PIER.z + 4, w: PIER.wide, d: 14.1, turn: 0, y: PIER.y }); g.addWall({ x: PIER.x, z: PIER.z + 5, w: PIER.wide - 0.1, d: 12, turn: 0, y: -4, y1: PIER.y - 0.02 }); return g; };
/** A body that walks along the points as the hero does. How near it comes to the end (metres). */
const walk = (g: Ground, from: Spot2, way: Spot2[]) => { const b = new Body(g, from.x, from.z); for (const [i, p] of way.entries()) for (let t = 0; t < 60 * 60; t++) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < (i === way.length - 1 ? 0.25 : 0.6)) break; b.update(1 / 60, (dx / d) * 0.8, (dz / d) * 0.8); } const e = way[way.length - 1]; return Math.hypot(b.x - e.x, b.z - e.z); };

describe('the way over the island', () => {
  it('finds a way to every place of the free days, and a body can walk it', () => {
    const g = island(), t0 = performance.now(), places: [string, Spot2][] = [['pier', { x: PIER.x, z: 108 }], ['field', { x: 13, z: 60.5 }], ['stream', { x: 46, z: 44 }], ['well', { x: -11.8, z: 45 }], ['tower', { x: -80, z: 136 }], ['workshop', { x: -62, z: 46 }], ['behind the house', { x: -30, z: 53 }], ['clay', { x: 60, z: 82 }]];
    for (const [name, to] of places) { const w = path(g, DOORSTEP, g.land(DOORSTEP.x, DOORSTEP.z), to); expect(w, name).not.toBeNull(); expect(walk(g, DOORSTEP, w!), name).toBeLessThan(0.6); } expect(performance.now() - t0).toBeLessThan(6000);
  });
  it('finds the narrow pier from wherever somebody sets out', () => {
    const g = island(), end = { x: PIER.x, z: 108.3 }; for (let i = 0; i < 8; i++) { const from = { x: DOORSTEP.x + i * 0.21, z: DOORSTEP.z + 3.4 + i * 0.17 }, w = path(g, from, g.land(from.x, from.z), end); expect(w, `${i}`).not.toBeNull(); expect(walk(g, from, w!), `${i}`).toBeLessThan(0.6); }
  });
  it('goes up to the pier from the front, not over its side, where a foot slides off', () => {
    const g = island(), boat = { x: -25.15, z: 104.2 }; g.addWall({ x: PIER.x, z: PIER.z + 5, w: PIER.wide - 0.1, d: 12, turn: 0, y: -4, y1: PIER.y - 0.02 });
    for (const from of [{ x: -50, z: 95.58 }, { x: -77.78, z: 137.74 }, { x: 0.74, z: 91.74 }, { x: 0, z: 98.12 }]) expect(walk(g, from, path(g, from, g.land(from.x, from.z), boat)!), `${from.x}`).toBeLessThan(0.6);
  });
  it('goes around the house, and straight where nothing stands in the way', () => { const g = island(), a = { x: -36, z: 67 }, b = { x: -30, z: 53 }; expect(straight(g, a, g.land(a.x, a.z), b)).toBeNull(); expect(path(g, a, g.land(a.x, a.z), b)!.length).toBeGreaterThan(1); expect(path(g, a, g.land(a.x, a.z), { x: -38, z: 70 })).toHaveLength(1); });
  it('comes as near as it can to a place that nobody can reach', () => { const g = island(), y = g.land(DOORSTEP.x, DOORSTEP.z), inside = { x: -32, z: 60 }, way = path(g, DOORSTEP, y, inside); if (way) { const e = way[way.length - 1]; expect(g.shut(e.x, e.z, g.land(e.x, e.z))).toBe(false); expect(walk(g, DOORSTEP, way)).toBeLessThan(0.6); } const top = path(g, DOORSTEP, y, { x: 0, z: -60 })!, e = top[top.length - 1]; expect(Math.hypot(e.x, e.z + 60)).toBeLessThan(60); });
  it('looks for a long way in small pieces, so that no picture has to wait', () => { const g = island(), s = search(g, DOORSTEP, g.land(DOORSTEP.x, DOORSTEP.z), { x: 0, z: -60 }); let n = 0, most = 0; for (;;) { const t = performance.now(), r = s.next(); most = Math.max(most, performance.now() - t); if (r.done) break; n++; } expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(40); expect(most).toBeLessThan(120); });
  it('keeps out of what is closed today, and says when no way leads there', () => { const g = island(), y = g.land(DOORSTEP.x, DOORSTEP.z), east: No = (x) => x > 20; expect(path(g, DOORSTEP, y, { x: 46, z: 44 }, east)).toBeNull(); expect(path(g, DOORSTEP, y, { x: -26, z: 150 })).toBeNull(); });
  it('no way on foot leads over the mountains, from neither side, not even with jumps', () => {
    const { w, h, x0, z0 } = plan, no = (p: Spot2) => Math.round(p.z - z0) * w + Math.round(p.x - x0), south = no({ x: -35, z: 70 }), north = no({ x: 56, z: -130 });
    for (const [from, to] of [[south, north], [north, south]]) { const seen = new Uint8Array(w * h), next = [from]; seen[from] = 1; while (next.length) { const a = next.pop()!; for (const b of [a - 1, a + 1, a - w, a + w]) if (b >= 0 && b < w * h && !seen[b] && heights[b] > -0.7 && heights[b] - heights[a] < 1.4) { seen[b] = 1; next.push(b); } } expect(seen[from]).toBe(1); expect(seen[to]).toBe(0); }
  });
});

describe('the sea around the island', () => {
  const deep = (x: number, z: number) => Math.max(...[[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].map(([a, b]) => sea.land(x + a, z + b))) < -DRAUGHT, sea = new Ground(plan.w, plan.h, plan.x0, plan.z0, heights);
  /** Every square metre that a boat reaches from the open sea; `shut` = something lies across the one opening in the north. */
  const reach = (shut: boolean) => {
    const seen = new Set<string>(), todo: [number, number][] = [[150, 150]], a = [55.6, -179.6], b = [73.6, -171.2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), over = (x: number, z: number) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / L ** 2)); return Math.hypot(x - a[0] - t * (b[0] - a[0]), z - a[1] - t * (b[1] - a[1])) < 1.5; };
    while (todo.length) { const [x, z] = todo.pop()!, k = `${x},${z}`; if (seen.has(k) || x < plan.x0 + 2 || z < plan.z0 + 2 || x > plan.x0 + plan.w - 3 || z > plan.z0 + plan.h - 3 || !deep(x, z) || (shut && over(x, z))) continue; seen.add(k); todo.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]); }
    return (x: number, z: number) => seen.has(`${x},${z}`);
  };
  it('there is one way into the northern bay, and no other', () => { const open = reach(false), shut = reach(true); expect(open(66, -160)).toBe(true); expect(shut(66, -160)).toBe(false); expect(shut(66, -200)).toBe(true); for (const [x, z] of [[0, -196], [-100, -135], [115, -130]]) expect(open(x, z)).toBe(false); });
  it('the rocks from the way to the island are still there later', () => { let near = 0; for (const q of REEFS) { const x = -21 + (q.x - 5) * 30, z = 110 + (8 - q.y) * 30; if (z > plan.z0 + plan.h - 10) continue; near++; let top = -9; for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) top = Math.max(top, sea.land(x + i, z + j)); expect(top).toBeGreaterThan(0.3); } expect(near).toBeGreaterThan(2); });
});
