/** Inside the tower on the first day: once up to the gap in the stairs, and once with new steps, past the howling door and on to the lamp. */
import type { PlayCtx } from '../stage/play';
import { Play } from '../stage/play';
import { Gauge } from '../stage/hands';
import { climb, toStairs } from '../repairs/tower/climb';
import { FLOORS, STAIR, STEPS, spot } from '../repairs/tower/plan';
import { openShaft, type Shaft } from '../repairs/tower/shaft';
import { howlingDoor } from '../repairs/tower/roofplay';
import { hole, stairs } from '../repairs/tower/stairs';

export type Open = (p: Play<Shaft>) => void;
/** The tower, dark at first, with everything that the story has not brought yet out of sight. */
export async function inside(ctx: PlayCtx, onOpen: Open) { const s = await openShaft(ctx.look), p = new Play(ctx, s, 'wood'); onOpen(p); await p.hud.dim(true, 0); return { s, p }; }
export async function toTheHole(ctx: PlayCtx, onOpen: Open): Promise<void> { const { p } = await inside(ctx, onOpen); await hole(p); p.end(); }
export async function newStairs(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await inside(ctx, onOpen); s.dirt.fill(0.3); await stairs(p, new Gauge(p)); s.look(null);

  const Y = FLOORS[1], [ux, uz] = spot(STAIR.from, STAIR.r);

  /* ---- the door that howls, and then on to the lamp ---- */
  await howlingDoor(p); let go: () => void = () => {}; const up = new Promise<void>((r) => { go = r; }); p.list = () => [{ id: 'stairs', icon: '⬆️', label: 'Climb to the lamp', x: ux, y: Y + 1, z: uz, stand: [ux, uz], next: true }];
  p.help = () => ({ x: ux - 0.3, z: uz, hint: 'Up to the lamp!' }); p.act = async () => { go(); };
  p.free(true); await up; p.begin(); await toStairs(p, 1); await climb(p, STEPS[1]); await p.hud.dim(true, 700); p.end();
}
