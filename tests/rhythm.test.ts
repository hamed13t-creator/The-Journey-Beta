import { describe, it, expect } from 'vitest';
import { noteDid, changes, recap, morningPlan, storySoFar, addPhoto, saveAlbum, loadAlbum, addFeeling, askedToday, timeState, sleepAfterCampfire, ALBUM_MAX } from '../src/island/rhythm';
import { newQuest } from '../src/island/explore';
import { makeTerrain } from '../src/island/world';

const t = makeTerrain();
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('S5 day rhythm', () => {
  it('keeps one list per day, no repeats', () => {
    let d = noteDid(undefined, 3, 'a');
    d = noteDid(d, 3, 'a'); d = noteDid(d, 3, 'b');
    expect(d).toEqual({ day: 3, did: ['a', 'b'] });
    expect(noteDid(d, 4, 'c')).toEqual({ day: 4, did: ['c'] });
  });
  it('turns quest changes into notes and milestone photos', () => {
    const a = newQuest(t), b = { ...a, shelter: 1 as const, donkey: true, waterDone: true };
    const ch = changes(a, b);
    expect(ch.notes).toContain('met Dusty the donkey');
    expect(ch.photos.map((p) => p.id)).toEqual(['donkey', 'water']);
    expect(changes(b, b)).toEqual({ notes: [], photos: [] });
  });
  it('recaps the day simply', () => {
    expect(recap(['a', 'b', 'c'], 'Sam', false)).toBe('What a day, Sam! Today we a, b and c.');
    expect(recap(['a', 'b', 'c', 'd'], 'Sam', true)).toContain('b, c and d');
    expect(recap([], 'Sam', true)).toContain('quiet day');
    expect(recap(['found a Field Journal card: A', 'found a Field Journal card: B', 'watered the animals'], 'Sam', false)).toBe('What a day, Sam! Today we watered the animals and found 2 new Field Journal cards.');
  });
  it('plans at most 3 jobs, then the campfire', () => {
    const p = morningPlan([1, 2, 3, 4].map((i) => ({ text: `j${i}`, done: false })));
    expect(p.map((x) => x.text)).toEqual(['j1', 'j2', 'j3', 'Campfire and sleep']);
  });
  it('tells the story so far', () => {
    const q = { ...newQuest(t), finds: ['spring', 'woods'], shelter: 1 as const, donkey: true };
    expect(storySoFar(q, ['well', 'roof'], 'Sam', 'Pip')).toBe('Welcome back, Sam! The story so far: we sailed to the old island, slept under a leaking roof, found a letter, explored 2 places, met Dusty the donkey and repaired the well and the roof. Pip missed you!');
    expect(storySoFar(q, ['well', 'roof', 'field', 'workshop', 'port', 'tower'], 'Sam')).toContain('repaired everything in the notebook and lit the big light again');
  });
  it('keeps one photo per milestone and at most 12', () => {
    let a = addPhoto([], { id: 'x', caption: 'x', day: 1, src: 'data:image/jpeg;base64,AA' });
    expect(addPhoto(a, { ...a[0], caption: 'again' })).toBe(a);
    for (let i = 0; i < 20; i++) a = addPhoto(a, { id: `p${i}`, caption: '', day: i, src: 'data:image/jpeg;base64,AA' });
    expect(a.length).toBe(ALBUM_MAX);
    const st = mem(); saveAlbum(a, st); expect(loadAlbum(st).length).toBe(ALBUM_MAX);
  });
  it('drops the oldest photos when phone storage is full', () => {
    const big = Array.from({ length: 5 }, (_, i) => ({ id: `p${i}`, caption: '', day: i, src: 'data:image/jpeg;base64,' + 'A'.repeat(100) }));
    const m = new Map<string, string>(), st = { setItem: (k: string, v: string) => { if (v.length > 400) throw new Error('full'); m.set(k, v); } };
    saveAlbum(big, st);
    expect(JSON.parse(m.get('journey.album.v2')!).map((p: { id: string }) => p.id)).toEqual(['p3', 'p4']);
  });
  it('asks about feelings once a day', () => {
    let f = addFeeling([], { date: '2026-12-09', day: 1, f: 4 });
    f = addFeeling(f, { date: '2026-12-09', day: 1, f: 5 });
    expect(f).toEqual([{ date: '2026-12-09', day: 1, f: 5 }]);
    expect(askedToday(f, '2026-12-09')).toBe(true);
    expect(askedToday(f, '2026-12-10')).toBe(false);
  });
  it('makes night the stop point', () => {
    expect(timeState(0, -5)).toBe('free');
    expect(timeState(20, 10)).toBe('free');
    expect(timeState(20, 2.5)).toBe('soon');
    expect(timeState(20, 0)).toBe('stop');
    expect(sleepAfterCampfire(20, 4)).toBe(true);
    expect(sleepAfterCampfire(0, 4)).toBe(false);
  });
});
