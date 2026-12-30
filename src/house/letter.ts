/** A page in handwriting that appears line by line, read aloud on request: Grandma's letter, a riddle, a note. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';

/** Everything in handwriting is by Amira, and she reads it aloud (story/script.ts). */
export function openLetter(host: HTMLElement, m: Mentor, page: string[], name = 'A letter'): Promise<void> {
  return new Promise((done) => {
    let turn = 0; const read = async () => { const mine = ++turn; for (const t of page) if (mine === turn) await m.speak('mira', t); }, ps = page.map((t, i) => h(`p.l${i ? '' : '.hello'}`, { style: { animationDelay: `${0.5 + i * 0.75}s` } }, t));
    for (const p of ps) p.addEventListener('animationstart', () => p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));      // on a small phone the paper follows the hand that writes
    const close = () => { turn++; m.hush(); hear.paper(); el.classList.add('off'); setTimeout(() => { el.remove(); done(); }, 420); };
    const el = h('div.letter', { role: 'dialog', 'aria-label': name }, h('div.letter-paper', { onclick: () => el.classList.add('all') }, ...ps),
      h('div.letter-btns', h('button.mt-btn', { type: 'button', onclick: () => void read() }, '🔊 Read it to me'), h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, 'Fold it and keep it ▸')));
    host.append(el); hear.paper(); void read();
  });
}
