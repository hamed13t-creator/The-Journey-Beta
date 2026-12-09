import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../src/core/rng';
import {
  area, perimeter, logsNeeded, roofArea, thatchNeeded, tripsFor, leaks, clampSide, progress, newHouse, daysLeft,
  gatherDay, planQuestions, gatherQuestion, fixPlan, leakWhy, ROWS, LOG_TRIP_M, REED_TRIP_M2, TRIPS_PER_DAY, type Plan,
} from '../src/island/shelter';
import { footprint, whyNot, turnedSize, cleanItems, makeTerrain, KINDS } from '../src/island/world';
import { boardOf } from '../src/island/explore';

const P = (w: number, d: number, pitch: 30 | 45 | 60 = 45, layers = 2): Plan => ({ w, d, pitch, layers });

describe('S2 hut numbers (real geometry, FAO thatch rule)', () => {
  it('area, perimeter and logs: 10 rows of 20 cm logs make a 2 m wall', () => {
    expect(ROWS).toBe(10);
    expect(area(P(3, 2))).toBe(6);
    expect(perimeter(P(3, 2))).toBe(10);
    expect(logsNeeded(P(3, 2))).toBe(100);
  });
  it('a sloping roof is bigger than the floor: floor / cos(slope), rounded up', () => {
    expect(roofArea(P(2, 2, 60))).toBe(8);            // 4 / 0.5
    expect(roofArea(P(3, 3, 45))).toBe(13);           // 9 / 0.707 = 12.7
    expect(roofArea(P(2, 2, 30))).toBe(5);            // 4 / 0.866 = 4.6
    expect(thatchNeeded(P(3, 3, 45, 3))).toBe(39);
  });
  it('grass thatch leaks below 45 degrees or with one layer', () => {
    expect(leaks(P(3, 3, 30, 3))).toBe(true);
    expect(leaks(P(3, 3, 45, 1))).toBe(true);
    expect(leaks(P(3, 3, 45, 2))).toBe(false);
    expect(leaks(P(3, 3, 60, 2))).toBe(false);
    expect(fixPlan(P(3, 3, 30, 1))).toEqual(P(3, 3, 45, 2));
    expect(leakWhy(P(3, 3, 30, 2), 'engineer')).toMatch(/45°/);
    expect(leakWhy(P(3, 3, 45, 1), 'builder')).toMatch(/2 to 3 layers/);
  });
  it('sides stay between 2 and 4 m; trips round up', () => {
    expect(clampSide(1)).toBe(2); expect(clampSide(7)).toBe(4);
    expect(tripsFor(100, 8)).toBe(13);
  });
  it('a hut takes days: bigger takes longer', () => {
    const small = daysLeft(newHouse(P(2, 2))), big = daysLeft(newHouse(P(4, 4, 60, 3)));
    expect(small).toBeGreaterThanOrEqual(2);
    expect(big).toBeGreaterThan(small);
    expect(big).toBeLessThanOrEqual(7);
  });
  it('gathering brings logs until the walls are done, then reeds, never more than needed', () => {
    let hs = newHouse(P(2, 2));
    const seen: string[] = [];
    for (let i = 0; i < 10 && !progress(hs).done; i++) { const r = gatherDay(hs); seen.push(r.what); hs = r.house; }
    expect(hs.logs).toBe(logsNeeded(hs));
    expect(hs.thatch).toBe(thatchNeeded(hs));
    expect(seen).toEqual(['logs', 'logs', 'reeds']);
    expect(progress(hs)).toEqual({ walls: 1, roof: 1, done: true });
    expect(LOG_TRIP_M * TRIPS_PER_DAY).toBe(64); expect(REED_TRIP_M2 * TRIPS_PER_DAY).toBe(32);
  });
});

describe('S2 questions by stage', () => {
  const rng = () => new SeededRandom(7);
  it('helpers get none; builders perimeter and area; engineers logs and trips; planners roof', () => {
    expect(planQuestions('helper', 1, P(2, 2), rng())).toHaveLength(0);
    const b = planQuestions('builder', 2, P(3, 2), rng());
    expect(b.map((q) => q.choices![q.answer])).toEqual(['10', '6']);
    const e = planQuestions('engineer', 3, P(3, 2), rng());
    expect(e[0].answer).toBe(100);
    expect(e[1].choices![e[1].answer]).toBe('13');
    const p = planQuestions('planner', 4, P(3, 3, 60, 2), rng());
    expect(p[0].answer).toBe(18); expect(p[1].answer).toBe(36);
    for (const q of [...b, ...e, ...p]) expect(q.family).toBe('house');
  });
  it('gathering: "need, have, how many more" for builders, trips for engineers, days for planners', () => {
    const hs = { ...newHouse(P(3, 2)), logs: 64 };
    const b = gatherQuestion('builder', 3, hs, rng())!;
    expect(b.answer).toBe(36); expect(b.text).toMatch(/We need 100 m/);
    expect(gatherQuestion('builder', 2, newHouse(P(3, 2)), rng())!.text).toMatch(/today/);
    expect(gatherQuestion('engineer', 3, hs, rng())!.answer).toBe(5);
    expect(gatherQuestion('planner', 4, hs, rng())!.answer).toBe(1);
    expect(gatherQuestion('helper', 1, hs, rng())).toBeNull();
  });
});

describe('S2 drawn huts on the island grid', () => {
  const t = makeTerrain();
  it('a drawn hut covers its own size, turned too', () => {
    expect(footprint('hut', 5, 5, 0, { w: 4, d: 3 })).toHaveLength(12);
    expect(turnedSize('hut', 1, { w: 4, d: 3 })).toEqual({ w: 3, d: 4 });
    expect(turnedSize('hut', 0)).toEqual({ w: 2, d: 2 });
  });
  it('size is kept in saves and checked when placing', () => {
    const ok = [[10, 15], [9, 14], [11, 16], [8, 15]].map(([x, z]) => ({ x, z })).find((p) => whyNot(t, [], { kind: 'hut', ...p, r: 0, w: 3, d: 3 }) === null)!;
    expect(ok).toBeTruthy();
    const items = cleanItems(t, [{ id: 'hut1', kind: 'hut', x: ok.x, z: ok.z, r: 0, w: 3, d: 3 }]);
    expect(items[0]).toMatchObject({ w: 3, d: 3 });
    expect(whyNot(t, items, { kind: 'pen', x: ok.x + 2, z: ok.z + 2, r: 0 })).toBe('taken');
  });
  it('the lean-to is a kind of its own and not in the build menu', () => {
    expect(KINDS.leanto.w).toBe(2);
  });
  it('the board shows how far the hut has come', () => {
    const g = boardOf({ finds: ['woods'], shelter: 1, fireLit: true, boiled: false, tools: 0, food: 0, hutPct: 40 })[0];
    expect(g.next).toMatch(/40% built/);
  });
});
