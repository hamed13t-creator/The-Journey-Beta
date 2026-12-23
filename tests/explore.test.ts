import { describe, it, expect } from 'vitest';
import { makeTerrain, N, idx, shelterSpot, type Placed } from '../src/island/world';
import { FINDS, FIND, FORD, reveal, fogAll, isSeen, findPath, blockedSet, canStand, findsNear, boardOf, mapQuestion, compass, bearing, newQuest, loadQuest, saveQuest, seenShare } from '../src/island/explore';
import { SeededRandom } from '../src/core/rng';

const t = makeTerrain();
const boat = { x: t.boat % N, z: (t.boat / N) | 0 };
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };

describe('finds', () => {
  it('are on land, inside the island', () => {
    for (const f of FINDS) expect(t.h[idx(f.x, f.z)], f.id).toBeGreaterThan(0);
  });
  it('the spring find is the real spring, the stream find is beside the river', () => {
    expect(idx(FIND.spring.x, FIND.spring.z)).toBe(t.spring);
    expect(t.river[idx(FIND.stream.x, FIND.stream.z)]).toBe(true);
  });
  it('every find can be reached on foot from the beach by the boat', () => {
    const b = blockedSet(t, []), from = idx(boat.x, boat.z - 1);
    for (const f of FINDS) expect(findPath(t, b, from, idx(f.x, f.z)), f.id).not.toBeNull();
  });
});

describe('walking', () => {
  const b = blockedSet(t, []);
  it('never walks on the river except the stepping stones, and crosses them straight', () => {
    const p = findPath(t, b, idx(9, 14), idx(5, 14))!;
    expect(p).toContain(FORD);
    for (const i of p) expect(canStand(t, b, i)).toBe(true);
    const k = p.indexOf(FORD);
    expect(Math.abs(p[k - 1] - p[k + 1])).toBe(2);   // west-east, not along the river
  });
  it('steps one tile at a time', () => {
    const from = idx(boat.x, boat.z - 1), p = findPath(t, b, from, idx(FIND.woods.x, FIND.woods.z))!;
    let a = from;
    for (const i of p) { expect(Math.abs((i % N) - (a % N)) + Math.abs(((i / N) | 0) - ((a / N) | 0))).toBe(1); a = i; }
  });
  it('goes round buildings and stops next to them', () => {
    const s = shelterSpot(t), items: Placed[] = [{ id: 'hut1', kind: 'hut', x: s.x, z: s.z, r: 0 }];
    const bb = blockedSet(t, items), p = findPath(t, bb, idx(s.x - 1, s.z), idx(s.x, s.z))!;
    expect(p.length).toBe(0);
    expect(bb.has(idx(s.x + 1, s.z + 1))).toBe(true);
  });
  it('cannot walk into the sea', () => {
    expect(findPath(t, b, idx(boat.x, boat.z - 1), idx(0, 0))).toBeNull();
  });
});

describe('fog', () => {
  it('starts hidden except around the boat, and walking clears it', () => {
    const q = newQuest(t);
    expect(isSeen(q.fog, t.boat)).toBe(true);
    expect(isSeen(q.fog, t.spring)).toBe(false);
    const r = reveal(q.fog, 15, 10);
    expect(isSeen(r.fog, t.spring)).toBe(true);
    expect(r.fresh.length).toBeGreaterThan(5);
    expect(reveal(r.fog, 15, 10).fresh.length).toBe(0);
    expect(seenShare(t, fogAll(true))).toBe(1);
  });
  it('finds show only when near and not under fog', () => {
    const near = findsNear(19, 18, [], fogAll(true)).map((f) => f.id);
    expect(near).toContain('fishing');
    expect(findsNear(19, 18, [], fogAll(false))).toEqual([]);
    expect(findsNear(19, 18, ['fishing'], fogAll(true)).map((f) => f.id)).not.toContain('fishing');
  });
});

describe('survival board', () => {
  const base = { finds: [] as string[], shelter: 0 as const, fireLit: false, boiled: false, tools: 0, food: 0 };
  it('starts with five unknown goals', () => {
    expect(boardOf(base).map((g) => g.state)).toEqual([0, 0, 0, 0, 0]);
  });
  it('wood found: shelter and fire are spotted; the lean-to makes shelter good for now', () => {
    const b = boardOf({ ...base, finds: ['woods'] });
    expect(b[0].state).toBe(1); expect(b[3].state).toBe(1);
    expect(boardOf({ ...base, finds: ['woods'], shelter: 1 })[0].state).toBe(2);
  });
  it('water found says to boil it', () => {
    expect(boardOf({ ...base, finds: ['stream'] })[1].next).toMatch(/boil/i);
  });
});

describe('map questions', () => {
  const from = { x: boat.x, z: boat.z, name: 'the boat' };
  const places = [FIND.woods, FIND.stream, FIND.figs];
  it('compass and bearing agree with the map (north is up)', () => {
    expect(compass(5, 5, 5, 1)).toBe('north'); expect(compass(5, 5, 9, 5)).toBe('east');
    expect(compass(5, 5, 1, 9)).toBe('south-west');
    expect(bearing(5, 5, 9, 5)).toBe(90); expect(bearing(5, 5, 5, 9)).toBe(180);
  });
  it('builders count squares: the answer is east-west plus north-south metres', () => {
    for (let s = 1; s < 20; s++) {
      const p = mapQuestion('builder', 2, from, places, new SeededRandom(s))!;
      const f = places.find((x) => p.text.includes(x.name.toLowerCase()))!;
      expect(Number(p.choices![p.answer])).toBe(Math.abs(f.x - from.x) + Math.abs(f.z - from.z));
      expect(new Set(p.choices).size).toBe(p.choices!.length);
    }
  });
  it('helpers get pictures, planners get straight lines', () => {
    const h = mapQuestion('helper', 1, from, places, new SeededRandom(3))!;
    expect(h.choices!.every((c) => [...c].length <= 2)).toBe(true);
    const p = mapQuestion('planner', 4, from, places, new SeededRandom(3))!;
    const f = places.find((x) => p.text.includes(x.name))!;
    expect(p.answer).toBe(Math.round(Math.hypot(f.x - from.x, f.z - from.z)));
  });
  it('needs at least one place', () => {
    expect(mapQuestion('builder', 2, from, [], new SeededRandom(1))).toBeNull();
  });
});

describe('quest save', () => {
  it('round-trips and rejects bad saves', () => {
    const s = mem(), q = { ...newQuest(t), finds: ['woods', 'nope'] };
    saveQuest(q, s);
    expect(loadQuest(t, s)!.finds).toEqual(['woods']);
    s.setItem('journey.quest.v2', '{"v":1,"fog":"xx","at":-4}');
    const r = loadQuest(t, s)!;
    expect(r.fog.length).toBe(N * N); expect(r.at).toBe(newQuest(t).at);
    s.setItem('journey.quest.v2', 'bad');
    expect(loadQuest(t, s)).toBeNull();
  });
  it('an older save keeps its fish and its raft', () => {
    const old = JSON.stringify({ ...newQuest(t), path: 'sea', pathStep: 2 });
    expect(loadQuest(t, { getItem: () => old })!.sea).toBe(2);
  });
});

describe('find zones', () => {
  it('the woods are found from their edge, the stream from any bank', () => {
    expect(findsNear(15, 15, [], fogAll(true), t).map((f) => f.id)).toContain('woods');
    expect(findsNear(6, 16, [], fogAll(true), t).map((f) => f.id)).toContain('stream');
    expect(findsNear(14, 12, [], fogAll(true), t).map((f) => f.id)).not.toContain('stream');
  });
});
