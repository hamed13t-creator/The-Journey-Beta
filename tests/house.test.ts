import { describe, expect, it } from 'vitest';
import { CARPET, DOORSTEP, FURNITURE, HOUSE, ROOMS, WALLS, roomAt, solids } from '../src/house/plan';
import { clear, free, lay, nearFree, route, slide } from '../src/stage/walk';
import { DRIPS, POTS, allCaught, byMorning, drip, holdsAllNight, hoursToFill, litres, pot, say } from '../src/house/leaks';
import { CELLAR, DOOR, FINDS, FOOT, STORE, cellarSolids } from '../src/house/cellarplan';
import { PLACE, cleanNight, newNight, nextJob } from '../src/house/night';

const solid = solids(), half = { w: HOUSE.w / 2, d: HOUSE.d / 2 }, isFree = (x: number, z: number) => free(x, z, solid);

describe('the plan of the old house', () => {
  it('has openings that fit into their walls', () => {
    for (const w of WALLS) { const len = Math.hypot(w.bx - w.ax, w.bz - w.az); for (const o of w.openings) { expect(o.at).toBeGreaterThan(0); expect(o.at + o.w).toBeLessThan(len); expect(o.top).toBeLessThan(HOUSE.wall); } }
  });
  it('keeps furniture inside its room and apart', () => {
    const all = Object.entries(FURNITURE);
    for (const [n, r] of all) { const m = ROOMS[roomAt(r.x, r.z)]; expect(Math.abs(r.x - m.x) + r.w / 2, n).toBeLessThanOrEqual(m.w / 2 + 0.001); expect(Math.abs(r.z - m.z) + r.d / 2, n).toBeLessThanOrEqual(m.d / 2 + 0.001); }
    all.forEach(([n, a], i) => all.slice(i + 1).forEach(([o, b]) => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.z - b.z) >= (a.d + b.d) / 2, `${n} and ${o}`).toBe(true)));
  });
  it('lets the hero walk from the door to every drip, room and the carpet', () => {
    const from: [number, number] = [DOORSTEP.x, DOORSTEP.z]; expect(isFree(...from)).toBe(true);
    for (const to of [...DRIPS.map((d) => [d.x, d.z]), [CARPET.x, CARPET.z], [2.7, -2.4]] as [number, number][]) {
      const way = route(from, to, solid, half)!; expect(way, String(to)).toBeTruthy();
      expect(Math.hypot(way.at(-1)![0] - to[0], way.at(-1)![1] - to[1])).toBeLessThan(0.3);
      let here = from; for (const p of way) { expect(clear(here, p, solid)).toBe(true); here = p; }
    }
  });
  it('stops at walls and slides along them', () => {
    let p = { x: -2, z: 3 }; for (let i = 0; i < 200; i++) p = slide(p.x, p.z, 0.02, 0.05, solid);
    expect(p.z).toBeLessThan(HOUSE.d / 2 - 0.2); expect(p.x).toBeGreaterThan(-1); expect(isFree(p.x, p.z)).toBe(true);
  });
});

describe('the leaking roof', () => {
  it('counts real drops: 60 a minute are 3 millilitres', () => { expect(litres(60, 1 / 60)).toBeCloseTo(0.003); expect(litres(120, 8)).toBeCloseTo(2.88); });
  it('has one way to put the pots so that nothing runs over', () => {
    const ways = [0, 1, 2].flatMap((a) => [0, 1, 2].flatMap((b) => [0, 1, 2].map((c) => [a, b, c]))).filter((w) => new Set(w).size === 3)
      .map((w) => Object.fromEntries(POTS.map((p, i) => [p.id, DRIPS[w[i]].id])));
    expect(ways.filter(holdsAllNight)).toEqual([{ saucepan: 'slow', stewpot: 'steady', bucket: 'fast' }]);
  });
  it('knows when a pot is full and what the morning finds', () => {
    expect(hoursToFill(pot('saucepan'), drip('fast'))).toBeCloseTo(2.78, 1);
    expect(byMorning(pot('saucepan'), drip('fast'))).toEqual({ water: 1, over: expect.closeTo(1.88, 2) });
    expect(allCaught({ saucepan: 'slow' })).toBe(false); expect(say(1.44)).toBe('1.4 litres'); expect(say(0.72)).toBe('720 millilitres');
  });
});

describe('the first night in the rules', () => {
  it('is one evening of work in one order', () => {
    const n = newNight(); expect(nextJob(n)).toBe('search'); n.searched = true; expect(nextJob(n)).toBe('door'); n.door = true; expect(nextJob(n)).toBe('window'); n.window = true; expect(nextJob(n)).toBe('pots');
    n.pots = { saucepan: 'slow', bucket: 'fast' }; expect(nextJob(n)).toBe('pots'); n.pots = PLACE; expect(nextJob(n)).toBe('fire'); n.fire = true; expect(nextJob(n)).toBe('bed'); n.bed = [-3.1, 0.6]; expect(nextJob(n)).toBe('sleep');
  });
  it('puts every pot where it holds all night', () => { expect(holdsAllNight(PLACE)).toBe(true); });
  it('mends a damaged save', () => {
    expect(cleanNight(null)).toEqual(newNight()); expect(cleanNight({ window: 7, fire: 'yes', bed: ['a', 1] })).toEqual(newNight());
    expect(cleanNight({ pots: { saucepan: 'slow', bucket: 'slow', stewpot: 'x' } }).pots).toEqual({ saucepan: 'slow' }); expect(cleanNight({ beat: 'asleep' }).beat).toBe('needs');
  });
  it('goes on with a night of the older game', () => {
    expect(cleanNight({ window: 'held', by: 'nails', door: true, block: 'stool', seen: true, fire: true, bed: [-3, 0.6], beat: 'asleep' })).toEqual({ searched: true, door: true, window: true, pots: {}, fire: true, bed: [-3, 0.6], beat: 'asleep' });
    expect(nextJob(cleanNight({ door: true, window: 'loose' }))).toBe('window');
  });
});

describe('the room under the kitchen', () => {
  const walls = cellarSolids(), room = { w: CELLAR.w / 2, d: CELLAR.d / 2 };
  it('lets the hero walk from the steps to everything that can be looked at', () => {
    expect(free(FOOT.x, FOOT.z, walls)).toBe(true);
    for (const to of FINDS.map((f) => f.stand)) { const way = route([FOOT.x, FOOT.z], to, walls, room)!; expect(way, String(to)).toBeTruthy(); expect(Math.hypot(way.at(-1)![0] - to[0], way.at(-1)![1] - to[1]), String(to)).toBeLessThan(0.3); }
  });
  it('keeps the door free', () => { for (const [n, r] of Object.entries(STORE)) expect(Math.abs(r.x - DOOR.x) >= (r.w + DOOR.w) / 2 || r.z - DOOR.z > 1.2, n).toBe(true); });
});

describe('waking up', () => {
  it('puts the hero where the arrows work, wherever the bed was made', () => {
    for (let x = -4.5; x <= 4.5; x += 0.5) for (let z = -3.5; z <= 3.5; z += 0.5) {
      const bed = lay(x, z, 0.95, 1.75, solids()); if (!bed) continue; const all = [...solids(), { x: bed.x, z: bed.z, w: bed.turned ? 1.75 : 0.95, d: bed.turned ? 0.95 : 1.75 }];
      const [a, b] = nearFree(bed.x + 0.8, bed.z + 0.2, all); expect(free(a, b, all)).toBe(true); expect(Math.hypot(a - bed.x, b - bed.z)).toBeLessThan(3);
    }
  });
});
