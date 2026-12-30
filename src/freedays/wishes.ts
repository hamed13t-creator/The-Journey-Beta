/** Small goals for the calm days, one after the other. Pure. */
import type { Free } from './free';

export interface Wish { id: string; icon: string; /** What stands at the top of the screen. */ short: string; is(f: Free): boolean; }
const longest = (f: Free) => Math.max(0, ...Object.values(f.best));
export const WISHES: Wish[] = [
  { id: 'fish', icon: '🐟', short: 'Catch a fish', is: (f) => longest(f) > 0 },
  { id: 'sow', icon: '🌱', short: 'Sow something in the old field', is: (f) => f.seen.includes('sown') },
  { id: 'over', icon: '🌉', short: 'Look at the other side of the stream', is: (f) => f.bridge },
  { id: 'berries', icon: '🍓', short: 'Find the red berries in the forest', is: (f) => f.berries },
  { id: 'nets', icon: '🦭', short: 'Clean the beach', is: (f) => f.nets.length >= NETS },
  { id: 'basket', icon: '🧺', short: 'Harvest something from the garden', is: (f) => Object.values(f.crops).some((n) => n > 0) },
  { id: 'come', icon: '💛', short: 'The island is yours', is: () => false },
];
/** How many pieces of old net lie on the beach. */
export const NETS = 5;
export const wish = (n: number): Wish => WISHES[Math.min(WISHES.length - 1, Math.max(0, n))];
