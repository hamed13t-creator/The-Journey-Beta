import { describe, it, expect } from 'vitest';
import { toWorld, push, step, tileAt, topOfScreen, nearTurn, jumpHeight, JUMP } from '../src/island/steer';
import { N, idx } from '../src/island/world';

const at = (x: number, z: number) => ({ x: x - N / 2 + 0.5, z: z - N / 2 + 0.5 });
describe('walking with the pad', () => {
  it('up on the pad is up on the screen, however the camera is turned', () => {
    const near = (a: { x: number; z: number }, x: number, z: number) => { expect(a.x).toBeCloseTo(x); expect(a.z).toBeCloseTo(z); };
    near(toWorld(0, 1, 0), 0, -1);                    // camera in the south: up = north
    near(toWorld(1, 0, 0), 1, 0);
    near(toWorld(0, 1, Math.PI / 2), -1, 0);          // camera in the east: up = west
    near(toWorld(1, 0, Math.PI / 2), 0, -1);
  });
  it('has a quiet middle and never pushes harder than 1', () => {
    expect(push(5, 5, 60)).toEqual({ x: 0, y: 0 });
    expect(push(0, -30, 60).y).toBeCloseTo(0.5);
    const p = push(300, 300, 60); expect(Math.hypot(p.x, p.y)).toBeCloseTo(1);
  });
  it('stops at a blocked tile and slides along it', () => {
    const wall = (t: number) => t % N !== 11, a = at(10, 10);
    let p = { ...a }; for (let i = 0; i < 60; i++) p = step(p.x, p.z, 0.05, 0.05, wall);
    expect(tileAt(p.x, p.z) % N).toBe(10); expect(p.x).toBeLessThan(a.x + 0.31); expect(p.z).toBeGreaterThan(a.z + 2.5);
  });
  it('bends around a corner instead of sticking to it', () => {
    const tree = idx(11, 10), a = at(10, 11);
    let p = { x: a.x, z: a.z - 0.45 }; for (let i = 0; i < 40; i++) p = step(p.x, p.z, 0.05, 0, (t) => t !== tree);
    expect(p.x).toBeGreaterThan(a.x + 0.9);
  });
  it('can always leave a tile that became blocked, and never leaves the map', () => {
    const a = at(5, 5), only = idx(6, 5);
    let p = { ...a }; for (let i = 0; i < 20; i++) p = step(p.x, p.z, 0.1, 0, (t) => t === only);
    expect(tileAt(p.x, p.z)).toBe(only);
    p = at(0, 5); for (let i = 0; i < 20; i++) p = step(p.x, p.z, -0.1, 0, () => true);
    expect(tileAt(p.x, p.z)).toBe(idx(0, 5));
  });
});
describe('compass and jump', () => {
  it('names the direction at the top of the screen', () => {
    expect(topOfScreen(0)).toBe('north'); expect(topOfScreen(Math.PI / 2)).toBe('west'); expect(topOfScreen(-Math.PI / 2)).toBe('east'); expect(topOfScreen(Math.PI * 3)).toBe('south');
  });
  it('turns the short way', () => { expect(nearTurn(0, 6)).toBeCloseTo(2 * Math.PI); expect(nearTurn(0, 1)).toBe(0); });
  it('jumps as high as a child does', () => {
    expect(jumpHeight(0)).toBe(0); expect(jumpHeight(JUMP.crouch + JUMP.air / 2)).toBeCloseTo(0.307, 2); expect(jumpHeight(JUMP.all)).toBe(0);
  });
});
