/** The morning after: the list of the grandparents, and the letter that falls out of the first book. Pure. */
import type { BookId } from './props';

export type ListId = BookId | 'ball';
export const LIST: { id: ListId; icon: string; name: string }[] = [
  { id: 'recipes', icon: '📒', name: 'The recipe book' }, { id: 'plants', icon: '🌿', name: "Mira's plant notebook" }, { id: 'engine', icon: '⚙️', name: "Tamo's engineering book" }, { id: 'photos', icon: '🖼️', name: 'The photo album' }, { id: 'ball', icon: '✨', name: 'The star ball' },
];
/** `dropped`: the letter lies on the floor. `read`: it was read. `looked`: the empty nail of the star ball was found. */
export interface Morning { woke: boolean; taken: BookId[]; dropped: BookId | null; read: boolean; looked: boolean; called: boolean }
export const newMorning = (): Morning => ({ woke: false, taken: [], dropped: null, read: false, looked: false, called: false });
export const BOOK_IDS: BookId[] = ['recipes', 'plants', 'engine', 'photos'];
/** Take a book: the letter is always in the first one. */
export function take(m: Morning, id: BookId): Morning { return m.taken.includes(id) ? m : { ...m, taken: [...m.taken, id], dropped: m.dropped ?? id }; }
export const listDone = (m: Morning) => m.read && m.looked && m.taken.length === BOOK_IDS.length;
export function cleanMorning(raw: unknown): Morning {
  const m = newMorning(), o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  m.woke = o.woke === true; if (Array.isArray(o.taken)) m.taken = BOOK_IDS.filter((b) => (o.taken as unknown[]).includes(b));
  m.dropped = m.taken.length ? (m.taken.includes(o.dropped as BookId) ? (o.dropped as BookId) : m.taken[0]) : null;
  m.read = !!m.dropped && o.read === true; m.looked = o.looked === true; m.called = listDone(m) && o.called === true; return m;
}

/** The first letter, in the words of the grandparents. */
export const LETTER = {
  hello: 'Dear you,',
  body: [
    'If you are reading this, you came. We hoped you would.',
    'The books were only an excuse. Stay a while. Repair our house, and look at everything carefully, even the things that seem to have nothing to say.',
    'There is more to tell you. We cannot write it here, because we do not know whose hands will open this letter. So we ask you something that only our family can answer.',
  ],
  ask: 'What chased the dark away when you were six?',
  after: 'Light it again, for the whole island, and wait for the answer.',
  bye: 'With all our love,', names: 'Grandma Mira and Grandpa Tamo',
  ps: 'P.S. The kitchen window never closes. Push it with your foot.',
};
