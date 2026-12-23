/** A look into the earth: how deep the bean lies, how far the water has come, and what grows out of it. */
import { h, svg } from '../../game/dom';
import { DEEPEST } from './rules';

const TOP = 34, CM = 7.2, W = 190, H = TOP + DEEPEST * CM + 8;
export class Cut {
  readonly el: HTMLElement; private bean = 0; private wet = 0; private sprout = 0; private hand = false;
  constructor(host: HTMLElement, private numbers: boolean) { this.el = h('div.fd-cut', { role: 'img', 'aria-label': 'A look into the earth' }); host.append(this.el); this.draw(); }
  show(on: boolean) { this.el.classList.toggle('on', on); }
  set(o: { bean?: number; wet?: number; sprout?: number; hand?: boolean }) { if (o.bean !== undefined) this.bean = o.bean; if (o.wet !== undefined) this.wet = o.wet; if (o.sprout !== undefined) this.sprout = o.sprout; if (o.hand !== undefined) this.hand = o.hand; this.draw(); }
  private draw() {
    const y = TOP + this.bean * CM, x = 86, wet = this.wet * CM, tip = y - 6 - this.sprout * CM, up = Math.max(0, TOP - tip); let s = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${TOP}" fill="#cfe2e0"/><rect y="${TOP}" width="${W}" height="${H - TOP}" fill="#9b7449"/>`;
    s += `<path d="M0 ${TOP} H${W} V${TOP + wet} Q${W * 0.75} ${TOP + wet + (wet ? 6 : 0)} ${W / 2} ${TOP + wet} T0 ${TOP + wet} Z" fill="#5d3f26"/>`;
    for (let i = 0; i < 22; i++) s += `<ellipse cx="${(i * 53) % W}" cy="${TOP + 10 + ((i * 37) % (H - TOP - 12))}" rx="${2 + (i % 3)}" ry="${1.4 + (i % 2)}" fill="${i % 4 ? '#00000022' : '#e9d3aa55'}"/>`;
    if (this.numbers) for (let c = 0; c <= DEEPEST; c += 1) s += `<path d="M${W - (c % 5 ? 8 : 15)} ${TOP + c * CM} H${W}" stroke="#fff3d6" stroke-width="${c % 5 ? 1.2 : 2.4}"/>${c && c % 5 === 0 ? `<text x="${W - 19}" y="${TOP + c * CM + 4.5}" text-anchor="end" font-size="13" font-weight="800" fill="#fff3d6">${c} cm</text>` : ''}`;
    if (this.bean > 0.2 && !this.sprout) s += `<path d="M${x - 9} ${TOP} L${x - 7} ${y} H${x + 7} L${x + 9} ${TOP} Z" fill="#3c281a"/>`;
    if (this.sprout) s += `<path d="M${x} ${y - 4} C${x - 6} ${y - 14} ${x + 5} ${tip + 10} ${x} ${tip}" fill="none" stroke="#b7cf74" stroke-width="4.5" stroke-linecap="round"/><path d="M${x} ${y + 4} q-5 9 -2 18 M${x + 3} ${y + 4} q6 7 5 15" fill="none" stroke="#efe2bf" stroke-width="2.4" stroke-linecap="round"/>${up > 4 ? `<ellipse cx="${x - 9}" cy="${tip}" rx="10" ry="5.5" fill="#6f9b45" transform="rotate(24 ${x - 9} ${tip})"/><ellipse cx="${x + 9}" cy="${tip}" rx="10" ry="5.5" fill="#7fae50" transform="rotate(-24 ${x + 9} ${tip})"/>` : ''}`;
    s += `<ellipse cx="${x}" cy="${y - 2}" rx="8.5" ry="6" fill="#c9a068" stroke="#5a3b20" stroke-width="1.8"/><path d="M${x - 3} ${y + 2.5} h6" stroke="#2e2016" stroke-width="2.2" stroke-linecap="round"/>`;
    if (this.hand) { s += `<path d="M${x - 8} ${y - 8} V-20 H${x + 9} V${y - 8} Q${x} ${y + 1} ${x - 8} ${y - 8} Z" fill="#e8b78f" stroke="#7a4a2c" stroke-width="2"/>`; for (const j of [27, 58]) if (y - 8 - j > -10) s += `<path d="M${x - 6} ${y - 8 - j} h13" stroke="#b27a55" stroke-width="2"/>`; }
    this.el.replaceChildren(svg(s + `<path d="M0 ${TOP} H${W}" stroke="#4f6b33" stroke-width="4"/></svg>`));
  }
}
