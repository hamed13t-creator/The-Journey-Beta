/**
 * Playing in the old house: walking with the pad or by tapping, the big button for what is near, the signs, the needs
 * at the top, and help when the player is quiet (first the dog, then a thought, then the radio).
 * What can be done, and what it does, comes from the scene that is running (nightplay.ts, morningplay.ts).
 */
import * as THREE from 'three';
import { h } from '../game/dom';
import type { Look } from '../island/people';
import type { Skill, Stage as AgeStage } from '../island/placement';
import { heroIs, type Who } from '../island/mentor';
import { Hud } from '../stage/hud';
import { hear } from '../stage/sound';
import { Inside } from './inside';
import { drip, type DripId } from './leaks';
import type { Night } from './night';
import type { Morning } from './morning';

export interface HouseCtx {
  host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; age: number; stage: AgeStage;
  night: Night; saveNight: (n: Night) => void; morning: Morning; saveMorning: (m: Morning) => void;
  noticed: (skill: Skill, ok: boolean) => void;
}
export interface Doable { id: string; icon: string; label: string; x: number; y: number; z: number; stand?: [number, number]; next?: boolean }
export interface Nudge { x: number; z: number; think: string; radio: string }
/** Quiet seconds before the dog, a thought and the radio help. */
const HELP = [13, 26, 44];

export class HousePlay {
  readonly hud: Hud; readonly inside: Inside; readonly needs = h('div.sc-needs');
  /** The scene that runs now. */
  list: () => Doable[] = () => []; act: (id: string) => Promise<void> = async () => {}; help: () => Nudge | null = () => null;
  /** A second button that is there while something is carried (put the mattress down here). */
  put: { label: string; go: () => Promise<void> } | null = null;
  private busy = true; private quiet = 0; private helped = 0; private putBtn: HTMLButtonElement; private now: Doable[] = []; private lastT = 0; private closed = false; private part = 0;

  constructor(readonly ctx: HouseCtx) {
    heroIs(ctx.name, ctx.look);
    this.hud = new Hud(ctx.host, { steer: (x, y) => { this.touched(); if (!this.busy) this.inside.steer(x, y); }, use: (id) => void this.use(id) }, ctx.voice, ctx.easy);
    this.putBtn = h('button.sc-put', { type: 'button', hidden: true, onclick: () => void this.run(async () => { await this.put?.go(); }) }) as HTMLButtonElement; this.hud.el.append(this.putBtn);
    this.hud.top.append(this.needs);
    this.inside = new Inside(ctx.look);
    this.inside.onStep = () => hear.step('wood'); this.inside.onWindow = () => hear.creak(0.6);
    this.inside.drips.onDrop = (d) => this.dropped(d);
    this.inside.onTap = (at) => { this.touched(); if (this.busy) return; const hit = this.now.find((d) => Math.hypot(d.x - at.x, d.z - at.z) < 0.55); if (hit) void this.use(hit.id); else void this.inside.walk(at.x, at.z); };
    this.hud.stage.show(this.inside); const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); };
    this.hud.play(false);
  }
  get easy() { return this.ctx.easy; }

  /** A drop falls: its sound tells what it hit, and it is louder when the hero is near. */
  private dropped(d: DripId) {
    const q = drip(d), pot = this.inside.potUnder(d), far = Math.hypot(this.inside.hero.at.x - q.x, this.inside.hero.at.z - q.z), vol = Math.max(0.12, 1 - far / 6), k = this.level[d] ?? 0;
    if (pot) hear.drop(k > 0.04 ? 'water' : 'tin', pot === 'bucket' ? 1 : pot === 'stewpot' ? 0.6 : 0.25, k, vol); else hear.drop('wood', 0.5, 0, vol);
    if (pot) { this.level[d] = Math.min(0.5, k + 0.006); this.inside.setWater(pot, this.level[d]!); }
    if (this.words && far < 3.2 && Math.random() < 0.5) this.hud.word(pot ? 'ping' : 'plic', new THREE.Vector3(q.x + 0.15, 0.55, q.z), { cold: true, ms: 650 });
  }
  /** How full the pots look tonight (0..1); the true amounts come in the morning. */
  readonly level: Partial<Record<DripId, number>> = {}; words = true;

  /* ---- the loop ---- */
  private touched() { this.quiet = 0; if (this.helped) { this.helped = 0; this.hud.call(false); this.inside.dogFree(); } }
  private tick() {
    const t = performance.now() / 1000, dt = Math.min(0.2, t - this.lastT); this.lastT = t; if (this.busy) return;
    const p = this.inside.hero.at; let best: Doable | null = null, bd = 1.15;
    for (const d of this.now) { const [x, z] = d.stand ?? [d.x, d.z], k = Math.hypot(x - p.x, z - p.z) - (d.next ? 0.15 : 0); if (k < bd) { bd = k; best = d; } }
    this.hud.setNear(best);
    this.quiet += dt; if (this.helped < HELP.length && this.quiet > HELP[this.helped]) { this.helped++; this.assist(this.helped); }
  }
  private assist(n: number) {
    const w = this.help(); if (!w) return; this.hud.call(true);
    if (n === 1) void this.inside.dogTo(w.x, w.z, true).then(() => { if (this.helped) { hear.bark(2); this.hud.word('Woof!', this.over(this.inside.dog.at, 0.8)); this.inside.dog.joy(); } });
    else if (n === 2) void this.hud.mentor.note('hero', w.think); else void this.hud.mentor.note('mira', w.radio);
  }
  over(p: THREE.Vector3, y: number) { return new THREE.Vector3(p.x, y, p.z); }

  /** Show what can be done now. */
  refresh() { this.now = this.closed ? [] : this.list(); this.hud.setPins(this.busy ? [] : this.now); this.putBtn.hidden = this.busy || !this.put; if (this.put) this.putBtn.textContent = this.put.label; }
  /** The player may act (true), or something plays (false). */
  free(on: boolean) { this.busy = !on; this.quiet = 0; if (!on) this.inside.steer(0, 0); this.hud.play(on); this.refresh(); }
  /** The next part of the story begins with the player's hands off; whatever still ran in the part before gives nothing back. */
  begin() { this.part++; this.list = () => []; this.act = async () => {}; this.help = () => null; this.put = null; this.inside.dogFree(); this.free(false); }
  /** Do something with the player's hands off, then give the controls back. */
  async run(f: () => Promise<void>) { if (this.busy) return; const part = this.part; this.touched(); this.free(false); try { await f(); } finally { if (!this.closed && part === this.part) { this.hud.mentor.close(); this.inside.dogFree(); this.free(true); } } }
  private async use(id: string) {
    const d = this.now.find((q) => q.id === id); if (!d || this.busy) return;
    await this.run(async () => { await this.goTo(d); await this.act(id); });
  }
  private async goTo(d: Doable) {
    const p = this.inside.hero.at, [x, z] = d.stand ?? [d.x, d.z], dx = p.x - x, dz = p.z - z, len = Math.hypot(dx, dz);
    if (d.stand ? len > 0.3 : len > 0.62) { const k = d.stand ? 0 : 0.42 / len; await Promise.race([this.inside.walk(x + dx * k, z + dz * k), this.wait(9)]); }
    this.inside.hero.face(d.x, d.z); await this.wait(0.25);
  }

  /* ---- words ---- */
  say(who: Who, text: string, buttons = ['▸']) { return this.hud.mentor.say(who, text, buttons); }
  think(text: string) { return this.hud.mentor.note('hero', text); }
  /** The player tapped a sign to hear what it is. While something plays, its own words matter more: a question must not vanish. */
  tell(text: string) { if (!this.busy) { this.touched(); void this.think(text); } }
  /** Two ways to say it: short for the youngest, the real thing for the others. */
  by(short: string, full: string) { return this.easy ? short : full; }
  wait(s: number) { return this.hud.stage.wait(s); }
  end() { if (this.closed) return; this.closed = true; this.busy = true; this.hud.destroy(); }
  get over12() { return this.ctx.age >= 12; }
}
