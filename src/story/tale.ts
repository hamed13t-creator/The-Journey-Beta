/** What the player decided on the way, and what the sea decided. Later parts of the story look it up here. Pure. */
export const THINGS = [
  { id: 'rope', icon: '🪢', name: 'Rope' }, { id: 'lantern', icon: '🏮', name: 'Lantern' }, { id: 'knife', icon: '🔪', name: 'Knife' }, { id: 'blanket', icon: '🛌', name: 'Blanket' }, { id: 'bread', icon: '🥖', name: 'Bread and cheese' },
  { id: 'matches', icon: '🔥', name: 'Matches' }, { id: 'hammer', icon: '🔨', name: 'Hammer and nails' }, { id: 'aid', icon: '🩹', name: 'First aid' }, { id: 'book', icon: '📘', name: 'A book' }, { id: 'ball', icon: '🎾', name: 'The dog\'s ball' },
] as const;
export type Thing = (typeof THINGS)[number]['id'];
/** So many things fit into the bag. */
export const FITS = 6;
/** How the boat came through the storm: broken at the pier, pulled up and whole, turned over on the sand, a hole from a rock, or on the ground of the bay. */
export const BOATS = ['pier', 'safe', 'turned', 'leak', 'sunk'] as const;
export type BoatIs = (typeof BOATS)[number];
/** When the roof is mended: before the tower, or on the evening after it (`both`). `tower`: only on the next day, in older saves. */
export const JOBS = ['roof', 'tower', 'both'] as const;
export type First = (typeof JOBS)[number];
/** What the player did with the camp in the north. */
export const CAMPS = ['wait', 'take', 'leave', 'thanks'] as const;
export type Camp = (typeof CAMPS)[number];
/** Small things that were seen, done or said. */
export const FACTS = ['chosen', 'asked', 'report', 'clock', 'badnight', 'beans', 'tea', 'finds', 'drawing', 'marble', 'chalk', 'told', 'samyknows', 'adamtold', 'cap', 'fig', 'wall', 'tested', 'hand', 'left'] as const;
export type Fact = (typeof FACTS)[number];

export interface Tale { pack: Thing[]; boat: BoatIs; first: First; camp: Camp | null; facts: Fact[] }
export const newTale = (): Tale => ({ pack: ['rope', 'lantern', 'bread', 'matches', 'hammer', 'aid'], boat: 'pier', first: 'both', camp: null, facts: [] });
const one = <T extends string>(all: readonly T[], v: unknown, or: T): T => (all.includes(v as T) ? (v as T) : or), some = <T extends string>(all: readonly T[], v: unknown): T[] => (Array.isArray(v) ? all.filter((x) => v.includes(x)) : []);
export function cleanTale(raw: unknown): Tale {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, b = newTale(), ids = THINGS.map((t) => t.id);
  return { pack: Array.isArray(o.pack) ? some(ids, o.pack).slice(0, FITS) : b.pack, boat: one(BOATS, o.boat, b.boat), first: one(JOBS, o.first, b.first), camp: (CAMPS as readonly unknown[]).includes(o.camp) ? (o.camp as Camp) : null, facts: some(FACTS, o.facts) };
}
/** Is this thing at hand? The bag stayed dry only in a boat that was pulled up; otherwise its things lie on the beach the next morning. */
export const carries = (t: Tale, x: Thing) => t.pack.includes(x) && (t.boat === 'safe' || did(t, 'finds'));
/** Did this happen? */
export const did = (t: Tale, f: Fact) => t.facts.includes(f);
export const note = (t: Tale, f: Fact): Pick<Tale, 'facts'> => ({ facts: did(t, f) ? t.facts : [...t.facts, f] });
