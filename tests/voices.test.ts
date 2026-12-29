// @ts-expect-error the game has no types for Node; only this test reads files
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LETTER, RIDDLE, SCRIPT, keyOf, type Line } from '../src/story/script';

const lines: Line[] = [...Object.values(SCRIPT).flat(), ...[...LETTER, ...RIDDLE].map((t): Line => ['mira', t])];
describe('what is said aloud', () => {
  it('has one recording for every line of the script, the hero twice, and none that nobody says', () => {
    const need = new Set(lines.flatMap(([who, text]) => (who === 'hero' ? ['girl', 'boy'] : [who]).map((v) => `${keyOf(v, text)}.mp3`)));
    expect((readdirSync('public/voices') as string[]).sort(), 'run scripts/voices/lines.mjs and record.py').toEqual([...need].sort());
  });
  it('has no name in it that only the player knows, and no picture', () => { for (const [, text] of lines) expect(text).not.toMatch(/[{}$<>]|\p{Extended_Pictographic}/u); });
  it('gives different people and different words a file of their own', () => { expect(keyOf('girl', 'It holds.')).not.toBe(keyOf('boy', 'It holds.')); expect(keyOf('girl', 'It holds?')).not.toBe(keyOf('girl', 'It holds.')); });
});
