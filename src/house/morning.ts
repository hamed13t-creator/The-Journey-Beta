/** The morning after: the hero looks for the things on the list, and finds only empty places and one letter. Pure. */
export type BookId = 'recipes' | 'plants' | 'engine' | 'photos';
export type ListId = BookId | 'ball';
export const LIST: { id: ListId; icon: string; name: string }[] = [
  { id: 'recipes', icon: '📒', name: 'The recipe book' }, { id: 'plants', icon: '🌿', name: "Mira's plant notebook" }, { id: 'engine', icon: '⚙️', name: "Tamo's engineering book" }, { id: 'photos', icon: '🖼️', name: 'The photo album' }, { id: 'ball', icon: '✨', name: 'The star ball' },
];
/** `looked`: the places that were searched. `read`: the letter was read. `called`: the grandparents were asked on the radio. */
export interface Morning { woke: boolean; looked: ListId[]; read: boolean; called: boolean }
export const newMorning = (): Morning => ({ woke: false, looked: [], read: false, called: false });
export const lookAt = (m: Morning, id: ListId): Morning => (m.looked.includes(id) ? m : { ...m, looked: [...m.looked, id] });
/** Every place on the list was searched: now the dog shows the only thing that is there. */
export const allLooked = (m: Morning) => m.looked.length === LIST.length;
export function cleanMorning(raw: unknown): Morning {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, m = newMorning();
  // an older save kept the books that were taken, and whether the nail was seen
  const seen = Array.isArray(o.looked) ? (o.looked as unknown[]) : [...(Array.isArray(o.taken) ? (o.taken as unknown[]) : []), ...(o.looked === true ? ['ball'] : [])];
  m.woke = o.woke === true; m.looked = LIST.map((q) => q.id).filter((id) => seen.includes(id)); m.read = allLooked(m) && o.read === true; m.called = m.read && o.called === true; return m;
}

/** The first letter, in the words of the grandmother. */
export const LETTER = {
  hello: 'My dear,',
  body: [
    'If you are reading this, you were looking for a dry bed. So our roof leaks, and you stayed anyway. I knew you would.',
    'Do not worry about the books. They are not lost.',
    'When you were six, you spent a summer in this room. One night there was a storm like never before, and something howled outside. You cried, and your cousin cried even louder. An hour later you were both laughing.',
  ],
  ask: 'Do you remember what chased the dark away?',
  after: 'Do not ask Grandpa. He will only laugh.',
  bye: 'With all my love,', names: 'Grandma Mira',
  ps: 'P.S. The kitchen window never closes. Push it with your foot.',
};
