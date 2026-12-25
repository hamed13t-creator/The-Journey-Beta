/** The notebook from the tower: a few lines from both grandparents for whoever has come up here. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';

const LINES: [string, string][] = [
  ['tamo', 'This book lives in the tower. If you are reading it, you have repaired my stairs. Good.'], ['mira', 'He means: thank you, dear. Whoever you are.'], ['tamo', 'Light on before it is dark. Every evening. Someone out there is always looking for it.'],
  ['mira', 'And on the last page is the map. We have tried everything that is on it. The island feeds everybody who learns to read it.'],
];
export function openBook(host: HTMLElement, m: Mentor): Promise<void> {
  return new Promise((done) => {
    const ps = LINES.map(([who, t], i) => h(`p.${who}`, { style: { animationDelay: `${0.4 + i * 0.7}s` } }, t)); for (const p of ps) p.addEventListener('animationstart', () => p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    const all = LINES.map(([, t]) => t).join(' '), page = h('div.letter', { role: 'dialog', 'aria-label': 'The notebook from the tower' }, h('div.letter-paper.two-hands', { onclick: () => page.classList.add('all') }, ...ps), h('div.letter-btns', h('button.mt-btn', { type: 'button', onclick: () => m.speak(all, 'mira') }, '🔊 Read it to me'), h('button.mt-btn.go', { type: 'button', 'data-act': 'keep', onclick: () => { m.hush(); hear.paper(); page.remove(); done(); } }, 'Take it with me ▸')));
    host.append(page); hear.paper(); m.speak(all, 'mira');
  });
}
