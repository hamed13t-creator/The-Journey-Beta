/** The end of the board from very near, with the old tape on it (or the old step, for those who do not measure with numbers yet) and a red mark. */
import { h, svg } from '../../game/dom';
import { STEP, TAPE_GONE, reads } from './rules';

const CM = 8, LONG = 80, W = LONG * CM + 24, X0 = 14;
export class Tape {
  readonly el: HTMLElement; constructor(host: HTMLElement, private numbers: boolean) { this.el = h('div.ws-tape', { role: 'img', 'aria-label': 'The end of the board' }); host.append(this.el); }
  show(on: boolean) { this.el.classList.toggle('on', on); }
  set(cm: number) {
    const x = (c: number) => X0 + c * CM; let s = `<svg viewBox="0 0 ${W} 118"><rect width="${W}" height="118" fill="#6b5236"/><path d="M${X0} 62 H${W} V108 H${X0} Z" fill="#e0bf8a"/><path d="M${X0} 74 H${W} M${X0 + 60} 86 H${W} M${X0} 98 H${W}" stroke="#c19a63" stroke-width="1.6"/>`;
    if (this.numbers) { s += `<path d="M${X0} 22 l5 6 -7 7 8 7 -5 6 4 6 H${W} V22 Z" fill="#f2d35c"/>`; for (let r = TAPE_GONE; r <= LONG + TAPE_GONE; r++) { const c = x(r - TAPE_GONE), big = r % 10 === 0, five = r % 5 === 0; s += `<path d="M${c} 56 V${big ? 38 : five ? 44 : 49}" stroke="#2b2620" stroke-width="${five ? 2 : 1}"/>`; if (five) s += `<text x="${c}" y="${big ? 35 : 40}" text-anchor="middle" font-size="${big ? 15 : 10.5}" font-weight="800" fill="${big ? '#b3271c' : '#2b2620'}">${r}</text>`; } s += `<text x="${x(0) + 9}" y="38" font-size="9.5" font-weight="800" fill="#2b2620">${TAPE_GONE}</text>`; }
    else s += `<path d="M${X0} 12 H${x(STEP)} V54 H${X0} Z" fill="#8f7b62"/><path d="M${X0} 24 H${x(STEP)} M${X0} 42 H${x(STEP)}" stroke="#6f5d48" stroke-width="2"/><ellipse cx="${x(STEP / 2)}" cy="34" rx="86" ry="11" fill="#7c6952"/>`;
    s += `<path d="M${x(cm)} 6 V114" stroke="#c4553a" stroke-width="3.4"/><path d="M${x(cm) - 9} 2 h18 l-9 13 Z" fill="#c4553a"/></svg>`; this.el.replaceChildren(svg(s));
  }
  /** What stands under the mark on the tape. */
  read(cm: number) { return reads(cm, !this.numbers); }
}
