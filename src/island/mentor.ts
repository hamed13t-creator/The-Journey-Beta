/**
 * Words on the screen. A talk between people: portrait, name, line and recorded voice, one line after the other (story/script.ts).
 * And without any voice: a card with something to decide, or a short written hint.
 */
import { h, clear } from '../game/dom';
import { SCRIPT, keyOf, type Talk } from '../story/script';
import { sfx } from './sfx';
import { normLook, snap, HERO0, TAMO, MIRA, type Look } from './people';
import { play, silence } from './voices';

export type Who = 'tamo' | 'mira' | 'hero' | 'cousin';
const COUSIN: Look = normLook({ ...HERO0, body: 'm', skin: '#C68F62', hair: 'curly', hc: '#3B2417', top: 'hoodie', tc: '#A8752E', bc: '#3E4A5C', neck: 'none', feet: 'sneakers', shoes: '#8C4238', glasses: 'round' });
const WHO: Record<Who, { name: string; look: Look }> = { tamo: { name: 'Adam', look: TAMO }, mira: { name: 'Amira', look: MIRA }, hero: { name: 'You', look: HERO0 }, cousin: { name: 'Samy', look: COUSIN } };
export const lookOf = (w: Who) => WHO[w].look, nameOf = (w: Who) => WHO[w].name;
/** The player's own hero speaks too: with their name, their face and a voice that fits. */
export function heroIs(name: string, look: Look) { WHO.hero = { name, look }; }

export class Mentor {
  readonly el = h('div.mt', { role: 'dialog', 'aria-live': 'polite' });
  voice = true;
  /** The family is far away: they speak on the radio (switch it off when they stand next to the hero). */
  radio = true;

  /** One recorded line. Resolves when it is over; without a recording after the time it takes to read it. */
  async speak(who: Who, text: string): Promise<void> {
    try { if (!this.voice) throw new Error('voices are off'); await play(keyOf(who === 'hero' ? (WHO.hero.look.body === 'm' ? 'boy' : 'girl') : who, text), this.radio && who !== 'hero'); } catch { await wait(1300 + text.length * 55); }
  }
  /** Big words for children who do not read alone yet. */
  set easy(on: boolean) { this.el.classList.toggle('easy', on); }
  hush() { silence(); }

  /** Several people talk. Each line makes room for the next one when it is over; ▸ goes on at once. */
  async talk(id: Talk): Promise<void> {
    for (const [who, text] of SCRIPT[id]) {
      const far = this.radio && who !== 'hero', m = WHO[who], pic = snap(m.look, { w: 112, h: 112 }); if (far) sfx.radio(); const n = this.open();
      await new Promise<void>((done) => {
        this.el.append(h('div.mt-row', pic ? h('img.mt-pic', { src: pic, alt: '' }) : h('div.mt-pic.mt-noimg', m.name[0]), h('div.mt-body', h('div.mt-name', `${far ? '📻 ' : ''}${m.name}`), h('p.mt-text', text)), h('button.mt-btn.mt-on', { type: 'button', 'data-act': 'on', 'aria-label': 'Go on', onclick: () => { sfx.tap(); done(); } }, '▸')));
        void this.speak(who, text).then(() => wait(350)).then(done);
      });
      if (n !== this.shown) return;                                 // something else has taken its place
    }
    this.hide();
  }
  /** A written question with something to press; resolves with the index of the button. extra = pictures and choices under the text. */
  ask(text: string, buttons: string[] = ['▸'], extra?: HTMLElement): Promise<number> {
    const n = this.open(); this.el.append(h('p.mt-text', text)); if (extra) this.el.append(extra);
    return new Promise((done) => {
      if (!buttons.length) { done(-1); return; }
      this.el.append(h('div.mt-btns', ...buttons.map((b, i) => h('button.mt-btn' + (i === buttons.length - 1 ? '.go' : ''), { type: 'button', onclick: () => { sfx.tap(); done(i); setTimeout(() => { if (n === this.shown) this.hide(); }, 60); } }, b))));
    });
  }
  /** A short written hint: it stays long enough to read (a touch puts it away), and the play goes on under it. */
  async note(text: string, seconds = 1.8 + text.length * 0.052): Promise<void> {
    const n = this.open(); this.el.classList.add('note'); await new Promise<void>((done) => { this.el.append(h('p.mt-text', { onclick: () => done() }, text)); void wait(seconds * 1000).then(done); });
    if (n === this.shown) this.hide();
  }
  private shown = 0;
  private open() { this.hush(); clear(this.el); this.el.classList.add('on'); this.el.classList.remove('note'); return ++this.shown; }
  /** Put away what was answered; a hint stays until it was read. */
  close() { if (!this.el.classList.contains('note')) this.hide(); }
  hide() { this.shown++; this.el.classList.remove('on', 'note'); clear(this.el); this.hush(); }
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
