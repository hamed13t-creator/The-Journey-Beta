/**
 * The mentor bubble: a portrait, a name, a line of text read aloud with the phone's own voice, and answer buttons.
 * say() resolves with the index of the button pressed.
 */
import { h, clear } from '../game/dom';
import { snap, TAMO, MIRA, OKI, NOOR, LIO, type Look } from './people';

export type Who = 'tamo' | 'mira' | 'oki' | 'noor' | 'lio';
const WHO: Record<Who, { name: string; role: string; look: Look; pitch: number }> = {
  tamo: { name: 'Tamo', role: 'engineer', look: TAMO, pitch: 0.95 },
  mira: { name: 'Mira', role: 'farmer', look: MIRA, pitch: 1.2 },
  oki: { name: 'Oki', role: 'fisher', look: OKI, pitch: 0.8 },
  noor: { name: 'Noor', role: 'lighthouse keeper', look: NOOR, pitch: 1.05 },
  lio: { name: 'Lio', role: 'just arrived', look: LIO, pitch: 1.35 },
};

export class Mentor {
  readonly el = h('div.mt', { role: 'dialog', 'aria-live': 'polite' });
  voice = true;

  speak(text: string, who: Who = 'tamo') {
    if (!this.voice || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/×/g, ' times '));
      u.lang = 'en-US'; u.rate = 0.92; u.pitch = WHO[who].pitch;
      speechSynthesis.speak(u);
    } catch { /* no voice on this phone */ }
  }
  /** Big words for children who do not read alone yet. */
  set easy(on: boolean) { this.el.classList.toggle('easy', on); }
  hush() { if ('speechSynthesis' in window) try { speechSynthesis.cancel(); } catch { /* ignore */ } }

  /** Show a line. Buttons default to one "Next". extra = content shown under the text (pictures, choices). */
  say(who: Who, text: string, buttons: string[] = ['Next ▸'], extra?: HTMLElement, opts: { quiet?: boolean } = {}): Promise<number> {
    clear(this.el);
    this.el.classList.add('on');
    const m = WHO[who], pic = snap(m.look, { w: 112, h: 112 });
    const row = h('div.mt-row',
      pic ? h('img.mt-pic', { src: pic, alt: '' }) : h('div.mt-pic.mt-noimg', m.name[0]),
      h('div.mt-body', h('div.mt-name', `${m.name} `, h('small', m.role)), h('p.mt-text', text)),
      h('button.mt-hear', { type: 'button', 'aria-label': 'Hear again', onclick: () => { const v = this.voice; this.voice = true; this.speak(text, who); this.voice = v; } }, '🔊'));
    this.el.append(row);
    if (extra) this.el.append(extra);
    if (!opts.quiet) this.speak(text, who);
    return new Promise((done) => {
      if (!buttons.length) { done(-1); return; }
      const bar = h('div.mt-btns');
      buttons.forEach((b, i) => bar.append(h('button.mt-btn' + (i === buttons.length - 1 ? '.go' : ''), { type: 'button', onclick: () => done(i) }, b)));
      this.el.append(bar);
    });
  }
  hide() { this.el.classList.remove('on'); clear(this.el); this.hush(); }
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
