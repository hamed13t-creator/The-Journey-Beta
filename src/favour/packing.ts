/** Packing before a long trip: ten things, and a bag for six. On the first morning a barometer hangs on the wall, and nobody tells the player to look. Later the old choice is still in the bag, and can be changed. */
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { FITS, THINGS, note, type Tale, type Thing } from '../story/tale';
import type { FavourCtx } from '.';

export function packing(ctx: FavourCtx, again = false): Promise<void> {
  return new Promise((done) => {
    const pack = new Set<Thing>(again ? ctx.tale().pack : []); let tale: Partial<Tale> = {};
    const look = h('p.pk-think', { 'aria-live': 'polite' }, again ? (ctx.easy ? 'What do I need today?' : 'To the other side of the island. What am I going to need today?') : ctx.easy ? `Six things go into the bag. What do you take?` : `One bag, six things. The radio goes into the dry pocket of my jacket.`);
    const things = THINGS.map((t) => h(`button.pk-thing${pack.has(t.id) ? '.in' : ''}`, { type: 'button', 'data-thing': t.id, 'aria-pressed': String(pack.has(t.id)), onclick: (e: Event) => {
      const b = e.currentTarget as HTMLElement; if (pack.has(t.id)) { pack.delete(t.id); hear.drop('wood', 0.3); } else if (pack.size < FITS) { pack.add(t.id); sfx.place(); } else { sfx.hmm(); look.textContent = 'The bag is full. Something has to stay here.'; return; }
      b.classList.toggle('in', pack.has(t.id)); b.setAttribute('aria-pressed', String(pack.has(t.id))); bag.textContent = `🎒 ${pack.size} / ${FITS}`; go.hidden = pack.size < FITS;
    } }, h('span', t.icon), t.name));
    const bag = h('b.pk-bag', `🎒 ${pack.size} / ${FITS}`), go = h('button.mt-btn.go', { type: 'button', 'data-act': 'packed', hidden: pack.size < FITS, onclick: () => { hear.drag(); ctx.tell({ ...tale, pack: [...pack] }); page.classList.add('off'); setTimeout(() => { page.remove(); done(); }, 400); } }, 'Close the bag ▸');
    const glass = h('button.pk-glass', { type: 'button', 'data-act': 'report', 'aria-label': 'Barometer and weather report', onclick: () => { hear.paper(); tale = note(ctx.tale(), 'report'); look.textContent = ctx.easy ? 'A storm comes tonight. By then I am home!' : 'Storm after dark. By then I am home with my feet under the table.'; } }, h('i'));
    const page = h('div.pk', { role: 'dialog', 'aria-label': 'Pack your bag' }, h('div.pk-wall', again ? null : glass, look), h('div.pk-bed', ...things), h('div.pk-foot', bag, go));
    ctx.host.append(page); hear.paper();
  });
}
