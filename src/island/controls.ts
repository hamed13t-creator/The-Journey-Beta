/**
 * The buttons on the island: a round pad to walk with (hold it, or slide the thumb around), a jump button, buttons to
 * call the animals, and the camera ring (move, turn, compass). Arrow keys or WASD, space, Q and E do the same.
 */
import { h } from '../game/dom';
import { push, roseTurn, topOfScreen } from './steer';

export interface ControlEvents {
  /** Walk: right and up, up to 1 each; (0, 0) = stop. */
  steer(x: number, y: number): void;
  jump(): void;
  /** Move the camera while held; (0, 0) = stop. */
  slide(x: number, y: number): void;
  turn(deg: number): void;
  north(): void;
  zoom(k: number): void;
  call(who: 'pet' | 'donkey'): void;
}
export interface FriendButton { who: 'pet' | 'donkey'; emoji: string; name: string; called: boolean }

const ARROWS: [string, string, number, number][] = [['up', '▲\uFE0E', 0, 1], ['right', '▶\uFE0E', 1, 0], ['down', '▼\uFE0E', 0, -1], ['left', '◀\uFE0E', -1, 0]];
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export class Controls {
  readonly el: HTMLElement;
  private walk: HTMLElement; private knob: HTMLElement; private calls: HTMLElement; private rose: HTMLElement; private compass: HTMLButtonElement;
  private down = new Set<string>(); private off: (() => void)[] = []; private friends = ''; private pushing = false;

  constructor(private ev: ControlEvents) {
    this.knob = h('i.cp-knob', { 'aria-hidden': 'true' }, '🚶');
    this.walk = h('div.cp-walk', { role: 'group', 'aria-label': 'Walk' },
      ...ARROWS.map(([name, sign, x, y]) => h(`button.cp-arrow.${name}`, { type: 'button', 'aria-label': `Walk ${name}`, onclick: (e: Event) => { if ((e as MouseEvent).detail === 0) this.nudge(x, y); } }, sign)), this.knob);
    this.thumb();
    this.calls = h('div.cp-calls');
    const jump = h('button.cp-jump', { type: 'button', 'aria-label': 'Jump' }, h('span', '⤴'), 'Jump');
    jump.addEventListener('pointerdown', (e) => { e.preventDefault(); ev.jump(); });
    jump.addEventListener('click', (e) => { if (e.detail === 0) ev.jump(); });
    this.rose = h('i.cp-rose', { 'aria-hidden': 'true' }, h('b', 'N'), h('u'));
    this.compass = h('button.cp-compass', { type: 'button', onclick: () => ev.north() }, this.rose) as HTMLButtonElement;
    const ring = h('div.cp-cam', { role: 'group', 'aria-label': 'Camera' },
      ...ARROWS.map(([name, sign, x, y]) => this.hold(h(`button.cp-arrow.${name}`, { type: 'button', 'aria-label': `Look ${name}` }, sign), () => ev.slide(x, y), () => ev.slide(0, 0))),
      this.repeat(h('button.cp-turn.left', { type: 'button', 'aria-label': 'Turn the camera left' }, '↺'), () => ev.turn(-30)),
      this.repeat(h('button.cp-turn.right', { type: 'button', 'aria-label': 'Turn the camera right' }, '↻'), () => ev.turn(30)), this.compass);
    this.el = h('div.cp.no-walk.no-cam', h('div.cp-side', this.calls, this.walk), h('div.cp-side.right', ring, jump));
    this.turned(0);
    this.keys();
  }

  /** Show the walking buttons and the camera ring, or hide them while a scene plays. */
  show(walk: boolean, cam: boolean) {
    if (!walk && !this.el.classList.contains('no-walk')) this.let();
    if (!cam && !this.el.classList.contains('no-cam')) this.ev.slide(0, 0);
    this.el.classList.toggle('no-walk', !walk); this.el.classList.toggle('no-cam', !cam);
  }
  /** The camera has turned: the N of the compass keeps pointing north. */
  turned(yaw: number) {
    this.rose.style.transform = `rotate(${roseTurn(yaw).toFixed(1)}deg)`;
    const label = `Compass: ${topOfScreen(yaw)} is at the top. Tap to put north at the top`;
    if (this.compass.getAttribute('aria-label') !== label) this.compass.setAttribute('aria-label', label);
  }
  setFriends(list: FriendButton[]) {
    const key = JSON.stringify(list); if (key === this.friends) return; this.friends = key;
    this.calls.replaceChildren(...list.map((f) => h('button.cp-call', { type: 'button', 'data-friend': f.who, 'aria-pressed': String(f.called), 'aria-label': f.called ? `${f.name}, stay here` : `Call ${f.name}`, onclick: () => this.ev.call(f.who) },
      h('span', f.emoji), h('small', f.called ? 'Stay' : 'Call'))));
  }
  destroy() { this.off.forEach((f) => f()); }

  private set(x: number, y: number) { this.pushing = !!(x || y); this.knob.style.transform = `translate(${(x * 38).toFixed(0)}px, ${(-y * 38).toFixed(0)}px)`; this.ev.steer(x, y); }
  private let() { this.down.clear(); if (this.pushing) this.set(0, 0); }
  /** For a keyboard or a screen reader: one press is one short walk. */
  private nudge(x: number, y: number) { this.set(x * 0.7, y * 0.7); setTimeout(() => this.set(0, 0), 480); }

  private thumb() {
    const el = this.walk; let id: number | null = null;
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(), p = push(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width / 2); this.set(p.x, p.y); };
    el.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); at(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) at(e); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(t, (e) => { if (e.pointerId === id) { id = null; this.set(0, 0); } });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** A button that works as long as it is held. */
  private hold(b: HTMLElement, on: () => void, off: () => void) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); on(); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, off);
    b.addEventListener('click', (e) => { if (e.detail === 0) { on(); setTimeout(off, 350); } });
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    return b;
  }
  /** A button that repeats while it is held. */
  private repeat(b: HTMLElement, go: () => void) { let t = 0; return this.hold(b, () => { clearInterval(t); go(); t = window.setInterval(go, 260); }, () => clearInterval(t)); }

  private keys() {
    const typing = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || !!(e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]');
    const walk = () => { let x = 0, y = 0; for (const k of this.down) { x += KEYS[k][0]; y += KEYS[k][1]; } const l = Math.hypot(x, y); this.set(l ? x / l : 0, l ? y / l : 0); };
    const down = (e: KeyboardEvent) => {
      if (typing(e)) return;
      if (KEYS[e.code] && !this.el.classList.contains('no-walk')) { e.preventDefault(); if (!this.down.has(e.code)) { this.down.add(e.code); walk(); } return; }
      if (e.code === 'Space' && !this.el.classList.contains('no-walk') && !(e.target as HTMLElement | null)?.closest?.('button, a')) { e.preventDefault(); if (!e.repeat) this.ev.jump(); return; }
      if (this.el.classList.contains('no-cam')) return;
      if (e.code === 'KeyQ') this.ev.turn(e.repeat ? -10 : -30); else if (e.code === 'KeyE') this.ev.turn(e.repeat ? 10 : 30);
      else if (e.key === '+' || e.key === '=') this.ev.zoom(0.8); else if (e.key === '-') this.ev.zoom(1.25);
    };
    const up = (e: KeyboardEvent) => { if (this.down.delete(e.code)) walk(); }, blur = () => this.let();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    this.off.push(() => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); });
  }
}
