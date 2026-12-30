/**
 * The page around a scene on the stage: the 3D picture, the walking pad, one big button for what is near, small signs
 * over things that can be used, drawn sound words, and the speech bubble. The same page serves the house and the sea.
 */
import * as THREE from 'three';
import { h } from '../game/dom';
import { Mentor } from '../island/mentor';
import { Controls, type ControlEvents } from '../island/controls';
import { sfx } from '../island/sfx';
import { Stage } from './stage';
import { Ambience, subtitles } from './sound';

export interface Pin { id: string; icon: string; label: string; x: number; y: number; z: number; next?: boolean }
/** `eyes` = the player turns the camera (out on the island); without it the camera of a scene moves by itself. */
export interface HudEvents { steer(x: number, y: number): void; use(id: string): void; key?(): void; jump?(): void; eyes?: Pick<ControlEvents, 'slide' | 'turn' | 'north' | 'zoom'> }

export class Hud {
  readonly el: HTMLElement; readonly stage: Stage; readonly mentor = new Mentor(); readonly air = new Ambience();
  readonly top = h('div.sc-top'); readonly side = h('div.sc-side');
  private pins = new Map<string, { pin: Pin; el: HTMLElement }>(); private layer = h('div.sc-pins'); private act: HTMLButtonElement; private dark = h('div.sc-dark'); private pad: Controls; private near: Pin | null = null; private off: () => void; private stopped = false;
  private task = h('div.sc-task', { role: 'status', 'aria-live': 'polite' });
  private said = h('div.sc-sound', { role: 'status', 'aria-live': 'polite' }); private quiet = 0;
  private words: { el: HTMLElement; at: THREE.Vector3; until: number }[] = [];

  constructor(host: HTMLElement, private ev: HudEvents, voice: boolean, easy: boolean) {
    this.act = h('button.sc-act', { type: 'button', hidden: true, onclick: () => { if (this.near) { sfx.tap(); this.ev.use(this.near.id); } } }) as HTMLButtonElement;
    const zero = () => { /* the camera of a scene moves by itself */ };
    this.pad = new Controls({ steer: (x, y) => ev.steer(x, y), jump: () => { if (ev.jump) ev.jump(); else if (this.near) ev.use(this.near.id); else ev.key?.(); }, slide: zero, turn: zero, north: zero, zoom: zero, ...ev.eyes, call: zero });
    this.el = h('div.scene' + (ev.eyes ? '.open-air' : '') + (ev.jump ? '' : '.no-jump'), this.layer, this.top, this.side, this.pad.el, this.act, this.task, this.mentor.el, this.dark, this.said); host.append(this.el);
    subtitles((text) => { this.said.textContent = `[${text}]`; this.said.classList.add('on'); clearTimeout(this.quiet); this.quiet = window.setTimeout(() => this.said.classList.remove('on'), 3200); }); this.mentor.voice = voice; this.mentor.easy = easy; this.stage = new Stage(this.el); this.stage.onFrame = () => this.frame();
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' && this.near && !(e.target as HTMLElement).closest?.('button, input')) { e.preventDefault(); this.ev.use(this.near.id); } };
    window.addEventListener('keydown', key); this.off = () => window.removeEventListener('keydown', key);
  }
  /** False while the hands work and the feet stay where they are. */
  canWalk = true;
  /** Give the player the pad, or take it away while something plays. */
  play(on: boolean) { this.pad.show(on && this.canWalk, on && !!this.ev.eyes); this.el.classList.toggle('busy', !on); this.el.classList.toggle('still', on && !this.canWalk); if (!on) { this.near = null; this.act.hidden = true; } }
  /** The camera has turned: the compass keeps pointing north. */
  turned(yaw: number) { this.pad.turned(yaw); }
  setPins(list: Pin[]) {
    const keep = new Set(list.map((p) => p.id));
    for (const [id, p] of this.pins) if (!keep.has(id)) { p.el.remove(); this.pins.delete(id); }
    for (const pin of list) {
      const old = this.pins.get(pin.id);
      if (old) { old.pin = pin; old.el.classList.toggle('next', !!pin.next); old.el.setAttribute('aria-label', pin.label); continue; }
      const el = h('button.sc-pin' + (pin.next ? '.next' : ''), { type: 'button', 'data-do': pin.id, 'aria-label': pin.label, onclick: () => { sfx.tap(); this.ev.use(pin.id); } }, h('span', pin.icon));
      this.layer.append(el); this.pins.set(pin.id, { pin, el });
    }
    if (this.near && !keep.has(this.near.id)) this.setNear(null);
  }
  setNear(p: Pin | null) { const was = this.near; this.near = p; if (was?.id === p?.id && was?.label === p?.label) return; this.act.hidden = !p; if (p) { this.act.replaceChildren(h('span', p.icon), p.label); this.act.dataset.do = p.id; } }
  /** What to do now: one picture and one short sentence, and never two at a time (null = nothing). */
  goal(icon: string, text: string): void; goal(none: null): void;
  goal(icon: string | null, text = '') { this.task.classList.toggle('on', !!icon); if (icon) this.task.replaceChildren(h('i', icon), h('span', text)); }
  /** Make the signs call for attention (after a quiet moment). */
  call(on: boolean) { this.layer.classList.toggle('call', on); }
  /** A drawn sound word in the picture, as in a comic. */
  word(text: string, at: THREE.Vector3, o: { big?: boolean; cold?: boolean; ms?: number } = {}) {
    const el = h('div.sc-word' + (o.big ? '.big' : '') + (o.cold ? '.cold' : ''), { 'aria-hidden': 'true' }, text); this.layer.append(el); this.words.push({ el, at, until: performance.now() + (o.ms ?? 900) }); this.frame();
  }
  dim(on: boolean, ms = 900): Promise<void> { this.dark.style.transitionDuration = `${ms}ms`; void this.dark.offsetWidth; this.dark.classList.toggle('on', on); return new Promise((r) => setTimeout(r, ms + 40)); }
  private v = new THREE.Vector3();
  private frame() {
    const put = (el: HTMLElement, x: number, y: number, z: number) => { const p = this.stage.project(this.v.set(x, y, z)); el.style.visibility = p ? '' : 'hidden'; if (p) el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; };
    // while the hero stands still and the player has to choose, every sign stays in reach, also when its thing lies outside the picture; in a room what comes next always does
    const choosing = this.el.matches('.choosing, .still'), inside = !this.el.matches('.wander'), taken: { x: number; y: number }[] = [];
    for (const { pin, el } of this.pins.values()) { const e = choosing ? this.stage.within(this.v.set(pin.x, pin.y, pin.z), [34, 74, 34, 44]) : pin.next && inside && this.stage.within(this.v.set(pin.x, pin.y, pin.z), [0, 0, 0, 0])?.edge ? this.stage.within(this.v, [34, 74, 34, 190]) : null; el.classList.toggle('edge', !!e?.edge); if (e) { const step = e.y > innerHeight / 2 ? -54 : 54; for (let i = 0; i < 8 && e.edge && taken.some((q) => Math.hypot(q.x - e.x, q.y - e.y) < 52); i++) e.y += step; taken.push(e); el.style.visibility = ''; el.style.transform = `translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px)`; } else put(el, pin.x, pin.y, pin.z); el.classList.toggle('near', this.near?.id === pin.id); }
    const now = performance.now(); for (const w of this.words.slice()) { if (now > w.until) { w.el.remove(); this.words.splice(this.words.indexOf(w), 1); } else { put(w.el, w.at.x, w.at.y, w.at.z); const r = w.el.getBoundingClientRect(), over = Math.min(0, innerWidth - 6 - r.right) || Math.max(0, 6 - r.left); if (over) w.el.style.transform = `translate(${over.toFixed(1)}px) ${w.el.style.transform}`; } }
  }
  destroy() { if (this.stopped) return; this.stopped = true; subtitles(null); clearTimeout(this.quiet); this.off(); this.pad.destroy(); this.mentor.hide(); this.air.destroy(); this.stage.destroy(); this.el.remove(); }
}
