/** The north: a boat that swims again, the way around the island, what stands behind the mountains, and an evening at home that is not quiet. */
import { homeVisit } from '../favour';
import type { DayCtx } from '../firstday';
import type { ThirdPart } from '../firstday/day';
import { goOut, type OnOpen, type Outside } from '../firstday/outside';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
import { note } from '../story/tale';
import { DAY, DUSK, LATE, MORNING, type Hour } from '../terrain/mood';
import { theCamp } from './camp';
import { upTheHill } from './hill';
import { lastEvening } from './home';
import { behindTheRock, theRock } from './hollow';
import { mendTheBoat } from './mend';
import { homeInTheDark, theOldShip } from './ship';
import { aroundTheIsland } from './voyage';

export async function thirdDay(ctx: DayCtx, onOpen: OnOpen, part: ThirdPart): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const out = async (h: Hour) => { const o = await goOut(ctx, onOpen, h, true); o.isle.not = null; return o; };
  const PLAY: Record<ThirdPart, () => Promise<unknown>> = {
    mend: async () => { const o = await out(MORNING); await mendTheBoat(o); o.end(); },
    voyage: async () => { let o = await out(DAY); const to = await aroundTheIsland(o); o.end(); if (to === 'north') return; await homeVisit(ctx, (f) => onOpen({ hud: { mentor: f.mentor } as Outside['hud'], end: () => f.end() })); ctx.tell(note(ctx.tale(), 'home')); o = await out(DAY); await aroundTheIsland(o); o.end(); },
    columns: async () => { const o = await out(LATE); await upTheHill(o); o.end(); },
    ship: async () => { const o = await out(LATE); await theOldShip(o); o.end(); },
    rock: async () => { const o = await out(LATE); await theRock(o); o.end(); await behindTheRock(ctx, onOpen); },
    camp: async () => { const o = await out(DUSK); await theCamp(o); o.end(); },
    home: async () => { const o = await out(DUSK); await homeInTheDark(o); o.end(); await lastEvening(ctx, onOpen); },
  };
  await PLAY[part]();
}
