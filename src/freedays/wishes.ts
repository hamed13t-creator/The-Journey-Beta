/** What the cousin wishes on the radio, one small thing after the other. Pure. */
import type { Free } from './free';

export interface Wish { id: string; icon: string; /** What stands at the top of the screen. */ short: string; ask: [string, string]; is(f: Free): boolean; thanks(f: Free): [string, string] }
const longest = (f: Free) => Math.max(0, ...Object.values(f.best));
export const WISHES: Wish[] = [
  { id: 'fish', icon: '🐟', short: 'Catch a fish', ask: ['Can you catch a fish for me? How long is it?', 'I would never go into that water. But... could you catch a fish? And measure it? I want to know how long it is.'], is: (f) => longest(f) > 0, thanks: (f) => [`${longest(f)} centimetres! Wow!`, `${longest(f)} centimetres! I have just shown it to myself with my hands. And it did not bite you?`] },
  { id: 'sow', icon: '🌱', short: 'Sow something in the old field', ask: ['Can you plant something for me?', 'Grandma says that everything grew in that field. Would you plant something there, for me? I do not mind what.'], is: (f) => f.seen.includes('sown'), thanks: () => ['A garden for me!', 'So there is something on that island now that belongs to me. Strange. I keep thinking about it.'] },
  { id: 'over', icon: '🌉', short: 'Look at the other side of the stream', ask: ['What is behind the stream?', 'When we were small we were never allowed over the stream. What is on the other side? ... Only look if it is not dangerous.'], is: (f) => f.bridge, thanks: () => ['You built a bridge! All alone!', 'You built a BRIDGE? And I do not even dare to climb on a chair. ... Does it wobble?'] },
  { id: 'berries', icon: '🍓', short: 'Find the red berries in the forest', ask: ['Are there red berries in the forest?', 'Grandma once came out of that forest with a hat full of something red. I have never forgotten the smell. What was it?'], is: (f) => f.berries, thanks: () => ['Strawberries!', 'Strawberries. All these years I thought it was magic. Can you bring one to the garden, so that it stays?'] },
  { id: 'nets', icon: '🦭', short: 'Clean the beach', ask: ['Is the seal still there?', 'There was somebody with big eyes who looked at us from the water. Grandpa says the old nets chased her away. Do you think that she comes back when the beach is clean?'], is: (f) => f.nets.length >= NETS, thanks: () => ['She came back!', 'She came back? She really came back? ... So it was not a ghost, back then. It was only her.'] },
  { id: 'basket', icon: '🧺', short: 'Harvest something from the garden', ask: ['What does it taste like?', 'And my garden? You must tell me what the first thing tastes like. Exactly, please.'], is: (f) => Object.values(f.crops).some((n) => n > 0), thanks: () => ['I want to taste it too!', 'Stop, stop, my mouth is watering. ... You know what is odd? I was not afraid once, all evening.'] },
  { id: 'come', icon: '💛', short: 'The island is yours', ask: ['Next time I come with you!', 'I have thought about it. Next time you go... keep a place in the boat for me. In the middle. Not at the edge.'], is: () => false, thanks: () => ['', ''] },
];
/** How many pieces of old net lie on the beach. */
export const NETS = 5;
export const wish = (n: number): Wish => WISHES[Math.min(WISHES.length - 1, Math.max(0, n))];
