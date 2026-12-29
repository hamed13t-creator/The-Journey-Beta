/**
 * The mentor bubble: a portrait, a name, a line of text read aloud by a recorded voice (or, where nobody has recorded it, the phone's own), and answer buttons.
 * say() resolves with the index of the button pressed.
 */
import { h, clear } from '../game/dom';
import { sfx } from './sfx';
import { normLook, snap, HERO0, TAMO, MIRA, type Look } from './people';
import { loadVoices, play, recorded, settled, silence, type Spoken } from './voices';

export type Who = 'tamo' | 'mira' | 'hero' | 'cousin';
const COUSIN: Look = normLook({ ...HERO0, body: 'm', skin: '#C68F62', hair: 'curly', hc: '#3B2417', top: 'hoodie', tc: '#A8752E', bc: '#3E4A5C', neck: 'none', feet: 'sneakers', shoes: '#8C4238', glasses: 'round' });
const WHO: Record<Who, { name: string; role: string; look: Look; pitch: number }> = {
  tamo: { name: 'Adam', role: 'grandpa, engineer', look: TAMO, pitch: 0.8 },
  mira: { name: 'Amira', role: 'grandma, biologist', look: MIRA, pitch: 1.05 },
  hero: { name: 'You', role: '', look: HERO0, pitch: 1.15 },
  cousin: { name: 'Samy', role: 'your cousin', look: COUSIN, pitch: 1.0 },
};
export const lookOf = (w: Who) => WHO[w].look;
/** The player's own hero speaks too: with their name, their face and a voice that fits. */
let dog = '';
export function heroIs(name: string, look: Look, pet = '') { dog = pet; WHO.hero = { name, role: '', look, pitch: look.body === 'm' ? 0.95 : 1.2 }; }

export class Mentor {
  readonly el = h('div.mt', { role: 'dialog', 'aria-live': 'polite' });
  voice = true;
  constructor() { void loadVoices(); }
  /** The grandparents and Oki are far away: they speak on the radio (switch it off when they stand next to you). */
  radio = true;

  speak(text: string, who: Who = 'tamo') {
    if (!this.voice) return; if (!settled()) { const n = this.notes; void loadVoices().then(() => { if (n === this.notes) this.speak(text, who); }); return; }      // the very first line of a visit
    const line = this.record(who, text), far = this.radio && who !== 'hero', easy = this.el.classList.contains('easy');
    if (line.missing.length) window.dispatchEvent(new CustomEvent('unsaid', { detail: { who, missing: line.missing } }));      // the robot collects them (scripts/voices)
    // two voices in one line are worse than a sentence that is only written, except for those who cannot read yet
    if (line.pieces.length && !(easy && line.missing.length)) { voiceNext(null); void play(line.pieces, far).catch(() => { /* offline: the words are on the screen */ }); return; }
    silence(); if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text.replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/×/g, ' times '));
    u.lang = 'en-US'; u.rate = 0.92; u.pitch = WHO[who].pitch;
    voiceNext(u);
  }
  /** A page that several people have written: everybody reads their own lines. */
  read(lines: [Who, string][]) {
    const all = lines.map(([who, t]) => this.record(who, t)); if (!this.voice || all.some((l) => l.missing.length)) { this.speak(lines.map(([, t]) => t).join(' '), lines[0][0]); return; }
    voiceNext(null); void play(all.flatMap((l) => l.pieces), false).catch(() => { /* offline: the words are on the paper */ });
  }
  private record(who: Who, text: string): Spoken { return recorded(who === 'hero' ? (WHO.hero.look.body === 'm' ? 'boy' : 'girl') : who, text, dog, WHO.hero.name); }
  /** Big words for children who do not read alone yet. */
  set easy(on: boolean) { this.el.classList.toggle('easy', on); }
  hush() { silence(); if ('speechSynthesis' in window) voiceNext(null); }

  /** Show a line. Buttons default to one "Next". extra = content shown under the text (pictures, choices). */
  say(who: Who, text: string, buttons: string[] = ['Next ▸'], extra?: HTMLElement, opts: { quiet?: boolean } = {}): Promise<number> {
    const far = this.radio && who !== 'hero'; if (far && !opts.quiet) sfx.radio();
    clear(this.el); this.notes++;
    this.el.classList.add('on'); this.el.classList.remove('note');
    const m = WHO[who], pic = snap(m.look, { w: 112, h: 112 });
    const row = h('div.mt-row',
      pic ? h('img.mt-pic', { src: pic, alt: '' }) : h('div.mt-pic.mt-noimg', m.name[0]),
      h('div.mt-body', h('div.mt-name', `${far ? '📻 ' : ''}${m.name} `, m.role ? h('small', m.role) : null), h('p.mt-text', text)),
      h('button.mt-hear', { type: 'button', 'aria-label': 'Hear again', onclick: () => { const v = this.voice; this.voice = true; this.speak(text, who); this.voice = v; } }, '🔊'));
    this.el.append(row);
    if (extra) this.el.append(extra);
    if (!opts.quiet) this.speak(text, who);
    const n = this.notes;                                        // an answered line goes away, unless a new one took its place
    return new Promise((done) => {
      if (!buttons.length) { done(-1); return; }
      const bar = h('div.mt-btns');
      buttons.forEach((b, i) => bar.append(h('button.mt-btn' + (i === buttons.length - 1 ? '.go' : ''), { type: 'button', onclick: () => { sfx.tap(); done(i); setTimeout(() => { if (n === this.notes) this.hide(); }, 60); } }, b)));
      this.el.append(bar);
    });
  }
  /** A line that needs no answer: it stays long enough to read, and the play goes on under it. */
  async note(who: Who, text: string, seconds = 1.8 + text.length * 0.052): Promise<void> {
    if (this.voice) seconds = Math.max(seconds, this.record(who, text).seconds + 0.5);
    void this.say(who, text, []); const n = this.notes; this.el.classList.add('note');
    await wait(seconds * 1000); if (n === this.notes && this.el.classList.contains('note')) this.hide();
  }
  private notes = 0;
  /** Put a line away that was answered; a note stays until it was read. */
  close() { if (!this.el.classList.contains('note')) this.hide(); }
  hide() { this.notes++; this.el.classList.remove('on', 'note'); clear(this.el); this.hush(); }
}

/** On an iPhone the voice engine holds the whole page for a moment when it starts or stops. So the picture answers the finger first, and the voice follows. */
let nextVoice = 0;
function voiceNext(u: SpeechSynthesisUtterance | null) {
  clearTimeout(nextVoice);
  nextVoice = window.setTimeout(() => { try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); if (u) speechSynthesis.speak(u); } catch { /* no voice on this phone */ } }, 40);
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
