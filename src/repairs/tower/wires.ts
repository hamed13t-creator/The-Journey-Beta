/** The wiring board: the player lays wires from end to end, and then sees where the electricity goes. */
import { h, svg } from '../../game/dom';
import { sfx } from '../../island/sfx';
import { COLOURS, PARTS, flow, wire, type Flow, type Part, type Port, type Wire } from './rules';

const W = 330, H = 190, SPOT: Record<Port, [number, number]> = { plus: [52, 58], minus: [52, 142], switchA: [122, 34], switchB: [184, 34], fuseA: [288, 66], fuseB: [288, 124], lampB: [122, 156], lampA: [184, 156] };
const NAME: Record<Port, string> = { plus: 'Battery, plus', minus: 'Battery, minus', switchA: 'Switch, left end', switchB: 'Switch, right end', fuseA: 'Fuse, upper end', fuseB: 'Fuse, lower end', lampA: 'Lamp, right end', lampB: 'Lamp, left end' };
/** A wire hangs a little between its two ends. */
function hang(a: Port, b: Port): string { const [x0, y0] = SPOT[a], [x1, y1] = SPOT[b], sag = 10 + Math.hypot(x1 - x0, y1 - y0) * 0.13; return `M${x0} ${y0} C${x0 + (x1 - x0) * 0.3} ${y0 + (y1 - y0) * 0.3 + sag} ${x0 + (x1 - x0) * 0.7} ${y0 + (y1 - y0) * 0.7 + sag} ${x1} ${y1}`; }

export class Board {
  readonly el: HTMLElement; private from: Port | null = null; private pic = h('div.tw-pic'); private ends = new Map<Port, HTMLButtonElement>(); private go: HTMLButtonElement; private busy = false; private answer: (f: Flow) => void = () => {};
  private off: HTMLButtonElement;
  constructor(private parts: Part[], private coloured: boolean, label: string, private wires: Wire[] = []) {
    const ports: Port[] = ['plus', 'minus', ...parts.flatMap((p) => [...PARTS[p]])];
    for (const p of ports) { const [x, y] = SPOT[p], b = h('button.tw-end-of', { type: 'button', 'data-port': p, 'aria-label': NAME[p], style: { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, ...(coloured ? { background: COLOURS[p] ?? '' } : {}) } }) as HTMLButtonElement; b.addEventListener('click', () => this.pick(p)); this.ends.set(p, b); }
    // a finger may also pull the wire from one end to the other
    let pulled: Port | null = null; const over = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-port]') as HTMLElement | null)?.dataset.port as Port | undefined;
    const face = h('div.tw-board', { onpointerdown: (e: Event) => { pulled = over(e as PointerEvent) ?? null; }, onpointerup: (e: Event) => { const to = over(e as PointerEvent); if (pulled && to && to !== pulled) { this.from = pulled; this.pick(to); } pulled = null; } }, this.pic, ...this.ends.values());
    this.go = h('button.mt-btn.go', { type: 'button', 'data-act': 'current', onclick: () => { this.lock(true); this.pickNone(); const f = flow(this.wires, parts); this.answer(f); } }, label) as HTMLButtonElement; this.off = h('button.mt-btn', { type: 'button', 'data-act': 'all-off', onclick: () => { sfx.tap(); this.wires = []; this.pickNone(); this.draw(); } }, '✂️ All wires off') as HTMLButtonElement; this.el = h('div.mt-extra.col.tw-wiring', face, h('div.mt-btns', this.off, this.go)); this.draw();
  }
  private lock(on: boolean) { this.busy = this.go.disabled = this.off.disabled = on; }
  private pickNone() { this.from = null; for (const b of this.ends.values()) b.classList.remove('on'); }
  private pick(p: Port) { if (this.busy) return; sfx.tap(); if (this.from === null) { this.from = p; this.ends.get(p)!.classList.add('on'); return; } this.wires = wire(this.wires, this.from, p); this.pickNone(); this.draw(); }
  /** Resolves when the player closes the switch, with the way that the electricity took. */
  ask(): Promise<Flow> { this.lock(false); this.draw(); return new Promise((done) => { this.answer = done; }); }
  /** Show the way of the electricity as running dots. */
  show(f: Flow | null) { this.draw(f); }
  private draw(f: Flow | null = null) {
    const has = (p: Part) => this.parts.includes(p), ring = f?.is === 'ring', part = (body: string) => `<g stroke="#2a2018" stroke-width="2.5" stroke-linejoin="round">${body}</g>`, on = ring || f?.is === 'always' || f?.is === 'bare';
    let s = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" rx="10" fill="#b98f5c"/><path d="M0 46 H${W} M0 95 H${W} M0 144 H${W}" stroke="#a37a49" stroke-width="2"/>`;
    s += part(`<rect x="26" y="74" width="52" height="52" rx="6" fill="#3c4a50"/><path d="M52 58 V74 M52 126 V142" fill="none"/>`) + '<text x="52" y="93" text-anchor="middle" font-size="19" font-weight="900" fill="#e58a74">+</text><text x="52" y="119" text-anchor="middle" font-size="21" font-weight="900" fill="#8fc0dc">−</text>';
    s += part(`<rect x="132" y="24" width="42" height="20" rx="5" fill="#efe2bf"/><path d="M122 34 H142 M164 34 H184 M142 34 L${f ? 164 : 161} ${f ? 34 : 21}" fill="none" stroke-width="3.5"/>`);
    if (has('fuse')) s += part(`<path d="M288 66 V80 M288 110 V124" fill="none"/><rect x="279" y="80" width="18" height="30" rx="4" fill="#dcebea"/><path d="M288 82 V${f?.is === 'short' ? 91 : 108}${f?.is === 'short' ? ' M288 101 V108' : ''}" stroke="${f?.is === 'short' ? '#1b1410' : '#9a7230'}" stroke-width="2"/>`);
    s += (on ? '<circle cx="153" cy="152" r="30" fill="#ffe9a8" opacity=".75"/>' : '') + part(`<path d="M122 156 H140 M166 156 H184" fill="none"/><circle cx="153" cy="152" r="14" fill="${on ? '#fff3c4' : '#e6e2d4'}"/><path d="M146 156 q3.5 -12 7 0 q3.5 -12 7 0" fill="none" stroke-width="2" stroke="${on ? '#c4553a' : '#6a6458'}"/>`);
    for (const [a, b] of this.wires) { const c = this.coloured && COLOURS[a] === COLOURS[b] ? COLOURS[a]! : '#3b2d22'; s += `<path d="${hang(a, b)}" fill="none" stroke="#1b1410" stroke-width="7.5" stroke-linecap="round"/><path d="${hang(a, b)}" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`; }
    if (f) { const d = f.way.slice(1).map((p, i) => { const a = f.way[i]; return this.wires.some((w) => w.includes(a) && w.includes(p)) ? hang(a, p) : `M${SPOT[a].join(' ')} L${SPOT[p].join(' ')}`; }).join(' ').replace(/ M[\d. ]+/g, ' '); const wild = f.is === 'short'; if (f.way.length > 1) s += `<path class="tw-flow${wild ? ' wild' : ''}" d="${d}" fill="none" stroke="${wild ? '#ff5a36' : '#ffe27a'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13"/>`; if (f.is === 'open') { const [x, y] = SPOT[f.way[f.way.length - 1]]; s += `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#c4553a" stroke-width="3.5" stroke-dasharray="6 5"/>`; } }
    this.pic.replaceChildren(svg(s + '</svg>'));
  }
}

/** The battery and the nights without wind, one after the other. */
export class Nights {
  readonly el = h('div.tw-nights', { role: 'img', 'aria-label': 'What is left in the battery' }); constructor(host: HTMLElement) { host.append(this.el); }
  set(left: number, nights: number, on: boolean) {
    const moons = Array.from({ length: Math.min(9, nights) }, (_, i) => `<g transform="translate(${118 + i * 24} 24)"><path d="M6 -9 a10 10 0 1 0 6 14 a8 8 0 0 1 -6 -14 Z" fill="#ffe9a8" stroke="#14222a" stroke-width="1.6"/></g>`).join(''), c = left > 0.5 ? '#7fae5a' : left > 0.2 ? '#e0a53a' : '#c4553a';
    this.el.replaceChildren(svg(`<svg viewBox="0 0 330 48"><rect x="8" y="9" width="78" height="30" rx="6" fill="#fff8e6" stroke="#14222a" stroke-width="3"/><rect x="86" y="18" width="7" height="12" rx="2" fill="#14222a"/><rect x="12" y="13" width="${70 * left}" height="22" rx="3" fill="${c}"/><path d="M47 9 V39" stroke="#14222a" stroke-width="2" stroke-dasharray="4 3"/>${moons}<circle cx="${132 + Math.min(9, nights) * 24}" cy="24" r="9" fill="${on ? '#ffe27a' : '#4a4640'}" stroke="#14222a" stroke-width="2"/></svg>`));
  }
  show(on: boolean) { this.el.classList.toggle('on', on); }
}
