/** The old house from the first night to the first letter. Resolves when the hero steps out into the morning, or touches the empty nail. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadVillage } from '../stage/village';
import { HousePlay, type HouseCtx } from './houseplay';
import { playMorning, type Exit } from './morningplay';
import { playNight } from './nightplay';

export type { HouseCtx } from './houseplay';
export type { Exit } from './morningplay';
export { visitHouse } from './visit';
/** `onOpen` gets the running play, so that the game can close the house early. */
export async function firstNight(ctx: HouseCtx, onOpen: (p: HousePlay) => void = () => {}): Promise<Exit> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts()]);
  const p = new HousePlay(ctx); onOpen(p);
  if (ctx.night.beat !== 'asleep') await playNight(p);
  const exit = await playMorning(p); p.end(); return exit;
}
