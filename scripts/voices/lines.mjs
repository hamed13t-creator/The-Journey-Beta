// Every line of the script with the voice that says it (the hero twice): node scripts/voices/lines.mjs > lines.json
import { LETTER, RIDDLE, SCRIPT, keyOf } from '../../src/story/script.ts';

const lines = [...Object.values(SCRIPT).flat(), ...[...LETTER, ...RIDDLE].map((text) => ['mira', text])], out = new Map();
for (const [who, text] of lines) for (const voice of who === 'hero' ? ['girl', 'boy'] : [who]) out.set(keyOf(voice, text), { key: keyOf(voice, text), voice, text });
console.log(JSON.stringify([...out.values()], null, 1));
