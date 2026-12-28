/** The sea chart: old paper, squares, rocks. The player draws the course with a finger (or taps from point to point). */
import { h, svg } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { bearing, CHART, HOME, PORT, REEFS, arrived, clock, BOAT, compass, hitsReef, miles, plan, type P } from './course';

const U = 100, W = CHART.w * U, H = CHART.h * U, sx = (x: number) => x * U, sy = (y: number) => H - y * U;
const line = (l: P[]) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join(' ');
/** The coast of our island around the pier, from its real heights; the north is pressed together so that it fits on the paper. */
const COAST = 'M-62 77L-91 74L-97 65L-104 63L-99 63L-102 57L-112 47L-94 5L-73 -2L-80 -7L-104 -9L-118 -22L-120 -27L-108 -35L-125 -48L-117 -53L-120 -57L-111 -57L-124 -62L-123 -65L-58 -84L1 -94L71 -94L88 -91L97 -86L91 -84L94 -77L85 -73L122 -74L148 -70L165 -62L173 -65L169 -68L172 -70L148 -74L140 -72L120 -81L105 -82L122 -83L133 -77L150 -79L153 -78L149 -76L155 -76L152 -75L170 -75L180 -69L176 -69L179 -68L174 -64L177 -62L167 -60L176 -50L163 -40L178 -32L177 -24L169 -20L170 -15L94 3L75 22L73 34L56 53L51 52L36 25L32 8L25 9L6 1L-18 0L-28 11L-39 58L-46 63L-50 72z';
/** The paper with everything that is printed on it; used big for drawing and small at sea. */
export function paper(small = false): string {
  const grid = Array.from({ length: CHART.w - 1 }, (_, i) => `<path d="M${(i + 1) * U} 0V${H}"/>`).join('') + Array.from({ length: CHART.h - 1 }, (_, i) => `<path d="M0 ${(i + 1) * U}H${W}"/>`).join('');
  const rocks = REEFS.map((r) => `<g transform="translate(${sx(r.x)} ${sy(r.y)})"><circle r="${r.r * U}" fill="#c98d6a" opacity=".32"/><circle r="${r.r * U}" fill="none" stroke="#9c4a32" stroke-width="4" stroke-dasharray="4 13" stroke-linecap="round"/>${[[-32, 10], [6, -30], [34, 18], [-4, 34]].map(([a, b]) => `<path d="M${a - 17} ${b + 12}l11 -26 9 11 8 -8 11 23z" fill="#6f5a48" stroke="#14222a" stroke-width="3.5" stroke-linejoin="round"/>`).join('')}</g>`).join('');
  return `<rect width="${W}" height="${H}" fill="#eddcb2"/><g stroke="#8c7344" stroke-width="2" opacity=".42">${grid}</g>
  <path d="M0 ${H}V${sy(0.75)}q90 -50 170 -10q80 20 140 -8q120 -34 230 14q130 30 260 -6V${H}z" fill="#bfc48d" stroke="#14222a" stroke-width="5"/>
  <g transform="translate(${sx(PORT[0])} ${sy(PORT[1])})" stroke="#14222a" stroke-width="4" stroke-linejoin="round"><path d="${COAST}" fill="#bfc48d" stroke-width="5"/>${[[68, -44, 1.15], [120, -48, 0.7], [-72, -46, 0.85], [-104, -44, 0.55]].map(([x, y, k]) => `<path d="M${x - 34 * k} ${y + 16 * k}L${x} ${y - 40 * k}L${x + 34 * k} ${y + 16 * k}z" fill="#a08e68"/>`).join('')}
    <path d="M-86 58L-83 12H-69L-66 58z" fill="#e8d6ae"/><path d="M-89 12H-63V2H-89z" fill="#b9654a"/><path d="M-84 2A8 9 0 0 1 -68 2z" fill="#76b49c"/></g>
  <g fill="none" stroke="#5f8f96" stroke-width="4" stroke-linecap="round" opacity=".6">${[[90, 640], [610, 690], [560, 560], [250, 330], [690, 240], [90, 420], [420, 640], [330, 200]].map(([x, y]) => `<path d="M${x} ${y}q14 -14 28 0t28 0"/>`).join('')}</g>${rocks}
  ${small ? '' : `<g transform="translate(${W - 92} ${sy(1.75)})"><circle r="52" fill="#fff8e6" stroke="#14222a" stroke-width="4"/><path d="M0 -44L11 0L0 44L-11 0z" fill="#14222a"/><path d="M0 -44L11 0H-11z" fill="#c4553a"/><path d="M-40 0L0 8L40 0L0 -8z" fill="#8c7344"/><text y="-60" text-anchor="middle" font-size="34" font-weight="800" fill="#14222a">N</text></g>`}
  <g transform="translate(${sx(PORT[0])} ${sy(PORT[1])})"><circle r="27" fill="#f2bd6d" stroke="#14222a" stroke-width="5"/><path d="M0 -15V13M-9 -6H9M-14 3Q-12 15 0 15T14 3" fill="none" stroke="#14222a" stroke-width="5" stroke-linecap="round"/></g>`;
}
export const boatSign = (head: number, k = 1) => `<g transform="rotate(${head}) scale(${k})"><path d="M0 -30Q17 -4 11 24H-11Q-17 -4 0 -30z" fill="#c4553a" stroke="#14222a" stroke-width="5" stroke-linejoin="round"/></g>`;

/** Draw the course. Resolves with its straight legs, from home to the port, past the rocks. */
export function drawCourse(host: HTMLElement, o: { easy: boolean; numbers: boolean; onMiss: () => void; onGood: () => void }): Promise<P[]> {
  return new Promise((done) => {
    let way: P[] = [HOME], on = false, over = false, misses = 0;
    const pic = svg(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sea chart. Draw from the boat at the bottom to the port at the top, around the rocks.">${paper()}<path class="c-tip" d="M${sx(HOME[0])} ${sy(HOME[1])}V${sy(4.7)}Q${sx(2.4)} ${sy(5.6)} ${sx(5)} ${sy(7.6)}"/><path class="c-way"/><g class="c-legs"></g><g class="c-boat"></g></svg>`) as unknown as SVGSVGElement;
    const path = pic.querySelector<SVGPathElement>('.c-way')!, boat = pic.querySelector<SVGGElement>('.c-boat')!, note = pic.querySelector<SVGGElement>('.c-legs')!, stamp = h('div.c-stamp', { 'aria-hidden': 'true' }, 'Perfect course!');
    const box = h('div.c-chart', pic as unknown as HTMLElement, stamp), again = h('button.mt-btn', { type: 'button', 'data-act': 'again', onclick: () => { if (!over) { way = [HOME]; paint(); hear.paper(); } } }, '↺ Again'), page = h('div.c-page', box, h('div.c-foot', h('span', o.easy ? '⛵ ➜ ⚓' : 'Draw the course from the boat to the port. Mind the rocks.'), again)); host.append(page);
    const paint = () => { path.setAttribute('d', line(way)); const e = way[way.length - 1], b = way.length > 1 ? way[Math.max(0, way.length - 4)] : null; boat.setAttribute('transform', `translate(${sx(e[0])} ${sy(e[1])})`); boat.innerHTML = boatSign(b ? bearing(b, e) : 0, 1.25); pic.classList.toggle('fresh', way.length < 2); };
    const at = (e: PointerEvent): P => { const r = pic.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * CHART.w, (1 - (e.clientY - r.top) / r.height) * CHART.h]; };
    const reach = (p: P): boolean => {
      const l = way[way.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 0.1) return true;
      if (p[0] < 0.15 || p[0] > CHART.w - 0.15 || p[1] < 0.35 || p[1] > 8.5) return true;
      if (hitsReef(l, p)) { on = false; misses++; hear.thud(); box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump'); const w = h('div.sc-word.big', { style: { left: `${(p[0] / CHART.w) * 100}%`, top: `${(1 - p[1] / CHART.h) * 100}%` } }, 'CRUNCH'); box.append(w); setTimeout(() => w.remove(), 1400); while (way.length > 1 && Math.hypot(way[way.length - 1][0] - l[0], way[way.length - 1][1] - l[1]) < 0.5) way.pop(); paint(); o.onMiss(); return false; }
      way.push(p); paint(); if (way.length % 5 === 0) sfx.tap(); if (arrived(p)) { way.push(PORT); void finish(); return false; } return true;
    };
    pic.addEventListener('pointerdown', (e) => { if (over) return; e.preventDefault(); on = true; pic.setPointerCapture(e.pointerId); const p = at(e), l = way[way.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.35) on = reach(p); });
    pic.addEventListener('pointermove', (e) => { if (!on || over) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (!reach(at(q as PointerEvent))) { on = false; break; } });
    for (const t of ['pointerup', 'pointercancel'] as const) pic.addEventListener(t, () => { on = false; });
    async function finish() {
      over = true; o.onGood(); again.hidden = true; const l = plan(way); way = l; path.classList.add('ruled'); paint(); boat.innerHTML = boatSign(bearing(l[l.length - 2], PORT), 1.25);
      if (!o.easy) note.innerHTML = l.slice(1).map((p, i) => { const a = l[i], deg = bearing(a, p), mx = (a[0] + p[0]) / 2, my = (a[1] + p[1]) / 2, t = o.numbers ? `${String(Math.round(deg)).padStart(3, '0')}° · ${Math.hypot(p[0] - a[0], p[1] - a[1]).toFixed(1)}` : `${Math.round(Math.hypot(p[0] - a[0], p[1] - a[1]))} squares ${compass(deg)}`; return l.length > 5 ? '' : `<text x="${sx(mx) + 16}" y="${sy(my)}" font-size="29" font-weight="800" paint-order="stroke" stroke="#eddcb2" stroke-width="9" fill="#9c3522">${t}</text>`; }).join('');
      for (let i = 0; i < 3; i++) setTimeout(() => sfx.place(), i * 160); setTimeout(() => { stamp.classList.add('on'); hear.thud(); sfx.badge(); }, 750);
      const foot = page.querySelector('.c-foot span')!; foot.textContent = o.easy ? '⭐⭐⭐' : `${miles(l).toFixed(1)} miles at ${BOAT} miles an hour: ${clock(miles(l) / BOAT)}.`;
      setTimeout(() => { const go = h('button.mt-btn.go', { type: 'button', 'data-act': 'sail', onclick: () => { hear.paper(); page.classList.add('off'); setTimeout(() => { page.remove(); done(l); }, 420); } }, '⛵ Set sail'); page.querySelector('.c-foot')!.append(go); }, 1500); void misses;
    }
    paint();
  });
}

/** The small chart at sea: the ruled course, and the way the boat really took. */
export class SmallChart {
  readonly el: HTMLElement; private real: SVGPathElement; private boat: SVGGElement; private pts: P[] = [];
  constructor(l: P[]) { this.el = h('div.c-small', { 'aria-hidden': 'true' }); const s = svg(`<svg viewBox="0 0 ${W} ${H}">${paper(true)}<path class="c-way ruled" d="${line(l)}"/><path class="c-real"/><g></g></svg>`); this.el.append(s); this.real = s.querySelector('.c-real')!; this.boat = s.querySelector('g:last-child')!; }
  move(x: number, y: number, head: number) { const l = this.pts[this.pts.length - 1]; if (!l || Math.hypot(l[0] - x, l[1] - y) > 0.06) { this.pts.push([x, y]); this.real.setAttribute('d', line(this.pts)); } this.boat.setAttribute('transform', `translate(${sx(x)} ${sy(y)})`); this.boat.innerHTML = boatSign(head, 2.1); }
}
