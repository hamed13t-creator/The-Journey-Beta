/** Inside the tower on the first day: once up to the hole, and once with new steps, up to the notebook and on to the lamp. */
import type { PlayCtx } from '../stage/play';
import { Play } from '../stage/play';
import { Gauge } from '../stage/hands';
import { hear } from '../stage/sound';
import { climb, toStairs } from '../repairs/tower/climb';
import { BOOK, FLOORS, STAIR, STEPS, spot } from '../repairs/tower/plan';
import { openShaft, type Shaft } from '../repairs/tower/shaft';
import { howlingDoor } from '../repairs/tower/roofplay';
import { hole, stairs } from '../repairs/tower/stairs';
import { openBook } from './book';

export type Open = (p: Play<Shaft>) => void;
/** The tower, dark at first, with everything that the story has not brought yet out of sight. */
export async function inside(ctx: PlayCtx, onOpen: Open) { const s = await openShaft(ctx.look), p = new Play(ctx, s, 'wood'); onOpen(p); await p.hud.dim(true, 0); return { s, p }; }
export async function toTheHole(ctx: PlayCtx, onOpen: Open): Promise<void> { const { p } = await inside(ctx, onOpen); await hole(p); p.end(); }
export async function newStairs(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await inside(ctx, onOpen), { mentor } = p.hud; s.shelve(); s.dirt.fill(0.3); await stairs(p, new Gauge(p), true);

  /* ---- on the landing: somebody left a book ---- */
  const { x: tx, z: tz } = BOOK, foot = spot(STAIR.from - 14, 1.5), Y = FLOORS[1], [ux, uz] = spot(STAIR.from, STAIR.r); s.look(null); let go: () => void = () => {}; const step = () => new Promise<void>((r) => { go = r; }); let wait = step();
  p.list = () => [{ id: 'book', icon: '📖', label: 'Look at the book', x: tx, y: Y + 1.15, z: tz, stand: foot, next: true }];
  p.help = () => ({ x: foot[0], z: foot[1], think: p.by('A book lies there!', 'On the third step there lies something that nobody forgot by accident.'), radio: 'Look around you, dear. We never tidied up in there.' });
  p.act = async () => {
    s.look({ x: tx - 0.2, y: Y + 1, z: tz + 0.1, dist: 3.8, yaw: -0.35, pitch: 0.2, low: 0.35, tall: { dist: 3.2 } }, 1.7); s.hero.hold('use'); await p.wait(0.8); s.book.visible = false; await openBook(p.hud.el, mentor); s.hero.hold(null); hear.star(2);
    await p.say('hero', p.by('A notebook, and a map of the island!', 'This one is not on the list. A notebook from both of them, and in the back a map of the whole island.')); mentor.hide(); s.look(null); go();
  };
  p.free(true); await wait; p.begin();

  /* ---- the door that howls, and then on to the lamp ---- */
  await howlingDoor(p); wait = step(); p.list = () => [{ id: 'stairs', icon: '⬆️', label: 'Climb to the lamp', x: ux, y: Y + 1, z: uz, stand: [ux, uz], next: true }];
  p.help = () => ({ x: ux - 0.3, z: uz, think: p.by('Up to the lamp!', `${STEPS[1]} more steps, and these are all good.`), radio: 'Not much further, dear.' }); p.act = async () => { go(); };
  p.free(true); await wait; p.begin(); await toStairs(p, 1); await climb(p, STEPS[1]); await p.hud.dim(true, 700); p.end();
}
