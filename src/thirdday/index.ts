/** The north: a boat that swims again, the way around the island, what stands behind the mountains, and an evening at home that is not quiet. */
import { homeVisit, packing } from '../favour';
import type { DayCtx } from '../firstday';
import type { ThirdPart } from '../firstday/day';
import { goOut, type OnOpen, type Outside } from '../firstday/outside';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
import { note } from '../story/tale';
import { DAY, DUSK, LATE, MORNING, type Hour } from '../terrain/mood';
import { NOOK } from '../terrain/crag';
import { campStands, theCamp } from './camp';
import { upTheHill } from './hill';
import { lastEvening } from './home';
import { behindTheRock, theRock } from './hollow';
import { mendTheBoat } from './mend';
import { homeInTheDark, theOldShip } from './ship';
import { aroundTheIsland } from './voyage';

export async function thirdDay(ctx: DayCtx, onOpen: OnOpen, part: ThirdPart): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const out = async (h: Hour) => { const o = await goOut(ctx, onOpen, h, true), { isle } = o; isle.hero.pack(part !== 'mend'); const was = isle.onFence, thick = (x: number, z: number) => Math.hypot(x - NOOK.x, z - NOOK.z) < 9; if (part === 'mend' || part === 'voyage') isle.not = null; else campStands(o);
    if (part !== 'mend' && part !== 'voyage') { isle.not = part === 'camp' ? null : thick; isle.onFence = () => (thick(isle.body.x, isle.body.z) || Math.hypot(isle.body.x - NOOK.x, isle.body.z - NOOK.z) < 10 ? o.think(o.by('Too thick! No way.', 'Branches, thorns and more branches. Nobody gets through here.')) : was()); } return o; };
  const PLAY: Record<ThirdPart, () => Promise<unknown>> = {
    mend: async () => { const o = await out(MORNING); await mendTheBoat(o); o.end(); },
    // what goes north has to be in the bag; whatever the sea had, there is a full shelf in the workshop
    voyage: async () => { const bag = async () => { await packing(ctx, true); ctx.tell(note(ctx.tale(), 'finds')); }; await bag(); let o = await out(DAY); const to = await aroundTheIsland(o); o.end(); if (to === 'north') return; await homeVisit(ctx, (f) => onOpen({ hud: { mentor: f.mentor } as Outside['hud'], end: () => f.end() })); ctx.tell(note(ctx.tale(), 'home')); await bag(); o = await out(DAY); await aroundTheIsland(o); o.end(); },
    columns: async () => { const o = await out(LATE); await upTheHill(o); o.end(); },
    ship: async () => { const o = await out(LATE); await theOldShip(o); o.end(); },
    rock: async () => { const o = await out(LATE); await theRock(o); o.end(); await behindTheRock(ctx, onOpen); },
    camp: async () => { const o = await out(DUSK); await theCamp(o); o.end(); },
    home: async () => { const o = await out(DUSK); await homeInTheDark(o); o.end(); await lastEvening(ctx, onOpen); },
  };
  await PLAY[part]();
}
