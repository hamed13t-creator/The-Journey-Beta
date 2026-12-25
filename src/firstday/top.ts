/** Up in the glass room: the lamp stays dark, the map fits the island, and from here one can see right through the roof of the house. */
import { choose } from '../stage/hands';
import { hear } from '../stage/sound';
import { ROOM, TOWER } from '../terrain/lighthouse';
import { DUSK, LATE } from '../terrain/mood';
import type { Spot2 } from '../terrain/places';
import { loadIsland } from '../terrain/load';
import { Chart } from './chart';
import { HOUSE_PLACE, bearing } from './chartrules';
import { around, gap } from '../terrain/heading';
import type { Outside } from './outside';
import { CORE, out } from './places';

const Y = TOWER.top;
export async function onTop(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, hero = isle.hero, film = isle.film, data = await loadIsland(), door = CORE + ROOM.r, floor = o.at(0, Y, 0).y, stand = (x: number, z: number, to: Spot2) => { const p = out(x, z); isle.put(p.x, p.z, Math.atan2(p.x - to.x, p.z - to.z), floor + 0.1); hero.face(to.x, to.z); }, lampAt = out(0, CORE);
  isle.fence = null; hud.air.set({ wind: 0.35, sea: 0.45, birds: 0.3 }); stand(-0.5, CORE + 0.85, lampAt); isle.pal.free = false; { const d = out(0.7, CORE + 0.95); isle.pal.dog.put(d.x, d.z, 0, floor); isle.pal.dog.face(lampAt.x, lampAt.z); }

  /* ---- click ---- */
  void film.shot({ eye: o.point(narrow ? 0.15 : 0.35, Y + 1.8, door + (narrow ? 1.2 : 0.85)), look: o.point(0, Y + 1.2, CORE), s: 0 }); void hud.dim(false, 1200); await o.wait(1.8);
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
  await chart.read((p) => { const far = Math.hypot(p.x - eye[0], p.z - eye[2]); at(p, Math.min(3.4, Math.max(1.3, far / 48)), 1.3); hud.setPins([{ id: `see-${p.id}`, icon: p.icon, label: p.name, x: p.x, y: Math.max(0, isle.ground.land(p.x, p.z)) + 5, z: p.z }]); });
  hud.setPins([]); chart.end(); isle.pose = null; eye = behind;
  await o.say('Up here in the north there is nothing on it.', 'Everything has a sign. Only behind the mountain the paper is empty. Not one line, not one word.'); hud.mentor.hide();

  /* ---- clouds ---- */
  hud.air.set({ wind: 0.7, sea: 0.7, birds: 0 }); for (let k = 0; k < 1; k += 0.03) { isle.hour(LATE, DUSK, k); await o.wait(0.05); } isle.hour(DUSK); hear.thunder(); at(HOUSE_PLACE, 3.6, 2, true); await o.wait(2.2);
  await o.say('Clouds! And our roof has holes!', 'Clouds again. And from here I can look right through our roof. Three holes. Last night I put pots under them.'); at(HOUSE_PLACE, 1.15, 1.4, true);
  for (;;) {
    const what = await choose(o, 'hero', o.by('Soon it is dark. What do I do first?', 'One hour of daylight. The lamp, or the roof?'), [{ id: 'lamp' as const, icon: '💡', name: o.by('The lamp', 'Look for the fault in the lamp') }, { id: 'roof' as const, icon: '🏠', name: o.by('The roof', 'Close the roof') }]); if (what === 'roof') break;
    hear.click(); await o.wait(0.6); hear.thunder(); await o.say('Too dark! I cannot see my hands.', 'And if I need three hours? Then I sit up here in the dark with a dead lamp, and down there it rains into my bed. No.', 'Again ▸'); hud.mentor.hide();
  }
  await o.say('First the roof. The light can wait!', `The light has waited for eleven years. It can wait one more night. The rain cannot. Come, ${ctx.dog}!`); hud.mentor.hide(); await hud.dim(true, 800);
}
