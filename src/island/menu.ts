/** The menu: the lighthouse, the name of the game, and what can be done. It is the first page, and it lies over the running game when it is called. */
import { h } from '../game/dom';
import { sfx } from './sfx';
import { lookName, nextLook } from './quality';
import { KEYS_TO_DELETE, type Profile } from './profile';

export interface MenuCtx { pages: HTMLElement; profile: () => Profile; save: (p: Profile) => void; /** How much of the chapter is done (0 to 100). */ percent: () => number }

/** Resolves when the player wants to play. */
export function openMenu(c: MenuCtx): Promise<void> {
  return new Promise((done) => {
    const base = import.meta.env.BASE_URL, k = c.percent(), p = c.profile(), began = p.step !== 'profile', btn = (act: string, text: string, go: (b: HTMLButtonElement) => void, big = false) => { const b = h(`button.ob-btn${big ? '.go.big' : ''}`, { type: 'button', 'data-act': act, onclick: () => { sfx.tap(); go(b); } }, text) as HTMLButtonElement; return b; };
    const sounds = () => `${c.profile().sound ? '🔊' : '🔇'} Sound`, voices = () => `${c.profile().voice ? '💬' : '🤐'} Voices`, look = () => `⚙️ Picture: ${lookName()}`; let sure = false;
    const set = h('div.mn-set', { hidden: true }, btn('sound', sounds(), (b) => { c.save({ ...c.profile(), sound: !c.profile().sound }); b.textContent = sounds(); }), btn('voice', voices(), (b) => { c.save({ ...c.profile(), voice: !c.profile().voice }); b.textContent = voices(); }), btn('look', look(), (b) => { nextLook(); b.textContent = look(); }), h('p.small', 'Everything stays on this device. No account, no ads.'));
    const say = h('p.mn-say', { role: 'status' });
    const page = h('div.ob-page.mn', { role: 'dialog', 'aria-label': 'Menu' }, h('i.mn-beam', { 'aria-hidden': 'true' }), h('div.mn-box',
      h('h1', h('img', { src: `${base}icons/logo-title.svg`, alt: 'The Journey' })),
      began ? h('div.mn-far', { role: 'progressbar', 'aria-valuenow': k, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Chapter one' }, h('i', { style: { width: `${k}%` } }), h('span', `Chapter one: ${k}%`)) : null,
      btn('play', began ? 'Continue ▸' : 'Start ▸', () => { page.remove(); done(); }, true),
      began ? btn('reset', 'Start again', (b) => { if (!sure) { sure = true; b.textContent = 'Tap again: everything is lost'; return; } wipe(); }) : null,
      btn('settings', 'Settings', () => { set.hidden = !set.hidden; }), set,
      // a browser closes only pages that it opened itself: then the player reads that nothing is lost
      btn('exit', 'Exit', () => { say.textContent = 'Everything is saved. You can close this page now.'; window.close(); }), say));
    c.pages.append(page);
  });
}
function wipe() {
  const all = () => { for (const k of KEYS_TO_DELETE) try { localStorage.removeItem(k); } catch { /* storage blocked: nothing was saved */ } };
  all(); window.addEventListener('pagehide', all); location.reload();          // once more as the page goes: the game may still save until then
}
