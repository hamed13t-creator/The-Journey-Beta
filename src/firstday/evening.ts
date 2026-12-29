/** The second night in the house: a dry bed, an empty hook, a dream about stars, and a howl that cannot be the door of the tower. */
import { hear } from '../stage/sound';
import type { HouseCtx } from '../house/houseplay';
import { indoors, sleepAt } from '../house/indoors';
import { NAIL } from '../house/inside';
import { FURNITURE } from '../house/plan';
import { remember } from '../memory';
import type { OnOpen } from './outside';

/** Rain on the whole roof, and not one drop inside. */
export async function secondNight(ctx: HouseCtx, onOpen: OnOpen): Promise<void> {
  const { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry: true, open: false, rain: 0.8 }), sleep = sleepAt(bed); let end: () => void = () => {}; const slept = new Promise<void>((r) => { end = r; });
  void p.hud.dim(false, 1200); await p.wait(1.6); p.list = () => [sleep]; p.help = () => ({ x: sleep.stand![0], z: sleep.stand![1], hint: 'My old bed is dry!' }); p.act = async () => { end(); }; p.free(true); await slept; p.begin();
  s.lieDown(); s.look({ x: bed[0] - 0.3, y: 0.7, z: bed[1], dist: 4, pitch: 0.6 }, 0.9); void s.dogTo(bed[0] - 0.95, bed[1] + 0.5, false, bed); await p.wait(3.2); s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1); await p.wait(3.4); await p.hud.dim(true, 1800); p.end();
}
/** The night of the stars. Then the hero is awake: the roof is dry, the door in the tower is closed, and something still keeps time. */
export async function afterTheDream(ctx: HouseCtx, onOpen: OnOpen): Promise<void> {
  await remember(ctx, onOpen); const { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry: true, open: false }), w = FURNITURE.woodbox; s.flames.power = 0.25; s.lieDown(true); s.look({ x: bed[0] - 0.3, y: 0.6, z: bed[1], dist: 3.8, pitch: 0.4 }); s.cut(); p.hud.air.set({}); void p.hud.dim(false, 1600); await p.wait(2.6);
  hear.howl(); await p.wait(4.8); await p.wait(2); void s.dogTo(w.x + 1.2, w.z + 0.9, true, [w.x, w.z]); s.look({ x: w.x + 0.7, y: 0.45, z: w.z, dist: 3.8 }, 1); hear.howl(); p.hud.word('WHOOOOO', p.over(s.dog.at, 1.1), { big: true, cold: true, ms: 3400 }); await p.wait(5.2); await p.hud.dim(true, 1400); p.end();
}
