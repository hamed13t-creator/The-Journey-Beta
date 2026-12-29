/**
 * Playing in a place on the stage: walking with the pad or by tapping, the big button for what is near, the signs, and
 * help when the player is quiet (first the dog, then a thought, then the radio).
 * What can be done, and what it does, comes from the part of the story that is running.
 */
import * as THREE from 'three';
import { h } from '../game/dom';
import type { Look } from '../island/people';
import type { Tale } from '../story/tale';
import type { Skill, Stage as AgeStage } from '../island/placement';
import { heroIs, type Who } from '../island/mentor';
import { sfx } from '../island/sfx';
import { Hud } from './hud';
import { hear } from './sound';
import type { Place } from './place';

/** Who plays, and how. */
export interface PlayCtx {
  host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; age: number; stage: AgeStage;
  noticed: (skill: Skill, ok: boolean) => void; tale: () => Tale; tell: (t: Partial<Tale>) => void; /** The layer for a whole page over the scene. */ pages: HTMLElement; /** Other clothes were chosen: keep them. */ wear: (look: Look) => void;
}
export interface Doable { id: string; icon: string; label: string; x: number; y: number; z: number; stand?: [number, number]; next?: boolean; /** A way out: it is enough to walk there, so near (metres). */ walk?: number }
export interface Nudge { x: number; z: number; think: string; radio: string }

export class Play<P extends Place, C extends PlayCtx = PlayCtx> {
  readonly hud: Hud;
  /** The part of the story that runs now. */
  list: () => Doable[] = () => []; act: (id: string) => Promise<void> = async () => {}; help: () => Nudge | null = () => null;
  /** A second button that is there while something is carried (put the mattress down here). */
  put: { label: string; go: () => Promise<void> } | null = null;
  /** Quiet seconds before the dog, a thought and the radio (or whoever stands next to the hero) help. */
  helpAfter = [13, 26, 44];
  /** Where the hero is now: in the set of this play, or for a while somewhere else (down in the store). */
  private here: Place;
  private busy = true; private held: [number, number] = [0, 0]; private quiet = 0; private helped = 0; private putBtn: HTMLButtonElement; private now: Doable[] = []; /** Ways out that the hero has been away from; whoever comes in through a door does not go out again at once. */ private ready = new Set<string>(); private lastT = 0; protected closed = false; private part = 0;

  constructor(readonly ctx: C, readonly set: P, ground: 'wood' | 'sand' = 'wood') {
    heroIs(ctx.name, ctx.look, ctx.dog); this.here = set;
    this.hud = new Hud(ctx.host, { steer: (x, y) => { this.touched(); if (!this.busy) this.here.steer(x, y); }, use: (id) => void this.use(id), ...(set.canTurn ? { eyes: { slide: (x, y) => { this.held = [x, y]; }, turn: (d) => { this.touched(); this.here.turn((d * Math.PI) / 180, 0); }, north: () => this.here.straight(), zoom: () => {} } } : {}) }, ctx.voice, ctx.easy);
    this.putBtn = h('button.sc-put', { type: 'button', hidden: true, onclick: () => { sfx.tap(); void this.run(async () => { await this.put?.go(); }); } }) as HTMLButtonElement; this.hud.el.append(this.putBtn);
    this.settle(set, ground); this.hud.stage.show(set); const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); };
    this.hud.play(false);
  }
  private settle(place: Place, ground: 'wood' | 'sand') {
    place.onStep = () => hear.step(ground);
    place.onTap = (at) => { this.touched(); if (this.busy) return; const hit = this.now.find((d) => Math.hypot(d.x - at.x, d.z - at.z) < 0.55); if (hit) void this.use(hit.id); else void this.here.walk(at.x, at.z); };
  }
  /** Go on in another place while this one waits. Call `back` afterwards: it frees that place. */
  enter(place: Place, ground: 'wood' | 'sand' = 'wood') { this.settle(place, ground); this.here = place; this.hud.stage.show(place, true); }
  back() { const other = this.here; if (other === this.set) return; this.here = this.set; this.hud.stage.show(this.set, true); other.dispose(); }
  get easy() { return this.ctx.easy; }

  /* ---- the loop ---- */
  protected touched() { this.quiet = 0; if (this.helped) { this.helped = 0; this.hud.call(false); this.here.dogFree(); } }
  private tick() {
    const t = performance.now() / 1000, dt = Math.min(0.2, t - this.lastT); this.lastT = t; if (this.set.canTurn) this.hud.turned(this.here.yaw); if (this.busy) return; const [ex, ey] = this.held; if (ex || ey) this.here.drag(-ex * dt * 0.42, -ey * dt * 0.42);
    const p = this.here.hero.at; let best: Doable | null = null, bd = 1.15;
    for (const d of this.now) { const [x, z] = d.stand ?? [d.x, d.z], k = Math.hypot(x - p.x, z - p.z) - (d.next ? 0.15 : 0); if (k < bd) { bd = k; best = d; } }
    this.hud.setNear(best);
    for (const d of this.now) if (d.walk) { const [x, z] = d.stand ?? [d.x, d.z], k = Math.hypot(x - p.x, z - p.z); if (k > d.walk + 0.4) this.ready.add(d.id); else if (k < d.walk && this.ready.delete(d.id)) { void this.use(d.id); return; } }
    this.quiet += dt; if (this.helped < this.helpAfter.length && this.quiet > this.helpAfter[this.helped]) { this.helped++; this.assist(this.helped); }
  }
  private assist(n: number) {
    const w = this.help(); if (!w) return; this.hud.call(true);
    if (n === 1) { if (this.here.withDog) void this.here.dogTo(w.x, w.z, true).then(() => { if (this.helped) { hear.bark(2); this.hud.word('Woof!', this.over(this.here.dog.at, 0.8)); this.here.dog.joy(); } }); }
    else if (n === 2) void this.hud.mentor.note('hero', w.think); else void this.hud.mentor.note('mira', w.radio);
  }
  over(p: THREE.Vector3, y: number) { return new THREE.Vector3(p.x, p.y + y, p.z); }

  /** Show what can be done now. */
  refresh() { this.now = this.closed ? [] : this.list(); this.hud.setPins(this.busy ? [] : this.now); this.putBtn.hidden = this.busy || !this.put; if (this.put) this.putBtn.textContent = this.put.label; }
  /** The player may act (true), or something plays (false). */
  free(on: boolean) { this.busy = !on; this.set.theirs = this.here.theirs = on; this.quiet = 0; if (!on) this.here.steer(0, 0); this.hud.play(on); this.refresh(); }
  /** The next part of the story begins with the player's hands off; whatever still ran in the part before gives nothing back. */
  begin() { this.part++; this.list = () => []; this.act = async () => {}; this.help = () => null; this.put = null; this.here.dogFree(); this.free(false); }
  /** Do something with the player's hands off, then give the controls back. */
  async run(f: () => Promise<void>) { if (this.busy) return; const part = this.part; this.touched(); this.free(false); try { await f(); } finally { if (!this.closed && part === this.part) { this.hud.mentor.close(); this.here.dogFree(); this.free(true); } } }
  private async use(id: string) {
    const d = this.now.find((q) => q.id === id); if (!d || this.busy) return;
    await this.run(async () => { await this.goTo(d); await this.act(id); });
  }
  private async goTo(d: Doable) {
    const p = this.here.hero.at, [x, z] = d.stand ?? [d.x, d.z], dx = p.x - x, dz = p.z - z, len = Math.hypot(dx, dz);
    if (d.stand ? len > 0.3 : len > 0.62) { const k = d.stand ? 0 : 0.42 / len; await Promise.race([this.here.walk(x + dx * k, z + dz * k), this.wait(9)]); }
    this.here.hero.face(d.x, d.z); await this.wait(0.25);
  }

  /* ---- words ---- */
  say(who: Who, text: string, buttons = ['▸']) { return this.hud.mentor.say(who, text, buttons); }
  think(text: string) { return this.hud.mentor.note('hero', text); }
  /** The player tapped a sign to hear what it is. While something plays, its own words matter more: a question must not vanish. */
  tell(text: string) { if (!this.busy) { this.touched(); void this.think(text); } }
  /** Two ways to say it: short for the youngest, the real thing for the others. */
  by(short: string, full: string) { return this.easy ? short : full; }
  wait(s: number) { return this.hud.stage.wait(s); }
  /** Seconds since the scene opened; it stands still when the scene does. */
  get clock() { return this.hud.stage.time; }
  end() { if (this.closed) return; this.closed = true; this.busy = true; if (this.here !== this.set) this.set.dispose(); this.hud.destroy(); }
  get over12() { return this.ctx.age >= 12; }
}
