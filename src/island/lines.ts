/** What is said aloud of a written line, sentence by sentence. The recordings (scripts/voices) and the game use the same rules, so that they find each other. Pure. */

/** Stand for the names that the player has chosen: no recording can know them. */
export const DOG = '\u0001', HERO = '\u0002';
/** The sentences of a line, without pictures, stage directions and the noise of the radio, and with the names taken out. `who` says it. */
export function sentences(who: string, text: string, dog = '', hero = ''): string[] {
  let t = text; for (const [name, sign] of [[dog, DOG], [hero, HERO]]) if (name) t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu'), sign);
  t = t.replace(/\((?:very )?\p{L}+ly\b[^)]*\)/gu, ' ').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}▸◂]/gu, ' ').replace(/×/g, ' times ').replace(/\bkrr+\b[.,!]*/giu, ' ')
    .replace(new RegExp(`, ${DOG}(?=[.,:!?])|${DOG}, |(?<=^|[.!?] )${DOG}!`, 'g'), '').replaceAll(`${DOG}'s own`, 'its own').replaceAll(DOG, /^(hero|boy|girl)$/.test(who) ? 'my dog' : 'the dog').replaceAll(HERO, 'Captain').replace(/\s+/g, ' ').trim();
  return (t.match(/.+?(?:[.!?]+["'”)]*(?=\s|$)|$)/g) ?? []).map((s) => s.trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase())).filter((s) => /[\p{L}\p{N}]/u.test(s));
}
/** The name of a recording: who, and a short number made from the words. */
export function keyOf(who: string, sentence: string): string { let a = 0x811c9dc5, b = 0x1000193; for (const c of sentence.toLowerCase().replace(/[^\p{L}\p{N}?!]+/gu, ' ').trim()) { const n = c.codePointAt(0)!; a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x5bd1e995) ^ (b >>> 13); } return `${who}:${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; }
