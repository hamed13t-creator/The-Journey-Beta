/**
 * What the island needs before the light can turn again. Every repair gives what the next one needs; the notebook of the
 * grandparents tells why, and where one of its notes is out of date the player writes the new number next to it. Pure.
 */
export type RepairId = 'well' | 'roof' | 'field' | 'workshop' | 'port' | 'tower';
export interface Repair { id: RepairId; icon: string; name: string; /** What the button on the island says. */ go: string; /** Why now, short and long. */ why: [string, string]; /** What it gives. */ gives: string; /** A line of the old notebook, and what the player wrote next to it. */ note?: [string, string] }

export const REPAIRS: Repair[] = [
  { id: 'well', icon: '🪣', name: 'The well', go: 'Repair the well', why: ['Without water we cannot stay.', 'Who wants to stay needs water every day, and rain in a pot is not enough.'], gives: 'Water, every day', note: ['Water stands 4 metres down.', '6 metres now! Longer rope.'] },
  { id: 'roof', icon: '🏠', name: 'The roof', go: 'Repair the roof', why: ['The rain comes in!', 'Tools rust and books rot where rain comes in. First the roof, then everything under it.'], gives: 'A dry place for tools, books and sleep', note: ['One tile is loose. Next week.', 'Three holes. "Next week" was years ago!'] },
  { id: 'field', icon: '🌱', name: 'The field and the animals', go: 'Wake up the field', why: ['We need food!', 'Lentils from the tin end soon. The tower will take weeks, and weeks need food.'], gives: 'Food for the coming weeks', note: ['Beans go in the shade of the fig tree.', 'The tree has fallen. Beans in the sun now.'] },
  { id: 'workshop', icon: '🪚', name: 'The workshop', go: 'Open the workshop', why: ['We need boards for the stairs.', 'The stairs of the tower need boards, cut to one length and at the right angle. That is work for a real bench.'], gives: 'Cut boards, and tools for the tower', note: ['The saw hangs on its nail.', 'It was under the bench. Cleaned and sharp again!'] },
  { id: 'port', icon: '⚓', name: 'The port', go: 'Repair the pier', why: ['A boat must come to us.', 'The lamp needs a new part, and it is heavy. The supply boat can only land where the pier carries a load.'], gives: 'The supply boat brings the new part for the lamp', note: ['The pier carries two people.', 'Now it carries a cart and a hero.'] },
  { id: 'tower', icon: '🗼', name: 'The tower', go: 'Climb the tower', why: ['Now we light it again!', 'Stairs, wall, power, lamp. Now we have everything for it.'], gives: 'The light' },
];
export const repair = (id: RepairId): Repair => REPAIRS.find((r) => r.id === id)!;
/** The next repair, when these are done; null when nothing is left. */
export const nextRepair = (done: RepairId[]): Repair | null => REPAIRS.find((r) => !done.includes(r.id)) ?? null;
/** Finish one: repairs are only counted in their order, because each one needs the one before. */
export const finish = (done: RepairId[], id: RepairId): RepairId[] => (nextRepair(done)?.id === id ? [...done, id] : done);
/** From a save that may be damaged: the first repairs without a gap. */
export function cleanRepairs(raw: unknown): RepairId[] { const list = Array.isArray(raw) ? raw : []; let out: RepairId[] = []; for (const r of REPAIRS) { if (!list.includes(r.id)) break; out = [...out, r.id]; } return out; }
