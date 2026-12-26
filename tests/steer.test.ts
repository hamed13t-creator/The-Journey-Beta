import { describe, it, expect } from 'vitest';
import { toWorld, push, topOfScreen } from '../src/island/steer';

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
});
describe('compass', () => {
  it('names the direction at the top of the screen', () => {
    expect(topOfScreen(0)).toBe('north'); expect(topOfScreen(Math.PI / 2)).toBe('west'); expect(topOfScreen(-Math.PI / 2)).toBe('east'); expect(topOfScreen(Math.PI * 3)).toBe('south');
  });
});
