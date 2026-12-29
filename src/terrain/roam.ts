/**
 * Playing out on the island: walking with the pad or by tapping, the camera ring, a goal with an arrow that shows the way (a tap on it walks there),
 * one big button for what the hands do, and help when the player is quiet (first the dog runs ahead, then a thought).
 * What happens, and why, comes from the part of the story that is running.
 */
import { h } from '../game/dom';
import type { CrossingCtx } from '../crossing';
import { heroIs } from '../island/mentor';
import { sfx } from '../island/sfx';
import { Hud, type Pin } from '../stage/hud';
import { hear } from '../stage/sound';
import type { Stop } from './body';
import { aim, around, gap, onward, type Box } from './heading';
import type { OpenIsland } from './island';
import type { Spot2 } from './places';

export interface RoamCtx extends CrossingCtx { age: number }
export interface Goal { id: string; icon: string; /** What the player reads on top of the screen, and the name of the sign. */ text: string; sign: string; /** Where the sign floats. */ at: [number, number, number]; /** The way there; the last point is where the hero has to be. */ way: Spot2[]; /** A building that may stand between the hero and the goal. */ block?: Box; /** A crooked way: what is left of it from any place. */ from?: (at: Spot2) => Spot2[]; reach: number; /** What the hero thinks when the player stands still for long. */ hint: string }

const HELP = [10, 21], TURN = Math.PI / 180;
const WHY: Partial<Record<NonNullable<Stop>, [string, string]>> = { steep: ['Too steep!', 'Too steep. There must be another way up.'], high: ['Jump!', 'Too high for a step. I have to jump.'], edge: ['Careful!', 'That is a long way down.'], deep: ['Too deep!', 'The water gets deep here.'] };

export class Roam {
  readonly hud: Hud; private goal: { g: Goal; el: HTMLElement; arrow: HTMLElement; far: HTMLElement; done: () => void } | null = null; private held: [number, number] = [0, 0]; protected quiet = 0; private helped = 0; private last = 0; private away = false; protected busy = true; private act: HTMLButtonElement; private offs: (() => void)[] = []; closed = false;
  /** Called with every picture (seconds since the last one). */ onTick: (dt: number) => void = () => {};

  constructor(readonly ctx: RoamCtx, readonly isle: OpenIsland) {
    heroIs(ctx.name, ctx.look, ctx.dog); const f = isle.follow;
    this.hud = new Hud(ctx.host, { steer: (x, y) => { if (x || y) this.touched(); if (!this.busy) isle.steer(x, y); }, use: (id) => { if (this.pick) this.pick(id); else this.toGoal(); }, jump: () => { if (!this.busy) { this.touched(); isle.jump(); } },
      eyes: { slide: (x, y) => { this.held = [x, y]; }, turn: (d) => f.turn(d * TURN), north: () => f.turn(-f.yaw), zoom: (k) => f.zoom(k) } }, ctx.voice, ctx.easy);
    this.act = h('button.sc-act', { type: 'button', hidden: true }) as HTMLButtonElement; this.hud.el.append(this.act); this.hud.stage.show(isle); this.pinch(); this.hud.play(false);
    const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); };
    isle.onTap = (at) => { if (this.busy) return; this.touched(); if (this.goal && gap(at, this.goal.g.way[this.goal.g.way.length - 1]) < 2.2) this.toGoal(); else void isle.walk([at]); };
    isle.onStop = (s) => { const w = s && WHY[s]; if (w && !this.busy) this.think(this.by(...w), 2.4); }; isle.onSplash = () => void this.back(this.by('Splash! That is too deep.', 'Splash! Out of the water, quickly.')); isle.onLand = (m) => { if (m > 7) void this.back(this.by('Ouch! That was high.', 'Ouch. That was too high for a jump.')); };
  }

  /* ---- words and time ---- */
  by(short: string, full: string) { return this.ctx.easy ? short : full; }
  say(short: string, full: string, button = '▸') { return this.hud.mentor.say('hero', this.by(short, full), [button]); }
  think(text: string, seconds?: number) { void this.hud.mentor.note('hero', text, seconds); }
  wait(s: number) { return this.hud.stage.wait(s); }
  /** Seconds since the scene opened. */
  get clock() { return this.hud.stage.time; }

  /** One big button; `each` answers every push and says when it was enough. `now` tells when a push is worth the most. */
  press(id: string, icon: string, label: string, each: (n: number) => Promise<boolean>, now?: () => boolean): Promise<void> {
    const b = this.act; let n = 0; b.dataset.do = id; b.replaceChildren(h('span', icon), label); b.hidden = false; b.disabled = false; this.glow = now ?? null;
    return new Promise((done) => { b.onclick = async () => { if (b.disabled) return; b.disabled = true; const enough = await each(++n); if (this.closed) return; b.disabled = false; if (enough) { b.hidden = true; b.onclick = null; this.glow = null; b.classList.remove('now'); done(); } }; });
  }
  /** The button goes away although nobody was done with it. */
  protected unpress() { this.act.hidden = true; this.act.onclick = null; this.glow = null; this.act.classList.remove('now'); }
  private glow: (() => boolean) | null = null;

  /** Signs over things: the player touches one of them. The hero stands still meanwhile; `hint` comes when nobody touches anything for a while. */
  async signs(list: Pin[], hint: string): Promise<string> {
    const el = this.hud.el; this.hud.setPins(list); el.classList.add('choosing'); let quiet = 0, helped = false; const was = this.onTick; this.onTick = (dt) => { was(dt); if ((quiet += dt) > 8 && !helped) { helped = true; this.hud.call(true); this.think(hint); } };
    const id = await new Promise<string>((done) => { this.pick = done; }); this.pick = null; this.onTick = was; el.classList.remove('choosing'); this.hud.call(false); this.hud.setPins([]); this.hud.mentor.close(); return id;
  }
  protected pick: ((id: string) => void) | null = null;

  /** The player is free to walk until the hero stands at the goal. */
  reach(g: Goal): Promise<void> {
    const arrow = h('i', { 'aria-hidden': 'true' }), far = h('small'), el = h('button.sc-goal', { type: 'button', 'data-act': 'goal', 'aria-label': g.sign, onclick: () => { sfx.tap(); this.toGoal(); } }, arrow, h('span', g.text), this.ctx.easy ? null : far); this.hud.top.replaceChildren(el); void el.offsetWidth; el.classList.add('on');
    const [x, y, z] = g.at; this.free(true); this.hud.setPins([{ id: g.id, icon: g.icon, label: g.sign, x, y, z, next: true }]);
    return new Promise((done) => { this.goal = { g, el, arrow, far, done }; });
  }
  /** Things that lie around somewhere: the player walks and looks. A sign comes only near a thing; a touch on the words on top lets the dog lead the way. */
  async seek(text: (left: number) => string, list: Pin[], found: (id: string) => Promise<void>): Promise<void> {
    const { isle } = this, left = [...list]; let shown = '', still = 0;
    while (left.length) {
      const near = () => left.slice().sort((a, b) => gap(isle.body, a) - gap(isle.body, b)), lead = () => { this.quiet = 0; const [q] = near(); void isle.pal.show(q.x, q.z); hear.bark(1); void isle.walk([q]); }, el = h('button.sc-goal', { type: 'button', 'data-act': 'goal', onclick: () => { sfx.tap(); if (!this.busy) lead(); } }, h('span', `🔎 ${text(left.length)}`)); this.hud.top.replaceChildren(el); void el.offsetWidth; el.classList.add('on'); this.free(true); shown = ''; still = 0;
      const was = this.onTick, q = await new Promise<Pin>((done) => {
        this.pick = (id) => { const p = left.find((e) => e.id === id); if (p) void isle.walk([p]); };
        this.onTick = (dt) => { was(dt); const l = near(), close = l.filter((p) => gap(isle.body, p) < 5.5), key = close.map((p) => p.id).join(); if (key !== shown) { shown = key; this.hud.setPins(close.map((p) => ({ ...p, next: true }))); } still = isle.body.speed > 0.3 ? 0 : still + dt; if (still > 14) { still = 0; void isle.pal.show(l[0].x, l[0].z).then(() => hear.bark(2)); } if (gap(isle.body, l[0]) < 1.5) done(l[0]); };
      });
      this.onTick = was; this.pick = null; el.classList.remove('on'); this.free(false); this.hud.setPins([]); left.splice(left.indexOf(q), 1); await found(q.id);
    }
  }
  /** What is left of the way from here, around the building. */
  private rest(g: Goal): Spot2[] { const at = this.isle.body; if (g.from) return g.from(at); const w = onward(g.way, at); return g.block ? [...around(at, w[0], g.block), ...w] : w; }
  private toGoal() { const o = this.goal; if (!o || this.busy) return; this.touched(); void this.isle.walk(this.rest(o.g)); }
  /** Hands off, or back on. */
  free(on: boolean) { this.busy = !on; this.quiet = 0; if (!on) this.isle.steer(0, 0); this.hud.play(on); }

  protected touched() { this.quiet = 0; if (this.helped) { this.helped = 0; this.isle.pal.come(); this.hud.call(false); this.goal?.el.classList.remove('call'); } }
  private tick() {
    const t = this.hud.stage.time, dt = Math.min(0.1, t - this.last), f = this.isle.follow; this.last = t; this.onTick(dt); if (this.glow) this.act.classList.toggle('now', !this.act.disabled && this.glow()); if (this.busy) return;
    const [sx, sy] = this.held; if (sx || sy) f.drag(-sx * dt * 0.42, -sy * dt * 0.42); this.hud.turned(f.yaw);
    const o = this.goal; if (!o) return; const b = this.isle.body, end = o.g.way[o.g.way.length - 1], d = gap(b, end);
    if (d < o.g.reach && b.grounded) { this.goal = null; o.el.classList.remove('on'); this.touched(); this.free(false); this.hud.setPins([]); o.done(); return; }
    o.arrow.style.transform = `rotate(${aim(b, this.rest(o.g)[0], f.yaw).toFixed(0)}deg)`; const m = `${Math.round(d)} m`; if (o.far.textContent !== m) o.far.textContent = m;
    if (b.speed > 0.3) this.quiet = 0; else this.quiet += dt; if (this.helped < HELP.length && this.quiet > HELP[this.helped]) { this.helped++; this.help(this.helped, o.g); }
  }
  private help(n: number, g: Goal) {
    this.hud.call(true); this.goal?.el.classList.add('call'); const pal = this.isle.pal, to = this.rest(g)[0];
    if (n === 1) void pal.show(to.x, to.z).then(() => { if (this.helped && !this.closed) { hear.bark(2); pal.dog.joy(); this.hud.word('Woof!', pal.dog.at.clone().setY(pal.dog.at.y + 0.9)); } }); else this.think(g.hint);
  }
  /** Fell into the sea or from a high rock: a blink, and the hero stands again where it was safe. */
  private async back(why: string) {
    if (this.away || this.busy) return; this.away = true; this.free(false); this.think(why, 2.6); await this.hud.dim(true, 300); const b = this.isle.body, [x, y, z] = b.safe; b.put(x, z, y + 0.1); await this.hud.dim(false, 300); this.away = false; if (!this.closed) this.free(true);
  }
  /** Two fingers or the wheel: nearer and further. */
  private pinch() {
    const c = this.hud.stage.canvas, two = new Map<number, [number, number]>(), f = this.isle.follow; let was = 0; const on = <K extends keyof WindowEventMap>(k: K, fn: (e: WindowEventMap[K]) => void) => { window.addEventListener(k, fn); this.offs.push(() => window.removeEventListener(k, fn)); };
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.busy) f.zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false }); c.addEventListener('pointerdown', (e) => { two.set(e.pointerId, [e.clientX, e.clientY]); was = 0; });
    on('pointermove', (e) => { if (!two.has(e.pointerId)) return; two.set(e.pointerId, [e.clientX, e.clientY]); if (two.size !== 2 || this.busy) return; const [a, b] = [...two.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (was) f.zoom(was / d); was = d; });
    for (const k of ['pointerup', 'pointercancel'] as const) on(k, (e) => { two.delete(e.pointerId); was = 0; });
  }
  /** Something good happened: a small sound that says so. */
  well() { sfx.right(); }
  end() { if (this.closed) return; this.closed = true; this.busy = true; for (const f of this.offs) f(); this.hud.destroy(); }
}
