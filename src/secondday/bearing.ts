/** From the lamp to where something answers: a line on the map. Pure. */
import { bearing } from '../firstday/chartrules';
import { LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';

/** What shines back lies here, behind the mountains; between their two tops there is a gap. */
export const ANSWER: Spot2 = { x: 3.5, z: -166.9 };
/** Degrees from north, over the east. */
export const LINE = bearing(LIGHTHOUSE_AT, ANSWER);
export const START = -42, STEP = 4;
export type Aim = 'good' | 'west' | 'east';
export const aimed = (deg: number, easy: boolean): Aim => { const off = deg - LINE, near = easy ? 7 : 4.5; return Math.abs(off) <= near ? 'good' : off < 0 ? 'west' : 'east'; };
