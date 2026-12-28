/** Up in the glass room: the lamp stays dark, the map fits the island, and a cabinet asks for three numbers that only two people know. */
import { LETTER, openLetter } from '../house/letter';
import { openDrawing } from '../house/photo';
import { rings } from '../stage/rings';
import { hear } from '../stage/sound';
import { did, note } from '../story/tale';
import { ROOM, TOWER } from '../terrain/lighthouse';
import type { Spot2 } from '../terrain/places';
import { loadIsland } from '../terrain/load';
import { Chart } from './chart';
import { HOUSE_PLACE, bearing } from './chartrules';
import { around, gap } from '../terrain/heading';
import type { Outside } from './outside';
import { CORE, out } from './places';

/** Two big fish, five small ones and a boot. */
export const CATCH = [2, 5, 1] as const;
const PEAK: Spot2 = { x: 31, z: -76 };
const Y = TOWER.top;
export async function onTop(o: Outside, dry: boolean): Promise<void> {
  const { isle, hud, ctx, narrow } = o, hero = isle.hero, film = isle.film, data = await loadIsland(), door = CORE + ROOM.r, floor = o.at(0, Y, 0).y, stand = (x: number, z: number, to: Spot2) => { const p = out(x, z); isle.put(p.x, p.z, Math.atan2(p.x - to.x, p.z - to.z), floor + 0.1); hero.face(to.x, to.z); }, lampAt = out(0, CORE);
  hud.air.set({ wind: 0.35, sea: 0.45, birds: 0.3 }); stand(-0.5, CORE + 0.85, lampAt); isle.pal.free = false; { const d = out(0.7, CORE + 0.95); isle.pal.dog.put(d.x, d.z, 0, floor); isle.pal.dog.face(lampAt.x, lampAt.z); }

  /* ---- click ---- */
  void film.shot({ eye: o.point(narrow ? -0.05 : 0.35, Y + 1.8, door + (narrow ? 1.2 : 0.85)), look: o.point(narrow ? -0.17 : 0, Y + 1.2, CORE), s: 0 }); void hud.dim(false, 1200); await o.wait(1.8);
  await o.say('The big light! It is as big as me.', 'So here it is, the big light. As big as me, and behind it the whole sea.'); hud.mentor.hide();
  await o.press('switch', '🔘', 'Switch it on', async (n) => { isle.pose = 'use'; await o.wait(0.25); hear.click(); hud.word(n < 3 ? 'click' : 'CLICK!', o.at(0.35, Y + 1.7, CORE + 0.4), { big: n > 2 }); await o.wait(0.7); isle.pose = null; if (n === 1) o.think(o.by('Nothing. Again!', 'Nothing. Once more.'), 1.6); if (n === 2) hear.whine(); return n >= 3; });
  await o.say('It does not work.', 'Click, and nothing. Not even a glow. Something in there is broken, or burnt out, or both.'); hud.mentor.hide();

  /* ---- the map ---- */
  const rail = out(2.75, CORE + 2.85), step = out(0, door + 1), wall = { x: lampAt.x, z: lampAt.z, w: ROOM.r * 2, d: ROOM.r * 2 }; isle.follow.room = { ...lampAt, r: ROOM.r, gap: ROOM.gap, door: Math.atan2(step.x - lampAt.x, step.z - lampAt.z) }; stand(-0.5, CORE + 0.85, step); film.release(1.2);
  await o.reach({ id: 'the-railing', icon: '👀', text: 'Go out to the railing', sign: 'Out to the railing', at: [rail.x, floor + 1.7, rail.z], way: [step, rail], from: (p) => (gap(p, lampAt) < ROOM.r + 0.3 ? [step, rail] : [...around(p, rail, wall), rail]), reach: 0.75, hint: o.by('Out of the glass room!', 'From out there I must see the whole island.') });
  stand(2.75, CORE + 2.85, HOUSE_PLACE); const me = { ...rail }, behind = (() => { const a = Math.atan2(HOUSE_PLACE.x - me.x, HOUSE_PLACE.z - me.z); return [me.x - Math.sin(a) * 1.5 + Math.cos(a) * 0.75, floor + 2.05, me.z - Math.cos(a) * 1.5 - Math.sin(a) * 0.75] as [number, number, number]; })(); let eye: [number, number, number] = behind;
  /** Look at a place so that it stands beside the paper (or above it), not behind it. */
  const at = (p: Spot2, zoom: number, s: number, free = false) => { const y = Math.max(0, isle.ground.land(p.x, p.z)) + 1.5, dx = p.x - eye[0], dz = p.z - eye[2], l = Math.hypot(dx, dz), f = (Math.tan(((isle.camera.fov / 2) * Math.PI) / 180) / zoom) * l, side = free || narrow ? 0 : f * isle.camera.aspect * 0.5, down = narrow && !free ? f * 0.42 : 0; void film.shot({ eye, look: [p.x - (dz / l) * side, y - down, p.z + (dx / l) * side], s, zoom }); };
  isle.pose = 'use'; at(HOUSE_PLACE, 1.15, 1.6); await o.say('Now the map from the notebook!', 'The whole island. Now I need the last page of the notebook. The map.', o.by('Unfold it ▸', 'Unfold it ▸')); hud.mentor.hide();
  const chart = new Chart(hud.el, data, { easy: ctx.easy, way: bearing(me, HOUSE_PLACE), mentor: hud.mentor }), right = await chart.hold(); if (right) ctx.noticed('logic', true); hear.star(2); await o.wait(0.7);
  eye = [me.x, floor + 2.3, me.z];                                             // through the hero's own eyes
  await chart.read((p) => { const far = Math.hypot(p.x - eye[0], p.z - eye[2]); at(p, Math.min(3.4, Math.max(1.3, far / 48)), 1.3); hud.setPins([{ id: `see-${p.id}`, icon: p.icon, label: p.name, x: p.x, y: Math.max(0, isle.ground.land(p.x, p.z)) + 5, z: p.z }]); }, () => { hud.setPins([]); at(PEAK, 1.25, 1.8); });
  chart.end(); isle.pose = null; eye = behind; hud.mentor.hide();

  /* ---- the cabinet ---- */
  await hud.dim(true, 400); stand(0.5, CORE + 0.9, lampAt); void film.shot({ eye: o.point(narrow ? 0.1 : 0.5, Y + 1.8, door + (narrow ? 1.2 : 0.85)), look: o.point(0.3, Y + 1.2, CORE), s: 0 }); await hud.dim(false, 400);
  await o.say('A cabinet with three rings! It is locked.', 'And here is the cabinet with the electricity. Three rings with numbers, and no keyhole.'); let asked = false, tries = [0, 0, 0];
  for (;;) {
    isle.pose = 'use'; const open = await rings(hud, asked ? o.by('What did we catch? The biggest first.', 'The first morning we fished, he and I. What did we catch? The biggest first.') : o.by('Three numbers. Which ones?', 'Three numbers. He could have written them down. He did not.'), CATCH, asked ? 'Think of the drawing' : 'Call Grandpa', tries); isle.pose = null; if (open) break;
    if (asked) { if (did(ctx.tale(), 'drawing')) await openDrawing(hud.el); else await o.say('There is a drawing in my old room!', 'There is a drawing on the wall of our old room. "Me and Grandpa." I walked past it. What was on it?', o.by('Remember ▸', 'Close your eyes and remember ▸')); if (!did(ctx.tale(), 'drawing')) { ctx.tell(note(ctx.tale(), 'drawing')); await openDrawing(hud.el); } continue; }
    asked = true; krrr(); await o.say('Grandpa, a lock with numbers!', 'Grandpa, there is a lock with numbers.'); await hud.mentor.say('tamo', o.by('Not on the radio! What did we catch on our first morning? The biggest first.', 'I will not say numbers on the radio. The first morning we fished, you and I. What did we catch? The biggest first.'), ['▸']); krrr();
  }
  ctx.noticed('logic', !asked); hear.creak(0.8); await o.wait(0.6); await o.say('Two big fish, five small ones, and a boot!', 'Two big fish, five small ones, and one boot. Click. In the cabinet lie a key, a folded riddle, and a letter.', o.by('The letter ▸', 'Open the letter ▸')); hud.mentor.hide(); await openLetter(hud.el, hud.mentor, LETTER, 'mira');

  /* ---- a call ---- */
  krrr(); await o.say('"Under the star that never moves." What is that?', '"Under the star that never moves." Grandma, what does that mean?'); await hud.mentor.say('mira', o.by('Ha! No, dear. You find that out yourself.', 'Ha! No, dear. This time you work it out yourself.'), ['▸']);
  await hud.mentor.say('tamo', o.by('And is my lamp still working?', 'And tell me, is my lamp still working?'), ['▸']); hud.mentor.hide(); hear.click(); hud.word('click', o.at(0.35, Y + 1.7, CORE + 0.4)); await o.wait(1.2);
  await hud.mentor.say('tamo', o.by('Hm. How strange. Very strange.', 'Hm. How strange. How very, very strange.'), ['▸']); await hud.mentor.say('mira', dry ? o.by('He is smiling! Sleep well, dear.', 'He is smiling. I can see it from here. Sleep well, dear. You are doing better than we did.') : o.by('He is smiling! And the roof, dear?', 'He is smiling. I can see it from here. You are doing better than we did, dear. ... And the roof?'), ['▸']); krrr(); hud.mentor.hide();
  if (!dry) { hud.air.set({ wind: 0.7, sea: 0.6, birds: 0 }); await o.wait(0.6); await o.say('Dark clouds! And three holes in the roof. Home!', `Clouds from the west, black ones. And three holes over my bed. Home, ${ctx.dog}, before the rain!`); hud.mentor.hide(); } await hud.dim(true, 800);

  function krrr() { hear.hiss(); hud.word('krrr', isle.eyes.setY(isle.eyes.y + 0.4)); }
}
