/** The store under the kitchen as data (metres; the middle of its floor is 0, 0): what stands there, and what is still good to eat. Pure. */
import type { Rect } from '../stage/walk';

export const CELLAR = { w: 5.4, d: 4, wall: 2.05 };
/** The steps come down from the kitchen along the west wall; the hero arrives at their foot. */
export const STAIRS: Rect = { x: -2.2, z: 0.35, w: 0.95, d: 2.5 };
export const FOOT = { x: -1.35, z: 1.35, heading: 2.4 };
/** The locked door in the north wall. */
export const DOOR = { x: 1.25, z: -CELLAR.d / 2, w: 1.15, h: 1.75 };
export const STORE = {
  shelf: { x: -0.75, z: -1.72, w: 1.7, d: 0.46 }, crate: { x: 0.35, z: 1.3, w: 0.8, d: 0.55 }, barrel: { x: 2.25, z: -0.2, w: 0.72, d: 0.72 }, barrelB: { x: 2.2, z: 0.65, w: 0.66, d: 0.66 },
} satisfies Record<string, Rect>;
export const cellarSolids = (): Rect[] => [...Object.values(STORE), STAIRS,
  { x: 0, z: -CELLAR.d / 2, w: CELLAR.w, d: 0.2 }, { x: 0, z: CELLAR.d / 2, w: CELLAR.w, d: 0.2 }, { x: -CELLAR.w / 2, z: 0, w: 0.2, d: CELLAR.d }, { x: CELLAR.w / 2, z: 0, w: 0.2, d: CELLAR.d }];

export type Food = 'jar' | 'potatoes' | 'lentils';
/** Old food. A lid that bulges: throw it away (cdc.gov/botulism). Green potatoes with shoots are poisonous (medlineplus.gov/ency/article/002875.htm). Dry lentils sealed without air keep 10 years or more (extension.usu.edu). */
export const FOODS: { id: Food; icon: string; name: string; good: boolean; x: number; y: number; z: number; stand: [number, number] }[] = [
  { id: 'jar', icon: '🫙', name: 'the glass of beans', good: false, x: -1.25, y: 1.25, z: -1.7, stand: [-1.2, -1.15] },
  { id: 'potatoes', icon: '🥔', name: 'a potato', good: false, x: STORE.crate.x, y: 0.75, z: STORE.crate.z, stand: [0.35, 0.72] },
  { id: 'lentils', icon: '🥫', name: 'the shut tin', good: true, x: -0.35, y: 1.25, z: -1.7, stand: [-0.35, -1.15] },
];
export const food = (id: Food) => FOODS.find((f) => f.id === id)!;
