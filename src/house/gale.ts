/**
 * The kitchen window in the storm: its frame is swollen, so it never shuts by itself, and the wind pushes it open. What
 * can hold it? Pure.
 *
 * Real numbers: moving air pushes with half its density times the square of its speed (dynamic pressure,
 * en.wikipedia.org/wiki/Dynamic_pressure); a near gale, force 7, blows 14 to 17 metres in a second
 * (en.wikipedia.org/wiki/Beaufort_scale).
 */
export type Hold = 'stool' | 'broom' | 'rope';
export interface Thing { id: Hold; icon: string; name: string; x: number; y: number; z: number; /** Not offered to the youngest. */ older?: boolean }
/** What stands around in the kitchen and may help. */
export const THINGS: Thing[] = [
  { id: 'stool', icon: '🪑', name: 'the stool', x: -0.3, y: 0.75, z: 2.65 },
  { id: 'broom', icon: '🧹', name: 'the broom', x: -0.12, y: 1.4, z: -3.62, older: true },
  { id: 'rope', icon: '🪢', name: 'the rope', x: -4.62, y: 1.35, z: 2.75 },
];
export const thing = (id: Hold) => THINGS.find((t) => t.id === id)!;
/** The stool is too light and slides; the broom moves with both halves; the rope is stretched when the halves want to part. */
export const TRY: Record<Hold, 'slides' | 'swings' | 'holds'> = { stool: 'slides', broom: 'swings', rope: 'holds' };

const AIR = 1.25, WEIGHT = 9.81;
/** Metres in a second, and the size of the window in square metres. */
export const GALE = 15, GLASS = 2.1;
/** How hard wind pushes on something flat, as the kilograms that would lean on it with the same force. */
export const leaning = (speed: number, area: number) => (0.5 * AIR * speed * speed * area) / WEIGHT;
