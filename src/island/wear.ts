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
  { id: 'shoes', icon: '🥾', name: 'Shoes', shape: 'feet', colour: 'shoes' },
  { id: 'scarf', icon: '🧣', name: 'Scarf', shape: 'neck', colour: 'xc' },
  { id: 'hat', icon: '👒', name: 'Hat', shape: 'hat', colour: 'hatc', face: true },
  { id: 'glasses', icon: '👓', name: 'Glasses', shape: 'glasses', face: true },
];

const CLOTH = ['#245F6B', '#4F7FA0', '#2F3E55', '#4F6B45', '#8C9A5B', '#D9A441', '#B5653A', '#8C4238', '#5B4B72', '#A8748A', '#E6DCC4', '#6B6257'];
export const COLOURS: Record<string, string[]> = {
  skin: LOOKS.skin, hc: ['#2A1A14', '#4A2C20', '#7C4A21', '#A9622F', '#C9964A', '#E2C58A', '#8F8C86', '#9C4A4A'], tc: CLOTH, xc: ['#C4553A', ...CLOTH.filter((c) => c !== '#8C4238' && c !== '#6B6257')], hatc: CLOTH,
  bc: ['#6B5236', '#8A7A55', '#E6DCC4', '#2F3E55', '#3F6275', '#4F6B45', '#6B6257', '#3B3632', '#7A4A34', '#B9A57C', '#5B4B72', '#8C4238'], shoes: ['#7C4A21', '#A9713F', '#4A3426', '#2A2A2A', '#5C6B73', '#8C4238', '#4F6B45', '#D9CBA8'],
};
const SHAPES: Record<string, (body: string) => string[]> = {
  hair: () => LOOKS.hair, feet: () => LOOKS.feet, glasses: () => LOOKS.glasses, neck: () => ['scarf', 'none'],
  top: (b) => ['ranger', 'tunic', 'tee', 'stripes', 'hoodie', 'jumper', 'cardigan', 'waistcoat', 'raincoat', ...(b === 'f' ? ['dress', 'abaya'] : [])], bottom: (b) => ['pants', 'shorts', 'dungarees', ...(b === 'f' ? ['skirt'] : [])],
  hat: (b) => ['none', 'straw', 'cap', 'beanie', 'band', ...(b === 'f' ? ['hijab'] : [])],
};
export const shapes = (key: string, body: string): string[] => SHAPES[key]?.(body) ?? [];
const NAMES: Record<string, string> = {
  ranger: 'Travel coat', tunic: 'Checked shirt', hoodie: 'Hoodie', jumper: 'Knitted jumper', cardigan: 'Cardigan', waistcoat: 'Waistcoat', raincoat: 'Raincoat', dungarees: 'Dungarees', boots: 'Boots', sneakers: 'Sneakers', wellies: 'Rubber boots', tee: 'T-shirt', stripes: 'Striped shirt', dress: 'Dress', abaya: 'Long dress', pants: 'Long trousers', shorts: 'Shorts', skirt: 'Skirt', scarf: 'With scarf',
  straw: 'Straw hat', cap: 'Cap', beanie: 'Beanie', band: 'Headband', hijab: 'Headscarf', none: 'None', short: 'Short', buzz: 'Very short', spiky: 'Wild', bob: 'Bob', long: 'Long', pony: 'Ponytail', buns: 'Buns', braids: 'Braids', curly: 'Curly', afro: 'Afro', round: 'Round', square: 'Square', sun: 'Sunglasses',
};
export const nameOf = (v: string) => NAMES[v] ?? v;

/** Clothes only: hair, skin and glasses stay as they are. */
export interface Outfit { id: string; icon: string; name: string; wear: Partial<Look>; /** A different piece for a girl. */ f?: Partial<Look> }
export const OUTFITS: Outfit[] = [
  { id: 'traveller', icon: '🧭', name: 'Traveller', wear: { top: 'ranger', tc: '#245F6B', bottom: 'pants', bc: '#6B5236', feet: 'boots', shoes: '#7C4A21', neck: 'scarf', xc: '#C4553A', hat: 'none' } },
  { id: 'summer', icon: '☀️', name: 'Summer', wear: { top: 'tee', tc: '#D9A441', bottom: 'shorts', bc: '#3F6275', feet: 'sneakers', shoes: '#8C4238', neck: 'none', hat: 'straw', hatc: '#D9A441' } },
  { id: 'sailor', icon: '⚓', name: 'Sailor', wear: { top: 'stripes', tc: '#2F3E55', bottom: 'pants', bc: '#B9A57C', feet: 'sneakers', shoes: '#2A2A2A', neck: 'none', hat: 'beanie', hatc: '#8C4238' } },
  { id: 'farmer', icon: '🌾', name: 'Farmer', wear: { top: 'tunic', tc: '#8C4238', bottom: 'dungarees', bc: '#3F6275', feet: 'boots', shoes: '#7C4A21', neck: 'none', hat: 'straw', hatc: '#D9A441' } },
  { id: 'explorer', icon: '⛰️', name: 'Explorer', wear: { top: 'tunic', tc: '#8C9A5B', bottom: 'shorts', bc: '#8A7A55', feet: 'boots', shoes: '#4A3426', neck: 'scarf', xc: '#D9A441', hat: 'cap', hatc: '#4F6B45' } },
  { id: 'rain', icon: '🌧️', name: 'Rain', wear: { top: 'raincoat', tc: '#D9A441', bottom: 'pants', bc: '#2F3E55', feet: 'wellies', shoes: '#4F6B45', neck: 'none', hat: 'none' } },
  { id: 'winter', icon: '🧶', name: 'Warm', wear: { top: 'jumper', tc: '#E6DCC4', bottom: 'pants', bc: '#3F6275', feet: 'boots', shoes: '#4A3426', neck: 'scarf', xc: '#4F6B45', hat: 'beanie', hatc: '#4F6B45' } },
];
/** What the other body cannot wear becomes the plain piece. */
export function fits(l: Look): Look {
  const out = { ...l }; for (const k of ['top', 'bottom', 'hat']) if (!shapes(k, l.body).includes(l[k])) out[k] = k === 'top' ? 'tunic' : k === 'bottom' ? 'pants' : 'none';
  return normLook(out);
}
/** One thing chosen. What does not go together makes room: a dress for trousers or a skirt, a thick jacket for dungarees. */
export function choose(l: Look, key: string, value: string): Look {
  const more: Partial<Look> = {}, gown = l.top === 'dress' || l.top === 'abaya';
  if ((key === 'bottom' || key === 'bc') && gown) more.top = l.top === 'dress' ? 'tee' : 'tunic';
  if (key === 'bottom' && value === 'dungarees' && !BIB.includes(more.top ?? l.top)) more.top = 'tunic';
  if (key === 'top' && l.bottom === 'dungarees' && !BIB.includes(value)) more.bottom = 'pants';
  return normLook({ ...l, ...more, [key]: value } as Look);
}
/** What fits under the bib of dungarees. */
const BIB = ['tee', 'tunic', 'stripes'];
export const wear = (l: Look, o: Outfit): Look => fits({ ...l, ...o.wear, ...(l.body === 'f' && l.hat === 'hijab' ? { hat: 'hijab' } : {}), ...(l.body === 'f' ? o.f : {}) } as Look);
export const wears = (l: Look, o: Outfit): boolean => { const w = wear(l, o); return Object.keys(LOOKS).every((k) => w[k] === l[k]); };

/** A lucky dip: everything new (or only the clothes), but no more than one thing on the head in most looks. */
export function surprise(l: Look, clothes = false, r: () => number = Math.random): Look {
  const one = <T>(list: T[]) => list[Math.min(list.length - 1, Math.floor(r() * list.length))], out: Record<string, string> = { ...l };
  for (const g of GROUPS) { if (clothes && (g.id === 'hair' || g.id === 'skin')) continue; if (g.shape) out[g.shape] = one(shapes(g.shape, l.body)); if (g.colour) out[g.colour] = one(COLOURS[g.colour]); }
  if (r() < 0.55) out.hat = 'none'; if (r() < 0.7) out.glasses = 'none';
  if (out.bottom === 'dungarees' && !BIB.includes(out.top)) out.bottom = 'pants';
  return fits(out as Look);
}
