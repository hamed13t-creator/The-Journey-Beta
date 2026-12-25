/** The map of the island that lies in the notebook: what is drawn on it, and when it is held the right way round. Pure. */
import type { Spot2 } from '../terrain/places';

/** The whole sheet, in metres of the island: its first corner is in the north-west. */
export const SHEET = { x0: -180, z0: -225, w: 360, d: 460 };
/** North of this line nobody has drawn anything; the last lines fade away before it. */
export const EMPTY = { from: -78, soft: 26 };
export type SpotId = 'house' | 'shop' | 'well' | 'field' | 'fish' | 'salt' | 'clay' | 'wood';
export interface Place extends Spot2 { id: SpotId; icon: string; name: string; /** What one of the grandparents wrote beside it. */ note: string; by: 'mira' | 'tamo'; /** What the hero says when they look over there. */ says: [string, string] }
export const PLACES: Place[] = [
  { id: 'well', icon: '💧', name: 'Water', x: -10, z: 44, by: 'tamo', note: 'Sweet water, 4 metres down.', says: ['Water! Now I know where.', 'A well, right behind the house. Rain in a pot will not be enough for long.'] },
  { id: 'field', icon: '🌱', name: 'Good earth', x: 20, z: 62, by: 'mira', note: 'Black earth. Beans, always beans.', says: ['We can plant something there!', 'So that is where the beans came from. Now only the fence still stands.'] },
  { id: 'fish', icon: '🐟', name: 'Fish', x: 4, z: 128, by: 'tamo', note: 'Early in the morning, when it is quiet.', says: ['Fish! In our bay!', 'In our own bay. We sailed right over our breakfast.'] },
  { id: 'salt', icon: '🧂', name: 'Salt', x: -122, z: 14, by: 'mira', note: 'The sea brings it, the sun dries it.', says: ['Salt from the sea!', 'Flat rocks, a little sea water, a lot of sun. And what stays is salt.'] },
  { id: 'clay', icon: '🏺', name: 'Clay', x: 60, z: 82, by: 'mira', note: 'For pots, and for tiles.', says: ['Red earth for pots!', 'Clay. So the tiles on our roof come from this island too.'] },
  { id: 'wood', icon: '🌲', name: 'Wood', x: 92, z: 34, by: 'tamo', note: 'Dry wood lies on the ground. Leave the trees.', says: ['A whole forest!', 'A forest on the other side of the stream. And the bridge over there does not look good.'] },
  { id: 'shop', icon: '🪚', name: 'The workshop', x: -62, z: 42, by: 'tamo', note: 'The saw hangs on its nail.', says: ['I was there today!', 'The saw hangs on its nail again, Grandpa. I promise.'] },
];
export const HOUSE_PLACE = { x: -32, z: 60 };
/** So many places are enough before the map is folded again. */
export const ENOUGH = 3;
/** Where a point lies on the sheet (0..1 from the left and from the top). */
export const onSheet = (p: Spot2): [number, number] => [(p.x - SHEET.x0) / SHEET.w, (p.z - SHEET.z0) / SHEET.d];
/** Where the paper is empty: behind the mountain. */
export const NORTH: Spot2 = { x: 25, z: -112 };
const middle = (): Spot2 => { const xs = PLACES.map((p) => p.x), zs = PLACES.map((p) => p.z); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 }; };
/** How far the turned sheet has to be moved (parts of its own width and height) so that `p` comes to the middle; without it, all signs are around the middle. */
export function centred(turn: number, p: Spot2 = middle()): [number, number] { const a = (turn * Math.PI) / 180, x = p.x - SHEET.x0 - SHEET.w / 2, z = p.z - SHEET.z0 - SHEET.d / 2; return [-(x * Math.cos(a) - z * Math.sin(a)) / SHEET.w, -(x * Math.sin(a) + z * Math.cos(a)) / SHEET.d]; }
/** Degrees from north, over the east. */
export const bearing = (from: Spot2, to: Spot2) => ((Math.atan2(to.x - from.x, from.z - to.z) * 180) / Math.PI + 360) % 360;
/** Between -180 and 180. */
export const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;
/** The sheet is turned by `turn` degrees (clockwise) and somebody looks towards `way`: how far what lies ahead is from the upper end of the sheet. */
export const off = (turn: number, way: number) => wrap(turn + way);
export const fits = (turn: number, way: number, young: boolean) => Math.abs(off(turn, way)) <= (young ? 24 : 14);
