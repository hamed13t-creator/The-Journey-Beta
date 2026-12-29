import { describe, expect, it } from 'vitest';
import { cleanTale, did, newTale, note } from '../src/story/tale';

describe('what happened on the way', () => {
  it('is kept, and a damaged save gives good values', () => {
    const t = { facts: ['cap' as const] }; expect(cleanTale(JSON.parse(JSON.stringify(t)))).toEqual(t);
    for (const bad of [null, 7, [], { facts: 'x' }, { facts: ['nope'] }]) expect(cleanTale(bad)).toEqual(newTale());
    expect(cleanTale({ pack: ['rope'], boat: 'leak', facts: ['fig', 'tested'] }), 'a save of the older game').toEqual({ facts: ['fig'] });
  });
  it('writes down a thing once', () => { const a = note(newTale(), 'fig'); expect(did(a, 'fig')).toBe(true); expect(note(a, 'fig').facts).toEqual(['fig']); });
});
