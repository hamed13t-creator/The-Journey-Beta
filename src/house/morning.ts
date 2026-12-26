/** The morning after: the hero looks for the things on the list, and finds only empty places. Pure. */
export type ListId = 'recipes' | 'plants' | 'engine' | 'photos' | 'box';
export const LIST: { id: ListId; icon: string; name: string }[] = [
  { id: 'recipes', icon: '📒', name: 'The recipe book' }, { id: 'plants', icon: '🌿', name: "Amira's plant notebook" }, { id: 'engine', icon: '⚙️', name: "Adam's engineering book" }, { id: 'photos', icon: '🖼️', name: 'The photo album' }, { id: 'box', icon: '🧰', name: 'The iron box' },
];
/** `looked`: the places that were searched. `called`: the grandparents were asked on the radio. */
export interface Morning { woke: boolean; looked: ListId[]; called: boolean }
export const newMorning = (): Morning => ({ woke: false, looked: [], called: false });
export const lookAt = (m: Morning, id: ListId): Morning => (m.looked.includes(id) ? m : { ...m, looked: [...m.looked, id] });
/** Every place on the list was searched. */
export const allLooked = (m: Morning) => m.looked.length === LIST.length;
export function cleanMorning(raw: unknown): Morning {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, m = newMorning(), seen = Array.isArray(o.looked) ? (o.looked as unknown[]) : [];
  m.woke = o.woke === true; m.looked = LIST.map((q) => q.id).filter((id) => o.looked === 'all' || seen.includes(id)); m.called = allLooked(m) && o.called === true; return m;
}
