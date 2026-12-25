/** The map in the hands of the hero: turn it until paper and island look the same way, then touch what is drawn on it. */
import { h } from '../game/dom';
import type { Mentor } from '../island/mentor';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { IslandData } from '../terrain/load';
import type { Spot2 } from '../terrain/places';
import { ENOUGH, NORTH, PLACES, SHEET, centred, fits, off, onSheet, type Place } from './chartrules';
import { drawSheet } from './sheet';

export interface ChartOpts { easy: boolean; /** Where the hero looks (degrees from north). */ way: number; mentor: Mentor; /** It is unfolded the right way round (nobody has to turn it any more). */ ready?: boolean }
/** Something on the map that can be touched. */
export type Sign = Omit<Place, 'id' | 'note' | 'by'> & { id: string; note?: string; by?: Place['by'] };
const START = 158, STEP = 15;
export class Chart {
  readonly el: HTMLElement; private sheet: HTMLElement; private words = h('p.ch-words', { role: 'status' }); private row = h('div.ch-row'); private turn = START; private offs: (() => void)[] = []; private pins: HTMLElement[] = [];
  constructor(host: HTMLElement, data: IslandData, private o: ChartOpts) {
    const pic = drawSheet(data); pic.setAttribute('role', 'img'); pic.setAttribute('aria-label', 'An old map of the island'); this.sheet = h('div.ch-sheet', { style: `aspect-ratio: ${SHEET.w} / ${SHEET.d}` }, pic); this.el = h('div.chart', { role: 'group', 'aria-label': 'The map' }, h('div.ch-view', this.sheet), this.words, this.row); host.append(this.el); hear.paper(); if (o.ready) this.turn = -o.way; this.show(); void this.el.offsetWidth; this.el.classList.add('on');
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
  /** Signs that can be touched; what somebody wrote beside them, and what the hero says, stands under the map. */
  private sign<T extends Sign>(list: T[], touched: (p: T) => void) {
    for (const q of this.pins) q.remove();
    this.pins = list.map((p) => { const [a, b] = onSheet(p), pin = h('button.ch-pin', { type: 'button', 'data-place': p.id, 'aria-label': p.name, style: `left: ${(a * 100).toFixed(2)}%; top: ${(b * 100).toFixed(2)}%`, onclick: () => {
      const says = p.says[this.o.easy ? 0 : 1]; sfx.tap(); for (const q of this.pins) q.classList.toggle('on', q === pin); pin.classList.add('seen'); this.words.replaceChildren(h('b', `${p.icon} ${p.name}`), p.note ? h(`em.${p.by}`, `“${p.note}”`) : '', h('span', says)); this.o.mentor.speak(p.note ? `${p.note} ${says}` : says, 'hero'); touched(p);
    } }, p.icon); return pin; }); this.sheet.append(...this.pins);
  }
  /** Where to go? One of these signs, and then the button. Can be asked again. */
  ask<T extends Sign>(list: T[], short: string, full: string, go: string): Promise<T> {
    let at: T | null = null; const x = (Math.min(...list.map((p) => p.x)) + Math.max(...list.map((p) => p.x))) / 2, z = (Math.min(...list.map((p) => p.z)) + Math.max(...list.map((p) => p.z))) / 2, b = h('button.mt-btn.go', { type: 'button', 'data-act': 'there', hidden: true }, go);
    this.row.replaceChildren(b); this.slide(centred(this.turn, { x, z })); this.sheet.classList.add('near'); this.say(this.o.easy ? short : full); this.sign(list, (p) => { at = p; b.hidden = false; }); return new Promise((done) => { b.onclick = () => { sfx.tap(); done(at!); }; });
  }
  /** A pencil line from `from` that the player turns until it points to where something was seen. `ok` answers every try: null = that is it. */
  line(from: Spot2, start: number, step: number, short: string, full: string, ok: (deg: number) => string | null): Promise<void> {
    let deg = start; const [a, b] = onSheet(from), pen = h('i.ch-line', { style: `left: ${(a * 100).toFixed(2)}%; top: ${(b * 100).toFixed(2)}%` }), show = () => { pen.style.setProperty('--deg', `${deg}deg`); pen.dataset.deg = String(deg); }, by = (d: number) => { deg = Math.max(-80, Math.min(80, deg + d)); show(); hear.scratch(); }; show(); this.sheet.append(h('div.ch-ink', pen)); this.say(this.o.easy ? short : full);
    const view = this.sheet.parentElement!; let held = -1; const turn = (e: PointerEvent) => { const c = this.sheet.getBoundingClientRect(), x = c.left + a * c.width, y = c.top + b * c.height; deg = Math.max(-80, Math.min(80, Math.round((Math.atan2(e.clientX - x, y - e.clientY) * 180) / Math.PI))); show(); };
    const down = (e: PointerEvent) => { held = e.pointerId; turn(e); }; view.addEventListener('pointerdown', down); this.offs.push(() => view.removeEventListener('pointerdown', down)); this.on('pointermove', (e) => { if (e.pointerId === held) turn(e); }); for (const k of ['pointerup', 'pointercancel'] as const) this.on(k, () => { held = -1; });
    this.on('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); by(e.key === 'ArrowLeft' ? -1 : 1); } });
    return new Promise((done) => {
      const go = h('button.mt-btn.go', { type: 'button', 'data-act': 'drawn', onclick: () => { const no = ok(deg); if (no) { sfx.tap(); this.say(no); return; } this.free(); sfx.right(); pen.classList.add('sure'); this.row.replaceChildren(); done(); } }, 'There it was ▸'), way = (d: number, t: string, n: string) => h('button.ch-turn', { type: 'button', 'data-act': n, 'aria-label': `Turn the line to the ${n}`, onclick: () => by(d) }, t);
      this.row.replaceChildren(way(-step, '↶', 'left'), go, way(step, '↷', 'right'));
    });
  }
  /** Something the hero writes on it now. */
  mark(p: Spot2, sign: string) { const [a, b] = onSheet(p); this.sheet.append(h('b.ch-mark', { style: `left: ${(a * 100).toFixed(2)}%; top: ${(b * 100).toFixed(2)}%` }, sign)); hear.scratch(); }
  /** One last look, with a word from the hero. */
  last(short: string, full: string, button: string): Promise<void> { this.say(this.o.easy ? short : full); return new Promise((done) => this.row.replaceChildren(h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: () => { sfx.tap(); done(); } }, button))); }
  private slide([x, y]: [number, number]) { this.sheet.style.setProperty('--mx', `${x * 100}%`); this.sheet.style.setProperty('--my', `${y * 100}%`); }
  /** The places on the map can be touched; `seen` looks over there, and at last `north` looks where nothing is drawn. Resolves when the map is folded. */
  read(seen: (p: Place) => void, north: () => void): Promise<void> {
    const known = new Set<string>(), on = h('button.mt-btn.go', { type: 'button', 'data-act': 'north', hidden: true }, 'And in the north? ▸'); this.row.replaceChildren(on); this.slide(centred(this.turn)); this.sheet.classList.add('near'); this.say(this.o.easy ? 'It fits! Little signs. What is there?' : 'It fits. What lies ahead on the paper lies ahead of me. And look, all these signs in two handwritings.');
    this.sign(PLACES, (p) => { known.add(p.id); seen(p); if (known.size >= ENOUGH) on.hidden = false; });
    return new Promise((done) => { on.onclick = () => {
      sfx.tap(); hear.paper(); for (const q of this.pins) q.classList.remove('on'); this.slide(centred(this.turn, NORTH)); north(); this.say(this.o.easy ? 'Here in the north there is nothing!' : 'Everything has a sign. Only behind the mountain the paper is empty. Not one line, not one word.');
      this.row.replaceChildren(h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: () => { sfx.tap(); done(); } }, 'Fold the map ▸'));
    }; });
  }
  end() { this.free(); hear.paper(); this.el.classList.remove('on'); setTimeout(() => this.el.remove(), 450); }
}
