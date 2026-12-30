import { describe, expect, it } from 'vitest';
import { EVENING, LAT, STARS, where } from '../src/secondday/stars';

const star = (id: string) => STARS.find((q) => q.id === id)!, high = (id: string, hour: number) => (Math.asin(where(star(id), hour)[1]) * 180) / Math.PI;
describe('the sky', () => {
  it('the pole star stands as high as the island lies north of the equator, over the north', () => { for (const h of [0, 7, 13, 22]) { expect(Math.abs(high('polaris', h) - LAT)).toBeLessThan(0.8); expect(where(star('polaris'), h)[2]).toBeLessThan(-0.79); } });
  it('the whole pan is over the mountains in the evening', () => { for (const id of ['dubhe', 'merak', 'phecda', 'megrez', 'alioth', 'mizar', 'alkaid']) expect(high(id, EVENING)).toBeGreaterThan(12); });
});
