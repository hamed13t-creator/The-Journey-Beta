/**
 * The kitchen window in the storm: its frame is swollen, so it never shuts by itself, and the wind pushes it open. What
 * can hold it? As long as the front door is open too, the wind runs through the whole house. Pure.
 *
 * Real numbers: moving air pushes with half its density times the square of its speed (dynamic pressure,
 * en.wikipedia.org/wiki/Dynamic_pressure); a near gale, force 7, blows 14 to 17 metres in a second
 * (en.wikipedia.org/wiki/Beaufort_scale).
 */
export type Hold = 'stool' | 'broom' | 'rope' | 'table' | 'nails';
/** What can be carried in the hands. */
export type Light = Exclude<Hold, 'table' | 'nails'>;
export interface Thing { id: Light; icon: string; name: string; x: number; y: number; z: number }
/** What stands around in the kitchen and may help. */
export const THINGS: Thing[] = [
  { id: 'stool', icon: '🪑', name: 'the stool', x: -0.3, y: 0.75, z: 2.65 },
  { id: 'broom', icon: '🧹', name: 'the broom', x: -0.12, y: 1.4, z: -3.62 },
  { id: 'rope', icon: '🪢', name: 'the rope', x: -4.62, y: 1.35, z: 2.75 },
];
export const thing = (id: Light) => THINGS.find((t) => t.id === id)!;
/** Does it hold? A rope, a heavy table and nails always do. The broom only does when the wind has lost its way through the house. The stool is too light for a window. */
export const holds = (id: Hold, doorShut: boolean) => id === 'rope' || id === 'table' || id === 'nails' || (id === 'broom' && doorShut);

const AIR = 1.25, WEIGHT = 9.81;
/** Metres in a second, and the size of the window in square metres. */
export const GALE = 15, GLASS = 2.1;
/** How hard wind pushes on something flat, as the kilograms that would lean on it with the same force. */
export const leaning = (speed: number, area: number) => (0.5 * AIR * speed * speed * area) / WEIGHT;
