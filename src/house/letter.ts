/** The letter page: old paper, handwriting that appears line by line, read aloud by Mira. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';
import { LETTER } from './morning';

export function openLetter(host: HTMLElement, m: Mentor): Promise<void> {
  return new Promise((done) => {
    const lines: [string, string][] = [['hello', LETTER.hello], ...LETTER.body.map((t): [string, string] => ['', t]), ['ask', LETTER.ask], ['', LETTER.after], ['bye', LETTER.bye], ['names', LETTER.names], ['ps', LETTER.ps]];
    const all = lines.map(([, t]) => t).join(' '), ps = lines.map(([c, t], i) => h(`p.${c || 'l'}`, { style: { animationDelay: `${0.5 + i * 0.75}s` } }, t));
    for (const p of ps) p.addEventListener('animationstart', () => p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));      // on a small phone the paper follows the hand that writes
    const close = () => { m.hush(); hear.paper(); page.classList.add('off'); setTimeout(() => { page.remove(); done(); }, 420); };
    const page = h('div.letter', { role: 'dialog', 'aria-label': 'A letter' }, h('div.letter-paper', { onclick: () => page.classList.add('all') }, ...ps),
      h('div.letter-btns', h('button.mt-btn', { type: 'button', onclick: () => m.speak(all, 'mira') }, '🔊 Read it to me'), h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, 'Fold it and keep it ▸')));
    host.append(page); hear.paper(); m.speak(all, 'mira');
  });
}
