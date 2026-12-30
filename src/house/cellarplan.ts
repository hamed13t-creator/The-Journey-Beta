/** The room under the kitchen as data (metres; the middle of its floor is 0, 0). Pure. */
import type { Rect } from '../stage/walk';

export const CELLAR = { w: 5.4, d: 4, wall: 2.05 };
/** The steps come down from the kitchen along the west wall; the hero arrives at their foot. */
export const STAIRS: Rect = { x: -2.2, z: 0.35, w: 0.95, d: 2.5 };
export const FOOT = { x: -1.35, z: 1.35, heading: 2.4 };
/** The second door, in the north wall. */
export const DOOR = { x: 1.25, z: -CELLAR.d / 2, w: 1.15, h: 1.75 };
/** The board with the strings and the half map, on the same wall. */
export const BOARD = { x: -0.06, y: 1.32, w: 1.1, h: 0.86 };
export const STORE = {
  shelf: { x: -1.25, z: -1.72, w: 1.0, d: 0.46 }, desk: { x: 2.2, z: 0.35, w: 0.72, d: 1.3 }, barrel: { x: 2.25, z: 1.5, w: 0.72, d: 0.72 }, crate: { x: 0.35, z: 1.45, w: 0.8, d: 0.55 },
} satisfies Record<string, Rect>;
/** Two people sat in front of the door for years. */
export const CHAIRS = [{ x: 0.75, z: -0.72, turn: -0.12 }, { x: 1.4, z: -0.68, turn: 0.1 }];
export const cellarSolids = (): Rect[] => [...Object.values(STORE), STAIRS, ...CHAIRS.map((c) => ({ ...c, w: 0.44, d: 0.42 })),
  { x: 0, z: -CELLAR.d / 2, w: CELLAR.w, d: 0.2 }, { x: 0, z: CELLAR.d / 2, w: CELLAR.w, d: 0.2 }, { x: -CELLAR.w / 2, z: 0, w: 0.2, d: CELLAR.d }, { x: CELLAR.w / 2, z: 0, w: 0.2, d: CELLAR.d }];
/** What can be looked at down here, and from where. */
export const FINDS: { id: 'books' | 'box' | 'board' | 'bulbs' | 'door'; icon: string; label: string; x: number; y: number; z: number; stand: [number, number] }[] = [
  { id: 'books', icon: '📚', label: 'Look at the four books', x: STORE.shelf.x - 0.15, y: 1.35, z: STORE.shelf.z, stand: [-1.3, -1.15] }, { id: 'box', icon: '🧰', label: 'Look at the iron box', x: STORE.shelf.x + 0.2, y: 0.75, z: STORE.shelf.z + 0.15, stand: [-0.95, -1.15] },
  { id: 'board', icon: '🗺️', label: 'Look at the board', x: BOARD.x, y: BOARD.y + 0.2, z: -1.85, stand: [-0.05, -1.1] }, { id: 'bulbs', icon: '💡', label: 'New bulbs in a drawer', x: STORE.desk.x, y: 1.0, z: STORE.desk.z + 0.35, stand: [1.55, 0.7] }, { id: 'door', icon: '🚪', label: 'Put an ear against the black door', x: DOOR.x, y: 1.3, z: DOOR.z + 0.2, stand: [DOOR.x + 0.5, DOOR.z + 0.6] },
];
