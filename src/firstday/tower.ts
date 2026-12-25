/** Inside the tower on the first day: once up to the hole, and once with new steps, up to the notebook and on to the lamp. */
import type { PlayCtx } from '../stage/play';
import { Play } from '../stage/play';
import { Gauge } from '../stage/hands';
import { hear } from '../stage/sound';
import { climb, toStairs } from '../repairs/tower/climb';
import { FLOORS, STAIR, at, spot } from '../repairs/tower/plan';
import { RISES } from '../repairs/tower/rules';
import { Shaft } from '../repairs/tower/shaft';
import { hole, stairs } from '../repairs/tower/stairs';
import { openBook } from './book';

export type Open = (p: Play<Shaft>) => void;
/** The tower, dark at first, with everything that the story has not brought yet out of sight. */
export async function inside(ctx: PlayCtx, onOpen: Open) { const s = new Shaft(ctx.look), p = new Play(ctx, s, 'wood'); onOpen(p); s.parts.visible = false; await p.hud.dim(true, 0); return { s, p }; }
export async function toTheHole(ctx: PlayCtx, onOpen: Open): Promise<void> { const { p } = await inside(ctx, onOpen); await hole(p); p.end(); }
export async function newStairs(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await inside(ctx, onOpen), { mentor } = p.hud; s.shelve(); s.gust = 0.12; s.dirt.fill(0.3); await stairs(p, new Gauge(p), true);

  /* ---- on the landing: somebody left a book ---- */
  const [tx, tz] = at('trunk'), Y = FLOORS[1]; s.look(null); let read = false, up: () => void = () => {}; const go = new Promise<void>((r) => { up = r; }), [ux, uz] = spot(STAIR.from, STAIR.r);
  p.list = () => [read ? { id: 'stairs', icon: '⬆️', label: 'Climb to the lamp', x: ux, y: Y + 1, z: uz, stand: [ux, uz], next: true } : { id: 'book', icon: '📖', label: 'Look at the book', x: tx + 0.1, y: Y + 1.1, z: tz, stand: [tx - 0.62, tz + 0.12], next: true }];
  p.help = () => (read ? { x: ux - 0.3, z: uz, think: p.by('Up to the lamp!', `${RISES} more steps, and these are all good.`), radio: 'Not much further, dear.' } : { x: tx - 0.6, z: tz, think: p.by('A book lies there!', 'On the old trunk there lies something that is not a bottle.'), radio: 'Look around you, dear. We never tidied up in there.' });
  p.act = async (id) => {
    if (id === 'stairs') { up(); return; } s.look({ x: tx - 0.2, y: Y + 1, z: tz + 0.1, dist: 3.8, yaw: -0.35, pitch: 0.2, low: 0.35, tall: { dist: 3.2 } }, 1.7); s.hero.hold('use'); await p.wait(0.8); s.book.visible = false; await openBook(p.hud.el, mentor); s.hero.hold(null); read = true; hear.star(2);
    await p.say('hero', p.by('A notebook, and a map of the island!', 'This one is not on our list. A notebook from both of them, and in the back a map of the whole island. From up there I can compare it.')); mentor.hide(); s.look(null);
  };
  p.free(true); await go; p.begin(); await toStairs(p, 1); await climb(p, RISES); await p.hud.dim(true, 700); p.end();
}
