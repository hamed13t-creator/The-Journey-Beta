/** The north: a boat that swims again, the way around the island, what stands behind the mountains, and an evening at home that is not quiet. */
import type { DayCtx } from '../firstday';
import type { ThirdPart } from '../firstday/day';
import { goOut, type OnOpen } from '../firstday/outside';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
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
  const out = async (h: Hour) => { const o = await goOut(ctx, onOpen, h, true), { isle } = o; isle.hero.pack(part !== 'mend' && part !== 'mast'); const was = isle.onFence, thick = (x: number, z: number) => Math.hypot(x - NOOK.x, z - NOOK.z) < 9; const south = part === 'mend' || part === 'mast' || part === 'voyage'; if (south) isle.not = null; else campStands(o);
    if (!south) { isle.not = part === 'camp' ? null : thick; isle.onFence = () => (thick(isle.body.x, isle.body.z) || Math.hypot(isle.body.x - NOOK.x, isle.body.z - NOOK.z) < 10 ? o.hint('Too thick! No way.') : was()); } return o; };
  const PLAY: Record<ThirdPart, () => Promise<unknown>> = {
    mend: async () => { const o = await out(MORNING); await mendTheBoat(o, false); o.end(); },
    mast: async () => { const o = await out(MORNING); await mendTheBoat(o, true); o.end(); },
    voyage: async () => { const o = await out(DAY); await aroundTheIsland(o); o.end(); },
    columns: async () => { const o = await out(LATE); await upTheHill(o); o.end(); },
    ship: async () => { const o = await out(LATE); await theOldShip(o); o.end(); },
    rock: async () => { const o = await out(LATE); await theRock(o); o.end(); await behindTheRock(ctx, onOpen); },
    camp: async () => { const o = await out(DUSK); await theCamp(o); o.end(); },
    home: async () => { const o = await out(DUSK); await homeInTheDark(o); o.end(); await lastEvening(ctx, onOpen); },
  };
  await PLAY[part]();
}
