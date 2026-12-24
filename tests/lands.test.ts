import { describe, it, expect } from 'vitest';
import { makeTerrain, idx, N, OLD_N, shelterSpot, footprint, cleanItems, isHome, whyNot, HOME, DOOR, LIGHT, KIND_ORDER } from '../src/island/world';
import { FINDS, FIND, findPath, blockedSet, newQuest } from '../src/island/explore';
import { shapeOf, joined, edgesOf,  goodShape, defaultDoor, parseEdge, hasCell } from '../src/island/shape';
import { area, perimeter } from '../src/island/shelter';
import { fits, spotFor, comfort, bedFor, cleanPieces, PIECES } from '../src/island/interior';
import { SAIL } from '../src/island/mill';
import { RES, SITE, SITES, RECIPES, take, bagKg, canGather, canMake, make, missing, fairTake } from '../src/island/resources';

const t = makeTerrain(), q0 = newQuest(t);

describe('the bigger island', () => {
  const start = idx(t.boat % N, ((t.boat / N) | 0) - 1), blocked = blockedSet(t, []);
  it('has at least twice the land of the first one', () => {
    let old = 0, all = 0;
    for (let i = 0; i < N * N; i++) if (t.h[i]) { all++; if (i % N < OLD_N && i / N < OLD_N) old++; }
    expect(all).toBeGreaterThan(old * 1.9);
  });
  it('every place stands on land and can be walked to from the beach', () => {
    for (const f of FINDS) {
      expect(t.h[idx(f.x, f.z)], f.id).toBeGreaterThan(0);
      const near = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => findPath(t, blocked, start, idx(f.x + a, f.z + b)));
      expect(near, f.id).toBe(true);
    }
  });
  it('no two places share a tile', () => { expect(new Set(FINDS.map((f) => idx(f.x, f.z))).size).toBe(FINDS.length); });
});

describe('any house shape', () => {
  const L = shapeOf([idx(3, 3), idx(3, 4), idx(4, 4)]);
  it('keeps the painted squares, counts floor and wall', () => {
    expect(L).toMatchObject({ x: 3, z: 3 }); expect(area(L.shape)).toBe(3); expect(perimeter(L.shape)).toBe(8);
    expect(perimeter({ w: 3, d: 2 })).toBe(10); expect(edgesOf({ w: 1, d: 1 })).toHaveLength(4);
  });
  it('must be joined by sides, not corners', () => { expect(joined([idx(3, 3), idx(4, 4)])).toBe(false); expect(joined([idx(3, 3), idx(4, 3), idx(4, 4)])).toBe(true); });
  it('a turned house keeps its floor', () => {
    for (const r of [0, 1, 2, 3] as const) expect(new Set(footprint('hut', 5, 5, r, L.shape).map(String)).size).toBe(3);
  });
  it('has a door on a real wall', () => { const e = parseEdge(defaultDoor(L.shape))!; expect(hasCell(L.shape, e.i, e.j)).toBe(true); });
  it('broken saves are refused or repaired', () => {
    expect(goodShape({ w: 9, d: 9 })).toBe(false);
    const s = shelterSpot(t), it = cleanItems(t, [{ id: 'hut1', kind: 'hut', x: s.x, z: s.z, r: 0, w: 2, d: 2, cells: 'zz' }]);
    expect(it.every((p) => p.w === undefined || goodShape(p as { w: number; d: number }))).toBe(true);
  });
});

describe('furniture must fit', () => {
  const room = { w: 3, d: 3 }, door = defaultDoor(room);
  it('finds a spot and refuses overlaps and walls', () => {
    const bed = spotFor(room, door, [], 'bed', bedFor(9))!;
    expect(bed).toBeTruthy(); expect(fits(room, door, [], bed)).toBeNull();
    expect(fits(room, door, [bed], bed)).not.toBeNull();
    expect(fits(room, door, [], { ...bed, x: 99 })).not.toBeNull();
  });
  it('a taller sleeper needs a longer bed, and comfort grows with furniture', () => {
    expect(bedFor(16)).toBeGreaterThan(bedFor(5));
    const bed = spotFor(room, door, [], 'bed', bedFor(9))!;
    expect(comfort(room, [bed], 9).hearts).toBeGreaterThan(comfort(room, [], 9).hearts);
    expect(bedFor(20)).toBeLessThanOrEqual(PIECES.bed.l[1]);
  });
  it('drops rubbish from a save', () => { expect(cleanPieces(room, door, [{ kind: 'dragon', x: 0 }, null])).toEqual([]); });
});

describe('the old house and the tower on the island', () => {
  const door = idx(DOOR.x, DOOR.z), pier = idx(t.boat % N, ((t.boat / N) | 0) - 1), blocked = blockedSet(t, []);
  it('stand on flat dry land, and nobody walks through the walls', () => {
    for (let x = HOME.x; x < HOME.x + HOME.w; x++) for (let z = HOME.z; z < HOME.z + HOME.d; z++) { expect(t.h[idx(x, z)]).toBeGreaterThan(0); expect(t.river[idx(x, z)]).toBe(false); expect(blocked.has(idx(x, z)), `${x},${z}`).toBe(true); }
    expect(isHome(DOOR.x, DOOR.z)).toBe(false); expect(t.h[idx(LIGHT.x, LIGHT.z)]).toBeGreaterThan(0);
  });
  it('have a way from the pier to the door, and from the door to every place', () => {
    expect(findPath(t, blocked, pier, door)).not.toBeNull();
    for (const f of FINDS) expect(findPath(t, blocked, door, idx(f.x, f.z)), f.id).not.toBeNull();
  });
  it('are not built over', () => {
    for (const kind of KIND_ORDER) expect(whyNot(t, [], { kind, x: HOME.x + 1, z: HOME.z + 1, r: 0 }), kind).not.toBeNull();
  });
  it('no place lies inside the house', () => { for (const f of FINDS) expect(isHome(f.x, f.z), f.id).toBe(false); });
});

describe('the windmill', () => {
  it('sail sums are right', () => {
    expect(SAIL.builder.need).toBe((2 / 0.5) * (1 / 0.5)); expect(SAIL.engineer.need).toBe((2 / 0.5) * (1.5 / 0.5)); expect(SAIL.planner.need).toBe((((1 + 1.5) / 2) * 2) / 0.25);
  });
});

describe('resources of the far lands', () => {
  it('every resource has a place and a use', () => {
    for (const r of Object.keys(RES) as (keyof typeof RES)[]) { expect(Object.values(SITE)).toContain(r); expect(RECIPES.some((x) => x.cost[r]), r).toBe(true); }
    for (const s of SITES) expect(FIND[s]).toBeTruthy();
  });
  it('a bag tears when it is too full', () => {
    expect(bagKg({})).toBe(8); expect(bagKg({ made: ['basket'], donkey: true })).toBe(24);
    expect(take('stone', 2, 8)).toEqual({ got: 2, torn: false }); expect(take('stone', 3, 8)).toEqual({ got: 1, torn: true });
    for (const r of Object.keys(RES) as (keyof typeof RES)[]) expect(fairTake(r, 8)).toBeGreaterThan(0);
  });
  it('one visit a day, recipes use up what they need, oil needs the mill', () => {
    const q = { ...q0, finds: ['olives'], gathered: { olives: 3 }, res: { olives: 7 } }, oil = RECIPES.find((r) => r.id === 'oil')!;
    expect(canGather(q, 'olives', 3)).toBe(false); expect(canGather(q, 'olives', 4)).toBe(true); expect(canGather(q0, 'olives', 4)).toBe(false);
    expect(canMake(q, oil)).toBe('mill'); expect(canMake({ ...q, mill: true }, oil)).toBeNull();
    const after = make({ ...q, mill: true }, oil); expect(after.res!.olives).toBe(1); expect(after.made).toEqual(['oil']); expect(missing(q0, oil)).toEqual([['olives', 6]]);
  });
});
