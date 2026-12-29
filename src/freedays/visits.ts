/** Places where one simply walks in, also when the story wants nothing there: the house by day, the workshop, and the boat at the pier. */
import * as THREE from 'three';
import { finished } from '../firstday/day';
import { goDown } from '../house/cellarplay';
import { indoors } from '../house/indoors';
import { curious, seeIt } from '../house/morningplay';
import { DOORSTEP as MAT, FURNITURE, HATCH } from '../house/plan';
import { SLOT, Shed } from '../repairs/workshop/shed';
import type { ToolId } from '../repairs/workshop/rules';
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
  const at = { day: ctx.day, tale: ctx.tale() }, cellar = finished(at, 'below'), { p } = await indoors(ctx, onOpen, { hour: 'morning', dry: finished(at, 'roof'), open: cellar }), s = p.inside, S = FURNITURE.stove; void p.hud.dim(false, 700);
  return new Promise((done) => {
    const leave = async (to: 'out' | 'home') => { hear.creak(1); await p.hud.dim(true, 500); p.end(); done(to); };
    p.list = () => [{ ...way('Go outside', MAT.x, MAT.z + 0.2), next: !evening }, ...curious(p), ...(cellar ? [{ id: 'cellar', icon: '🪜', label: 'Down into the basement', x: HATCH.x + 0.2, y: 0.35, z: HATCH.z, stand: [HATCH.x + 0.95, HATCH.z] as [number, number] }] : []), ...(evening ? [{ id: 'home', icon: '🌙', label: 'Supper and bed', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35] as [number, number] }] : [])];
    p.help = () => ({ x: MAT.x, z: MAT.z - 0.4, think: p.by('Out again, into the sun!', 'Nobody has to sit inside on a day like this.'), radio: 'Krrr... go and get some air, dear... krrr...' });
    p.act = async (id) => { if (id === 'out' || id === 'home') await leave(id); else if (id === 'cellar') { await goDown(p, true, true); s.look(null); s.cut(); void p.hud.dim(false, 700); p.free(true); } else await seeIt(p, id); };
    p.free(true);
  });
}

/** The workshop: dark and in a mess until somebody has worked in it, then with every tool on its nail. */
export async function visitWorkshop(ctx: OutCtx, onOpen: Opened): Promise<void> {
  const tidy = finished({ day: ctx.day, tale: ctx.tale() }, 'boards'), s = new Shed(ctx.look, await viewOf('shop', ctx.look)), p = new Play(ctx, s, 'wood'); onOpen(p); p.hud.air.set({ wind: 0.15, birds: 0.25 }); await p.hud.dim(true, 0);
  if (tidy) { s.light(1); s.clean(); (Object.keys(SLOT) as ToolId[]).forEach((id) => s.hang(id)); } s.hero.put(1.5, 1.2, -2.6); s.cut(); void p.hud.dim(false, 700);
  await new Promise<void>((done) => {
    p.list = () => [{ ...way('Go outside', 1.5, 2.1), next: true }, { id: 'wall', icon: '🧰', label: "Look at Adam's wall", x: 0, y: 2, z: -2.2, stand: [0.1, -1.5] }];
    p.help = () => ({ x: 1.5, z: 1.7, think: p.by('Out again!', tidy ? 'Everything hangs where it belongs. Out again.' : 'Here I can do nothing now. Out again.'), radio: 'Leave the saw where it is, dear.' });
    p.act = async (id) => {
      if (id === 'out') { await p.hud.dim(true, 500); p.end(); done(); return; }
      s.hero.hold('use'); await p.wait(0.4); await p.say('hero', tidy ? p.by('Every tool is in its place!', 'Hammer, saw, plane, square. Every tool on its own nail, as Adam likes it.') : p.by('So dark! And all tools are on the floor.', 'The shutters are closed, and the tools lie on the floor. When I have something to build, I put this in order.')); s.hero.hold(null); p.hud.mentor.hide();
    };
    p.free(true);
  });
}

/** Into the boat while she lies at the pier: the hero sits, the dog looks over the bow, and she rocks. */
export async function sitInBoat(o: Wander, pier: Spot2): Promise<void> {
  const { isle } = o, { hero, pal } = isle, dog = pal.dog, boat = o.boat.obj, far = isle.follow.far, v = new THREE.Vector3(); await o.hud.dim(true, 350); pal.free = false; hear.splash();
  isle.carried = () => { boat.updateMatrixWorld(); for (const [a, x, y, z] of [[hero, -0.3, 0.06, -1.5], [dog, 0, 0.13, 1.7]] as const) { a.at.copy(boat.localToWorld(v.set(x, y, z))); a.heading = a.obj.rotation.y = boat.rotation.y; } isle.ride = 0; };
  hero.hold('sit'); isle.follow.far = 8; void o.hud.dim(false, 500); o.think(o.by('She rocks! I like it here.', 'The water knocks under the boards. She could sail today, and she could also not.'), 4);
  await o.press('ashore', '⬆️', 'Back on the pier', async () => true); o.hud.mentor.hide(); await o.hud.dim(true, 350); isle.carried = null; hero.hold(null); isle.follow.far = far; pal.free = true; o.stand(pier, { x: pier.x - 3, z: pier.z }); void o.hud.dim(false, 500);
}
