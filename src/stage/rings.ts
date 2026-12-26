/** Three rings with numbers on a lock: turn them, and pull. */
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import type { Hud } from './hud';
import { hear } from './sound';

/** Resolves with true when it opens, and with false when the player leaves it for now (or calls somebody). */
export function rings(hud: Hud, words: string, answer: readonly number[], other: string, start: number[] = [0, 0, 0]): Promise<boolean> {
  return new Promise((done) => {
    const at = start, faces = at.map((n) => h('b', { 'aria-live': 'polite' }, String(n))), turn = (i: number, by: number) => { at[i] = (at[i] + by + 10) % 10; faces[i].textContent = String(at[i]); hear.click(); };
    const row = h('div.sc-rings', ...faces.map((f, i) => h('div', h('button.mt-btn', { type: 'button', 'data-ring': `${i}+`, 'aria-label': `Ring ${i + 1}, one up`, onclick: () => turn(i, 1) }, '▲'), f, h('button.mt-btn', { type: 'button', 'data-ring': `${i}-`, 'aria-label': `Ring ${i + 1}, one down`, onclick: () => turn(i, -1) }, '▼'))));
    const end = (ok: boolean) => { hud.mentor.hide(); done(ok); };
    const pull = h('button.mt-btn.go', { type: 'button', 'data-act': 'pull', onclick: () => { if (answer.every((n, i) => n === at[i])) { hear.lock(); sfx.right(); end(true); } else { hear.lock(); row.classList.remove('no'); void row.offsetWidth; row.classList.add('no'); } } }, 'Pull ▸');
    void hud.mentor.say('hero', words, [], h('div.mt-extra.col', row, h('div.mt-btns', h('button.mt-btn', { type: 'button', 'data-act': 'other', onclick: () => { sfx.tap(); end(false); } }, other), pull)));
  });
}
