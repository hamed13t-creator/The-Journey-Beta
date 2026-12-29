/** The days on the island up to the riddle under the floor. Every part is saved when it is finished, and on the way to each of them the rest of the island is open too. */
import { errand, leave } from '../freedays/world';
import { theWoodBox } from '../house/below';
import type { HouseCtx } from '../house/houseplay';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { playRoof } from '../repairs/roof';
import { playWorkshop } from '../repairs/workshop';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { DAY, DUSK, LATE, MORNING } from '../terrain/mood';
import { DOORSTEP, LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';
import type { RoamCtx } from '../terrain/roam';
import type { FirstPart } from './day';
import { forceTheDoor } from './door';
import { afterTheDream, secondNight } from './evening';
import { goOut, type OnOpen } from './outside';
import { BENCH, EAVES, FRONT, GATE, out } from './places';
import { freshPrints } from './prints';
import { newStairs, toTheHole } from './tower';
import { onTop } from './top';

export interface DayCtx extends RoamCtx, HouseCtx { day: number; saveDay: (n: number) => void }
const COVE: Spot2 = { x: -74, z: 112 }, TOWERS = { id: 'the-tower', icon: '🗼', to: GATE, up: 4.2, near: 1.8, walk: 1.3 }, SHOP = { id: 'the-workshop', icon: '🪚', to: BENCH, up: 3.4, near: 1.8, walk: 1.5 }, LADDER = { id: 'the-roof', icon: '🏠', to: EAVES, up: 5.4, near: 2 };

export async function firstDay(ctx: DayCtx, onOpen: OnOpen, part: FirstPart): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); const door = { from: GATE, look: out(0, FRONT + 6) };
  const PLAY: Record<FirstPart, () => Promise<unknown>> = {
    way: async () => {
      const o = await errand(ctx, onOpen, { ...TOWERS, label: 'To the door of the tower', text: 'The lighthouse', hint: 'The big tower on the hill!', hour: MORNING, from: DOORSTEP, look: LIGHTHOUSE_AT, air: { birds: 0.8, wind: 0.12, sea: 0.25 }, begin: (q) => { hear.bark(); q.passing('cove', COVE, 9, () => hear.splash()); } });
      await forceTheDoor(o); o.end();
    },
    hole: () => toTheHole(ctx, onOpen),
    boards: async () => {
      const o = await errand(ctx, onOpen, { ...SHOP, label: 'To the workshop', text: 'Four new steps', hint: 'The workshop is near our house!', hour: DAY, ...door, carry: 'step' });
      o.isle.hero.face(BENCH.x, BENCH.z - 4); hear.creak(0.6); await leave(o); await playWorkshop(ctx, onOpen);
    },
    stairs: async () => { const o = await errand(ctx, onOpen, { ...TOWERS, label: 'Bring the steps to the tower', text: 'Four steps for the tower', hint: 'Up to the tower!', hour: LATE, from: BENCH, look: LIGHTHOUSE_AT, carry: 'boards' }); await o.enter(); o.end(); await newStairs(ctx, onOpen); },
    top: async () => { const o = await goOut(ctx, onOpen, LATE, true); await onTop(o); o.end(); },
    roof: async () => {
      await leave(await errand(ctx, onOpen, { ...LADDER, label: 'To the ladder at the house', text: 'The roof, before the rain!', hint: 'The ladder is at our house!', hour: DUSK, ...door, shut: 'No time! The rain comes.', air: { wind: 0.7, sea: 0.6 }, begin: (o) => { let wet = 0; const tick = o.onTick; o.onTick = (dt) => { tick(dt); wet += dt; if (wet > 14) o.isle.raining = Math.min(0.35, (wet - 14) / 40); }; } }));
      await playRoof(ctx, onOpen);
    },
    night: () => secondNight(ctx, onOpen), dream: () => afterTheDream(ctx, onOpen), prints: async () => { const o = await goOut(ctx, onOpen, MORNING, true); await freshPrints(o); o.end(); }, below: () => theWoodBox(ctx, onOpen),
  };
  await PLAY[part]();
}
