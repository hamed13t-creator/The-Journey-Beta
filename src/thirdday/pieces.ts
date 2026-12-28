/** One half of some old boards, and three pieces that were found on the beach: turned the right way, every one fits in one place only. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';
import { drawSign } from '../stage/sign';
import { chance } from '../stage/outdoors';
import { LOW, PIECES, ROW, SIGN, STANDS, type PieceId, type Strip } from '../terrain/wreck';

export const IDS = Object.keys(PIECES) as PieceId[];
/** Does this piece, after so many quarter turns, go into that gap? Pure. */
export const fits = (id: PieceId, turns: number, gap: PieceId): boolean => id === gap && turns % 4 === 0;
/** How often each piece was turned when the sea brought it. */
export const TURNED: Record<PieceId, number> = { low: 1, middle: 2, high: 3 };
const PX = 190, TALL = 8, WIDE = 3.5;
/** The boards as somebody sees them who stands in front of them; `v` = to the right, `y` = up (metres). */
function paint(l: Strip[], x0: number, y0: number, w: number, d: number): HTMLCanvasElement {
  const c = h('canvas') as HTMLCanvasElement, g = c.getContext('2d')!, X = (v: number) => (v - x0) * PX, Y = (y: number) => (y0 + d - y) * PX; c.width = w * PX; c.height = d * PX; g.lineJoin = 'round';
  for (const [r, a, b] of l) { const y = LOW + r * ROW, inner = Math.abs(a) < Math.abs(b), P: [number, number][] = inner ? [[b, y], [b, y + ROW], [a, y + ROW], [a - 0.07, y + ROW * 0.7], [a + 0.05, y + ROW * 0.35], [a, y]] : [[a, y], [a, y + ROW], [b, y + ROW], [b - 0.07, y + ROW * 0.7], [b + 0.05, y + ROW * 0.35], [b, y]]; g.beginPath(); P.forEach(([v, q], i) => g[i ? 'lineTo' : 'moveTo'](X(v), Y(q))); g.closePath(); g.fillStyle = ['#A08B74', '#8F7C68', '#AA967F', '#98846E'][r % 4]; g.fill(); g.save(); g.clip(); g.fillStyle = '#5e4f4130'; for (let i = 0; i < 26; i++) g.fillRect(X(a) + chance(i + r * 40) * (b - a) * PX - 40, Y(y + ROW * chance(i * 3 + r)), 60 + chance(i * 7) * 120, 2); drawSign(g, X(0), Y(SIGN.y), SIGN.r * PX * 0.97, '#4b3a2e70'); g.restore(); g.strokeStyle = '#2b2523'; g.lineWidth = 5; g.stroke(); }
  return c;
}
export interface Say { ask: string; no: string; done: string; go: string; /** Names of the pieces and of the gaps, for whoever hears the page. */ piece: string; gap: string }
export function putTogether(host: HTMLElement, m: Mentor, w: Say, easy: boolean): Promise<void> {
  return new Promise((done) => {
    const at = { x: -WIDE / 2, y: LOW + ROW * 0.6, w: WIDE, d: TALL * ROW - ROW * 0.6 }, size = (l: Strip[]) => { const v0 = Math.min(...l.map((q) => q[1])) - 0.06, v1 = Math.max(...l.map((q) => q[2])) + 0.06, y0 = LOW + l[0][0] * ROW - 0.02; return { v0, y0, w: v1 - v0, d: l.length * ROW + 0.04 }; }, pc = (k: number) => `${(k * 100).toFixed(2)}%`;
    const words = h('p.rb-words', { role: 'status' }, w.ask), view = h('div.pz-boards', paint(STANDS, at.x, at.y, at.w, at.d)), row = h('div.pz-row'), page = h('div.rb.pz', { role: 'dialog', 'aria-label': w.gap }, view, row, words), turns = { ...TURNED }, left = new Set<PieceId>(IDS), el = {} as Record<PieceId, HTMLElement>; let held: PieceId | null = null; const tell = (t: string) => { if (words.textContent === t) return; words.textContent = t; m.speak(t, 'hero'); };
    const place = (id: PieceId, gap: PieceId) => {
      if (!fits(id, turns[id], gap)) { hear.thud(); view.classList.remove('no'); void view.offsetWidth; view.classList.add('no'); tell(w.no); return; }
      left.delete(id); held = null; el[id].remove(); const g = view.querySelector<HTMLElement>(`[data-gap=${id}]`)!; g.replaceWith(h('div.pz-in', { style: g.getAttribute('style')! }, paint(PIECES[id], size(PIECES[id]).v0, size(PIECES[id]).y0, size(PIECES[id]).w, size(PIECES[id]).d))); hear.thud(); hear.star(7 - left.size * 2);
      if (!left.size) { tell(w.done); row.replaceChildren(h('button.mt-btn.go', { type: 'button', 'data-act': 'keep', onclick: () => { row.replaceChildren(); m.hush(); page.classList.remove('on'); setTimeout(() => { page.remove(); done(); }, 420); } }, w.go)); hear.star(9, 0.5); }
    };
    const turn = (id: PieceId) => { if (held === id || easy) { turns[id] = (turns[id] + 1) % 4; el[id].style.setProperty('--turn', `${(+(el[id].dataset.n ?? turns[id] - 1) + 1) * 90}deg`); el[id].dataset.n = String(+(el[id].dataset.n ?? turns[id] - 1) + 1); hear.click(); } held = id; for (const q of left) el[q].classList.toggle('held', q === id); el[id].setAttribute('aria-label', `${w.piece} ${IDS.indexOf(id) + 1}, ${turns[id] * 90}°`); if (easy && !turns[id]) place(id, id); };
    for (const id of IDS) {
      const q = size(PIECES[id]); view.append(h('button.pz-gap', { type: 'button', 'data-gap': id, 'aria-label': `${w.gap} ${IDS.indexOf(id) + 1}`, style: `left:${pc((q.v0 - at.x) / at.w)};bottom:${pc((q.y0 - at.y) / at.d)};width:${pc(q.w / at.w)};height:${pc(q.d / at.d)}`, onclick: () => { if (held) place(held, id); } }));
      el[id] = h('button.pz-piece', { type: 'button', 'data-piece': id, 'aria-label': `${w.piece} ${IDS.indexOf(id) + 1}, ${turns[id] * 90}°`, style: `--turn:${turns[id] * 90}deg`, onclick: () => turn(id) }, paint(PIECES[id], q.v0, q.y0, q.w, q.d)); el[id].dataset.n = String(turns[id]);
    }
    row.append(...(['middle', 'high', 'low'] as const).map((id) => el[id])); host.append(page); void page.offsetWidth; page.classList.add('on'); hear.drag(); m.speak(w.ask, 'hero');
  });
}
