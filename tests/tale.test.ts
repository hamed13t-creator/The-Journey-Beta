import { describe, expect, it } from 'vitest';
import { FITS, THINGS, carries, cleanTale, did, newTale, note } from '../src/story/tale';
import { NEEDS, leaksAtSea } from '../src/thirdday/mending';

describe('what the player decided', () => {
  it('is kept, and a damaged save gives good values', () => {
    const t = { ...newTale(), boat: 'leak' as const, camp: 'thanks' as const, facts: ['cap' as const] }; expect(cleanTale(JSON.parse(JSON.stringify(t)))).toEqual(t);
    for (const bad of [null, 7, [], { pack: 3, boat: 'ufo', first: '', camp: 1, facts: 'x' }]) expect(cleanTale(bad)).toEqual(newTale());
    expect(cleanTale({ pack: THINGS.map((x) => x.id) }).pack.length).toBe(FITS); expect(cleanTale({ pack: [] }).pack).toEqual([]);
  });
  it('writes down a thing once', () => { const t = newTale(), a = { ...t, ...note(t, 'fig') }; expect(did(a, 'fig')).toBe(true); expect(note(a, 'fig').facts).toEqual(['fig']); });
  it('has the bag at hand only when it stayed dry or was found on the beach', () => { const t = newTale(); expect(carries(t, 'rope')).toBe(false); expect(carries({ ...t, boat: 'safe' }, 'rope')).toBe(true); expect(carries({ ...t, facts: ['finds'] }, 'rope')).toBe(true); expect(carries({ ...t, facts: ['finds'] }, 'ball')).toBe(false); });
});
describe('the boat', () => {
  it('needs less work the better she was landed', () => { const n = (b: keyof typeof NEEDS) => Object.keys(NEEDS[b]).length; expect(n('safe')).toBe(0); expect(n('turned')).toBeLessThan(n('leak')); expect(n('leak')).toBeLessThan(n('pier')); });
  it('lets the sea in when nobody looked for leaks', () => { const t = newTale(); expect(leaksAtSea(t)).toBe(true); expect(leaksAtSea({ ...t, boat: 'safe' })).toBe(false); expect(leaksAtSea({ ...t, facts: ['tested'] })).toBe(false); });
});
