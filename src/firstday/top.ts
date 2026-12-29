/** Up in the glass room: a dusty lamp, the whole sea, and a cabinet that asks for three numbers which only two people know. */
import { openLetter } from '../house/letter';
import { openDrawing } from '../house/photo';
import { rings } from '../stage/rings';
import { hear } from '../stage/sound';
import { LETTER } from '../story/script';
import { ROOM, TOWER } from '../terrain/lighthouse';
import type { Spot2 } from '../terrain/places';
import type { Outside } from './outside';
import { CORE, out } from './places';

/** Two big fish, five small ones and a boot. */
export const CATCH = [2, 5, 1] as const;
const HOME: Spot2 = { x: -32, z: 60 }, Y = TOWER.top;
export async function onTop(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, hero = isle.hero, film = isle.film, door = CORE + ROOM.r, floor = o.at(0, Y, 0).y, stand = (x: number, z: number, to: Spot2) => { const p = out(x, z); isle.put(p.x, p.z, Math.atan2(p.x - to.x, p.z - to.z), floor + 0.1); hero.face(to.x, to.z); }, lampAt = out(0, CORE), krrr = () => { hear.hiss(); hud.word('krrr', isle.eyes.setY(isle.eyes.y + 0.4)); };
  const atLamp = () => film.shot({ eye: o.point(narrow ? -0.05 : 0.35, Y + 1.8, door + (narrow ? 1.2 : 0.85)), look: o.point(narrow ? -0.17 : 0, Y + 1.2, CORE), s: 0 }), atCabinet = () => film.shot({ eye: o.point(narrow ? 0.1 : 0.5, Y + 1.8, door + (narrow ? 1.2 : 0.85)), look: o.point(0.3, Y + 1.2, CORE), s: 0 });
  hud.air.set({ wind: 0.35, sea: 0.45, birds: 0.3 }); stand(-0.5, CORE + 0.85, lampAt); isle.pal.free = false; { const d = out(0.7, CORE + 0.95); isle.pal.dog.put(d.x, d.z, 0, floor); isle.pal.dog.face(lampAt.x, lampAt.z); }

  /* ---- a small window in the dust ---- */
  void atLamp(); void hud.dim(false, 1200); await o.wait(1.8);
  await o.press('wipe', '🧽', 'Wipe the dust away', async (n) => { isle.pose = 'use'; hear.scratch(); await o.wait(0.6); isle.pose = null; return n >= 2; });
  await hud.dim(true, 400); const eye = o.at(0, Y + 1.7, door + 0.2); void film.shot({ eye: [eye.x, eye.y, eye.z], look: [eye.x + 8, eye.y - 1.6, eye.z + 60], s: 0 }); hud.air.set({ sea: 0.9, wind: 0.3, birds: 0.5 }); await hud.dim(false, 600); await o.wait(3); await hud.dim(true, 400);

  /* ---- the cabinet ---- */
  hud.air.set({ wind: 0.3, sea: 0.4, birds: 0.2 }); stand(0.5, CORE + 0.9, lampAt); void atCabinet(); await hud.dim(false, 400); krrr(); await o.talk('cabinet');
  const tries = [0, 0, 0]; let looked = false;
  for (;;) { isle.pose = 'use'; const open = await rings(hud, 'What did we catch? The biggest first.', CATCH, '🖍️ Think of my old drawing', tries); isle.pose = null; if (open) break; looked = true; await openDrawing(hud.el); }
  ctx.noticed('logic', !looked); hear.creak(0.8); await o.wait(0.6); await openLetter(hud.el, hud.mentor, LETTER);

  /* ---- click ---- */
  await hud.dim(true, 400); stand(-0.5, CORE + 0.85, lampAt); void atLamp(); await hud.dim(false, 400); krrr(); await o.talk('lamp');
  await o.press('switch', '🔘', 'Switch it on', async () => { isle.pose = 'use'; await o.wait(0.25); hear.click(); hud.word('click', o.at(0.35, Y + 1.7, CORE + 0.4)); await o.wait(0.7); isle.pose = null; return true; });
  await o.wait(1.6); await o.talk('lamp-dark');

  /* ---- black clouds, and three holes in the roof ---- */
  await hud.dim(true, 400); stand(2.75, CORE + 2.85, HOME); const me = isle.body, turn = Math.atan2(HOME.x - me.x, HOME.z - me.z); hud.air.set({ wind: 0.8, sea: 0.6 }); void film.shot({ eye: [me.x - Math.sin(turn) * 1.5 + Math.cos(turn) * 0.75, floor + 2.05, me.z - Math.cos(turn) * 1.5 - Math.sin(turn) * 0.75], look: [HOME.x, 6, HOME.z], s: 0, zoom: 1.15 });
  await hud.dim(false, 500); await o.wait(1); hear.thunder(); hud.word('BROOOOM', isle.eyes.setY(isle.eyes.y + 0.7), { big: true, cold: true }); await o.wait(1.2); hear.bark(2); await o.wait(1); await hud.dim(true, 700);
}
