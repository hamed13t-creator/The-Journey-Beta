/**
 * What the player can choose for the hero, as plain rules: the groups of the avatar maker, whole outfits, and a lucky
 * dip. Everything on offer is really drawn on the hero, in natural colours. No 3D here (people.ts and wardrobe.ts draw it).
 */
import { LOOKS, normLook, type Look } from './people';

export interface Group { id: string; icon: string; name: string; /** What it is, and its colour. */ shape?: keyof Look & string; colour?: keyof Look & string; /** The camera comes closer: this is about the head. */ face?: boolean }
export const GROUPS: Group[] = [
  { id: 'outfit', icon: '🧳', name: 'Outfits' },
  { id: 'hair', icon: '💇', name: 'Hair', shape: 'hair', colour: 'hc', face: true },
  { id: 'skin', icon: '✋', name: 'Skin', colour: 'skin', face: true },
  { id: 'top', icon: '👕', name: 'Top', shape: 'top', colour: 'tc' },
  { id: 'bottom', icon: '👖', name: 'Trousers', shape: 'bottom', colour: 'bc' },
  { id: 'shoes', icon: '🥾', name: 'Boots', colour: 'shoes' },
  { id: 'scarf', icon: '🧣', name: 'Scarf', shape: 'neck', colour: 'xc' },
  { id: 'hat', icon: '👒', name: 'Hat', shape: 'hat', colour: 'hatc', face: true },
  { id: 'glasses', icon: '👓', name: 'Glasses', shape: 'glasses', face: true },
  { id: 'bag', icon: '🎒', name: 'Backpack', shape: 'extra' },
];

const CLOTH = ['#245F6B', '#4F7FA0', '#2F3E55', '#4F6B45', '#8C9A5B', '#D9A441', '#B5653A', '#8C4238', '#5B4B72', '#A8748A', '#E6DCC4', '#6B6257'];
export const COLOURS: Record<string, string[]> = {
  skin: LOOKS.skin, hc: ['#2A1A14', '#4A2C20', '#7C4A21', '#A9622F', '#C9964A', '#E2C58A', '#8F8C86', '#9C4A4A'], tc: CLOTH, xc: ['#C4553A', ...CLOTH.filter((c) => c !== '#8C4238' && c !== '#6B6257')], hatc: CLOTH,
  bc: ['#6B5236', '#8A7A55', '#E6DCC4', '#2F3E55', '#3F6275', '#4F6B45', '#6B6257', '#3B3632', '#7A4A34', '#B9A57C', '#5B4B72', '#8C4238'], shoes: ['#7C4A21', '#A9713F', '#4A3426', '#2A2A2A', '#5C6B73', '#8C4238', '#4F6B45', '#D9CBA8'],
};
const SHAPES: Record<string, (body: string) => string[]> = {
  hair: () => LOOKS.hair, glasses: () => LOOKS.glasses, neck: () => ['scarf', 'none'], extra: () => ['backpack', 'none'],
  top: (b) => ['ranger', 'tunic', 'tee', 'stripes', ...(b === 'f' ? ['dress', 'abaya'] : [])], bottom: (b) => ['pants', 'shorts', ...(b === 'f' ? ['skirt'] : [])],
  hat: (b) => ['none', 'straw', 'cap', 'beanie', 'band', ...(b === 'f' ? ['hijab'] : [])],
};
export const shapes = (key: string, body: string): string[] => SHAPES[key]?.(body) ?? [];
const NAMES: Record<string, string> = {
  ranger: 'Travel coat', tunic: 'Work shirt', tee: 'T-shirt', stripes: 'Striped shirt', dress: 'Dress', abaya: 'Long dress', pants: 'Long trousers', shorts: 'Shorts', skirt: 'Skirt', scarf: 'With scarf', backpack: 'With backpack',
  straw: 'Straw hat', cap: 'Cap', beanie: 'Beanie', band: 'Headband', hijab: 'Headscarf', none: 'None', short: 'Short', buzz: 'Very short', spiky: 'Wild', bob: 'Bob', long: 'Long', pony: 'Ponytail', buns: 'Buns', braids: 'Braids', curly: 'Curly', afro: 'Afro', round: 'Round', square: 'Square', sun: 'Sunglasses',
};
export const nameOf = (v: string) => NAMES[v] ?? v;

/** Clothes only: hair, skin and glasses stay as they are. */
export interface Outfit { id: string; icon: string; name: string; wear: Partial<Look>; /** A different piece for a girl. */ f?: Partial<Look> }
export const OUTFITS: Outfit[] = [
  { id: 'traveller', icon: '🧭', name: 'Traveller', wear: { top: 'ranger', tc: '#245F6B', bottom: 'pants', bc: '#6B5236', shoes: '#7C4A21', neck: 'scarf', xc: '#C4553A', hat: 'none', extra: 'backpack' } },
  { id: 'summer', icon: '☀️', name: 'Summer', wear: { top: 'tee', tc: '#D9A441', bottom: 'shorts', bc: '#3F6275', shoes: '#A9713F', neck: 'none', hat: 'straw', hatc: '#D9A441', extra: 'none' } },
  { id: 'sailor', icon: '⚓', name: 'Sailor', wear: { top: 'stripes', tc: '#2F3E55', bottom: 'pants', bc: '#B9A57C', shoes: '#4A3426', neck: 'none', hat: 'beanie', hatc: '#8C4238', extra: 'none' } },
  { id: 'farmer', icon: '🌾', name: 'Farmer', wear: { top: 'tunic', tc: '#E6DCC4', bottom: 'pants', bc: '#4F6B45', shoes: '#7C4A21', neck: 'none', hat: 'straw', hatc: '#D9A441', extra: 'none' }, f: { bottom: 'skirt', bc: '#8C4238' } },
  { id: 'explorer', icon: '⛰️', name: 'Explorer', wear: { top: 'tunic', tc: '#8C9A5B', bottom: 'shorts', bc: '#8A7A55', shoes: '#4A3426', neck: 'scarf', xc: '#D9A441', hat: 'cap', hatc: '#4F6B45', extra: 'backpack' } },
];
/** What the other body cannot wear becomes the plain piece. */
export function fits(l: Look): Look {
  const out = { ...l }; for (const k of ['top', 'bottom', 'hat']) if (!shapes(k, l.body).includes(l[k])) out[k] = k === 'top' ? 'tunic' : k === 'bottom' ? 'pants' : 'none';
  return normLook(out);
}
/** One thing chosen. A dress leaves no room for trousers: who takes trousers or a skirt gets a shirt to go with them. */
export const choose = (l: Look, key: string, value: string): Look => normLook({ ...l, ...((key === 'bottom' || key === 'bc') && (l.top === 'dress' || l.top === 'abaya') ? { top: l.top === 'dress' ? 'tee' : 'tunic' } : {}), [key]: value } as Look);
export const wear = (l: Look, o: Outfit): Look => fits({ ...l, ...o.wear, ...(l.body === 'f' && l.hat === 'hijab' ? { hat: 'hijab' } : {}), ...(l.body === 'f' ? o.f : {}) } as Look);
export const wears = (l: Look, o: Outfit): boolean => { const w = wear(l, o); return Object.keys(LOOKS).every((k) => w[k] === l[k]); };

/** A lucky dip: everything new, but no more than one thing on the head in most looks. */
export function surprise(l: Look, r: () => number = Math.random): Look {
  const one = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))], out: Record<string, string> = { ...l };
  for (const g of GROUPS) { if (g.shape) out[g.shape] = one(shapes(g.shape, l.body)); if (g.colour) out[g.colour] = one(COLOURS[g.colour]); }
  if (r() < 0.55) out.hat = 'none'; if (r() < 0.7) out.glasses = 'none';
  return fits(out as Look);
}
