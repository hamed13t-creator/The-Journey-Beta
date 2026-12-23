import { describe, expect, it } from 'vitest';
import { SeededRandom } from '../src/core/rng';
import { newFarm, endDay, pipesFree, loadFarm, GATHER } from '../src/island/farm';
import { makeTerrain, type Placed } from '../src/island/world';
import { amountOf } from '../src/island/problems';
import { pipeProblem, bucketProblem, standProblem, POLE_M } from '../src/island/workshop';
import { makeCall, nextCall, bandFor, realLife, CALL_ORDER, DROPS_PER_L } from '../src/island/fixits';
import { CARDS, learn, dueCards, review, addDays, BOX_DAYS } from '../src/island/journal';
import { TRAILS, nextTrail } from '../src/island/library';

const STAGES = ['helper', 'builder', 'engineer', 'planner'] as const;
const P = (kind: Placed['kind'], x: number, z: number): Placed => ({ id: `${kind}${x}`, kind, x, z, r: 0 });

describe('workshop problems', () => {
  it('pipe pieces: answers match the explanation, and never use more bamboo than there is', () => {
    for (const st of STAGES) for (let s = 1; s < 40; s++) for (const bamboo of [1, 2, 5]) {
      const { p, poles, pieces } = pipeProblem(st, 3, new SeededRandom(s), bamboo);
      const a = amountOf(p, p.answer);
      expect(p.explain).toContain(String(a));
      expect(poles).toBeLessThanOrEqual(bamboo);
      expect(pieces).toBeGreaterThan(0);
      if (st === 'engineer') expect(a).toBe(Math.ceil(pieces / POLE_M));
      if (st === 'planner') expect(a).toBe(poles * POLE_M - pieces);
    }
  });
  it('bucket and stand problems have whole-number answers that appear in the explanation', () => {
    for (const st of STAGES) for (let s = 1; s < 30; s++) for (const k of ['short', 'tall'] as const) {
      for (const p of [bucketProblem(st, 3, new SeededRandom(s)), standProblem(st, 3, k, new SeededRandom(s))]) {
        const a = amountOf(p, p.answer);
        expect(Number.isInteger(a)).toBe(true);
        expect(p.explain).toContain(String(a));
      }
    }
    expect(standProblem('builder', 3, 'tall', new SeededRandom(1)).answer).toBe(12);   // 4 x 2 m + 4 x 1 m
    expect(standProblem('engineer', 3, 'short', new SeededRandom(1)).answer).toBe(4);  // 4 m of legs + 4 m of top, 2 m planks
  });
});

describe('stock', () => {
  it('each new day brings planks and bamboo; pipe pieces are counted against the pipes laid', () => {
    const t = makeTerrain(), f = newFarm();
    const next = endDay(t, [], f, 9).farm;
    expect(next.stock.planks).toBe(f.stock.planks + GATHER.planks);
    expect(next.stock.bamboo).toBe(f.stock.bamboo + GATHER.bamboo);
    expect(pipesFree(f, [P('pipe', 1, 1), P('pipe', 2, 1)])).toBe(f.stock.pipes - 2);
  });
  it('an old save without M4 fields still loads with a full stock', () => {
    const f = loadFarm({ getItem: () => JSON.stringify({ v: 1, day: 3, tanks: {} }) });
    expect(f.day).toBe(3);
    expect(f.stock.pipes).toBeGreaterThan(0);
    expect(f.calls).toEqual([]);
  });
});

describe("Oki's fix-its", () => {
  it('come one a day from day 2, only after the farm has its water, in order', () => {
    expect(nextCall([], 1, 0, true)).toBeNull();
    expect(nextCall([], 2, 0, false)).toBeNull();
    expect(nextCall([], 2, 0, true)).toBe('drip');
    expect(nextCall(['drip'], 2, 2, true)).toBeNull();
    expect(nextCall(['drip'], 3, 2, true)).toBe('joint');
    expect(nextCall(CALL_ORDER, 9, 2, true)).toBeNull();
  });
  it('always start by closing the valve, at every level', () => {
    for (const id of CALL_ORDER) for (const age of [6, 12, 17]) {
      const c = makeCall(id, bandFor(age), new SeededRandom(5));
      expect(c.safe.choices[c.safe.answer]).toMatch(/close the valve/i);
      expect(c.cards).toContain('valve');
      expect(c.problems.length).toBeGreaterThan(0);
    }
  });
  it('use the real drip size: 4,000 drips a litre', () => {
    for (let s = 1; s < 20; s++) {
      const p = makeCall('drip', 'medium', new SeededRandom(s)).problems[0];
      const perMin = Number(p.text.match(/counted (\d+)/)![1]);
      expect(p.answer).toBe((perMin * 1440) / DROPS_PER_L);
      expect(Number.isInteger(p.answer)).toBe(true);
    }
  });
  it('tell under-12s to stop and ask an adult', () => {
    expect(realLife(9)).toMatch(/ask an adult/);
    expect(realLife(11)).toMatch(/ask an adult/);
    expect(realLife(14)).toMatch(/main stop valve/);
    expect(bandFor(9)).toBe('easy'); expect(bandFor(10)).toBe('medium'); expect(bandFor(15)).toBe('advanced');
  });
});

describe('Field Journal', () => {
  it('adds a card once, due tomorrow', () => {
    const r = learn(newFarm(), 'goat', '2026-12-08');
    expect(r.isNew).toBe(true);
    expect(r.farm.journal.goat.due).toBe('2026-12-09');
    expect(learn(r.farm, 'goat', '2026-12-09').isNew).toBe(false);
    expect(learn(r.farm, 'nope', '2026-12-09').isNew).toBe(false);
  });
  it('spaces reviews out when remembered and resets when forgotten', () => {
    let c = { got: '2026-12-08', box: 0, due: '2026-12-09' };
    c = review(c, true, '2026-12-09'); expect(c).toMatchObject({ box: 1, due: addDays('2026-12-09', BOX_DAYS[1]) });
    c = review(c, true, '2026-12-11'); expect(c.box).toBe(2);
    c = review(c, false, '2026-12-15'); expect(c).toMatchObject({ box: 0, due: '2026-12-16' });
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('quizzes only due cards, oldest first', () => {
    let f = learn(newFarm(), 'goat', '2026-12-01').farm;
    f = learn(f, 'hen', '2026-12-05').farm;
    expect(dueCards(f, '2026-12-03')).toEqual(['goat']);
    expect(dueCards(f, '2026-12-08')).toEqual(['goat', 'hen']);
  });
  it('forgets cards that the game no longer has', () => {
    const f = newFarm(); f.journal = { gone: { got: '2026-12-01', box: 0, due: '2026-12-02' } };
    expect(dueCards(f, '2026-12-08')).toEqual([]);
  });
  it('every quiz has its answer among the choices and a reason', () => {
    for (const c of CARDS) { expect(c.quiz.choices[c.quiz.answer]).toBeTruthy(); expect(c.quiz.why.length).toBeGreaterThan(10); }
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length);
  });
});

describe('Library', () => {
  it('has 3 trails, each with a story, an experiment with a safety note, 3 books and a job', () => {
    expect(TRAILS.length).toBe(3);
    for (const t of TRAILS) {
      expect(t.story.length).toBeGreaterThan(2);
      expect(t.experiment.safety.length).toBeGreaterThan(10);
      expect(t.books.length).toBe(3);
      expect(t.job.text.length).toBeGreaterThan(20);
      expect(JSON.stringify(t)).not.toMatch(/https?:/);   // no web links in phase 1
    }
  });
  it('opens trails one at a time', () => {
    expect(nextTrail([])?.id).toBe('plants');
    expect(nextTrail(['plants'])?.id).toBe('tower');
    expect(nextTrail(['plants', 'tower', 'sea'])).toBeNull();
  });
});

import { logAnswer, readLog, summary } from '../src/island/log';
import { KEYS_TO_DELETE } from '../src/island/profile';
describe('answer log (M5)', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
  it('keeps answers without any name or age, and sums the last 7 days', () => {
    const st = mem(), now = new Date('2026-12-08T12:00:00Z');
    logAnswer({ t: '2026-12-08T10:00:00Z', fam: 'water', lvl: 2, ok: true, s: 12 }, st);
    logAnswer({ t: '2026-12-07T10:00:00Z', fam: 'water', lvl: 2, ok: false, s: 30 }, st);
    logAnswer({ t: '2026-11-20T10:00:00Z', fam: 'load', lvl: 3, ok: true, s: 9 }, st);
    const log = readLog(st);
    expect(Object.keys(log[0]).sort()).toEqual(['fam', 'lvl', 'ok', 's', 't']);
    expect(summary(log, 7, now)).toEqual({ water: { n: 2, right: 1 } });
  });
  it('is wiped by "delete all data"', () => {
    expect(KEYS_TO_DELETE).toContain('journey.island.log.v2');
    expect(KEYS_TO_DELETE).toContain('journey.farm.v2');
  });
});
