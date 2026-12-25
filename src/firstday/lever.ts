/**
 * A stone lies in front of a door, and an old beam lies in the grass. Pure.
 *
 * The law of the lever: load x its arm = effort x its arm. Near the stone the hands have it easy, but the stone hardly
 * moves; far from it the stone would move a lot, but nobody can press so hard. A piece of a stone railing, 62 x 42 x 30 cm
 * of limestone (about 2300 kg a cubic metre), weighs 180 kg. Whoever lifts one edge of a block carries half of it. The
 * hero weighs 60 kg and can put about 40 of them on the end of the beam.
 */
import type { Stage } from '../island/placement';

/** The stone, the beam (metres), and what the hands can do. */
export const STONE = { w: 0.62, h: 0.42, d: 0.3, kg: 180 }, BEAM = 2.4, EDGE_KG = STONE.kg / 2, HANDS_KG = 40;
/** How far the hands go down in one push, and how high the edge must come before the stone falls over by itself (centimetres). */
export const DROP = 70, TIP = 9;
/** `d` = from the stone to the small stone under the beam (centimetres). */
export const effort = (d: number) => (EDGE_KG * d) / (BEAM * 100 - d);
export const lifted = (d: number) => (DROP * d) / (BEAM * 100 - d);
export type Push = 'good' | 'heavy' | 'low';
export const tries = (d: number): Push => (effort(d) > HANDS_KG ? 'heavy' : lifted(d) < TIP ? 'low' : 'good');
/** The youngest choose one of three places; the others slide the stone along the beam. */
export const PLACES = { near: 45, middle: 120, far: 190 } as const;
export type PlaceId = keyof typeof PLACES;
export const SLIDE = { min: 10, max: 200, step: 5, start: 120 } as const;
/** Who hears numbers afterwards. */
export const counts = (s: Stage) => s === 'engineer' || s === 'planner';
