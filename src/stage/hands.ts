/** What two hands need on a phone: a button to hold, a choice of things to take, and a small sign that shows how far the work is. */
import { h } from '../game/dom';
import type { Mentor, Who } from '../island/mentor';
import type { Place } from './place';
import type { Play, PlayCtx } from './play';

type Any = Play<Place, PlayCtx>;
/** Whatever has a page, a clock and time to wait. */
type Timed = Pick<Any, 'wait' | 'clock'> & { hud: Pick<Any['hud'], 'el'> };
export interface Hold { el: HTMLButtonElement; held(): boolean; end(): void }

/** A big button that works as long as a finger (or the space bar) holds it. */
export function holdButton(p: Pick<Timed, 'hud'>, icon: string, label: string, name: string): Hold {
  let on = false; const set = (v: boolean) => (e: Event) => { e.preventDefault(); on = v; el.classList.toggle('held', v); };
  const el = h('button.sc-put.sc-hold', { type: 'button', 'data-hold': name, onpointerdown: set(true), onpointerup: set(false), onpointerleave: set(false), onpointercancel: set(false), oncontextmenu: (e: Event) => e.preventDefault() }, h('span', icon), h('b', label)) as HTMLButtonElement;
  const key = (v: boolean) => (e: KeyboardEvent) => { if (e.code === 'Space' || (e.code === 'Enter' && document.activeElement === el)) { if (e.repeat) { e.preventDefault(); return; } set(v)(e); } }, down = key(true), up = key(false);
  window.addEventListener('keydown', down); window.addEventListener('keyup', up); p.hud.el.append(el);
  return { el, held: () => on, end: () => { on = false; window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); el.remove(); } };
}
/** Hold the button until `step` says that it is done; `step` gets the seconds since it was asked before (0 while nobody holds it). */
export async function holdUntil(p: Timed, icon: string, label: string, name: string, step: (dt: number) => boolean): Promise<void> {
  const b = holdButton(p, icon, label, name); let t = p.clock; try { for (;;) { await p.wait(1 / 60); const dt = p.clock - t; t = p.clock; if (step(b.held() ? dt : 0)) return; } } finally { b.end(); }
}
/** Take one of several things. */
export function choose<T extends string>(p: { hud: { mentor: Mentor } }, who: Who, text: string, items: { id: T; icon: string; name: string; off?: boolean }[]): Promise<T> {
  return new Promise((done) => {
    void p.hud.mentor.say(who, text, [], h('div.mt-extra.col', h('div.sc-fuel' + (items.length === 3 ? '.foods' : items.length === 2 ? '.two' : ''), ...items.map((q) => h('button.sc-item', { type: 'button', 'data-take': q.id, disabled: !!q.off, onclick: () => { p.hud.mentor.hide(); done(q.id); } }, h('span', q.icon), q.name)))));
  });
}
/** A sign at the top: what is measured right now. */
export class Gauge {
  readonly el = h('div.sc-gauge', { role: 'status' });
  constructor(p: Any) { p.hud.top.append(this.el); }
  set(text: string | null, state = '') { this.el.textContent = text ?? ''; this.el.className = `sc-gauge${text ? ' on' : ''} ${state}`; }
}
