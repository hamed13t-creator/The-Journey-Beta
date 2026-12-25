/** The notebook from the tower: a few lines from both grandparents for whoever has come up here. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';

export type Lines = [who: 'tamo' | 'mira', text: string][];
const LINES: Lines = [
  ['tamo', 'This book lives in the tower. If you are reading it, you have repaired my stairs. Good.'], ['mira', 'He means: thank you, dear. Whoever you are.'], ['tamo', 'Light on before it is dark. Every evening. Someone out there is always looking for it.'],
  ['mira', 'And on the last page is the map. We have tried everything that is on it. The island feeds everybody who learns to read it.'],
];
export function openBook(host: HTMLElement, m: Mentor, lines = LINES, name = 'The notebook from the tower', go = 'Take it with me ▸'): Promise<void> {
  return new Promise((done) => {
    const ps = lines.map(([who, t], i) => h(`p.${who}`, { style: { animationDelay: `${0.4 + i * 0.7}s` } }, t)); for (const p of ps) p.addEventListener('animationstart', () => p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    const all = lines.map(([, t]) => t).join(' '), page = h('div.letter', { role: 'dialog', 'aria-label': name }, h('div.letter-paper.two-hands', { onclick: () => page.classList.add('all') }, ...ps), h('div.letter-btns', h('button.mt-btn', { type: 'button', onclick: () => m.speak(all, lines[0][0]) }, '🔊 Read it to me'), h('button.mt-btn.go', { type: 'button', 'data-act': 'keep', onclick: () => { m.hush(); hear.paper(); page.remove(); done(); } }, go)));
    host.append(page); hear.paper(); m.speak(all, lines[0][0]);
  });
}
