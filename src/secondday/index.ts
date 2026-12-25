/** The second day: water, a new bulb, wires, and in the evening the light. Every finished part is saved, and whoever comes back goes on with the next one. */
import type { DayCtx } from '../firstday';
import { nextSecond, type SecondPart } from '../firstday/day';
import { goOut, type OnOpen } from '../firstday/outside';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { playWell } from '../repairs/well';
import { loadNature } from '../stage/outdoors';
import { loadVillage } from '../stage/village';
import { DUSK, MORNING } from '../terrain/mood';
import { newBulb } from './bulb';
import { starNight } from './star';
import { lookForWater } from './water';
import { wires } from './wires';

export async function secondDay(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const PLAY: Record<SecondPart, () => Promise<unknown>> = {
    water: async () => { const o = await goOut(ctx, onOpen, MORNING, true); await lookForWater(o); o.hud.mentor.hide(); await o.hud.dim(true, 600); o.end(); await playWell(ctx, onOpen); },
    bulb: () => newBulb(ctx, onOpen), wires: () => wires(ctx, onOpen),
    star: async () => { const o = await goOut(ctx, onOpen, DUSK, true); await starNight(o); o.end(); },
  };
  for (let day = ctx.day; ; ) { const part = nextSecond(day); if (!part) return; await PLAY[part](); ctx.saveDay(++day); }
}
