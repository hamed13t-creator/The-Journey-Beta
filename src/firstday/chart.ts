/** The map in the hands of the hero: turn it until paper and island look the same way, then touch what is drawn on it. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { IslandData } from '../terrain/load';
import { ENOUGH, NORTH, PLACES, SHEET, centred, fits, off, onSheet, type Place } from './chartrules';
import { drawSheet } from './sheet';

export interface ChartOpts { easy: boolean; /** Where the hero looks (degrees from north). */ way: number; mentor: Mentor }
const START = 158, STEP = 15;
export class Chart {
  readonly el: HTMLElement; private sheet: HTMLElement; private words = h('p.ch-words', { role: 'status' }); private row = h('div.ch-row'); private turn = START; private offs: (() => void)[] = []; private pins: HTMLElement[] = [];
  constructor(host: HTMLElement, data: IslandData, private o: ChartOpts) {
    const pic = drawSheet(data); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'An old map of the island'); this.sheet = h('div.ch-sheet', { style: `aspect-ratio: ${SHEET.w} / ${SHEET.d}` }, pic); this.el = h('div.chart', { role: 'group', 'aria-label': 'The map' }, h('div.ch-view', this.sheet), this.words, this.row); host.append(this.el); hear.paper(); this.show(); void this.el.offsetWidth; this.el.classList.add('on');
  }
  private say(text: string) { this.words.textContent = text; this.o.mentor.speak(text, 'hero'); }
  private show() { this.sheet.style.setProperty('--turn', `${this.turn}deg`); }
  private on<K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void) { window.addEventListener(k, f); this.offs.push(() => window.removeEventListener(k, f)); }
  private free() { for (const f of this.offs) f(); this.offs = []; }

  /** Resolves when the map is held the right way round. `right` = at the first try. */
  hold(): Promise<boolean> {
    const { easy, way } = this.o; let tries = 0; this.say(easy ? 'The house is in front of me. Turn the map like that!' : 'I look at our house. Now I turn the map until it looks the same way as I do.');
    const by = (d: number) => { this.turn = off(this.turn, d); this.show(); hear.scratch(); };
    // a finger on the paper turns it around its middle
    const view = this.sheet.parentElement!; let last: number | null = null, id = -1; const angle = (e: PointerEvent) => { const r = view.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
    const down = (e: PointerEvent) => { last = angle(e); id = e.pointerId; }; view.addEventListener('pointerdown', down); this.offs.push(() => view.removeEventListener('pointerdown', down));
    this.on('pointermove', (e) => { if (last === null || e.pointerId !== id) return; const a = angle(e); this.turn = off(this.turn, off(a, -last)); last = a; this.show(); }); for (const k of ['pointerup', 'pointercancel'] as const) this.on(k, () => { last = null; });
    this.on('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); by(e.key === 'ArrowLeft' ? -5 : 5); } });
    return new Promise((done) => {
      const go = h('button.mt-btn.go', { type: 'button', 'data-act': 'fits', onclick: () => {
        tries++; const e = off(this.turn, way); if (fits(this.turn, way, easy)) { this.free(); this.turn = -way; this.show(); this.sheet.classList.add('fits'); sfx.right(); this.row.replaceChildren(); done(tries === 1); return; } sfx.tap();
        const side = Math.abs(e) > 125 ? 'behind me' : e > 0 ? 'on my right' : 'on my left'; this.say(easy ? `On the paper the house is ${side}. But I see it in front of me!` : `If I trust this paper, our house lies ${side}. But there it stands, right in front of me. ${Math.abs(e) > 125 ? 'I hold it upside down!' : 'A little further.'}`);
      } }, 'Now it fits ▸'), spin = (d: number, t: string, n: string) => h('button.ch-turn', { type: 'button', 'data-act': n, 'aria-label': `Turn the map to the ${n}`, onclick: () => by(d) }, t);
      this.row.replaceChildren(spin(-STEP, '↺', 'left'), go, spin(STEP, '↻', 'right'));
    });
  }
  private slide([x, y]: [number, number]) { this.sheet.style.setProperty('--mx', `${x * 100}%`); this.sheet.style.setProperty('--my', `${y * 100}%`); }
  /** The places on the map can be touched; `seen` looks over there, and at last `north` looks where nothing is drawn. Resolves when the map is folded. */
  read(seen: (p: Place) => void, north: () => void): Promise<void> {
    const known = new Set<string>(), on = h('button.mt-btn.go', { type: 'button', 'data-act': 'north', hidden: true }, 'And in the north? ▸'); this.row.replaceChildren(on); this.slide(centred(this.turn)); this.sheet.classList.add('near'); this.say(this.o.easy ? 'It fits! Little signs. What is there?' : 'It fits. What lies ahead on the paper lies ahead of me. And look, all these signs in two handwritings.');
    this.pins = PLACES.map((p) => { const [a, b] = onSheet(p), pin = h('button.ch-pin', { type: 'button', 'data-place': p.id, 'aria-label': p.name, style: `left: ${(a * 100).toFixed(2)}%; top: ${(b * 100).toFixed(2)}%`, onclick: () => {
      sfx.tap(); known.add(p.id); for (const q of this.pins) q.classList.toggle('on', q === pin); pin.classList.add('seen'); this.words.replaceChildren(h('b', `${p.icon} ${p.name}`), h(`em.${p.by}`, `“${p.note}”`), h('span', p.says[this.o.easy ? 0 : 1])); this.o.mentor.speak(`${p.note} ${p.says[this.o.easy ? 0 : 1]}`, 'hero'); seen(p); if (known.size >= ENOUGH) on.hidden = false;
    } }, p.icon); return pin; }); this.sheet.append(...this.pins);
    return new Promise((done) => { on.onclick = () => {
      sfx.tap(); hear.paper(); for (const q of this.pins) q.classList.remove('on'); this.slide(centred(this.turn, NORTH)); north(); this.say(this.o.easy ? 'Here in the north there is nothing!' : 'Everything has a sign. Only behind the mountain the paper is empty. Not one line, not one word.');
      this.row.replaceChildren(h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: () => { sfx.tap(); done(); } }, 'Fold the map ▸'));
    }; });
  }
  end() { this.free(); hear.paper(); this.el.classList.remove('on'); setTimeout(() => this.el.remove(), 450); }
}
