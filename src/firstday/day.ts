/** The days on the island, part by part: each one is saved when it is finished, and the next one begins from there. Pure. */
import type { First, Tale } from '../story/tale';

export const TOWER = ['way', 'hole', 'boards', 'stairs', 'top'] as const, REST = ['dream', 'prints', 'below'] as const, SECOND = ['water', 'bulb', 'wires', 'star'] as const, THIRD = ['mend', 'voyage', 'columns', 'ship', 'rock', 'camp', 'home'] as const;
export type FirstPart = (typeof TOWER)[number] | (typeof REST)[number] | 'roof' | 'night'; export type SecondPart = (typeof SECOND)[number]; export type ThirdPart = (typeof THIRD)[number]; export type Part = FirstPart | SecondPart | ThirdPart;
/** All parts in the order in which this player lives them: the roof comes before the tower, or on the same evening before the rain. (`tower`: only in older saves, where it rained into the bed first.) */
export function order(first: First): Part[] {
  const days: FirstPart[] = first === 'roof' ? ['roof', ...TOWER, 'night', ...REST] : first === 'both' ? [...TOWER, 'roof', 'night', ...REST] : [...TOWER, 'night', ...REST, 'roof'];
  return [...days, ...SECOND, ...THIRD];
}
export const COUNT = order('both').length;
/** How many parts are finished; from a save that may be damaged. */
export const cleanDay = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(COUNT, Math.floor(raw))) : 0);
type At = { day: number; tale: Tale };
/** What comes next, or null after the last page. */
export const nextPart = (s: At): Part | null => order(s.tale.first)[s.day] ?? null;
export const finished = (s: At, p: Part): boolean => order(s.tale.first).indexOf(p) < s.day;
/** The light is on: from now on the island is open, and the rest of the story waits for the player. */
export const litTheLamp = (s: At) => finished(s, 'star');
export const boatSwims = (s: At) => finished(s, 'mend');
export const storyOver = (s: At) => s.day >= COUNT;
/** How far somebody is in this chapter (0 to 100). */
const STEPS = { profile: 0, favour: 1, sea: 5, shore: 11, house: 16, day: 26, free: 26 };
export const percent = (step: keyof typeof STEPS, s: At) => Math.floor(step === 'day' || step === 'free' ? STEPS.day + (s.day / COUNT) * (100 - STEPS.day) : STEPS[step]);

/** The parts as they were called before the house had a cellar to look for. */
const OLD: Part[] = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night', 'water', 'bulb', 'wires', 'star', 'mend', 'voyage', 'columns', 'ship', 'home'];
/** An older save goes on with the same part. */
export const fromOld = (day: number): number => (OLD[day] ? order('both').indexOf(OLD[day]) : COUNT);
