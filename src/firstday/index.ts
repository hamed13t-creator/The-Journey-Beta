/** The days on the island up to the riddle under the floor. Every part is saved when it is finished, and on the way to each of them the rest of the island is open too. */
import { errand, leave } from '../freedays/world';
import type { Wander } from '../freedays/wander';
import { theWoodBox } from '../house/below';
import type { HouseCtx } from '../house/houseplay';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { playRoof } from '../repairs/roof';
import { playWorkshop } from '../repairs/workshop';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { did, note } from '../story/tale';
import { DAY, DUSK, LATE, MORNING } from '../terrain/mood';
import { DOORSTEP, LIGHTHOUSE_AT, PIER, type Spot2 } from '../terrain/places';
import type { RoamCtx } from '../terrain/roam';
import { finished, type FirstPart } from './day';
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
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); const { first } = ctx.tale(), dry = finished({ day: ctx.day, tale: ctx.tale() }, 'roof'), door = { from: GATE, look: out(0, FRONT + 6) };
  const PLAY: Record<FirstPart, () => Promise<unknown>> = {
    // the first way out of the house: up to the tower, or over the ladder onto the roof as long as it is dry
    way: async () => {
      const fresh = !did(ctx.tale(), 'chosen'), o = await errand(ctx, onOpen, { ...TOWERS, label: 'To the door of the tower', text: 'The lighthouse', hint: ['The big tower on the hill!', 'It stands on its hill, where the ships looked for him at night. The key must be up there.'],
        ...(fresh ? { hour: MORNING, from: DOORSTEP, look: PIER, air: { birds: 0.8, wind: 0.12, sea: 0.25 }, or: { ...LADDER, label: 'First the roof, as long as it is dry' }, says: ['Everything smells of rain and sun! To the lighthouse!', 'What a morning. The storm has washed the whole island. To the lighthouse, then.'] as [string, string],
          begin: (q: Wander) => { hear.bark(); q.passing('cove', COVE, 9, 'Splash! What was that?', 'Something big and dark slid into the water down there. A dog? A dog that swims under water?'); } } : { hour: DAY, from: first === 'roof' ? EAVES : DOORSTEP, look: LIGHTHOUSE_AT }) });
      if (fresh) ctx.tell({ first: o.took === LADDER.id ? 'roof' : 'both', ...note(ctx.tale(), 'chosen') });
      if (o.took === LADDER.id) { await o.say('First the roof! It is dry now.', 'Before I go up there, the roof. Now it is dry, and nobody knows for how long.'); await leave(o); await playRoof(ctx, onOpen); return; }      // from now on this is the order of the day, and its first part is done
      await forceTheDoor(o); o.end();
    },
    hole: () => toTheHole(ctx, onOpen),
    boards: async () => {
      const o = await errand(ctx, onOpen, { ...SHOP, label: 'To the workshop', text: 'Four new steps', hint: ['The workshop is near our house!', 'Boards, a saw, a bench: all of that is in the workshop behind the house.'], hour: DAY, ...door, carry: 'step', says: ['To the workshop! There is wood.', 'Four steps are missing. In the workshop there is wood.'] });
      o.isle.hero.face(BENCH.x, BENCH.z - 4); hear.creak(0.6); await o.say('Somebody was here too! All tools on the floor.', 'Somebody has been here too. The tools lie all over the floor, and not one of them is missing. A thief who does not take a good saw?'); await leave(o); await playWorkshop(ctx, onOpen);
    },
    stairs: async () => { const o = await errand(ctx, onOpen, { ...TOWERS, label: 'Bring the steps to the tower', text: 'Four steps for the tower', hint: ['Up to the tower!', 'The boards do not walk up there alone.'], hour: LATE, from: BENCH, look: LIGHTHOUSE_AT, carry: 'boards', says: ['Four new steps! Back to the tower!', 'Four new steps, and they are heavier than they look.'] }); await o.enter(); o.end(); await newStairs(ctx, onOpen); },
    top: async () => { const o = await goOut(ctx, onOpen, LATE, true); await onTop(o, dry); o.end(); },
    roof: async () => {
      const rain = first === 'both', begin = (o: Wander) => { if (!rain) return; let wet = 0; const tick = o.onTick; o.onTick = (dt) => { tick(dt); wet += dt; if (wet > 14) o.isle.raining = Math.min(0.35, (wet - 14) / 40); }; };
      await leave(await errand(ctx, onOpen, { ...LADDER, label: 'To the ladder at the house', text: 'The roof', hint: ['The ladder is at our house!', 'The ladder lies on the south side of the house.'], begin, ...(rain ? { hour: DUSK, shut: ['No time! The rain comes.', 'No time for that. The rain is almost here.'] as [string, string], ...door, air: { wind: 0.7, sea: 0.6 }, says: ['Run, before the rain!', `Run, ${ctx.dog}! I can smell the rain already.`] as [string, string] } : { hour: DAY, from: DOORSTEP, look: PIER, says: ['Now the roof!', 'Three holes over my bed. Today they are closed.'] as [string, string] }) }));
      await playRoof(ctx, onOpen, rain);
    },
    night: () => secondNight(ctx, onOpen, dry), dream: () => afterTheDream(ctx, onOpen, dry), prints: async () => { const o = await goOut(ctx, onOpen, MORNING, true); await freshPrints(o); o.end(); }, below: () => theWoodBox(ctx, onOpen, dry),
  };
  await PLAY[part]();
}
