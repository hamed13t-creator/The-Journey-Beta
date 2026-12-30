/** The evening of a free day: supper from what the day has brought, and sleep. On the evening before the mast is ready, home is on the radio. */
import { nextPart, storyOver } from '../firstday/day';
import { h } from '../game/dom';
import type { HousePlay } from '../house/houseplay';
import { RADIO, call, goToBed, indoors, sleepAt } from '../house/indoors';
import { FURNITURE } from '../house/plan';
import { hear } from '../stage/sound';
import { did, note } from '../story/tale';
import { nextWish, rain, sleep, type Free } from './free';
import type { OutCtx } from './world';

export async function freeEvening(ctx: OutCtx, onOpen: (p: HousePlay) => void, f: Free, keep: (f: Free) => void): Promise<Free> {
  const over = storyOver(ctx), wet = rain(f.day + 1) > 0, talks = nextPart(ctx) === 'mast' && !did(ctx.tale(), 'letter'), { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry: true, open: true, rain: wet ? 0.4 : 0 }), S = FURNITURE.stove, { mentor } = p.hud; void p.hud.dim(false, 900); await p.wait(0.8);
  const after = talks ? 'radio' : 'sleep'; let step: 'supper' | 'radio' | 'sleep' = f.basket.fish || f.basket.green ? 'supper' : after, end: () => void = () => {}; const slept = new Promise<void>((r) => { end = r; });
  p.list = () => [step === 'supper' ? { id: 'supper', icon: '🍳', label: 'Cook what the day has brought', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35], next: true } : step === 'radio' ? RADIO : sleepAt(bed)];
  p.help = () => { const d = p.list()[0]; return { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, hint: step === 'supper' ? 'I am hungry. The stove is warm.' : step === 'radio' ? 'The radio!' : 'My eyes are closing.' }; };
  p.act = async (id) => {
    if (id === 'supper') { s.hero.hold('use'); s.look({ x: S.x + 0.3, y: 1, z: S.z + 0.2, dist: 3.8 }, 1.4); for (let i = 0; i < 3; i++) { hear.hiss(); p.hud.word(['tsss', 'tssss', 'mmmh'][i], p.over(s.hero.at, 1.8), { ms: 700 }); await p.wait(0.6); } s.hero.hold(null); hear.munch(); mentor.hide(); step = after; s.look(null); return; }
    if (id === 'radio') { await call(p, () => p.talk('letter')); ctx.tell(note(ctx.tale(), 'letter')); step = 'sleep'; return; }
    if (nextPart(ctx) === 'mast' && !did(ctx.tale(), 'awake')) { s.lieDown(); s.look({ x: bed[0] + 0.3, y: 0.4, z: bed[1], dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(bed[0] - 0.95, bed[1] + 0.5, false, bed); await p.wait(3.2); hear.hiss(); await p.wait(0.8); await p.talk('awake'); hear.hiss(); ctx.tell(note(ctx.tale(), 'awake')); await p.wait(1.4); await p.hud.dim(true, 1800); }
    else await goToBed(p, bed); end();
  };
  p.free(true); await slept; f = sleep(nextWish(f)); keep(f); const later = h('div.sc-later', over ? 'Two weeks later' : 'Some days later'); p.hud.el.append(later); if (rain(f.day)) hear.drop('water'); await p.wait(1.7); p.end(); return f;
}
