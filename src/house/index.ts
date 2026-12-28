/** The old house from the first night to the first call on the radio. Resolves when the hero goes out into the morning. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadClutter } from './clutter';
import { loadVillage } from '../stage/village';
import { HousePlay, type HouseCtx } from './houseplay';
import { playMorning } from './morningplay';
import { playNight } from './nightplay';

export type { HouseCtx } from './houseplay';
/** `onOpen` gets the running play, so that the game can close the house early. */
export async function firstNight(ctx: HouseCtx, onOpen: (p: HousePlay) => void = () => {}): Promise<void> {
  await Promise.all([loadVillage(), loadClutter(), loadPeople(), loadBeasts()]);
  const p = new HousePlay(ctx); onOpen(p);
  if (ctx.night.beat !== 'asleep') await playNight(p);
  await playMorning(p); p.end();
}
