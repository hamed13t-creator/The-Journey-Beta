/** A page in handwriting that appears line by line, read aloud on request: Grandma's letter, a riddle, a note. */
import { h } from '../game/dom';
import type { Mentor, Who } from '../island/mentor';
import { hear } from '../stage/sound';

/** The class of a line ('' = plain), and its words. */
export type Page = [cls: '' | 'hello' | 'ask' | 'bye' | 'names' | 'ps', text: string][];
export const LETTER: Page = [
  ['hello', 'My dear,'],
  ['', "if you are reading this, you climbed Adam's stairs and they held. Good."],
  ['', 'We could have told you everything at our kitchen table. You would have known it, and forgotten it by spring. What you find yourself stays yours.'],
  ['', 'When you were six, the island howled one whole night, and you two were so small. I had one little lamp. You know what it did.'],
  ['ask', 'Do it again, for the whole island this time. Then look under the star that never moves. Something of ours will answer you.'],
  ['names', 'Amira'],
];
export const RIDDLE: Page = [
  ['', 'I feed the fire and never burn.'], ['', 'The cold sleeps under me.'], ['', 'Three rings, three numbers, and all of them are yours:'],
  ['ask', 'how old you were on the night of the stars,'], ['ask', 'how many steps were missing in my tower,'], ['ask', 'how many of us smile in the kitchen picture.'],
];
export function openLetter(host: HTMLElement, m: Mentor, page: Page, who: Who | null, name = 'A letter'): Promise<void> {
  return new Promise((done) => {
    const all = page.map(([, t]) => t).join(' '), ps = page.map(([c, t], i) => h(`p.${c || 'l'}`, { style: { animationDelay: `${0.5 + i * 0.75}s` } }, t));
    for (const p of ps) p.addEventListener('animationstart', () => p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));      // on a small phone the paper follows the hand that writes
    const close = () => { m.hush(); hear.paper(); el.classList.add('off'); setTimeout(() => { el.remove(); done(); }, 420); };
    const el = h('div.letter', { role: 'dialog', 'aria-label': name }, h('div.letter-paper', { onclick: () => el.classList.add('all') }, ...ps),
      h('div.letter-btns', who && h('button.mt-btn', { type: 'button', onclick: () => m.speak(all, who) }, '🔊 Read it to me'), h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, 'Fold it and keep it ▸')));
    host.append(el); hear.paper(); if (who) m.speak(all, who);
  });
}
