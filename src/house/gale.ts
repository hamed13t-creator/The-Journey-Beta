/**
 * The front door and the kitchen window in the storm. The lock of the door is broken, so the wind runs through the whole
 * house and no window stays shut; and the catch of the window is broken too. What can hold them? Pure.
 */
export type Hold = 'stool' | 'broom' | 'rope' | 'wood' | 'table' | 'nails';
/** What can be carried in the hands. */
export type Light = Exclude<Hold, 'table' | 'nails'>;
/** What keeps the door shut. */
export type Block = 'stool' | 'wood' | 'table';
export interface Thing { id: Light; icon: string; name: string; x: number; y: number; z: number }
/** What stands around in the kitchen and may help. */
export const THINGS: Thing[] = [
  { id: 'stool', icon: '🪑', name: 'the stool', x: -0.3, y: 0.75, z: 2.65 },
  { id: 'broom', icon: '🧹', name: 'the broom', x: -0.12, y: 1.4, z: -3.62 },
  { id: 'rope', icon: '🪢', name: 'the rope from the bag', x: -1.7, y: 0.75, z: 3.12 },
  { id: 'wood', icon: '🪵', name: 'a piece of wood', x: -3.75, y: 0.75, z: 0.42 },
];
export const thing = (id: Light) => THINGS.find((t) => t.id === id)!;
/** Does it keep the front door shut? A broom is too thin, and there is nothing to tie a rope to. */
export const blocks = (id: Hold): id is Block => id === 'stool' || id === 'wood' || id === 'table';
/** Does it keep the window shut? Nothing does while the door is open. */
export const holds = (id: Hold, doorShut: boolean) => doorShut && (id === 'table' || id === 'nails' || id === 'broom' || id === 'rope');
