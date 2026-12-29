/**
 * Free on the island: the player goes where they like, things to do are wherever the hero comes near, and the day goes
 * from morning to dusk while they play. A tap finds the way around houses and trees by itself.
 */
import { Outside } from '../firstday/outside';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import type { Pin } from '../stage/hud';
import { aim, gap } from '../terrain/heading';
import type { OpenIsland } from '../terrain/island';
import { DAY, DUSK, LATE, MORNING, type Hour } from '../terrain/mood';
import { search } from '../terrain/path';
import { PIER, type Spot2 } from '../terrain/places';
import type { RoamCtx } from '../terrain/roam';
import type { Sailboat } from '../crossing/sailboat';
import { NEEDS } from '../thirdday/mending';
import { mended } from '../thirdday/shore';
import type { Free } from './free';
import { boatSwims } from '../firstday/day';
import { closed } from './places';

export interface Zone extends Pin { /** Where the hero stands for it. */ stand: Spot2; /** From how near it can be done, and from how far its sign is seen (metres). */ near?: number; far?: number; /** An open door: no sign, it is enough to walk there, so near (metres). `shut`: why the hero does not go in now. */ walk?: number; shut?: [string, string] }
export interface Aim { icon: string; text: string; /** Where it can be done (null = nowhere special). */ to: Spot2 | null; hint: string }
/** Seconds that a day lasts for somebody who only walks about; everything they do takes its time as well. */
const LONG = 600;
const HOURS: [number, Hour][] = [[0, MORNING], [0.28, DAY], [0.62, DAY], [0.84, LATE], [1, DUSK]];

export class Wander extends Outside {
  private zones: () => Zone[] = () => []; private now: Zone[] = []; private wish: () => Aim | null = () => null; private done: ((id: string) => void) | null = null; private slow = 0; private painted = -1; private asked = 0; private trip = 0; /** Doors that the hero has been away from; whoever comes out does not go in again at once. */ private ready = new Set<string>();
  private arrow = h('i', { 'aria-hidden': 'true' }); private words = h('span'); private far = h('small'); private chip = h('button.sc-goal', { type: 'button', 'data-act': 'goal', onclick: () => { sfx.tap(); this.toWish(); } }, this.arrow, this.words, this.far);
  private sun = h('div.fd-sun', { 'aria-hidden': 'true' }, h('i'));
  /** The boat that was mended, tied up at the pier. */ readonly boat: Sailboat;
  /** While the story runs, it says how late it is, and the day does not go by. */
  constructor(ctx: RoamCtx & { day: number }, isle: OpenIsland, public free1: Free, private keep: (f: Free) => void, private still: Hour | null = null, open = true) {
    super(ctx, isle, still ?? MORNING, open); this.boat = mended(!!NEEDS[ctx.tale().boat].hole).furl(); isle.not = closed(free1.bridge); this.hud.top.append(this.chip); if (!still) this.hud.side.append(this.sun); this.hud.el.classList.add('wander');
    const swims = boatSwims({ day: ctx.day, tale: ctx.tale() }); this.berth.group.visible = !swims; this.boat.obj.visible = swims; this.boat.obj.position.set(PIER.x + 2.15, 0.02, 104.2); this.boat.obj.rotation.order = 'YXZ'; isle.scene.add(this.boat.obj); isle.onFence = () => this.think(isle.body.z < -70 ? this.by('To the north only by boat!', 'Too steep. To the north side it only goes by sea.') : this.by(...this.stay));
    isle.onTap = (at) => { if (this.busy) return; this.touched(); const z = this.now.find((q) => gap(at, q) < 1.8); if (z) void this.go(z.id); else void this.along(at); };
    const was = this.onTick; this.onTick = (dt) => { was(dt); this.pass(dt); const s = this.clock, b = this.boat.obj; b.position.y = 0.02 + Math.sin(s * 1.9) * 0.04; b.rotation.set(Math.sin(s * 1.7) * 0.017, Math.PI + 0.05, Math.sin(s * 1.35) * 0.024); };
  }
  get f() { return this.free1; }
  /** Something has changed: it is saved at once. */
  save(more: Partial<Free>) { this.free1 = { ...this.free1, ...more }; this.keep(this.free1); }
  /** So many parts of a day go by. */
  spend(k: number) { if (!this.still) this.free1 = { ...this.free1, time: Math.min(1, this.free1.time + k) }; }

  /** The player is free until something is chosen: a sign that was touched, or the big button beside a thing. */
  choose(zones: () => Zone[], wish: () => Aim | null): Promise<string> {
    this.zones = zones; this.wish = wish; this.slow = 0; this.asked = 0; this.pick = (id) => void this.go(id); this.free(true); this.look(); this.keep(this.free1);
    return new Promise((done) => { this.done = (id) => { this.done = null; this.trip++; void this.isle.walk([]); this.pick = null; this.chip.classList.remove('on'); this.free(false); this.hud.setPins([]); done(id); }; });
  }
  private near(z: Zone) { return gap(this.isle.body, z.stand) < (z.near ?? 1.7); }
  private async go(id: string) { const z = this.now.find((q) => q.id === id); if (!z || !this.done) return; this.touched(); if (this.near(z)) { this.enterBy(z); return; } if ((await this.along(z.stand)) && this.near(z)) this.enterBy(z); }
  private enterBy(z: Zone) { this.ready.delete(z.id); if (z.shut) this.think(this.by(...z.shut), 3.5); else this.done?.(z.id); }
  private toWish() { const w = this.wish(); if (!w?.to || this.busy) { if (w) this.think(w.hint, 4); return; } this.touched(); const z = this.now.find((q) => gap(q.stand, w.to!) < 0.5); if (z) void this.go(z.id); else void this.along(w.to); }
  /** Walk there by the way that a person would take. A long search goes on over several pictures; false when something else was chosen meanwhile. */
  async along(to: Spot2): Promise<boolean> {
    const b = this.isle.body, mine = ++this.trip, s = search(this.isle.ground, { x: b.x, z: b.z }, b.y, to, this.isle.not ?? undefined); let n = s.next(); while (!n.done) { await this.wait(0); if (mine !== this.trip) return false; n = s.next(); }
    return (await this.isle.walk(n.value ?? [to])) && mine === this.trip;
  }

  private look() {
    const at = this.isle.body; this.now = this.zones(); const seen = this.now.filter((z) => z.next || (!z.walk && gap(at, z.stand) < (z.far ?? 34))); this.hud.setPins(seen);
    let best: Zone | null = null, bd = Infinity; for (const z of this.now) { if (z.walk && (z.shut || this.ready.has(z.id))) continue; const d = gap(at, z.stand) / (z.near ?? 1.7); if (d < 1 && d < bd) { bd = d; best = z; } } this.hud.setNear(best);
    const w = this.wish(); this.chip.classList.toggle('on', !!w); if (w) { const t = `${w.icon} ${w.text}`; if (this.words.textContent !== t) this.words.textContent = t; this.arrow.hidden = !w.to; this.far.hidden = !w.to || this.ctx.easy; }
  }
  private pass(dt: number) {
    if (!this.busy) this.spend(dt / LONG); const t = this.f.time; if (!this.still && Math.abs(t - this.painted) > 0.004) { this.painted = t; const i = Math.max(1, HOURS.findIndex(([k]) => k >= t)), [a, b] = [HOURS[i - 1], HOURS[i]]; this.isle.hour(a[1], b[1], (t - a[0]) / (b[0] - a[0])); this.sun.style.setProperty('--day', t.toFixed(3)); this.hud.air.set({ birds: 0.8 * (1 - t * 0.6), wind: 0.12, sea: 0.4 }); }
    if (this.busy || !this.done) return; if ((this.slow -= dt) <= 0) { this.slow = 0.2; this.look(); }
    const w = this.wish(), b = this.isle.body; for (const z of this.now) if (z.walk) { const d = gap(b, z.stand); if (d > z.walk + 0.5) this.ready.add(z.id); else if (d < z.walk && this.ready.has(z.id)) { this.enterBy(z); if (!this.done) return; } }
    if (w?.to) { this.arrow.style.transform = `rotate(${aim(b, w.to, this.isle.follow.yaw).toFixed(0)}deg)`; const m = `${Math.round(gap(b, w.to))} m`; if (this.far.textContent !== m) this.far.textContent = m; }
    if (b.speed > 0.3) this.quiet = 0; else if ((this.quiet += dt) > 24 + this.asked * 30 && w) { this.asked++; this.think(w.hint, 4.5); this.chip.classList.add('call'); setTimeout(() => this.chip.classList.remove('call'), 3000); }
  }
}
