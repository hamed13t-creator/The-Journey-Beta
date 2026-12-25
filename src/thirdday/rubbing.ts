/** A sheet of paper over old boards, and a pencil laid flat: what the eye cannot see any more comes out under the hand. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { hear } from '../stage/sound';
import { drawSign } from '../stage/sign';

/** The paper as small squares: which of them the pencil has been over. Pure. */
export class Sheet {
  private done: Uint8Array; private count = 0; constructor(readonly n = 14) { this.done = new Uint8Array(n * n); }
  /** The hand goes over (x, y), 0..1, with a pencil as wide as `r`. */
  rub(x: number, y: number, r: number) { const n = this.n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!this.done[j * n + i] && Math.hypot((i + 0.5) / n - x, (j + 0.5) / n - y) < r) { this.done[j * n + i] = 1; this.count++; } }
  /** How much of the paper is covered (0..1). */
  get part() { return this.count / (this.n * this.n); }
}
/** So much of the paper is enough to see it all. */
export const ENOUGH = 0.72;
const SIZE = 640, WIDTH = 0.085;

function canvas(draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement { const c = h('canvas') as HTMLCanvasElement; c.width = c.height = SIZE; draw(c.getContext('2d')!); return c; }
const noise = (g: CanvasRenderingContext2D, n: number, f: () => string, w: number, l: number) => { for (let i = 0; i < n; i++) { g.fillStyle = f(); g.fillRect(Math.random() * SIZE, Math.random() * SIZE, l * (0.3 + Math.random()), w * (0.4 + Math.random())); } };
/** The coal that comes off on the paper: grain of wood, and the carved lines stay white. */
const coal = () => canvas((g) => {
  g.fillStyle = '#4d4a4c'; g.fillRect(0, 0, SIZE, SIZE); noise(g, 1500, () => (Math.random() < 0.55 ? '#2f2d31aa' : '#8a858088'), 3, 150); for (const y of [0.17, 0.5, 0.83]) { g.fillStyle = '#d9cfb8'; g.fillRect(0, y * SIZE + Math.random() * 5, SIZE, 5); }
  drawSign(g, SIZE / 2, SIZE / 2, SIZE * 0.4, '#f3ead6'); g.globalCompositeOperation = 'destination-out'; noise(g, 5200, () => `rgba(0,0,0,${0.25 + Math.random() * 0.5})`, 2.4, 5);
});
/** The door under the house, as the hero remembers it. */
const door = () => canvas((g) => {
  g.fillStyle = '#eee3cc'; g.fillRect(0, 0, SIZE, SIZE); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#2b2523'; g.fillStyle = '#a98a68'; g.lineWidth = 9; g.beginPath(); g.roundRect(112, 26, 416, 640, [120, 120, 0, 0]); g.fill(); g.save(); g.clip(); g.fillStyle = '#00000018'; g.fillRect(112, 26, 90, 640); g.lineWidth = 5; for (const x of [216, 320, 424]) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, SIZE); g.stroke(); } g.fillStyle = '#4a4542'; for (const y of [120, 520]) { g.fillRect(112, y, 416, 34); g.strokeRect(112, y, 416, 34); } g.restore(); g.lineWidth = 9; g.beginPath(); g.roundRect(112, 26, 416, 640, [120, 120, 0, 0]); g.stroke();
  drawSign(g, 320, 326, 128, '#241c17'); g.fillStyle = '#4a4542'; g.beginPath(); g.roundRect(452, 352, 56, 78, 10); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = '#15110f'; g.beginPath(); g.arc(480, 382, 9, 0, 7); g.rect(476, 384, 8, 26); g.fill();
});
export interface Words { ask: string; more: string; what: string; same: string; go: string }
/** The player rubs until the sign is there; then the memory of the same sign lies beside it. */
export function rub(host: HTMLElement, m: Mentor, w: Words, onPart: (k: number) => void): Promise<void> {
  return new Promise((done) => {
    const sheet = new Sheet(), full = coal(), paper = canvas((g) => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, SIZE, SIZE); }), g = paper.getContext('2d')!, brush = canvas((q) => { const r = q.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2); r.addColorStop(0, '#000'); r.addColorStop(0.6, '#000c'); r.addColorStop(1, '#0000'); q.fillStyle = r; q.fillRect(0, 0, SIZE, SIZE); }), dab = h('canvas') as HTMLCanvasElement, D = Math.round(WIDTH * 2.5 * SIZE), dg = (dab.width = dab.height = D, dab.getContext('2d')!);
    const words = h('p.rb-words', { role: 'status' }, w.ask), by = h('button.mt-btn.go', { type: 'button', 'data-act': 'rub' }, '✏️ Rub'), view = h('div.rb-sheet', paper), row = h('div.rb-row', view), page = h('div.rb', { role: 'dialog', 'aria-label': 'Paper over the old boards' }, row, words, by); let down = false, last: [number, number] | null = null, over = false, sound = 0, line = 0, half = false;
    const spot = (x: number, y: number) => { sheet.rub(x, y, WIDTH); const px = x * SIZE - D / 2, py = y * SIZE - D / 2; dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, D, D); dg.drawImage(brush, 0, 0, D, D); dg.globalCompositeOperation = 'source-in'; dg.drawImage(full, px, py, D, D, 0, 0, D, D); g.globalAlpha = 0.55; g.drawImage(dab, px, py); g.globalAlpha = 1; };
    const stroke = (x: number, y: number) => { const [a, b] = last ?? [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 0.025)); for (let i = 1; i <= n; i++) spot(a + ((x - a) * i) / n, b + ((y - b) * i) / n); last = [x, y]; const t = performance.now(); if (t - sound > 170) { sound = t; hear.saw(sound % 2 < 1); } onPart(Math.min(1, sheet.part / ENOUGH)); if (!half && sheet.part > ENOUGH / 2) { half = true; words.textContent = w.more; m.speak(w.more, 'hero'); } if (sheet.part >= ENOUGH) finish(); };
    const at = (e: PointerEvent): [number, number] => { const r = paper.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    view.addEventListener('pointerdown', (e) => { if (over) return; down = true; last = null; view.setPointerCapture?.(e.pointerId); stroke(...at(e)); }); view.addEventListener('pointermove', (e) => { if (down && !over) for (const q of e.getCoalescedEvents?.() ?? [e]) if (!over) stroke(...at(q)); }); for (const k of ['pointerup', 'pointercancel']) view.addEventListener(k, () => { down = false; last = null; });
    /** Without a finger or a mouse: every push draws one broad line. */
    by.onclick = () => { if (over) return; const y = 0.08 + ((line++ * 0.14) % 0.98); last = null; stroke(0.02, y); if (!over) stroke(0.98, y); };
    const finish = () => {
      if (over) return; over = true; down = false; onPart(1); g.save(); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#f3ead6'; g.fillRect(0, 0, SIZE, SIZE); g.drawImage(full, 0, 0); g.restore(); hear.star(5); words.textContent = w.what; m.speak(w.what, 'hero'); by.textContent = '▸'; by.dataset.act = 'see';
      by.onclick = () => { row.append(h('div.rb-sheet.rb-door', door())); page.classList.add('two'); hear.star(7); hear.star(4, 0.6); words.textContent = w.same; m.speak(w.same, 'hero'); by.textContent = w.go; by.dataset.act = 'fold'; by.onclick = () => { m.hush(); hear.paper(); page.classList.remove('on'); setTimeout(() => { page.remove(); done(); }, 420); }; };
    };
    host.append(page); void page.offsetWidth; page.classList.add('on'); hear.paper(); m.speak(w.ask, 'hero');
  });
}
