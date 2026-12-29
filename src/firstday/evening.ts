/** The second night in the house: supper, a letter that is read again, a dream about stars, and what the hero understands when the fire is nearly out. */
import { hear } from '../stage/sound';
import type { HouseCtx } from '../house/houseplay';
import { goToBed, indoors, sleepAt } from '../house/indoors';
import { LETTER, openLetter } from '../house/letter';
import { FURNITURE } from '../house/plan';
import { remember } from '../memory';
import { carries } from '../story/tale';
import type { OnOpen } from './outside';

const S = FURNITURE.stove, T = FURNITURE.table;
export async function secondNight(ctx: HouseCtx, onOpen: OnOpen, dry: boolean): Promise<void> {
  const { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry, open: false, rain: 0.55 }), { mentor } = p.hud; let eaten = false, end: () => void = () => {}; const slept = new Promise<void>((r) => { end = r; });
  void p.hud.dim(false, 1200); await p.wait(1.6);
  await p.say('hero', dry ? p.by('Listen! It rains, and it is dry in here.', 'Last night it said plic, and ploc, and ping. Tonight it only rustles, far up there. I made that.') : p.by('Plic, ploc. It rains into the house again!', 'Plic. Ploc. Ping. My old friends. I have a key, a letter and a wet pillow.'));
  mentor.hide(); hear.howl(1.1); p.hud.word('WHOOOOO', p.over(s.hero.at, 2.2), { big: true, cold: true, ms: 2800 }); await p.wait(2.2); hear.whine(); await p.say('hero', p.by('It howls again! But I repaired the door!', `That cannot be. I have hung that door straight, with my own hands, and it is shut. So who is howling now, ${ctx.dog}?`)); mentor.hide();
  p.list = () => [...(eaten ? [] : [{ id: 'supper', icon: '🍲', label: 'Cook supper', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35] as [number, number], next: true }]), { id: 'letter', icon: '✉️', label: "Read Amira's letter again", x: T.x + 0.2, y: 1.05, z: T.z, stand: [T.x + 0.2, T.z - 0.8] as [number, number] }, { ...sleepAt(bed), next: eaten }];
  p.help = () => { const d = p.list().find((q) => q.next)!; return { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: eaten ? 'My eyes are closing.' : 'I am hungry.', radio: 'Krrr... good night, dear... krrr...' }; };
  p.act = async (id) => {
    if (id === 'letter') { s.hero.hold('use'); await openLetter(p.hud.el, mentor, LETTER, 'mira'); s.hero.hold(null); void p.think(p.by('One little lamp. What did it do?', 'One little lamp, she writes, and I know what it did. Do I?')); return; }
    if (id === 'supper') { const soaked = ctx.tale().facts.includes('beans'); eaten = true; s.hero.hold('use'); s.look({ x: S.x + 0.3, y: 1, z: S.z + 0.2, dist: 3.8 }, 1.4); for (const w of ['blub', 'blubb', 'mmmh']) { hear.hiss(); p.hud.word(w, p.over(s.hero.at, 1.8), { ms: 700 }); await p.wait(0.6); } s.hero.hold(null); hear.munch(); await p.say('hero', soaked ? p.by('Beans! They were in the water all night.', 'Beans. They lay in the water the whole night and the whole day, and now they are as soft as butter.') : p.by('Lentils again. Good!', 'Lentils again. Hot, and mine.')); s.look(null); return; }
    await goToBed(p, bed, ['There was something over my bed...', `There is an empty nail over the bed, ${ctx.dog}. Why do I look at it all the time?`]); end();
  };
  p.free(true); await slept; p.end();
}
/** The night of the stars, and the fire that is nearly out. */
export async function afterTheDream(ctx: HouseCtx, onOpen: OnOpen, dry: boolean): Promise<void> {
  await remember(ctx, onOpen); const { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry, open: false }); s.flames.power = 0.25; s.lieDown(true, carries(ctx.tale(), 'blanket')); s.look({ x: bed[0] + 0.3, y: 0.6, z: bed[1], dist: 3.8, pitch: 0.4 }); s.cut(); void p.hud.dim(false, 1600); await p.wait(2);
  await p.say('hero', p.by('The star ball! That is what hung there.', 'The star ball. That is what hung there.')); await p.wait(0.6); await p.say('hero', p.by("And Grandpa's lamp is a very, very big lamp.", "... And Grandpa's lamp is a very, very big lamp."), ['🌙']); p.hud.mentor.hide(); await p.hud.dim(true, 1400); p.end();
}
