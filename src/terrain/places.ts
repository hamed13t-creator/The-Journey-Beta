/** Places on the island that a scene needs by name (x east, z south, in metres; the middle of the map is 0, 0). */
export interface Spot2 { x: number; z: number }
/** The old house (its middle), and where somebody stands in front of its door. */
export const HOUSE_AT = { x: -32, z: 60 }, DOOR_AT = { x: -35.6, z: 64.05 }, DOORSTEP = { x: -35.55, z: 65.35 };
/** Nobody walks through it: its middle and its size. */
export const HOUSE_WALLS = { ...HOUSE_AT, w: 10.3, d: 8.3 };
/** The pier begins on the beach at `z` and goes south into the bay; `y` is how high its boards are, `end` is its last board. */
/** The gate of the bay: two tall rocks, and between them the Tooth (scripts/art/gate.py; this is the middle between the tall ones). */
export const GATE_AT = { x: -22.6, z: 121 }, TOOTH = { x: -22.6, z: 119.6 };
export const PIER = { x: -26, z: 98, y: 0.95, wide: 2.1, end: 109 };
export const LIGHTHOUSE_AT = { x: -93.5, z: 148 };
/** The way from the pier up to the door, for a hero who walks by himself after a tap. */
export const HOME_WAY: Spot2[] = [{ x: -26, z: 98 }, { x: -26, z: 94 }, { x: -28, z: 80 }, { x: -32.5, z: 69 }, DOORSTEP];
/** The old well behind the house. */
export const WELL_AT: Spot2 = { x: -10, z: 44 };
/** What answers the light lies here, behind the mountains; between their two tops there is a gap. */
export const ANSWER: Spot2 = { x: 3.5, z: -166.9 };
