/** The old house from the first night to the first letter. Resolves when the hero touches the empty nail. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadVillage } from '../stage/village';
import { HousePlay, type HouseCtx } from './houseplay';
import { playMorning } from './morningplay';
import { playNight } from './nightplay';

export type { HouseCtx } from './houseplay';
export type { Exit } from './morningplay';
export { visitHouse } from './visit';
/** `onOpen` gets the running play, so that the game can close the house early. */
export async function firstNight(ctx: HouseCtx, onOpen: (p: HousePlay) => void = () => {}): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts()]);
  const p = new HousePlay(ctx); onOpen(p);
  if (ctx.night.beat !== 'asleep') await playNight(p);
  await playMorning(p); p.end();
}
