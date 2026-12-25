/** What a finished repair changes on the island, and the moment when the hero sees it. */
import type { Isle } from './isle';
import { litTheLamp } from '../firstday/day';
import { finish, nextRepair, repair, type RepairId } from '../story/repairs';
import { FIND, reveal } from './explore';
import { endDay, type DayReport } from './farm';
import { wait } from './mentor';
import { hear } from '../stage/sound';
import { LIGHT, N, newId, turnedSize, type Kind } from './world';
import { notebook } from './notebook';

const PLACE: Record<RepairId, [number, number]> = { well: [FIND.oldwell.x, FIND.oldwell.z + 1], roof: [12, 18], field: [10, 17], workshop: [12, 18], port: [12, 19], tower: [15, 8] };

/** Something the repair leaves on the island: on the nearest free ground, and out of the clouds. */
function put(g: Isle, kind: Kind, x: number, z: number): void {
  const there = g.items.find((q) => q.kind === kind), at = there ?? g.jobs.spotFor(kind, 2, x, z); if (!at) return;
  if (!there) g.setItems([...g.items, { id: newId(kind, g.items), kind, x: at.x, z: at.z, r: 0 }]);
  const { w, d } = turnedSize(kind, 0), lit = reveal(g.quest.fog, at.x + (w >> 1), at.z + (d >> 1), 4); g.setQuest({ ...g.quest, fog: lit.fog });
}
/** The things of the island that belong to a repair. */
function traces(g: Isle, id: RepairId): void {
  g.note(`${repair(id).name}: repaired`);
  if (id === 'well') { const { x, z } = FIND.oldwell; if (!g.items.some((q) => q.kind === 'well')) g.setItems([...g.items.filter((q) => q.x !== x || q.z !== z), { id: 'oldwell', kind: 'well', x, z, r: 0 }]); g.setQuest({ ...g.quest, finds: g.quest.finds.includes('oldwell') ? g.quest.finds : [...g.quest.finds, 'oldwell'], waterDone: true, boiled: true }); g.learn('boil'); g.learn('wells'); }
  if (id === 'field') { put(g, 'field', 7, 17); put(g, 'pen', 8, 13); g.setQuest({ ...g.quest, crop: 'beans', food: Math.max(2, g.quest.food) }); g.learn('crops'); }
  if (id === 'workshop') put(g, 'shed', 17, 17);
}
/** The night comes with its rain, and there is supper and breakfast. */
function sleep(g: Isle): DayReport {
  const { farm, report } = endDay(g.terrain, g.items, g.farm, g.age()); g.setFarm(farm); g.setQuest({ ...g.quest, fedDay: farm.day }); g.build.forget(); return report;
}
/** Save it, and change the island. Every repair is a day's work. */
export function repaired(g: Isle, id: RepairId): DayReport { g.setStory({ done: finish(g.story.done, id) }); traces(g, id); return sleep(g); }
/** What the first two days have left on the island: a workshop in order, a tight roof, clear water, a light, and two nights. */
export function afterTheDays(g: Isle): void { for (const id of ['workshop', 'roof', 'well'] as const) traces(g, id); const seen = reveal(g.quest.fog, FIND.oldwell.x, FIND.oldwell.z, 4); g.setQuest({ ...g.quest, fog: seen.fog }); g.note('The big light turns again'); const lit = reveal(g.quest.fog, LIGHT.x, LIGHT.z, 5); g.setQuest({ ...g.quest, fog: lit.fog }); sleep(g); sleep(g); }
/** The picture is back on the island: the next page of the notebook. */
export async function showRepaired(g: Isle, id: RepairId, night: DayReport): Promise<void> {
  const thing = g.items.find((q) => q.kind === ({ field: 'field', workshop: 'shed' } as Partial<Record<RepairId, Kind>>)[id]), [x, z] = thing ? [thing.x + 1, thing.z + turnedSize(thing.kind, thing.r, thing).d] : PLACE[id];
  g.walk.stand(nearest(g, x, z)); if (id === 'tower') await lightOverTheIsland(g); else { g.view?.flyTo(x, z, 9, 0); if (nextRepair(g.story.done)) await notebook(g); }
  if (night.cracked.length) g.say('🪵 Crack! A tank was too heavy for its stand. Tap it to build a stronger one.'); else if (night.seasonTurned) g.say('☀️ The dry season has begun. No rain for a while.');
}
/** The first night with the light, seen from the island itself; then the morning, and a call from home. */
export async function lightOverTheIsland(g: Isle): Promise<void> {
  const v = g.view!, wide = innerWidth > innerHeight, lit = reveal(g.quest.fog, LIGHT.x, LIGHT.z, 5); g.setQuest({ ...g.quest, fog: lit.fog }); v.clearFog(lit.fresh); const page = g.pages.parentElement!; page.classList.add('is-clear'); v.setSky(1); v.setLight(1); v.gaze(9, wide ? 2.2 : 1.9, true); v.flyTo(LIGHT.x, LIGHT.z + 1, wide ? 15 : 12, 0); hear.star(4); await wait(4600); g.photo('light', 'The big light turns again'); await wait(1900);
  for (const k of [0.6, 0.3, 0]) { v.setSky(k); await wait(420); } page.classList.remove('is-clear'); v.gaze(null); v.flyTo(LIGHT.x, LIGHT.z + 1.5, 10, 1600); await wait(1500);
  if (litTheLamp(g.story.day)) {
    await g.mentor.say('mira', g.easy() ? 'Good morning, dear! The island is yours now. What will you do first?' : 'Good morning, dear. No secrets today, Tamo has promised. The island is yours now: the field, the workshop, the forest. What will you do first?', ['▸']);
    await g.mentor.say('hero', g.easy() ? 'First the field! I am hungry!' : 'First the field. Whoever wants to find out secrets has to eat.', ['▸']);
  } else {
    await g.mentor.say('mira', g.easy() ? 'We saw it, dear! Your light! Grandpa is so happy.' : 'Oki called us in the night. "There is a light on your island," he said, "where there was none for eleven years." Grandpa has not said a word since then. He is standing at the window.', ['▸']);
    await g.mentor.say('hero', g.easy() ? 'It shines every night now!' : 'It shines every night now. And whatever answered it out there: it is still waiting.', ['▸']);
  }
  g.mentor.hide();
}
/** The free tile next to a place. */
function nearest(g: Isle, x: number, z: number): number {
  let best = g.quest.at, far = Infinity; for (let i = 0; i < N * N; i++) { const d = Math.hypot((i % N) - x, ((i / N) | 0) - z); if (d < far && g.walk.open(i)) { far = d; best = i; } }
  return best;
}
