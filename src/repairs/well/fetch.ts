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
  p.list = () => [...left].map((id) => ({ id, ...THING[id], y: SPARE.y + 0.3, z: -2.2, stand, next: true })); p.help = () => ({ x: stand[0], z: stand[1], hint: 'There, under the shelf!' });
  p.act = async (id) => {
    const k = id as keyof Shed['spare']; s.look({ x: SPARE.x - 0.4, y: 1.1, z: -1.7, dist: 3.4, yaw: -0.25, pitch: 0.14 }, 1.8); s.hero.face(SPARE.x, -2.4); s.hero.hold('use'); await p.wait(0.8); if (k === 'coil') hear.rope(); else hear.drop('wood', 0.6); s.spare[k].visible = false; left.delete(k); sfx.right(); s.hero.hold(null);
    mentor.hide(); s.look(null); if (!left.size) done();
  };
  p.free(true); await both; p.begin();

  /* ---- why there is a well at all ---- */
  hear.hiss(); await p.talk('wheel');
  let out: () => void = () => {}; const gone = new Promise<void>((r) => { out = r; }); p.list = () => [{ id: 'out', icon: '🚪', label: 'Back to the well', x: 1.5, y: 0.2, z: 2.35, stand: [1.5, 2.1], walk: 0.4, next: true }]; p.help = () => ({ x: 1.5, z: 1.7, hint: 'Back to the well!' }); p.act = async () => { out(); }; p.free(true); await gone; await p.hud.dim(true, 600); p.end();
}
