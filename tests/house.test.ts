import { describe, expect, it } from 'vitest';
import { CARPET, DOORSTEP, FURNITURE, HOUSE, ROOMS, WALLS, roomAt, solids } from '../src/house/plan';
import { clear, free, lay, nearFree, route, slide } from '../src/stage/walk';
import { DRIPS, POTS, allCaught, byMorning, drip, holdsAllNight, hoursToFill, litres, pot, say } from '../src/house/leaks';
import { CELLAR, DOOR, FOODS, FOOT, STORE, cellarSolids } from '../src/house/cellarplan';
import { GALE, GLASS, THINGS, TRY, leaning } from '../src/house/gale';
import { bedAt, cleanNight, LENTILS, light, met, NEEDS, newNight, nextTask, openDrip, POUR, soup, WATER_PER_CUP } from '../src/house/night';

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

describe('the evening in the rules', () => {
  it('lights only what a real match can light', () => {
    expect(light([])).toBe('nothing'); expect(light(['log'])).toBe('nothing'); expect(light(['grass'])).toBe('flash'); expect(light(['grass', 'log'])).toBe('flash');
    expect(light(['sticks', 'grass'])).toBe('short'); expect(light(['wetlog', 'grass', 'sticks'])).toBe('smoke'); expect(light(['log', 'sticks', 'grass'])).toBe('burns');
  });
  it('has a warm dry place for the mattress, and says what is wrong elsewhere', () => {
    expect(bedAt(-2.65, -2.4, 'kitchen', isFree)).toBe('wet'); expect(bedAt(2.6, -2.4, 'children', isFree)).toBe('cold'); expect(bedAt(-3, 0.6, 'kitchen', isFree)).toBe(null);
  });
  it('gives soup from real amounts at every age, and every age can pour them', () => {
    for (const s of ['helper', 'builder', 'engineer', 'planner'] as const) { const need = LENTILS[s] * WATER_PER_CUP; expect(need % POUR[s]).toBe(0); expect(soup(s, need)).toBe('good'); expect(soup(s, need * 1.5)).toBe('thin'); expect(soup(s, need * 0.7)).toBe('thick'); expect(soup(s, 0)).toBe('dry'); }
  });
  it('leads from one need to the next', () => {
    const n = newNight(); expect(nextTask(n)).toBe('window'); n.window = 'stuck'; expect(nextTask(n)).toBe('window'); n.window = 'tied'; expect(nextTask(n)).toBe('pots'); expect(openDrip(n)).toBe('steady');
    n.pots = { saucepan: 'slow', stewpot: 'steady', bucket: 'fast' }; expect(nextTask(n)).toBe('fire'); n.fire = true; expect(nextTask(n)).toBe('fill'); expect(met(n)).toEqual({ window: true, drops: true, warm: true, food: false, bed: false });
    n.kettle = 'rain'; expect(nextTask(n)).toBe('boil'); n.kettle = 'safe'; expect(nextTask(n)).toBe('drink'); n.drunk = true; expect(nextTask(n)).toBe('store'); expect(met(n).food).toBe(false); n.lentils = true; expect(nextTask(n), 'the door was not seen').toBe('store'); n.door = true; expect(nextTask(n)).toBe('cook'); n.eaten = true; expect(nextTask(n)).toBe('mattress'); n.bed = [-3, 0.6]; expect(nextTask(n)).toBe(null);
  });
  it('mends a damaged save', () => {
    expect(cleanNight(null)).toEqual(newNight());
    expect(cleanNight({ left: [2.6, 1] }).left).toEqual([2.6, 1]); expect(cleanNight({ left: [2.6, 1], bed: [-3, 0.6] }).left).toBeNull(); expect(nextTask({ ...newNight(), window: 'tied', pots: { saucepan: 'slow', stewpot: 'steady', bucket: 'fast' }, fire: true, drunk: true, eaten: true, left: [2.6, 1] })).toBe('mattress');
    expect(cleanNight({ pots: { saucepan: 'slow', bucket: 'slow', stewpot: 'x' }, bed: ['a', 1], kettle: 'rolling', beat: 'hatch' })).toEqual({ ...newNight(), window: 'tied', pots: { saucepan: 'slow' }, kettle: 'rain' });
    const full = { ...newNight(), window: 'tied', pots: { saucepan: 'slow', stewpot: 'steady', bucket: 'fast' }, bed: [-3, 0.6], fire: true, kettle: 'safe', drunk: true, eaten: true, beat: 'asleep' }; expect(cleanNight(full).beat).toBe('asleep'); expect(cleanNight({ ...full, beat: 'nonsense' }).beat).toBe('needs'); expect(cleanNight({ ...full, bed: null }).beat).toBe('needs');
  });
  it('goes on with a night that was saved before there was a window and a store', () => {
    const old = { pots: { saucepan: 'slow', stewpot: 'steady', bucket: 'fast' }, bed: [-3, 0.6], fire: true, kettle: 'safe', drunk: true };
    expect(nextTask(cleanNight(old))).toBe('store'); expect(nextTask(cleanNight({ ...old, eaten: true, beat: 'hatch' }))).toBe(null); expect(cleanNight({ ...old, eaten: true, beat: 'asleep' })).toMatchObject({ beat: 'asleep', window: 'tied', below: 'open', door: true });
  });
  it('keeps the window, the way down and the tin, and takes the tin only from an open store', () => {
    expect(cleanNight({ window: 'stuck', beat: 'needs' }).window).toBe('stuck'); expect(cleanNight({ window: 'loose', fire: true }).window).toBe('loose'); expect(cleanNight({ window: 7 }).window).toBe('loose');
    expect(cleanNight({ window: 'tied', below: 'open', lentils: true })).toMatchObject({ below: 'open', lentils: true, door: false }); expect(cleanNight({ window: 'tied', below: 'carpet', lentils: true, door: true })).toMatchObject({ below: 'carpet', lentils: false, door: false });
  });
});

describe('the kitchen window in the storm', () => {
  it('is held by one thing only, and the youngest can find it too', () => { expect(THINGS.filter((t) => TRY[t.id] === 'holds').map((t) => t.id)).toEqual(['rope']); expect(THINGS.filter((t) => !t.older).map((t) => t.id)).toEqual(['stool', 'rope']); });
  it('has things that can be reached', () => { for (const t of THINGS) { const way = route([DOORSTEP.x, DOORSTEP.z], [t.x, t.z], solid, half)!; expect(way, t.id).toBeTruthy(); expect(Math.hypot(way.at(-1)![0] - t.x, way.at(-1)![1] - t.z), t.id).toBeLessThan(0.8); } });
  it('feels a real storm: about 30 kilograms at 15 metres a second, four times as much when it blows twice as fast', () => { expect(leaning(GALE, GLASS)).toBeCloseTo(30.1, 1); expect(leaning(2 * GALE, GLASS) / leaning(GALE, GLASS)).toBeCloseTo(4); });
});

describe('the store under the floor', () => {
  const walls = cellarSolids(), room = { w: CELLAR.w / 2, d: CELLAR.d / 2 };
  it('lets the hero walk from the steps to the door and to all the food', () => {
    expect(free(FOOT.x, FOOT.z, walls)).toBe(true);
    for (const to of [[DOOR.x - 0.1, DOOR.z + 0.62], ...FOODS.map((f) => f.stand)] as [number, number][]) { const way = route([FOOT.x, FOOT.z], to, walls, room)!; expect(way, String(to)).toBeTruthy(); expect(Math.hypot(way.at(-1)![0] - to[0], way.at(-1)![1] - to[1]), String(to)).toBeLessThan(0.3); }
  });
  it('has one thing that is still good', () => { expect(FOODS.filter((f) => f.good).map((f) => f.id)).toEqual(['lentils']); });
  it('keeps the door free', () => { for (const [n, r] of Object.entries(STORE)) expect(Math.abs(r.x - DOOR.x) >= (r.w + DOOR.w) / 2 || r.z - DOOR.z > 1.2, n).toBe(true); });
});
describe('the evening', () => {
  it('has the same order at the top of the screen as in the rules', () => { expect(NEEDS.map((q) => q.id)).toEqual(['window', 'drops', 'warm', 'food', 'bed']); });
});

describe('waking up', () => {
  it('puts the hero where the arrows work, wherever the bed was made', () => {
    for (let x = -4.5; x <= 4.5; x += 0.5) for (let z = -3.5; z <= 3.5; z += 0.5) {
      const bed = lay(x, z, 0.95, 1.75, solids()); if (!bed) continue; const all = [...solids(), { x: bed.x, z: bed.z, w: bed.turned ? 1.75 : 0.95, d: bed.turned ? 0.95 : 1.75 }];
      const [a, b] = nearFree(bed.x + 0.8, bed.z + 0.2, all); expect(free(a, b, all)).toBe(true); expect(Math.hypot(a - bed.x, b - bed.z)).toBeLessThan(3);
    }
  });
});
