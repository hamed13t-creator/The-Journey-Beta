/** Places where one simply walks in, also when the story wants nothing there: the house by day, the workshop, and the boat at the pier. */
import * as THREE from 'three';
import { finished } from '../firstday/day';
import { goDown } from '../house/cellarplay';
import { indoors } from '../house/indoors';
import { curious, seeIt } from '../house/morningplay';
import { DOORSTEP as MAT, FURNITURE, HATCH } from '../house/plan';
import { Shed } from '../repairs/workshop/shed';
import { Play, type Doable } from '../stage/play';
import { hear } from '../stage/sound';
import { viewOf } from '../terrain/vista';
import type { Spot2 } from '../terrain/places';
import type { Wander } from './wander';
import type { OutCtx, Stageful } from './world';

type Opened = (p: Stageful) => void;
const way = (label: string, x: number, z: number): Doable => ({ id: 'out', icon: '🚪', label, x, y: 0.2, z: z + 0.25, stand: [x, z], walk: 0.4 });

/** The rooms by day. `evening`: the day may end here. */
export async function visitHouse(ctx: OutCtx, onOpen: Opened, evening: boolean): Promise<'out' | 'home'> {
  const at = ctx, cellar = finished(at, 'below'), { p } = await indoors(ctx, onOpen, { hour: 'morning', dry: finished(at, 'roof'), open: cellar }), s = p.inside, S = FURNITURE.stove; void p.hud.dim(false, 700);
  return new Promise((done) => {
    const leave = async (to: 'out' | 'home') => { hear.creak(1); await p.hud.dim(true, 500); p.end(); done(to); };
    p.list = () => [{ ...way('Go outside', MAT.x, MAT.z + 0.2), next: !evening }, ...curious(p), ...(cellar ? [{ id: 'cellar', icon: '🪜', label: 'Down into the basement', x: HATCH.x + 0.2, y: 0.35, z: HATCH.z, stand: [HATCH.x + 0.95, HATCH.z] as [number, number] }] : []), ...(evening ? [{ id: 'home', icon: '🌙', label: 'Supper and bed', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35] as [number, number] }] : [])];
    p.help = () => ({ x: MAT.x, z: MAT.z - 0.4, hint: 'Out again, into the sun!' });
    p.act = async (id) => { if (id === 'out' || id === 'home') await leave(id); else if (id === 'cellar') { await goDown(p, true, true); s.look(null); s.cut(); void p.hud.dim(false, 700); p.free(true); } else await seeIt(p, id); };
    p.free(true);
  });
}

/** The workshop: dark and in a mess until somebody has worked in it, then with every tool on its nail. */
export async function visitWorkshop(ctx: OutCtx, onOpen: Opened): Promise<void> {
  const tidy = finished(ctx, 'boards'), s = new Shed(ctx.look, await viewOf('shop', ctx.look)), p = new Play(ctx, s, 'wood'); onOpen(p); p.hud.air.set({ wind: 0.15, birds: 0.25 }); await p.hud.dim(true, 0);
  if (tidy) s.tidy(); s.spare.wheel.visible = s.spare.coil.visible = !finished(ctx, 'water'); s.hero.put(1.5, 1.2, -2.6); s.cut(); void p.hud.dim(false, 700);
  await new Promise<void>((done) => {
    p.list = () => [{ ...way('Go outside', 1.5, 2.1), next: true }, { id: 'wall', icon: '🧰', label: "Look at Adam's wall", x: 0, y: 2, z: -2.2, stand: [0.1, -1.5] }];
    p.help = () => ({ x: 1.5, z: 1.7, hint: 'Out again!' });
    p.act = async (id) => {
      if (id === 'out') { await p.hud.dim(true, 500); p.end(); done(); return; }
      s.hero.hold('use'); await p.wait(0.4); s.hero.hold(null); p.hud.mentor.hide();
    };
    p.free(true);
  });
}

/** Into the boat while she lies at the pier: the hero sits, the dog looks over the bow, and she rocks. */
export async function sitInBoat(o: Wander, pier: Spot2): Promise<void> {
  const { isle } = o, { hero, pal } = isle, dog = pal.dog, boat = o.boat.obj, far = isle.follow.far, v = new THREE.Vector3(); await o.hud.dim(true, 350); pal.free = false; hear.splash();
  isle.carried = () => { boat.updateMatrixWorld(); for (const [a, x, y, z] of [[hero, -0.3, 0.06, -1.5], [dog, 0, 0.13, 1.7]] as const) { a.at.copy(boat.localToWorld(v.set(x, y, z))); a.heading = a.obj.rotation.y = boat.rotation.y; } isle.ride = 0; };
  hero.hold('sit'); isle.follow.far = 8; void o.hud.dim(false, 500); 
  await o.press('ashore', '⬆️', 'Back on the pier', async () => true); o.hud.mentor.hide(); await o.hud.dim(true, 350); isle.carried = null; hero.hold(null); isle.follow.far = far; pal.free = true; o.stand(pier, { x: pier.x - 3, z: pier.z }); void o.hud.dim(false, 500);
}
