/**
 * The way through the game: the night of the stars and the favour, the crossing, the evening on which the boat lands, the first night, and the days on
 * the island. Each part is loaded when it begins, and saved when it is over: the player always goes on where they stopped.
 */
import { h } from '../game/dom';
import type { CrossingCtx } from '../crossing';
import type { Isle } from './isle';
import { heroIs, type Mentor } from './mentor';
import { HERO0, normLook } from './people';
import { whoAreYou } from './setup';
import { litTheLamp, nextPart, ofSecond, type FirstPart } from '../firstday/day';
import type { DayCtx } from '../firstday';
import { did } from '../story/tale';
import type { Ambience } from '../stage/sound';

/** What runs on the stage now: it can be silenced, and closed early. */
export interface Scene { mentor: Mentor; air?: Ambience; end(): void; /** The running play itself, for the robot player. */ of?: unknown }

export class Arrival {
  /** The scenes lie under the pages. */
  readonly el = h('div.is-scenes', h('div.is-black'));
  scene: Scene | null = null;
  constructor(private g: Isle, private menu: () => void) {}

  /** The voice or the sound was switched. */
  switched() { const { profile: p } = this.g; if (!this.scene) return; this.scene.mentor.voice = p.voice; if (!p.voice) this.scene.mentor.hush(); if (p.sound) this.scene.air?.again(); else this.scene.air?.hush(); }

  async run(): Promise<never> {
    const { g } = this; this.el.append(h('button.is-chip.sc-menu', { type: 'button', 'data-act': 'menu', 'aria-label': 'Menu', onclick: this.menu }, '☰')); (this.el.firstElementChild as HTMLElement).classList.add('on');
    for (;;) {
      if (g.profile.step === 'profile') { await whoAreYou({ root: g.pages, profile: () => g.profile, save: g.setProfile }); continue; }
      heroIs(g.name(), normLook(g.profile.look ?? HERO0));
      try { await this.play(g.profile.step); } catch (e) { console.error(e); this.lost(); return new Promise(() => {}); }
      this.scene = null;
    }
  }
  /** What the hero wears. The sea has taken the cap; it comes back in the calm days. */
  private look() { const { g } = this, l = normLook(g.profile.look ?? HERO0); return l.hat === 'cap' && !did(g.story.tale, 'cap') && ['shore', 'house', 'day', 'free'].includes(g.profile.step) ? { ...l, hat: 'none' } : l; }
  /** What every scene needs to know about the player, as it is now. */
  private base(): CrossingCtx { const { g } = this, p = g.profile; return { host: this.el, look: this.look(), name: g.name(), dog: g.dog(), voice: p.voice, easy: g.easy(), stage: g.stage(), noticed: g.noticed, tale: () => g.story.tale, tell: (t) => g.setStory({ tale: t }) }; }
  private days(): DayCtx { const { g } = this; return { ...this.base(), age: g.age(), night: g.story.night, morning: g.story.morning, saveNight: (night) => g.setStory({ night }), saveMorning: (morning) => g.setStory({ morning }), day: g.story.day, saveDay: (day) => g.setStory({ day }), pages: g.pages, wear: (look) => { g.setProfile({ ...g.profile, look }); heroIs(g.name(), look); } }; }

  private async play(step: Isle['profile']['step']): Promise<void> {
    const { g } = this, open = (p: { hud: { mentor: Mentor; air: Ambience }; end(): void }) => this.on(p);
    if (step === 'favour') { const [{ nightOfStars }, { favour, harbour }] = await Promise.all([import('../memory'), import('../favour')]); await nightOfStars(this.days(), open); await favour(this.days(), open); await harbour(this.days(), open); this.next('sea'); return; }
    if (step === 'sea') { const { crossing } = await import('../crossing'); void import('../landing').then((m) => m.warm(), () => { /* asked for again on arrival */ }); await crossing(this.base(), open); const l = this.look(); if (['cap', 'beanie', 'straw'].includes(l.hat)) this.days().wear({ ...l, hat: 'none' }); this.next('shore'); return; }      // whatever was on the head, the great wave took it
    if (step === 'shore') { const { landing } = await import('../landing'); await landing({ ...this.base(), age: g.age() }, open); this.next('house'); return; }
    if (step === 'house') { const { firstNight } = await import('../house'); await firstNight(this.days(), open); this.next('day'); return; }
    if (step === 'day') {
      for (let part = nextPart(g.story); part && !litTheLamp(g.story); part = nextPart(g.story)) {
        if (ofSecond(part)) { const { secondDay } = await import('../secondday'); await secondDay(this.days(), open, part); } else { const { firstDay } = await import('../firstday'); await firstDay(this.days(), open, part as FirstPart); }
        g.setStory({ day: g.story.day + 1 });
      }
      this.next('free'); return;
    }
    const { freeDays } = await import('../freedays'); await freeDays(() => this.days(), open);
  }
  /** A part could not be opened, most often because the network went away before the phone had the whole game. Everything played so far is saved. */
  private lost() {
    this.scene?.end(); this.scene = null; this.g.pages.append(h('div.ob-page', { role: 'alert' }, h('div.ob-card.center', h('h2', '🌊 The next part did not arrive'), h('p', 'Is this phone connected to the internet? Everything you did is saved.'),
      h('button.ob-btn.go', { type: 'button', 'data-act': 'try-again', onclick: () => location.reload() }, 'Try again ▸'))));
  }
  private on(p: { hud: { mentor: Mentor; air: Ambience }; end(): void }) { p.hud.mentor.voice = this.g.profile.voice; this.scene = { mentor: p.hud.mentor, air: p.hud.air, end: () => p.end(), of: p }; }
  private next(step: Isle['profile']['step']) { this.scene = null; this.g.setProfile({ ...this.g.profile, step }); }
}
