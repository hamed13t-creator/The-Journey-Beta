/** The first day, from the door of the old house to a dry bed. Every finished part is saved, and whoever comes back goes on with the next one. */
import { loadNature } from '../stage/outdoors';
import type { RoamCtx } from '../terrain/roam';
import type { HouseCtx } from '../house/houseplay';
import { playRoof } from '../repairs/roof';
import { playWorkshop } from '../repairs/workshop';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { DAY, DUSK, LATE, MORNING } from '../terrain/mood';
import { HOUSE_WALLS, type Spot2 } from '../terrain/places';
import { loadVillage } from '../stage/village';
import { hear } from '../stage/sound';
import { nextPart, type FirstPart } from './day';
import { forceTheDoor } from './door';
import { secondNight } from './evening';
import { goOut, outOfTheDoor, type OnOpen, type Outside } from './outside';
import { BENCH, EAVES, FRONT, GATE, HOME, TO_BENCH, TO_TOWER, WITH_BOARDS, out } from './places';
import { newStairs, toTheHole } from './tower';
import { onTop } from './top';

export interface DayCtx extends RoamCtx, HouseCtx { day: number; saveDay: (n: number) => void }
const COVE: Spot2 = { x: -74, z: 112 }, SHORE: Spot2 = { x: -46, z: 78 };

export async function firstDay(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  const PLAY: Record<FirstPart, () => Promise<void>> = {
    way: async () => {
      const o = await goOut(ctx, onOpen, MORNING, false); await outOfTheDoor(o); o.passing('boat', SHORE, 12, 'Our boat! Poor boat.', 'Down there she lies. First the light, then I mend you. I promise.'); o.passing('cove', COVE, 9, 'Splash! What was that?', 'Something big and dark slid into the water down there. A dog? A dog that swims under water?');
      await o.toTower(TO_TOWER, 'Follow the big light', o.by('To the tower, with the arrow!', 'It stands on its hill, where everybody can see it. I only have to walk.')); if (!o.closed) await forceTheDoor(o); o.end();
    },
    hole: () => toTheHole(ctx, onOpen),
    boards: async () => {
      const o = await goOut(ctx, onOpen, DAY, true); leave(o); o.stay = ['Not that way. The workshop!', 'That way can wait. First I need boards.']; o.carry('step'); void o.hud.dim(false, 900); o.think(o.by('To the workshop! There is wood.', 'Boards, a saw, a bench: all of that is in the workshop behind the house.'), 3.6);
      await o.reach({ id: 'the-workshop', icon: '🪚', text: 'Go to the workshop', sign: 'To the workshop', at: [BENCH.x, o.isle.ground.land(BENCH.x, BENCH.z) + 3.4, BENCH.z - 3], way: TO_BENCH, block: HOUSE_WALLS, reach: 1.6, hint: o.by('The workshop is near our house!', 'The open shed with the wooden roof, on the other side of the house.') }); await shut(o); await playWorkshop(ctx, onOpen);
    },
    stairs: async () => {
      const o = await goOut(ctx, onOpen, DAY, true); o.isle.hour(DAY, LATE, 0.5); o.stand({ x: -60.6, z: 53 }, { x: -59, z: 62 }); o.carry('boards'); hear.creak(0.6); void o.hud.dim(false, 900); o.think(o.by('Four new steps! Back to the tower!', 'Four new steps, and they are heavier than they look. Up the hill with them.'), 3.4);
      await o.toTower(WITH_BOARDS, 'Bring the steps to the tower', o.by('Up to the tower!', 'The boards do not walk up there alone.')); if (!o.closed) await o.enter(); o.end(); await newStairs(ctx, onOpen);
    },
    top: async () => { const o = await goOut(ctx, onOpen, LATE, true); await onTop(o); o.end(); },
    roof: async () => {
      const o = await goOut(ctx, onOpen, DUSK, true); leave(o); o.stay = ['Not that way. Home!', 'Not now. Home, before the rain comes.']; o.hud.air.set({ wind: 0.7, sea: 0.6 }); void o.hud.dim(false, 900); o.think(o.by('Run, before the rain!', `Run, ${ctx.dog}! I can smell the rain already.`), 3); let wet = 0; const tick = o.onTick; o.onTick = (dt) => { tick(dt); wet += dt; if (wet > 14) { o.isle.raining = Math.min(0.35, (wet - 14) / 40); } };
      await o.reach({ id: 'the-roof', icon: '🏠', text: 'Home, before it rains', sign: 'To the ladder at the house', at: [EAVES.x, o.isle.ground.land(EAVES.x, EAVES.z) + 5.4, EAVES.z - 2], way: HOME, block: HOUSE_WALLS, reach: 1.8, hint: o.by('Home, with the arrow!', 'Down the hill, the way I came this morning.') }); await shut(o); await playRoof(ctx, onOpen, true);
    },
    night: () => secondNight(ctx, onOpen),
  };
  for (let day = ctx.day; ; ) { const part = nextPart(day); if (!part) return; await PLAY[part](); ctx.saveDay(++day); }

  /** Out of the tower door. */
  function leave(o: Outside) { o.stand(GATE, out(0, FRONT + 6)); hear.creak(0.8); }
  async function shut(o: Outside) { o.hud.mentor.hide(); await o.hud.dim(true, 600); o.end(); }
}
