/** The first three days on the island, part by part: each one is saved when it is finished, and the next one begins from there. Pure. */
export const FIRST = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night'] as const, SECOND = ['water', 'bulb', 'wires', 'star'] as const, THIRD = ['mend', 'voyage', 'columns', 'ship', 'home'] as const;
export const PARTS = [...FIRST, ...SECOND, ...THIRD] as const;
export type FirstPart = (typeof FIRST)[number]; export type SecondPart = (typeof SECOND)[number]; export type ThirdPart = (typeof THIRD)[number]; export type Part = FirstPart | SecondPart | ThirdPart;
/** How many parts are finished; from a save that may be damaged. */
export const cleanDay = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(PARTS.length, Math.floor(raw))) : 0);
/** The light is on after so many parts. */
const LIT = FIRST.length + SECOND.length;
/** What comes next on each of the days, or null in its evening. */
export const nextPart = (day: number): FirstPart | null => FIRST[cleanDay(day)] ?? null;
export const nextSecond = (day: number): SecondPart | null => SECOND[cleanDay(day) - FIRST.length] ?? null;
export const nextThird = (day: number): ThirdPart | null => THIRD[cleanDay(day) - LIT] ?? null;
/** Did somebody light the lamp with their own bulb and their own wires? */
export const litTheLamp = (day: number) => day >= LIT;
/** Is the boat repaired? */
export const boatSwims = (day: number) => day > LIT;
/** Somebody who was let out onto the island before the third day was built: it waits for them. */
export const northWaits = (day: number) => day >= LIT && day < PARTS.length;
/** The story of these days is told: from now on the island belongs to the player. */
export const storyOver = (day: number) => day >= PARTS.length;
/** What the island has got once so many parts are finished: the first steps of the tower, boards from the workshop, a tight roof, water, and the light. */
export const gained = (day: number) => ({ found: day >= 1, workshop: day >= 3, tower: day >= 4 ? 1 : 0, roof: day >= 6, well: day >= 8, light: litTheLamp(day) });
