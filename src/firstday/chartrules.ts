/** The map of the island as the grandparents drew it. Pure. */
import type { Spot2 } from '../terrain/places';

/** The whole sheet, in metres of the island: its first corner is in the north-west. */
export const SHEET = { x0: -180, z0: -225, w: 360, d: 460 };
/** North of this line nobody has drawn anything; the last lines fade away before it. */
export const EMPTY = { from: -78, soft: 26 };
/** Where a point lies on the sheet (0..1 from the left and from the top). */
export const onSheet = (p: Spot2): [number, number] => [(p.x - SHEET.x0) / SHEET.w, (p.z - SHEET.z0) / SHEET.d];
