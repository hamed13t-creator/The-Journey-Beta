/** The day of the lamp: water, a new bulb, wires, and in the evening the light. */
import type { DayCtx } from '../firstday';
import type { SecondPart } from '../firstday/day';
import { BENCH } from '../firstday/places';
import { goOut, type OnOpen } from '../firstday/outside';
import type { Wander } from '../freedays/wander';
import { errand, leave } from '../freedays/world';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { lookAtWell, playWell } from '../repairs/well';
import { fetchWheel } from '../repairs/well/fetch';
import { hear } from '../stage/sound';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
import { DUSK, MORNING } from '../terrain/mood';
import { DOORSTEP, WELL_AT } from '../terrain/places';
import { newBulb } from './bulb';
import { starNight } from './star';
import { wires } from './wires';

/** One last drop out of the last bottle. */
async function lastDrop(o: Wander) { o.isle.pose = 'use'; setTimeout(() => { hear.drop('tin', 0.4); o.hud.word('💧', o.isle.eyes); }, 1400); setTimeout(() => { o.isle.pose = null; o.hint('The last bottle is empty.', 4); }, 2200); }
export async function secondDay(ctx: DayCtx, onOpen: OnOpen, part: SecondPart): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const PLAY: Record<SecondPart, () => Promise<unknown>> = {
    water: async () => { await leave(await errand(ctx, onOpen, { id: 'the-well', icon: '💧', label: 'To the old well', text: 'Water', hint: 'The last bottle is empty. The well is behind our house!', to: { x: WELL_AT.x, z: WELL_AT.z + 2 }, up: 3.6, near: 2, hour: MORNING, from: DOORSTEP, look: { x: DOORSTEP.x + 2, z: DOORSTEP.z + 6 }, begin: lastDrop })); await lookAtWell(ctx, onOpen);
      const well = { x: WELL_AT.x - 0.6, z: WELL_AT.z + 2.4 }, trip = { hour: MORNING, bare: true } as const;
      await leave(await errand(ctx, onOpen, { ...trip, id: 'the-workshop', icon: '🛞', label: 'To the workshop', text: 'A wheel and a rope', hint: 'The new wheel hangs in the workshop!', to: BENCH, up: 3.4, near: 1.8, walk: 1.5, from: well, look: BENCH }));
      await fetchWheel(ctx, onOpen);
      await leave(await errand(ctx, onOpen, { ...trip, id: 'back-to-the-well', icon: '💧', label: 'Back to the well', text: 'Wheel and rope', hint: 'Back to the well!', to: { x: WELL_AT.x, z: WELL_AT.z + 2 }, up: 3.6, near: 2, from: BENCH, look: { x: BENCH.x + 8, z: BENCH.z + 8 }, carry: 'wheel', shut: 'My arms are full!' }));
      await playWell(ctx, onOpen);
    },
    bulb: () => newBulb(ctx, onOpen), wires: () => wires(ctx, onOpen),
    star: async () => { const o = await goOut(ctx, onOpen, DUSK, true); await starNight(o); o.end(); },
  };
  await PLAY[part]();
}
