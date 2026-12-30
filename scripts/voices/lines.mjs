// Every line of the script with the voice that says it (the hero twice) and how it is spoken: node scripts/voices/lines.mjs > lines.json
import { LETTER, RIDDLE, SCRIPT, keyOf, voicesOf } from '../../src/story/script.ts';

const lines = [...Object.values(SCRIPT).flat(), ...[...LETTER, ...RIDDLE].map((text) => ['mira', text])], out = new Map();
for (const [who, text, mood] of lines) for (const voice of voicesOf(who)) out.set(keyOf(voice, text), { key: keyOf(voice, text), voice, text, mood });
console.log(JSON.stringify([...out.values()], null, 1));
