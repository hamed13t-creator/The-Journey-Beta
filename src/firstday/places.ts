/** The ways of the first day, and the places by the lighthouse. Pure. */
import { HOUSE as LONG } from '../terrain/lighthouse';
import { LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';

/** The front of the tower and the middle of its gallery, in the plan of the lighthouse (its front looks to its own south). */
export const FRONT = LONG.d / 2 + 0.35, CORE = LONG.d / 2 + 0.35 - 2.5;
/** From the plan of the lighthouse to the island: it was turned to the bay in the east. */
export const out = (x: number, z: number): Spot2 => ({ x: LIGHTHOUSE_AT.x + z, z: LIGHTHOUSE_AT.z - x });
/** In front of the tower door, and the door itself. */
export const GATE = out(0, FRONT + 2.1), SILL = out(0, FRONT + 0.75);
/** In front of the workshop, whose open side looks south. */
export const BENCH: Spot2 = { x: -62, z: 46.6 };
/** The foot of the ladder, on the south side of the house. */
export const EAVES: Spot2 = { x: -29.4, z: 66.4 };
