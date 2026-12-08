import { describe, expect, it } from 'vitest';
import { makeTerrain, whyNot, footprint, wetFrom, flowsTo, cleanItems, loadItems, saveItems, idx, N, KINDS, type Placed } from '../src/island/world';

const t = makeTerrain();
const firstFree = (kind: Placed['kind'], items: Placed[] = [], level?: number) => {
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    if (level !== undefined && t.h[idx(x, z)] !== level) continue;
    if (whyNot(t, items, { kind, x, z, r: 0 }) === null) return { kind, x, z, r: 0 as const };
  }
  throw new Error('no room for ' + kind);
};

describe('island terrain', () => {
  it('is the same every time (phase 1 has one island)', () => {
    expect(makeTerrain()).toEqual(t);
  });
  it('has sea all round the edge', () => {
    for (let i = 0; i < N; i++) for (const [x, z] of [[i, 0], [0, i], [i, N - 1], [N - 1, i]]) expect(t.h[idx(x, z)]).toBe(0);
  });
  it('has shore, plain and hill', () => {
    for (const l of [1, 2, 3]) expect(t.h.filter((v) => v === l).length).toBeGreaterThan(10);
  });
  it('runs the river from the spring on the hill down to the sea, never uphill', () => {
    const p = t.riverPath;
    expect(p[0]).toBe(t.spring);
    expect(t.h[t.spring]).toBe(3);
    expect(t.h[p[p.length - 1]]).toBe(0);
    for (let k = 1; k < p.length; k++) expect(t.h[p[k]]).toBeLessThanOrEqual(t.h[p[k - 1]]);
  });
  it('puts the boat on the beach', () => {
    expect(t.h[t.boat]).toBe(1);
  });
});

describe('placement rules', () => {
  it('turning a thing swaps its width and depth', () => {
    expect(footprint('field', 0, 0, 0)).toHaveLength(6);
    const a = footprint('field', 5, 5, 1);
    expect(Math.max(...a.map(([x]) => x)) - 5 + 1).toBe(KINDS.field.d);
  });
  it('refuses the sea, the river, the boat, slopes, overlaps and the edge', () => {
    expect(whyNot(t, [], { kind: 'well', x: 0, z: 0, r: 0 })).toBe('sea');
    const rv = t.riverPath.find((i) => t.h[i] === 2)!;
    expect(whyNot(t, [], { kind: 'well', x: rv % N, z: (rv / N) | 0, r: 0 })).toBe('river');
    expect(whyNot(t, [], { kind: 'well', x: t.boat % N, z: (t.boat / N) | 0, r: 0 })).toBe('boat');
    expect(whyNot(t, [], { kind: 'pen', x: N - 2, z: 5, r: 0 })).toBe('edge');
    // a hill tile next to a plain tile: a 3-wide pen there is on a slope
    let slope = false;
    for (let z = 0; z < N && !slope; z++) for (let x = 0; x < N - 2 && !slope; x++) {
      const ls = [0, 1, 2].map((i) => t.h[idx(x + i, z)]);
      if (ls.includes(3) && ls.includes(2) && ![0, 1, 2].some((i) => t.river[idx(x + i, z)])) {
        expect(whyNot(t, [], { kind: 'field', x, z, r: 0 })).toBe('slope'); slope = true;
      }
    }
    expect(slope).toBe(true);
    const hut = { id: 'hut1', ...firstFree('hut') };
    expect(whyNot(t, [hut], { kind: 'well', x: hut.x, z: hut.z, r: 0 })).toBe('taken');
  });
  it('allows building on the hill and the plain', () => {
    expect(() => firstFree('well', [], 3)).not.toThrow();
    expect(() => firstFree('pen', [], 2)).not.toThrow();
  });
  it('limits how many of each thing a child can build', () => {
    const hut = { id: 'hut1', ...firstFree('hut') };
    const other = { kind: 'hut' as const, x: hut.x, z: hut.z, r: 0 as const };
    expect(whyNot(t, [hut], other)).toBe('limit');
    expect(whyNot(t, [hut], { ...other, id: 'hut1' })).toBeNull(); // moving the same hut is fine
  });
});

describe('water rule 1: water flows downhill', () => {
  it('flows to the same height or lower, never up', () => {
    const hill = t.spring, plain = t.riverPath.find((i) => t.h[i] === 2)!;
    expect(flowsTo(t, hill, plain)).toBe(true);
    expect(flowsTo(t, plain, hill)).toBe(false);
  });
  it('from the hill reaches the plain, from the plain never reaches the hill', () => {
    const fromHill = wetFrom(t, t.spring);
    const plain = t.riverPath.find((i) => t.h[i] === 2)!;
    expect(fromHill.has(plain)).toBe(true);
    expect([...wetFrom(t, plain)].some((i) => t.h[i] === 3)).toBe(false);
  });
});

describe('saving the layout', () => {
  it('saves and loads, dropping broken or overlapping things', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const hut: Placed = { id: 'hut1', ...firstFree('hut') };
    saveItems([hut, { ...hut, id: 'hut2' }, { id: 'x', kind: 'castle', x: 1, z: 1, r: 0 } as unknown as Placed], st);
    expect(loadItems(t, st)).toEqual([hut]);
    expect(cleanItems(t, 'nonsense')).toEqual([]);
    mem.set('journey.island.v1', '{bad json');
    expect(loadItems(t, st)).toEqual([]);
  });
});
