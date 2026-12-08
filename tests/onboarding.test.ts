import { describe, expect, it } from 'vitest';
import { startTask, nextItem, answer, isRight, startPoint, stageForAge, expectedLevel, ITEMS_PER_TASK, type TaskId, type TaskRun } from '../src/island/placement';
import { blank, loadProfile, saveProfile, cleanNickname, addPlay, minutesLeft, grownUpQuestion, localDate } from '../src/island/profile';
import { makeTerrain, shelterSpot, whyNot } from '../src/island/world';

const TASKS: TaskId[] = ['labels', 'crates', 'path', 'route'];
const play = (task: TaskId, age: number, seed: number, right: (i: number) => boolean): TaskRun => {
  let run = startTask(task, age, seed);
  for (let i = 0, item = nextItem(run); item; i++, item = nextItem(run)) run = answer(run, item, right(i), 1000);
  return run;
};

describe('placement tasks', () => {
  it('every task and level makes a valid item with the right answer among the choices', () => {
    for (const task of TASKS) for (let level = 1; level <= 5; level++) for (let seed = 1; seed < 40; seed++) {
      const item = nextItem({ ...startTask(task, 8, seed), level })!;
      expect(item.level).toBe(level);
      if (task === 'route') { expect(item.route).toHaveLength(level + 1); expect(isRight(item, item.route!)).toBe(true); continue; }
      expect(new Set(item.choices).size).toBe(item.choices.length);
      expect(item.choices.length).toBeGreaterThanOrEqual(3);
      expect(item.answer).toBeGreaterThanOrEqual(0);
      expect(isRight(item, item.answer)).toBe(true);
    }
  });
  it('the crate maths is right', () => {
    for (let seed = 1; seed < 30; seed++) {
      const it4 = nextItem({ ...startTask('crates', 8, seed), level: 4 })!;
      const [g, e] = it4.prompt.match(/\d+/g)!.map(Number);
      expect(Number(it4.choices[it4.answer])).toBe(g * e);
      const it5 = nextItem({ ...startTask('crates', 8, seed), level: 5 })!;
      const [need, have] = it5.prompt.match(/\d+/g)!.map(Number);
      expect(Number(it5.choices[it5.answer])).toBe(need - have);
    }
  });
  it('is a staircase: right goes up, a miss goes down, 4 items, same seed = same items', () => {
    const up = play('crates', 8, 5, () => true);
    expect(up.asked).toBe(ITEMS_PER_TASK);
    expect(up.best).toBe(5);
    const down = play('crates', 8, 5, () => false);
    expect(down.best).toBe(0);
    expect(down.level).toBe(1);
    expect(nextItem(startTask('path', 10, 77))).toEqual(nextItem(startTask('path', 10, 77)));
  });
  it('starts at the level expected for the age', () => {
    expect(startTask('labels', 5, 1).level).toBe(1);
    expect(startTask('labels', 9, 1).level).toBe(3);
    expect(startTask('labels', 17, 1).level).toBe(5);
    expect(expectedLevel(12)).toBe(4);
  });
});

describe('starting point', () => {
  const runs = (ok: boolean, age: number) => Object.fromEntries(TASKS.map((t) => [t, play(t, age, 3, () => ok)]));
  it('uses the stage of the age when the child does fine', () => {
    expect(startPoint(6, runs(true, 6)).stage).toBe('helper');
    expect(startPoint(9, runs(true, 9)).stage).toBe('builder');
    expect(startPoint(12, runs(true, 12)).stage).toBe('engineer');
    expect(startPoint(16, runs(true, 16)).stage).toBe('planner');
  });
  it('starts one stage lower when number sense and logic are well below the age, never below Helper', () => {
    expect(startPoint(12, runs(false, 12)).stage).toBe('builder');
    expect(startPoint(6, runs(false, 6)).stage).toBe('helper');
  });
  it('names 2 strengths and 1 area to grow', () => {
    const r = { ...runs(true, 9), route: play('route', 9, 3, () => false) };
    const s = startPoint(9, r);
    expect(s.strengths).toHaveLength(2);
    expect(s.grow).toBe('memory');
    expect(s.strengths).not.toContain('memory');
  });
  it('maps ages to stages', () => {
    expect([5, 7, 8, 10, 11, 14, 15, 20].map(stageForAge)).toEqual(['helper', 'helper', 'builder', 'builder', 'engineer', 'engineer', 'planner', 'planner']);
  });
});

describe('profile', () => {
  it('saves and loads, and survives broken data', () => {
    const mem = new Map<string, string>();
    const st = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    saveProfile({ ...blank(), nickname: 'Kiki', age: 7, step: 'shelter' }, st);
    expect(loadProfile(st)).toMatchObject({ nickname: 'Kiki', age: 7, step: 'shelter' });
    mem.set('journey.profile.v1', '{"v":1,"step":"hacked"}');
    expect(loadProfile(st).step).toBe('parent');
    mem.set('journey.profile.v1', 'nope');
    expect(loadProfile(st)).toEqual(blank());
  });
  it('accepts nicknames only', () => {
    expect(cleanNickname('  Sky  ')).toBe('Sky');
    expect(cleanNickname('Zé 2')).toBe('Zé 2');
    expect(cleanNickname('a')).toBeNull();
    expect(cleanNickname('<script>')).toBeNull();
    expect(cleanNickname('A very long real name')).toBeNull();
  });
  it('counts play time per local day', () => {
    const day1 = new Date(2026, 11, 8, 10), day2 = new Date(2026, 11, 9, 10);
    let p = { ...blank(), limitMin: 20 };
    p = addPlay(p, 5 * 60000, day1);
    expect(minutesLeft(p, day1)).toBe(15);
    expect(p.today.date).toBe(localDate(day1));
    expect(minutesLeft(p, day2)).toBe(20);
    expect(addPlay(p, 60000, day2).today.ms).toBe(60000);
  });
  it('asks grown-ups a times question in words', () => {
    const q = grownUpQuestion(() => 0.5);
    expect(q.text).toBe('eight times eight');
    expect(q.answer).toBe(64);
  });
});

describe('shelter spot', () => {
  it('is a free 2 x 2 spot near the boat', () => {
    const t = makeTerrain(), s = shelterSpot(t);
    expect(whyNot(t, [], { kind: 'hut', ...s, r: 0 })).toBeNull();
    const bx = t.boat % 24, bz = Math.floor(t.boat / 24);
    expect(Math.hypot(s.x - bx, s.z - bz)).toBeLessThan(6);
  });
});
