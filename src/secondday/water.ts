/** The second morning: the last bottle is empty. The map knows three kinds of water, and only one is near and sweet. */
import { Chart, type Sign } from '../firstday/chart';
import { PLACES } from '../firstday/chartrules';
import type { Outside } from '../firstday/outside';
import { hear } from '../stage/sound';
import { loadIsland } from '../terrain/load';
import { DOORSTEP, HOUSE_WALLS, type Spot2 } from '../terrain/places';

/** Salt in one litre of sea water (grams): about 35 in the open sea (NOAA, "Why is the ocean salty?"). Kidneys cannot make water that is saltier than the sea, so who drinks it loses more water than they drank (NOAA, "Can humans drink seawater?"). */
export const SALT_G = 35;
export const WELL_AT: Spot2 = PLACES.find((p) => p.id === 'well')!, STREAM: Spot2 = { x: 52, z: 38 }, BAY: Spot2 = { x: -24, z: 106 };
const far = (a: Spot2, b: Spot2) => Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 10) * 10;
const WATERS: Sign[] = [
  { id: 'sea', icon: '🌊', name: 'The bay', ...BAY, says: ['So much water! Right in front of our house!', 'The nearest water of all, and nobody has ever emptied it.'] },
  { ...PLACES.find((p) => p.id === 'well')!, says: ['A well! Grandpa says it is sweet water.', '"Sweet water", he writes. Is there another kind?'] },
  { id: 'stream', icon: '🏞️', name: 'The stream', ...STREAM, says: ['A stream! It comes from the mountain.', `It comes down from the mountain. ${far(DOORSTEP, STREAM)} metres there, and ${far(DOORSTEP, STREAM)} metres back.`] },
];

export async function lookForWater(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, dog = ctx.dog, data = await loadIsland(), y = isle.ground.land(DOORSTEP.x, DOORSTEP.z);
  const home = () => { isle.put(DOORSTEP.x, DOORSTEP.z, Math.PI, y + 1.5); isle.pal.put(DOORSTEP.x + 1.1, DOORSTEP.z + 0.5, 0.6); isle.hero.face(DOORSTEP.x + 2, DOORSTEP.z + 6); return isle.film.shot(o.narrow ? { eye: [DOORSTEP.x + 1.4, y + 1.7, DOORSTEP.z + 4.6], look: [DOORSTEP.x + 0.3, y + 0.75, DOORSTEP.z], s: 0 } : { eye: [DOORSTEP.x + 2.6, y + 1.6, DOORSTEP.z + 3.9], look: [DOORSTEP.x + 0.7, y + 0.8, DOORSTEP.z], s: 0 }); };
  isle.buildings.push(1); void home(); hud.air.set({ birds: 0.9, wind: 0.1, sea: 0.25 }); void hud.dim(false, 1200); await o.wait(1.6);
  await o.say(`My bottle is empty! And ${dog} is thirsty too.`, `A dry roof, a dry bed, and a dry throat. The last bottle is empty, and ${dog} looks at me as if I had drunk it.`);
  await o.say('And the big light is so dirty. I need water!', 'And the big light: its windows are blind with salt. I need water to drink, and water to wash. Let us see what the map knows.', 'Unfold it ▸'); hud.mentor.hide();
  for (let first = true; ; first = false) {
    const chart = new Chart(hud.el, data, { easy: ctx.easy, way: 0, mentor: hud.mentor, ready: true }), to = (await chart.ask(WATERS, 'Water! Where do we go?', first ? 'Three times water on one map. Which way do I carry my bucket?' : 'Once more. Which way?', 'There! ▸')).id; chart.end(); hud.mentor.hide(); if (first) ctx.noticed('logic', to === 'well'); if (to === 'well') break;
    if (to === 'stream') { await o.wait(0.5); await o.say('Too far, with a heavy bucket! Is there nothing nearer?', `Good water, but ${far(DOORSTEP, STREAM)} metres with a full bucket, and every window up there wants its own. There must be something nearer.`, 'The map ▸'); hud.mentor.hide(); continue; }
    // the sea: everybody has to taste it once
    await hud.dim(true, 500); const at = { x: -31, z: 93.6 }, g = isle.ground.land(at.x, 95.4); isle.put(at.x, at.z, 0, isle.ground.land(at.x, at.z) + 1.5); isle.pal.put(at.x + 1.3, at.z, 0); void isle.film.shot(o.narrow ? { eye: [at.x + 2.6, g + 2.1, 91.6], look: [at.x + 0.45, g + 0.7, 96.2], s: 0 } : { eye: [at.x + 3.6, g + 1.9, 92], look: [at.x + 0.9, g + 0.75, 96.4], s: 0 }); hud.air.set({ birds: 0.5, wind: 0.2, sea: 0.8 }); void hud.dim(false, 500);
    await isle.walk([{ x: at.x, z: 95.6 }]); isle.pose = 'pick'; hear.splash(); await o.wait(0.9); isle.pose = 'use'; await o.wait(0.7); isle.pose = null; isle.hero.face(at.x + 3, 92); hud.word('BLAAAH!', isle.eyes.add({ x: 0, y: 0.35, z: 0 } as never), { big: true }); hear.splash(); isle.pal.dog.face(isle.hero.at.x, isle.hero.at.z); await o.wait(0.8); hear.bark();
    await o.say('Yuck! Salt! Now I am even more thirsty.', `Salt! ${SALT_G} grams in every litre. My body needs more than a litre of sweet water to wash that out again. The more I drink, the more I am thirsty.`); await o.say('And it makes the windows dirty again.', 'And on a window it leaves exactly what I want to wash off. "Sweet water", he wrote. Now I know why.', 'The map ▸'); hud.mentor.hide(); await hud.dim(true, 500); void home(); hud.air.set({ birds: 0.9, wind: 0.1, sea: 0.25 }); await hud.dim(false, 500);
  }
  isle.pal.dog.joy(); isle.film.release(1.4); o.think(o.by(`To the well, ${dog}!`, 'Behind the house, not even forty metres. And "sweet" only means: no salt in it.'), 3.4);
  const top = isle.ground.land(WELL_AT.x, WELL_AT.z); o.stay = ['Not that way. The well!', 'First water. Then everything else.'];
  await o.reach({ id: 'the-well', icon: '💧', text: 'Fetch water', sign: 'To the old well', at: [WELL_AT.x, top + 3.6, WELL_AT.z], way: TO_WELL, block: HOUSE_WALLS, reach: 1.3, hint: o.by('The well is behind our house!', 'Around the house. The little roof over there, that is the well.') });
}
/** Around the east side of the house. */
export const TO_WELL: Spot2[] = [{ x: -24.4, z: 67.4 }, { x: -22.6, z: 56 }, { x: -12, z: 46.4 }];
