/** What a finished repair changes on the island, and the moment when the hero sees it. */
import type { Isle } from './isle';
import { finish, nextRepair, repair, type RepairId } from '../story/repairs';
import { FIND, reveal } from './explore';
import { endDay, type DayReport } from './farm';
import { N, newId, turnedSize, type Kind } from './world';
import { notebook } from './notebook';

const PLACE: Record<RepairId, [number, number]> = { well: [FIND.oldwell.x, FIND.oldwell.z + 1], roof: [12, 18], field: [10, 17], workshop: [12, 18], port: [12, 19], tower: [15, 8] };

/** Something the repair leaves on the island: on the nearest free ground, and out of the clouds. */
function put(g: Isle, kind: Kind, x: number, z: number): void {
  const there = g.items.find((q) => q.kind === kind), at = there ?? g.jobs.spotFor(kind, 2, x, z); if (!at) return;
  if (!there) g.setItems([...g.items, { id: newId(kind, g.items), kind, x: at.x, z: at.z, r: 0 }]);
  const { w, d } = turnedSize(kind, 0), lit = reveal(g.quest.fog, at.x + (w >> 1), at.z + (d >> 1), 4); g.setQuest({ ...g.quest, fog: lit.fog });
}
/** Save it, and change the things of the island that belong to it. */
export function repaired(g: Isle, id: RepairId): DayReport {
  g.setStory({ done: finish(g.story.done, id) }); g.note(`${repair(id).name}: repaired`);
  if (id === 'well') { const { x, z } = FIND.oldwell; if (!g.items.some((q) => q.kind === 'well')) g.setItems([...g.items.filter((q) => q.x !== x || q.z !== z), { id: 'oldwell', kind: 'well', x, z, r: 0 }]); g.setQuest({ ...g.quest, finds: g.quest.finds.includes('oldwell') ? g.quest.finds : [...g.quest.finds, 'oldwell'], waterDone: true, boiled: true }); g.learn('boil'); g.learn('wells'); }
  if (id === 'field') { put(g, 'field', 7, 17); put(g, 'pen', 8, 13); g.setQuest({ ...g.quest, crop: 'beans', food: Math.max(2, g.quest.food) }); g.learn('crops'); }
  if (id === 'workshop') put(g, 'shed', 17, 17);
  // every repair is a day's work: the night comes with its rain, and there is supper and breakfast
  const { farm, report } = endDay(g.terrain, g.items, g.farm, g.age()); g.setFarm(farm); g.setQuest({ ...g.quest, fedDay: farm.day }); g.build.forget(); return report;
}
/** The picture is back on the island: the next page of the notebook. */
export async function showRepaired(g: Isle, id: RepairId, night: DayReport): Promise<void> {
  const thing = g.items.find((q) => q.kind === ({ field: 'field', workshop: 'shed' } as Partial<Record<RepairId, Kind>>)[id]), [x, z] = thing ? [thing.x + 1, thing.z + turnedSize(thing.kind, thing.r, thing).d] : PLACE[id];
  g.walk.stand(nearest(g, x, z)); g.view?.flyTo(x, z, 9, 0); if (nextRepair(g.story.done)) await notebook(g);
  if (night.cracked.length) g.say('🪵 Crack! A tank was too heavy for its stand. Tap it to build a stronger one.'); else if (night.seasonTurned) g.say('☀️ The dry season has begun. No rain for a while.');
}
/** The free tile next to a place. */
function nearest(g: Isle, x: number, z: number): number {
  let best = g.quest.at, far = Infinity; for (let i = 0; i < N * N; i++) { const d = Math.hypot((i % N) - x, ((i / N) | 0) - z); if (d < far && g.walk.open(i)) { far = d; best = i; } }
  return best;
}
