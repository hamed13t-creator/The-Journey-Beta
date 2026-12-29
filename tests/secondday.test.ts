import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PLACES, bearing } from '../src/firstday/chartrules';
import { ANSWER, LINE, START, STEP, aimed } from '../src/secondday/bearing';
import { BATTERY, DAY_WH, box, tryBulb } from '../src/secondday/bulbs';
import { AXIS, DIPPER, EVENING, LAT, PAN, POLE, STARS, angle, beyond, star, stays, turned, wanders, where } from '../src/secondday/stars';
import { PER_NIGHT } from '../src/repairs/tower/rules';
import { DOORSTEP, LIGHTHOUSE_AT } from '../src/terrain/places';

const high = (id: string, hour: number) => (Math.asin(where(star(id), hour)[1]) * 180) / Math.PI;
describe('the bulbs', () => {
  it('only one of them shines at this battery', () => { for (const easy of [true, false]) expect(box(easy).filter((b) => tryBulb(b) === 'good').map((b) => b.id)).toEqual(['good']); });
  it('the youngest only look at the wires, the others also at the volts', () => { expect(box(true).every((b) => b.volt === BATTERY)).toBe(true); expect(box(false).map(tryBulb)).toContain('weak'); });
  it('one good day of wind is enough for a whole night', () => { expect(DAY_WH).toBeGreaterThan(PER_NIGHT * 2); });
});
describe('the sky', () => {
  it('the pole star stands as high as the island lies north of the equator, over the north', () => { for (const h of [0, 7, 13, 22]) { expect(Math.abs(high(POLE, h) - LAT)).toBeLessThan(0.8); expect(where(star(POLE), h)[2]).toBeLessThan(-0.79); } });
  it('it is the only bright star that stays', () => { expect(STARS.filter((q) => q.mag < 3.3 && stays(q)).map((q) => q.id)).toEqual([POLE]); expect(wanders(star('kochab'), EVENING, 3)).toBeGreaterThan(9); });
  it('everything turns against the clock around it: what stands left of it sinks', () => { const [x, y] = where(star('dubhe'), EVENING), [, later] = where(star('dubhe'), EVENING + 2); expect(x).toBeLessThan(0); expect(later).toBeLessThan(y); });
  it('the ball of the sky turns the way every star goes', () => { const v = new THREE.Vector3(), q = new THREE.Quaternion(); for (const h of [EVENING + 2, EVENING + 9]) for (const id of ['dubhe', 'vega', 'kochab']) { v.set(...where(star(id), EVENING)).applyQuaternion(q.setFromAxisAngle(new THREE.Vector3(...AXIS), turned(h))); expect(v.distanceTo(new THREE.Vector3(...where(star(id), h)))).toBeLessThan(1e-6); } });
  it('a turn takes 24 hours of the stars', () => { expect(angle(where(star('vega'), 3), where(star('vega'), 27))).toBeLessThan(0.001); });
  it('five times the front edge of the pan leads to it', () => { const d = [4, 4.5, 5, 5.5, 6].map((k) => angle(beyond(k, EVENING), where(star(POLE), EVENING))); expect(Math.min(...d)).toBeLessThan(4); expect(d.indexOf(Math.min(...d))).toBeGreaterThan(0); expect(d.indexOf(Math.min(...d))).toBeLessThan(4); });
  it('the whole pan is over the mountains in the evening and three hours later', () => { for (const id of DIPPER) for (const h of [EVENING, EVENING + 3]) expect(high(id, h)).toBeGreaterThan(12); expect(new Set(PAN.flat()).size).toBe(7); });
});
describe('the line on the map', () => {
  it('goes from the tower between the mountains into the empty north', () => { expect(LINE).toBeGreaterThan(12); expect(LINE).toBeLessThan(20); expect(ANSWER.z).toBeLessThan(-100); });
  it('begins at a wrong place, and every step of the buttons can reach it', () => { for (const easy of [true, false]) { expect(aimed(START, easy)).toBe('west'); expect(Array.from({ length: 30 }, (_, i) => aimed(START + i * STEP, easy))).toContain('good'); expect(aimed(bearing(LIGHTHOUSE_AT, { x: 33, z: -74 }), easy)).toBe('east'); } });
});
it('the well is the nearest sweet water', () => { const w = PLACES.find((p) => p.id === 'well')!; expect(Math.hypot(w.x - DOORSTEP.x, w.z - DOORSTEP.z)).toBeLessThan(40); });
