/**
 * The old well, as rules. Pure.
 *
 * Real numbers: a stone falls d = g/2 · t² (g = 9.81 m/s²), sound needs 1 s for 343 m. One litre of water weighs one
 * kilogram. A person needs about 20 litres of water a day to drink, cook and keep clean (who.int, "Domestic water
 * quantity, service level and health"). Clear water from a well is not yet safe water: boil it for one minute (cdc.gov).
 * A fixed wheel only turns the direction of the pull; the load stays as heavy as it is.
 */
import type { Stage } from '../../island/placement';

export const G = 9.81, SOUND = 343;
/** Metres from the rim to the water; the old notebook says 4. */
export const DEEP = 6, NOTED = 4;
/** On the stage: the middle of the well, the radius inside, the height of the rim, and the axle of the wheel (scripts/art/well.py). */
export const WELL = { x: 0, z: -0.9, r: 0.62, rim: 0.78 }, WHEEL = 2.2;
/** Seconds until the splash is heard. */
export const splashAfter = (deep: number) => Math.sqrt((2 * deep) / G) + deep / SOUND;
/** How deep a stone has fallen after this time. */
export const fallen = (t: number) => (G / 2) * t * t;

/** From the hands up over the wheel and down to the rim (metres), and how far the bucket has to sink to fill. */
export const OVER = 2.6, DIP = 0.4;
export const ROPE_MAX = 14;
/** How far the bucket stays above the water (0 = it can fill). */
export const gap = (rope: number) => Math.max(0, DEEP + OVER - rope);
export const reaches = (rope: number) => rope >= DEEP + OVER + DIP;

export type BucketId = 'holed' | 'small' | 'tub';
export const BUCKETS: Record<BucketId, { litres: number; own: number; icon: string; name: string }> = {
  holed: { litres: 10, own: 1, icon: '🪣', name: 'The old tin bucket' }, small: { litres: 10, own: 1.5, icon: '🪵', name: 'The wooden bucket, 10 litres' }, tub: { litres: 30, own: 5, icon: '🛁', name: 'The big tub, 30 litres' },
};
/** What the arms hold when it hangs full on the rope (kilograms), and what they can pull up again and again. */
export const weight = (b: BucketId) => BUCKETS[b].litres + BUCKETS[b].own;
export const ARMS = 20;
/** How the water looks in the first bucket, the second one, and from then on. */
export type Water = 'brown' | 'cloudy' | 'clear';
export const waterAt = (bucket: number): Water => (bucket === 0 ? 'brown' : bucket === 1 ? 'cloudy' : 'clear');

/** What one day needs (litres), more parts for older players. */
export const DAY: Record<Stage, { what: string; litres: number }[]> = {
  helper: [{ what: 'us', litres: 20 }],
  builder: [{ what: 'me', litres: 20 }, { what: 'the dog', litres: 1 }, { what: 'the stove and the floor', litres: 9 }],
  engineer: [{ what: 'me', litres: 20 }, { what: 'the dog', litres: 1 }, { what: 'the floor', litres: 9 }, { what: 'the first row of beans', litres: 8 }],
  planner: [{ what: 'me', litres: 20 }, { what: 'the dog', litres: 1 }, { what: 'the floor', litres: 9 }, { what: 'two rows of beans', litres: 25 }],
};
export const litresFor = (s: Stage) => DAY[s].reduce((n, d) => n + d.litres, 0);
export const bucketsFor = (litres: number, b: BucketId = 'small') => Math.ceil(litres / BUCKETS[b].litres);
