/** The third day: a boat that swims again, the way around the island against the wind, and the side of the island that nobody has drawn. */
import type { DayCtx } from '../firstday';
import { nextThird, type ThirdPart } from '../firstday/day';
import { goOut, type OnOpen } from '../firstday/outside';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
import { DAY, DUSK, LATE, MORNING } from '../terrain/mood';
import { upTheHill } from './hill';
import { thirdNight } from './home';
import { mendTheBoat } from './mend';
import { theOldShip } from './ship';
import { aroundTheIsland } from './voyage';

export async function thirdDay(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const PLAY: Record<ThirdPart, () => Promise<unknown>> = {
    mend: async () => { const o = await goOut(ctx, onOpen, MORNING, true); await mendTheBoat(o); o.end(); },
    voyage: async () => { const o = await goOut(ctx, onOpen, DAY, true); await aroundTheIsland(o); o.end(); },
    columns: async () => { const o = await goOut(ctx, onOpen, LATE, true); await upTheHill(o); o.end(); },
    ship: async () => { const o = await goOut(ctx, onOpen, DUSK, true); await theOldShip(o); o.end(); }, home: () => thirdNight(ctx, onOpen),
  };
  for (let day = ctx.day; ; ) { const part = nextThird(day); if (!part) return; await PLAY[part](); ctx.saveDay(++day); }
}
