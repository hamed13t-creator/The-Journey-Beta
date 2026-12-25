/** The first day on the island, part by part: each one is saved when it is finished, and the next one begins from there. Pure. */
export const PARTS = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night'] as const;
export type Part = (typeof PARTS)[number];
/** How many parts are finished; from a save that may be damaged. */
export const cleanDay = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(PARTS.length, Math.floor(raw))) : 0);
/** What comes next, or null in the evening. */
export const nextPart = (day: number): Part | null => PARTS[cleanDay(day)] ?? null;
/** What the island has got once so many parts are finished: the first steps of the tower, boards from the workshop, a tight roof. */
export const gained = (day: number) => ({ found: day >= 1, workshop: day >= 3, tower: day >= 4 ? 1 : 0, roof: day >= 6 });
