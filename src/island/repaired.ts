/** What a finished repair changes on the island, and the moment when the hero sees it. */
import type { Isle } from './isle';
import { finish, nextRepair, repair, type RepairId } from '../story/repairs';
import { FIND } from './explore';
import { idx } from './world';
import { notebook } from './notebook';

const PLACE: Record<RepairId, [number, number]> = { well: [FIND.oldwell.x, FIND.oldwell.z + 1], roof: [12, 18], field: [10, 17], workshop: [12, 18], port: [12, 19], tower: [15, 8] };

/** Save it, and change the things of the island that belong to it. */
export function repaired(g: Isle, id: RepairId): void {
  g.setStory({ done: finish(g.story.done, id) }); g.note(`${repair(id).name}: repaired`);
  if (id === 'well') { const { x, z } = FIND.oldwell; if (!g.items.some((q) => q.kind === 'well')) g.setItems([...g.items, { id: 'oldwell', kind: 'well', x, z, r: 0 }]); g.setQuest({ ...g.quest, finds: g.quest.finds.includes('oldwell') ? g.quest.finds : [...g.quest.finds, 'oldwell'], water: 'well', waterDone: true, boiled: true }); g.learn('boil'); }
}
/** The picture is back on the island: the next page of the notebook. */
export async function showRepaired(g: Isle, id: RepairId): Promise<void> {
  const [x, z] = PLACE[id]; g.walk.stand(idx(x, z)); g.view?.flyTo(x, z, 9, 0); if (nextRepair(g.story.done)) await notebook(g);
}
