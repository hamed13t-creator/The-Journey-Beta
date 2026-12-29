import { describe, expect, it } from 'vitest';
import { keyOf, sentences } from '../src/island/lines';

describe('what is said aloud', () => {
  it('goes sentence by sentence, and leaves the names and the pictures out', () => {
    expect(sentences('hero', 'Run, Pip! I can smell the rain already. 🌧️', 'Pip', 'Zed')).toEqual(['Run!', 'I can smell the rain already.']);
    expect(sentences('hero', '(quietly, to Pip) Pip has a way of Pip\'s own.', 'Pip', 'Zed')).toEqual(['My dog has a way of its own.']);
    expect(sentences('tamo', 'Krrr... Let Pip run, Zed. It is 6.1 metres. Krrr...', 'Pip', 'Zed')).toEqual(['Let the dog run, Captain.', 'It is 6.1 metres.']);
  });
  it('takes a name only where it stands alone, whatever signs are in it', () => {
    expect(sentences('hero', 'The pipe and Pi.p', 'Pi.p', '')).toEqual(['The pipe and my dog']); expect(sentences('hero', 'A pip.', 'Pip', '')).toEqual(['A pip.']); expect(sentences('hero', '...!', 'Pip', '')).toEqual([]);
  });
  it('finds a recording again, however the words are written, but not that of somebody else', () => {
    expect(keyOf('girl', 'It holds. I hold.')).toBe(keyOf('girl', 'It holds, I hold.')); expect(keyOf('girl', 'It holds.')).not.toBe(keyOf('boy', 'It holds.')); expect(keyOf('girl', 'It holds?')).not.toBe(keyOf('girl', 'It holds.'));
  });
});
