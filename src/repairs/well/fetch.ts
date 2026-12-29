/** In the workshop hang a new wheel and a rope that nobody ever used. The hero takes both, and asks what they were for. */
import { hear } from '../../stage/sound';
import { sfx } from '../../island/sfx';
import type { Place } from '../../stage/place';
import { Play, type PlayCtx } from '../../stage/play';
import { viewOf } from '../../terrain/vista';
import { SPARE, Shed } from '../workshop/shed';

export async function fetchWheel(ctx: PlayCtx, onOpen: (p: Play<Place>) => void): Promise<void> {
  const s = new Shed(ctx.look, await viewOf('shop', ctx.look)), p = new Play(ctx, s, 'wood'), { mentor } = p.hud; onOpen(p); p.hud.air.set({ wind: 0.15, birds: 0.25 }); await p.hud.dim(true, 0); s.tidy(); s.hero.put(1.5, 1.2, -2.6); s.cut(); void p.hud.dim(false, 700);
  const left = new Set<keyof Shed['spare']>(['wheel', 'coil']), THING = { wheel: { icon: '🛞', label: 'Take the new wheel', x: SPARE.x - 0.28 }, coil: { icon: '🪢', label: 'Take the rope', x: SPARE.x + 0.27 } }, stand: [number, number] = [2.0, -0.85]; let done: () => void = () => {}; const both = new Promise<void>((r) => { done = r; });
  p.list = () => [...left].map((id) => ({ id, ...THING[id], y: SPARE.y + 0.3, z: -2.2, stand, next: true })); p.help = () => ({ x: stand[0], z: stand[1], think: p.by('There, under the shelf!', 'Under the shelf, over the chest. There they hang.'), radio: 'What are you looking for in there, dear?' });
  p.act = async (id) => {
    const k = id as keyof Shed['spare']; s.look({ x: SPARE.x - 0.4, y: 1.1, z: -1.7, dist: 3.4, yaw: -0.25, pitch: 0.14 }, 1.8); s.hero.face(SPARE.x, -2.4); s.hero.hold('use'); await p.wait(0.8); if (k === 'coil') hear.rope(); else hear.drop('wood', 0.6); s.spare[k].visible = false; left.delete(k); sfx.right(); s.hero.hold(null);
    await p.say('hero', k === 'wheel' ? p.by('A brand new wheel!', 'I remembered right. Oak, not one scratch, and it has never carried a bucket.') : p.by('A long, strong rope!', 'New rope, dry and strong. It smells of the shop where somebody bought it.')); mentor.hide(); s.look(null); if (!left.size) done();
  };
  p.free(true); await both; p.begin();

  /* ---- why there is a well at all ---- */
  hear.hiss(); await p.say('hero', p.by('Grandpa, I take the wheel for the well!', 'Grandpa, the wheel of the well has fallen in. I am taking the new one from your workshop.'));
  await p.say('tamo', p.by('Take it! I dug that well myself.', 'Take it, Captain. I bought it for the well in our last autumn. Every stone down there I have laid myself.'));
  await p.say('hero', p.by('Did you look for water?', 'Six metres deep, alone? How did you know that there was water?'));
  await p.say('tamo', p.by('No. I looked for something else. I found only water.', 'I did not know it. I was not digging for water. I was looking for something else, and all I found was water.')); hear.hiss(); await p.wait(1.1);
  await p.say('mira', p.by('And it is good water! Now go, dear.', 'And very good water it is. Go now, dear, before the sun is high.')); hear.hiss(); await p.wait(0.5);
  await p.say('hero', p.by('What did he look for?', `Something else? ${ctx.dog}, who digs six metres deep for "something else"?`)); mentor.hide();
  let out: () => void = () => {}; const gone = new Promise<void>((r) => { out = r; }); p.list = () => [{ id: 'out', icon: '🚪', label: 'Back to the well', x: 1.5, y: 0.2, z: 2.35, stand: [1.5, 2.1], walk: 0.4, next: true }]; p.help = () => ({ x: 1.5, z: 1.7, think: p.by('Back to the well!', 'Both arms full. Back to the well.'), radio: 'Off you go, dear.' }); p.act = async () => { out(); }; p.free(true); await gone; await p.hud.dim(true, 600); p.end();
}
