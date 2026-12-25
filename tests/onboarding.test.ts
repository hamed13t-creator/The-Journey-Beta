import { describe, expect, it } from 'vitest';
import { BANDS, notice, levelNow, startLevel, startPoint, stageForAge, stageSoFar, isEasy, ENOUGH, type Runs, type Skill } from '../src/island/placement';
import { blank, loadProfile, saveProfile, cleanNickname, addPlay, minutesLeft, grownUpQuestion, localDate } from '../src/island/profile';
import { makeTerrain, shelterSpot, whyNot, N } from '../src/island/world';

const SKILLS: Skill[] = ['reading', 'number', 'logic', 'memory'];
const seen = (ok: (s: Skill) => boolean, age: number): Runs => { let r: Runs = {}; for (const s of SKILLS) for (let i = 0; i < 4; i++) r = notice(r, s, ok(s), { age }); return r; };

describe('levels are noticed from what the child does', () => {
  it('is a quiet staircase that stops when it has seen enough', () => {
    let r: Runs = {}; const who = { age: 9 };
    expect(levelNow(r, 'number', who)).toBe(3);
    r = notice(r, 'number', true, who); expect(levelNow(r, 'number', who)).toBe(4);
    r = notice(r, 'number', false, who); expect(levelNow(r, 'number', who)).toBe(3);
    for (let i = 0; i < 20; i++) r = notice(r, 'number', true, who);
    expect(r.crates!.asked).toBe(ENOUGH);
  });
  it('age sets the first level, and the school year moves it', () => {
    expect([5, 9, 12, 17].map((a) => startLevel(a))).toEqual([1, 3, 4, 5]);
  });
  it('pictures and voice for the youngest and for anybody who does not read alone', () => {
    expect(isEasy({ ...blank(), age: 6 })).toBe(true);
    expect(isEasy({ ...blank(), age: 9, readsAlone: 'yes' })).toBe(false);
    expect(isEasy({ ...blank(), age: 9, readsAlone: 'no' })).toBe(true);
  });
});

describe('age groups', () => {
  const stage = (id: string, runs: Runs = {}) => { const b = BANDS.find((x) => x.id === id)!; return stageSoFar(runs, { age: b.age, band: b.id }); };
  it('begin gently, and only the youngest get the easy words', () => {
    expect(BANDS.map((b) => stage(b.id))).toEqual(['helper', 'builder', 'planner', 'planner']);
    expect(BANDS.map((b) => isEasy({ age: b.age }))).toEqual([true, false, false, false]);
  });
  it('from 9 to 14 grow as soon as the player shows more, and come back when it was too much', () => {
    const who = { age: 10, band: '9-14' }; let r = notice({}, 'logic', true, who); expect(stage('9-14', r)).toBe('engineer');
    r = notice(r, 'number', false, who); expect(stage('9-14', r)).toBe('builder');
    r = notice(notice(r, 'number', true, who), 'number', true, who); expect(startPoint(10, r, undefined, new Date(), '9-14').stage).toBe('engineer');
    expect(startPoint(10, r).stage).toBe('builder');                          // an older save with an exact age stays as it is
    expect(stage('5-8', notice({}, 'logic', true, { age: 7 }))).toBe('helper');
  });
});

describe('starting point', () => {
  const runs = (ok: boolean, age: number) => seen(() => ok, age);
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
    const r = seen((k) => k !== 'memory', 9);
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
    saveProfile({ ...blank(), nickname: 'Kiki', age: 7, step: 'house' }, st);
    expect(loadProfile(st)).toMatchObject({ nickname: 'Kiki', age: 7, step: 'house' });
    mem.set('journey.profile.v3', '{"v":1,"step":"hacked"}');
    expect(loadProfile(st).step).toBe('profile');
    mem.set('journey.profile.v3', '{"v":1,"step":"parent","limitMin":30}');               // saved by an earlier version before the first page was finished
    expect(loadProfile(st)).toMatchObject({ step: 'profile', limitMin: 0 });
    mem.set('journey.profile.v3', '{"v":1,"step":"free","limitMin":30}'); expect(loadProfile(st)).toMatchObject({ step: 'free', limitMin: 30 });
    mem.set('journey.profile.v3', 'nope');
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
    const bx = t.boat % N, bz = Math.floor(t.boat / N);
    expect(Math.hypot(s.x - bx, s.z - bz)).toBeLessThan(6);
  });
});
