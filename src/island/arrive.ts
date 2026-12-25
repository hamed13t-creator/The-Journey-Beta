/**
 * The way into the game: the favour, the crossing, the evening on which the boat lands, and the first night in the old house.
 * Each part is loaded when it begins; the island is closed while another scene is on the stage. It is saved after
 * every part (and inside the house after everything that was done), so the player always goes on where they stopped.
 */
import { h } from '../game/dom';
import type { CrossingCtx } from '../crossing';
import type { Isle } from './isle';
import { reveal } from './explore';
import { heroIs, type Mentor } from './mentor';
import { HERO0, normLook } from './people';
import { startPoint } from './placement';
import { whoAreYou } from './setup';
import { DOOR, LIGHT, N, idx } from './world';
import { rainsOn, type DayReport } from './farm';
import { hear } from '../stage/sound';
import { litTheLamp, nextPart, nextSecond, northWaits } from '../firstday/day';
import { afterPart, type Story } from '../story/save';
import type { RepairId } from '../story/repairs';
import { afterTheDays, lightOverTheIsland, repaired, showRepaired } from './repaired';
import type { Ambience } from '../stage/sound';

/** What runs on the stage now: it can be silenced, and closed early. */
export interface Scene { mentor: Mentor; air?: Ambience; end(): void; /** The running play itself, for the robot player. */ of?: unknown }
export interface Doors { open(): void; close(): void }

export class Arrival {
  /** The scenes lie over the island, under the pages for grown-ups. */
  readonly el = h('div.is-scenes', h('div.is-black'));
  scene: Scene | null = null;
  private black = this.el.firstElementChild as HTMLElement;
  constructor(private g: Isle, private island: Doors, private grownUps: () => void) {}

  /** The voice or the sound was switched. */
  switched() { const { profile: p } = this.g; if (!this.scene) return; this.scene.mentor.voice = p.voice; if (!p.voice) this.scene.mentor.hush(); if (p.sound) this.scene.air?.again(); else this.scene.air?.hush(); }
  end() { this.scene?.end(); this.scene = null; }
  /** Night falls over the picture, or it lifts. */
  private dark(on: boolean, ms = 900): Promise<void> { this.black.style.transitionDuration = `${ms}ms`; void this.black.offsetWidth; this.black.classList.toggle('on', on); return new Promise((r) => setTimeout(r, ms + 30)); }
  private menu() { return h('button.is-chip.sc-menu', { type: 'button', 'aria-label': 'Parents and sound', onclick: this.grownUps }, '👪'); }

  /** Play whatever comes before the open island. */
  async run(): Promise<void> {
    const { g } = this;
    for (;;) {
      const p = g.profile, look = normLook(p.look ?? HERO0); heroIs(g.name(), look);
      if (p.step === 'free') { if (g.story.riddle === 'understood' && !northWaits(g.story.day)) return; this.next(g.story.riddle === 'open' ? 'house' : 'day'); continue; }        // a save from before the first day was built
      if (p.step === 'profile') { await whoAreYou({ root: g.pages, profile: () => g.profile, save: g.setProfile, grownUps: this.grownUps }); continue; }
      const base = { host: this.el, look, name: g.name(), dog: g.dog(), voice: p.voice, easy: g.easy(), stage: g.stage(), noticed: g.noticed };
      const menu = this.menu(); this.el.append(menu);
      this.island.close(); this.black.classList.add('on');
      try { await this.play(p.step, base); } catch (e) { console.error(e); this.lost(); return new Promise(() => {}); }
      this.scene = null; menu.remove();
      if (g.profile.step === 'free') { this.island.open(); void this.dark(false, 1600); await g.run(() => lightOverTheIsland(g)); }
    }
  }
  /** One part of the story on the stage. Its code comes over the network the first time. */
  private async play(step: Isle['profile']['step'], base: CrossingCtx): Promise<void> {
    const { g } = this;
    if (step === 'favour') { const { favour } = await import('../favour'); await favour(base, (f) => { this.scene = f; }); this.next('sea'); return; }
    if (step === 'sea') { const { crossing } = await import('../crossing'); await crossing(base, (c) => { this.on(c); void import('../landing').then((m) => m.warm(), () => { /* asked for again on arrival */ }); }); this.next('shore'); return; }
    if (step === 'shore') { const { landing } = await import('../landing'); await landing({ ...base, age: g.age() }, (l) => this.on(l)); this.next('house'); return; }
    if (step === 'house') {
      if (g.story.riddle === 'open') { const { firstNight } = await import('../house'); await firstNight({ ...base, age: g.age(), ...this.rooms() }, (h2) => this.on(h2)); this.black.classList.add('on'); await this.memory(base); }
      await this.inHouse(base, true); this.next('day'); return;
    }
    const days = () => ({ ...base, age: g.age(), ...this.rooms(), day: g.story.day, saveDay: (n: number) => g.setStory(afterPart(g.story, n)) });
    if (nextPart(g.story.day)) { const { firstDay } = await import('../firstday'); await firstDay(days(), (o) => this.on(o)); this.black.classList.add('on'); }
    if (nextSecond(g.story.day)) { const { secondDay } = await import('../secondday'); await secondDay(days(), (o) => this.on(o)); this.black.classList.add('on'); }
    const { thirdDay } = await import('../thirdday'); await thirdDay(days(), (o) => this.on(o)); this.wake();
  }
  /** What the rooms of the old house need to know, and what they save. */
  private rooms() { const { g } = this; return { night: g.story.night, morning: g.story.morning, saveNight: (night: Story['night']) => g.setStory({ night }), saveMorning: (morning: Story['morning']) => g.setStory({ morning }) }; }
  /** Walk through the rooms by day. Whoever touches the empty nail falls into the memory, and wakes up under the same nail. */
  private async inHouse(base: CrossingCtx, after = false): Promise<void> {
    const { g } = this, { visitHouse } = await import('../house');
    while (await visitHouse({ ...base, age: g.age(), ...this.rooms(), wet: rainsOn(g.farm.day), dry: g.story.done.includes('roof'), shut: g.story.shut, saveShut: () => g.setStory({ shut: true }), riddle: g.story.riddle, after }, (v) => this.on(v)) === 'nail') { this.black.classList.add('on'); await this.memory(base); after = true; }
    this.black.classList.add('on');
  }
  private async memory(base: CrossingCtx): Promise<void> {
    const { g } = this, { remember } = await import('../memory'); await remember({ ...base, age: g.age() }, (m) => this.on(m)); if (g.story.riddle === 'open') g.setStory({ riddle: 'remembered' });
  }
  /** A part could not be opened, most often because the network went away before the phone had the whole game. Everything played so far is saved. */
  private lost() {
    this.end(); this.g.pages.append(h('div.ob-page', { role: 'alert' }, h('div.ob-card.center', h('h2', '🌊 The next part did not arrive'), h('p', 'Is this phone connected to the internet? Everything you did is saved.'),
      h('button.ob-btn.go', { type: 'button', 'data-act': 'try-again', onclick: () => location.reload() }, 'Try again ▸'))));
  }
  /** Later days: into the old house or the tower, and out again. The island is taken down meanwhile, and stands again at the door. */
  async visit(to: 'house' | 'tower' = 'house'): Promise<void> {
    const { g } = this, p = g.profile, look = normLook(p.look ?? HERO0), menu = this.menu(), out = to === 'house' ? DOOR : { x: LIGHT.x, z: LIGHT.z + 1 }, base = { host: this.el, look, name: g.name(), dog: g.dog(), voice: p.voice, easy: g.easy(), stage: g.stage(), noticed: g.noticed };
    const play = await (to === 'house' ? Promise.all([import('../house'), import('../memory')]).then(() => () => this.inHouse(base)) : import('../repairs').then((m) => m.loadTower()).then((tower) => () => tower({ ...base, age: g.age() }, (t) => this.on(t), litTheLamp(g.story.day)))).catch((e: unknown) => { console.error(e); return null; });
    if (!play) { g.say('The door is stuck. Is this phone connected to the internet?'); return; }
    hear.creak(1.1); await this.dark(true, 500); this.island.close(); this.el.append(menu); heroIs(g.name(), look);
    try { await play(); } finally { this.scene = null; menu.remove(); this.island.open(); g.walk.stand(idx(out.x, out.z), [out.x, out.z + 2]); void this.dark(false, 700); }
  }
  /** One repair on the stage. What it changed is on the island when the picture comes back. */
  async repair(id: RepairId): Promise<void> {
    const { g } = this, p = g.profile, look = normLook(p.look ?? HERO0), menu = this.menu(), play = await import('../repairs').then((m) => m.loadRepair(id)).catch((e: unknown) => { console.error(e); return null; });
    if (!play) { g.say('The tools did not arrive. Is this phone connected to the internet?'); return; }
    await this.dark(true, 500); this.island.close(); this.el.append(menu); heroIs(g.name(), look); let good = false, night: DayReport | null = null;
    try { good = await play({ host: this.el, look, name: g.name(), dog: g.dog(), voice: p.voice, easy: g.easy(), stage: g.stage(), age: g.age(), noticed: g.noticed, part: g.story.tower, savePart: (tower) => g.setStory({ tower }) }, (r) => this.on(r)); if (good) night = repaired(g, id); }
    finally { this.scene = null; menu.remove(); this.island.open(); void this.dark(false, 900); }
    if (night) await showRepaired(g, id, night);
  }
  private on(p: { hud: { mentor: Mentor; air: Ambience }; end(): void }) { p.hud.mentor.voice = this.g.profile.voice; this.scene = { mentor: p.hud.mentor, air: p.hud.air, end: () => p.end(), of: p }; }
  private next(step: Isle['profile']['step']) { this.scene = null; this.g.setProfile({ ...this.g.profile, step }); }
  /** The morning after the first three days: a dry bed, clear water, a light that turned all night, and an island to look at. */
  private wake() {
    const { g } = this, p = g.profile, at = idx(DOOR.x, DOOR.z), pier = g.terrain.boat, was = g.quest.waterDone && g.items.some((q) => q.kind === 'shed') /* was out here before the third day was built */, shore = reveal(g.quest.fog, pier % N, (pier / N) | 0, 5.4), lit = reveal(reveal(shore.fog, LIGHT.x, LIGHT.z, 3.4).fog, DOOR.x, DOOR.z, 5);     // what was seen on the evening before
    g.setQuest({ ...g.quest, at, fog: lit.fog, shelter: g.quest.shelter || 1, boiled: true, fireLit: true, fedDay: g.farm.day }); if (!was) afterTheDays(g);
    g.setProfile({ ...p, start: p.start ?? startPoint(p.age ?? 8, p.runs, p.grade, new Date(), p.band), step: 'free' });
  }
}
