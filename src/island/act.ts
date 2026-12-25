/**
 * "Act first, maths after" (Ak, 2026-12-22). Instead of asking a question, the game hands the child something to do:
 * how many poles to load, how many buckets to fill. The world shows what happens, and only then does somebody
 * explain the numbers. The youngest see a pile grow and a face; older explorers see the real units.
 */
import { h } from '../game/dom';
import type { Mentor, Who } from './mentor';
import { sfx } from './sfx';

export interface DialOpts {
  icon: string;
  min: number; max: number; step?: number; start: number;
  /** The words next to the number, e.g. "poles" (hidden for the youngest). */
  unit?: string;
  /** No digits: the pile is the number (ages 5 to 7 and children who do not read alone). */
  pictures?: boolean;
  /** A length is not a pile of things: the scene itself shows it. */
  bare?: boolean;
  /** A short live line under the pile ("Dusty looks happy"). It must not give the answer away to older explorers. */
  live?: (n: number) => string;
  go: string;
  /** Something to look at above the pile (who is thirsty). */
  look?: HTMLElement;
}

/** Load, fill or stack an amount with - and +. Resolves with the amount when the child presses the go button. */
export function dial(m: Mentor, who: Who, text: string, o: DialOpts): Promise<number> {
  return new Promise((done) => {
    const st = o.step ?? 1;
    let n = o.start;
    const pile = h('div.dl-pile', { 'aria-hidden': 'true' }), num = h('div.dl-num', { role: 'status' }), live = h('p.dl-live');
    const set = (v: number, quiet = false) => {
      n = Math.max(o.min, Math.min(o.max, v));
      const k = Math.round(n / st), per = k > 24 ? Math.ceil(k / 24) : 1;
      pile.replaceChildren(...Array.from({ length: Math.ceil(k / per) }, () => h('span', o.icon)));
      num.textContent = o.pictures ? String(n) : `${n}${o.unit ? ` ${n === 1 ? o.unit.replace(/^(\w+ch)es\b/, '$1').replace(/^(\w+)s\b/, '$1') : o.unit}` : ''}`;
      live.textContent = o.live?.(n) ?? '';
      less.toggleAttribute('disabled', n <= o.min); more.toggleAttribute('disabled', n >= o.max);
      if (!quiet) { sfx.tap(); if (o.pictures) m.speak(String(n), who); }
    };
    const held = (b: HTMLElement, by: number) => {                       // hold to go faster
      let t = 0;
      const stop = () => { clearTimeout(t); };
      b.addEventListener('pointerdown', () => { const run = (ms: number) => { t = window.setTimeout(() => { set(n + by); run(Math.max(60, ms * 0.8)); }, ms); }; run(450); });
      for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
      b.addEventListener('click', () => set(n + by));
    };
    const less = h('button.dl-btn', { type: 'button', 'data-act': 'less', 'aria-label': 'One less' }, '−');
    const more = h('button.dl-btn', { type: 'button', 'data-act': 'more', 'aria-label': 'One more' }, '+');
    held(less, -st); held(more, st);
    const go = h('button.mt-btn.go.big', { type: 'button', 'data-act': 'go', onclick: () => done(n) }, o.go);
    m.say(who, text, [], h('div.mt-extra.col.dl', o.look ?? null, o.bare ? null : pile, h('div.dl-row', less, num, more), o.live ? live : null, h('div.mt-btns', go)));
    set(n, true);
  });
}

/** Tap things in the scene, one by one (carry, twist, open). Each says its name; done when `need` of them are used. */
export function tapAll(m: Mentor, who: Who, text: string, things: [string, string][], need = things.length): Promise<string[]> {
  return new Promise((done) => {
    const got: string[] = [];
    const row = h('div.task-choices.three');
    for (const [e, name] of things) row.append(h('button.task-choice.big', { type: 'button', 'data-tap': name, onclick: (ev: Event) => {
      const b = ev.currentTarget as HTMLButtonElement; if (b.disabled) return;
      b.disabled = true; got.push(name); sfx.tap(); m.speak(name, who);
      if (got.length === need) { row.querySelectorAll('button').forEach((x) => { x.disabled = true; }); setTimeout(() => done(got), 450); }
    } }, h('span', e), ' ', name));
    m.say(who, text, [], h('div.mt-extra.col', row));
  });
}
