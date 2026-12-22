/**
 * "The Last Light" (Ak liked it, 2026-12-22): the story as data, with no DOM or 3D.
 * Noor kept the lighthouse of Hope Island. One stormy night Noor sailed out to help a ship and did not come back, and
 * the lamp burned dry. The pages were written "for whoever comes next". Everything the child learns brings the light
 * back a little, until it is strong enough to guide Noor home. Then the child does the same for somebody new.
 * Meaning: knowledge is a light you keep lit for others. No villain, no fighting, no magic; Noor is safe all along.
 */
import type { Quest, FindId } from './explore';
import type { Stage } from './placement';

/* ---------- the light ---------- */
export const PAGE_IDS: FindId[] = ['page1', 'page2', 'page3', 'page4', 'page5'];
export const pagesOf = (q: Pick<Quest, 'finds'>) => PAGE_IDS.filter((id) => q.finds.includes(id)).length;
/** How bright the lighthouse is, 0 to 1. Every real step gives a little; only relighting the lamp gives all of it. */
export function storyLight(q: Quest): number {
  if (q.relit) return 1;
  const k = (q.fireLit ? 0.08 : 0) + (q.shelter >= 2 ? 0.12 : 0) + (q.waterDone ? 0.12 : 0) + ((q.pathStep ?? 0) >= 2 ? 0.12 : 0) + pagesOf(q) * 0.05 + (q.mill ? 0.1 : 0);
  return Math.min(0.78, k + (q.made?.length ?? 0) * 0.02);
}
/** The fog melts around the lighthouse as far as its light reaches (tiles). */
export const lightReach = (k: number) => (k <= 0 ? 0 : k >= 1 ? 99 : 1.5 + k * 11);

/* ---------- Noor's clues: each page needs something the child knows ---------- */
/** The steps east on Noor's little map, from page 2 to the sea cave: how the map says it, by age. */
export const CAVE_STEPS = 3;
export const MAP_SAYS: Record<Stage, string> = {
  helper: '👣 👣 👣 to the ➡️ morning sun, then down to the sea.',
  builder: 'On my map every square is 1 m. From here: 3 squares east, then south to the sea.',
  engineer: 'My map: 1 cm is 50 cm of island. From here: 6 cm east, then south to the sea.',
  planner: 'Scale 1 : 50. From here: 6 cm east on the map, then south to the sea.',
};
/** Water in the cave `h` hours after high tide, 0 (dry) to 1 (full). High to low takes about 6 h 12 min (NOAA). */
export const caveWater = (h: number) => (1 + Math.cos((Math.PI * h) / 6.2)) / 2;
export const caveOpen = (h: number) => caveWater(h) < 0.15;

/* ---------- repairing the mill and the lamp ---------- */
export interface Amount { need: number; max: number; text: string; after: string; unit: string }
/** Cloth for the missing sail. Too little or too much and the wheel is out of balance. */
export const SAIL: Record<Stage, Amount> = {
  helper: { need: 4, max: 8, unit: 'pieces', text: 'Three sails are fine. Each has 🟨🟨🟨🟨. Make the last one just like them.', after: 'Four, like its sisters!' },
  builder: { need: 8, max: 14, unit: 'squares', text: 'One sail is torn off. The others are 2 m long and 1 m wide. Our cloth comes in squares of 50 cm by 50 cm. Sew the missing one.', after: '4 squares along, 2 squares across: 4 × 2 = 8.' },
  engineer: { need: 12, max: 18, unit: 'squares', text: 'One sail is torn off. The others are 2 m long and 1.5 m wide. Our cloth comes in squares of 50 cm. Sew the missing one.', after: '2 m is 4 squares, 1.5 m is 3 squares: 4 × 3 = 12.' },
  planner: { need: 10, max: 18, unit: 'squares', text: 'One sail is torn off. The others are 2 m long, 1 m wide at the hub and 1.5 m wide at the tip. Our cloth comes in squares of 50 cm. Cut and sew the missing one.', after: 'A trapezium: (1 + 1.5) ÷ 2 × 2 = 2.5 m². Each square is 0.25 m², so 10.' },
};
/** Oil for one whole night. A lamp with a few big wicks burns roughly 1 to 2 dl of oil an hour. */
export const OIL: Record<Stage, Amount> = {
  helper: { need: 5, max: 8, unit: 'jugs', text: 'The lamp is thirsty! Noor scratched a line on the glass, as high as 🫙🫙🫙🫙🫙. Fill it up to the line.', after: 'Up to the line!' },
  builder: { need: 5, max: 10, unit: 'jugs', text: 'The night is 10 hours long. One jug of oil burns for 2 hours. Fill the lamp so it lasts until morning.', after: '5 jugs × 2 hours = 10 hours.' },
  engineer: { need: 18, max: 30, unit: 'dl', text: 'The night is 12 hours long. The lamp burns 1.5 dl of oil every hour. Fill it so it lasts until morning.', after: '12 × 1.5 = 18 dl, almost 2 litres.' },
  planner: { need: 18, max: 30, unit: 'dl', text: 'Sunset 18:20, sunrise 06:20. The lamp burns 1.5 dl of oil an hour. Fill it so it lasts until morning.', after: '12 hours × 1.5 dl = 18 dl, almost 2 litres.' },
};
/** 11 and up also aim the mirror. Turning a mirror by an angle turns the light by twice that angle. */
export const BEAM_DEG = 60;
export const beamAfter = (mirror: number) => mirror * 2;

/* ---------- the evenings: funny moments, music, and choices people remember ---------- */
export interface Option { label: string; now: string; later: string }
export interface Evening { id: string; who: 'tamo' | 'mira'; text: string; options?: Option[]; button?: string; music?: boolean }
/** One a night, in this order. No choice is wrong: people simply remember it. */
export const EVENINGS: Evening[] = [
  { id: 'soup', who: 'tamo', text: 'Dinner is ready! My famous soup. Seaweed, sand… I mean salt… and a secret. The secret is a shoe. I washed it! … Why is everybody looking at me?', button: '😂 Pass the figs, please' },
  { id: 'figs', who: 'mira', text: 'Seven figs, four hungry friends with your pet. You picked them, so you decide.',
    options: [
      { label: 'Share them, and cut the last ones', now: 'One each, and the other three cut into four pieces each. Everybody gets exactly the same. Fair is fair.', later: 'You know, yesterday you even cut the figs so nobody had less. I noticed that.' },
      { label: 'Eat four, keep three for tomorrow', now: 'One each tonight, and three for breakfast. My grandmother always said: never eat your last fig.', later: 'Breakfast figs! Yesterday I was a bit angry with you. Today I am glad.' },
      { label: 'You had a long day. Take more', now: 'For me? Nobody has done that since… since a long time. Thank you.', later: 'Yesterday you gave me your figs. Today I got up early and mended your shirt.' },
    ] },
  { id: 'music', who: 'tamo', text: 'Five pieces of bamboo, five lengths. Blow over them! Listen: which one sings low, and which one sings high?', music: true },
  { id: 'sea', who: 'tamo', text: 'Can I tell you something? I build rafts. But since the storm, I am afraid of the sea. When a wave touches my feet, my heart runs.',
    options: [
      { label: 'We can sit on the beach together', now: 'Just sitting? Yes. I can do that. With you I can do that.', later: 'I sat on the beach this morning. Alone! For one whole minute.' },
      { label: 'One small step a day', now: 'Today a toe, tomorrow a foot. Good plan, engineer.', later: 'Both feet today! The water was cold, and I laughed.' },
      { label: 'I am afraid sometimes too', now: 'You? … I thought I was the only one. That helps more than you think.', later: 'I told Mira too. She is afraid of thunder. Everybody has something.' },
    ] },
  { id: 'hat', who: 'mira', text: 'Tamo! TAMO! Your hat is walking away! It has four legs and says "meeeh"! … She ate the brim. Goats think hats are salad.', button: '🐐 Run after it!' },
  { id: 'oil', who: 'tamo', text: 'I found one small jug of lamp oil in the wreck. One jug, no more. What do we do with it?',
    options: [
      { label: 'Keep it for the lighthouse', now: 'For a lamp that has not burned for weeks. You really believe Noor is out there. So do I.', later: 'I put the oil next to the tower door. It is waiting, like us.' },
      { label: 'Light our camp tonight', now: 'Look how warm everybody\'s face is. Mira is telling stories. Good oil, well spent.', later: 'That was the best evening since the storm. We will press new oil one day.' },
      { label: 'Half and half', now: 'Half for us tonight, half for the tower. A true captain\'s answer.', later: 'Half a jug by the tower door. When we have the rest, we are ready.' },
    ] },
  { id: 'quiet', who: 'mira', text: 'Shh. Listen. No wind. The goats are breathing, the fire is talking to itself. I had forgotten that the world can be this quiet. Stay a moment.', button: '🌌 Stay a moment' },
];
export const nextEvening = (told: string[] | undefined): Evening | null => EVENINGS.find((e) => !(told ?? []).includes(e.id)) ?? null;
/** What somebody says the day after a choice, once. */
export function laterLine(q: Pick<Quest, 'chose' | 'told'>): { id: string; who: 'tamo' | 'mira'; text: string } | null {
  for (const e of EVENINGS) {
    const k = q.chose?.[e.id];
    if (k !== undefined && e.options?.[k] && !(q.told ?? []).includes(`${e.id}+`)) return { id: `${e.id}+`, who: e.who, text: e.options[k].later };
  }
  return null;
}

/* ---------- the ending: teach the next one ---------- */
export interface Lesson { id: string; sees: string; say: [string, string]; other: string; learned: string }
/** Lio washes ashore, just as the child did. Both answers are kind; the first one teaches. */
export const LESSONS: Lesson[] = [
  { id: 'water', sees: 'I am so thirsty! Look, a stream!', say: ['Wait! Boil it one minute first', 'Drink slowly'], other: 'It looks clean, but… remember what Noor wrote? You tell Lio just in time.', learned: 'One minute, bubbles everywhere. Got it. How do you know all this?' },
  { id: 'camp', sees: 'I will sleep here on the soft sand.', say: ['See that line of seaweed?', 'Good night!'], other: 'A wave wets Lio\'s toes. You both laugh and look for the line of dry seaweed.', learned: 'Above the line! So the sea leaves us messages.' },
  { id: 'alone', sees: 'And… I am all alone here, right?', say: ['No. Come and meet everybody', 'I was scared too, on my first day'], other: 'Lio smiles for the first time.', learned: 'You too? But you look like somebody who always lived here.' },
];
