/** The days on the island, part by part, in the one order in which everybody lives them. Each part is saved when it is finished, and the next one begins from there. Pure. */
const FIRST = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night', 'dream', 'prints', 'below'] as const, SECOND = ['water', 'bulb', 'wires', 'star'] as const, THIRD = ['mend', 'mast', 'voyage', 'columns', 'ship', 'rock', 'camp', 'home'] as const;
export type FirstPart = (typeof FIRST)[number]; export type SecondPart = (typeof SECOND)[number]; export type ThirdPart = (typeof THIRD)[number]; export type Part = FirstPart | SecondPart | ThirdPart;
export const PARTS: readonly Part[] = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night', 'dream', 'prints', 'water', 'below', 'bulb', 'wires', 'star', ...THIRD];
export const COUNT = PARTS.length;
export const ofSecond = (p: Part): p is SecondPart => (SECOND as readonly string[]).includes(p);
/** How many parts are finished; from a save that may be damaged. */
export const cleanDay = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(COUNT, Math.floor(raw))) : 0);
type At = { day: number };
/** What comes next, or null after the last page. */
export const nextPart = (s: At): Part | null => PARTS[s.day] ?? null;
export const finished = (s: At, p: Part): boolean => PARTS.indexOf(p) < s.day;
/** The light is on: from now on the island is open, and the rest of the story waits for the player. */
export const litTheLamp = (s: At) => finished(s, 'star');
export const boatSwims = (s: At) => finished(s, 'mast');
export const storyOver = (s: At) => s.day >= COUNT;
/** How far somebody is in this chapter (0 to 100). */
const STEPS = { profile: 0, favour: 1, sea: 5, shore: 11, house: 16, day: 26, free: 26 };
export const percent = (step: keyof typeof STEPS, s: At) => Math.floor(step === 'day' || step === 'free' ? STEPS.day + (s.day / COUNT) * (100 - STEPS.day) : STEPS[step]);

/* ---- older saves: a save goes on with the same part ---- */
const TOWER: Part[] = ['way', 'hole', 'boards', 'stairs', 'top'], NIGHT: Part[] = ['dream', 'prints', 'below'], REST: Part[] = [...SECOND, ...THIRD.filter((p) => p !== 'mast')];
/** Before the house had a cellar, and the three orders in which the roof could be mended. */
const OLD: Record<string, Part[]> = { first: [...TOWER, 'roof', 'night', ...REST.filter((p) => !['rock', 'camp'].includes(p))], both: [...TOWER, 'roof', 'night', ...NIGHT, ...REST], roof: ['roof', ...TOWER, 'night', ...NIGHT, ...REST], tower: [...TOWER, 'night', ...NIGHT, 'roof', ...REST] };
/** `first` = how the order was called in that save. Whoever had not fetched water yet does it now, before the riddle. */
export function fromOld(day: number, first: unknown): number { const list = OLD[String(first)] ?? OLD.both, p = list[day]; return p ? PARTS.indexOf(p === 'below' ? 'water' : p) : COUNT; }
