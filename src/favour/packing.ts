/** Packing: ten things on the bed, and a bag for six. A barometer hangs on the wall, and nobody tells the player to look. */
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { FITS, THINGS, note, type Tale, type Thing } from '../story/tale';
import type { FavourCtx } from '.';

export function packing(ctx: FavourCtx): Promise<void> {
  return new Promise((done) => {
    const pack = new Set<Thing>(); let tale: Partial<Tale> = {};
    const look = h('p.pk-think', { 'aria-live': 'polite' }, ctx.easy ? `Six things go into the bag. What do you take?` : `One bag, six things. The radio goes into the dry pocket of my jacket.`);
    const things = THINGS.map((t) => h('button.pk-thing', { type: 'button', 'data-thing': t.id, 'aria-pressed': 'false', onclick: (e: Event) => {
      const b = e.currentTarget as HTMLElement; if (pack.has(t.id)) { pack.delete(t.id); hear.drop('wood', 0.3); } else if (pack.size < FITS) { pack.add(t.id); sfx.place(); } else { sfx.hmm(); look.textContent = 'The bag is full. Something has to stay here.'; return; }
      b.classList.toggle('in', pack.has(t.id)); b.setAttribute('aria-pressed', String(pack.has(t.id))); bag.textContent = `🎒 ${pack.size} / ${FITS}`; go.hidden = pack.size < FITS;
    } }, h('span', t.icon), t.name));
    const bag = h('b.pk-bag', `🎒 0 / ${FITS}`), go = h('button.mt-btn.go', { type: 'button', 'data-act': 'packed', hidden: true, onclick: () => { hear.drag(); ctx.tell({ ...tale, pack: [...pack] }); page.classList.add('off'); setTimeout(() => { page.remove(); done(); }, 400); } }, 'Close the bag ▸');
    const glass = h('button.pk-glass', { type: 'button', 'data-act': 'report', 'aria-label': 'Barometer and weather report', onclick: () => { hear.paper(); tale = note(ctx.tale(), 'report'); look.textContent = ctx.easy ? 'A storm comes tonight. By then I am home!' : 'Storm after dark. By then I am home with my feet under the table.'; } }, h('i'));
    const page = h('div.pk', { role: 'dialog', 'aria-label': 'Pack your bag' }, h('div.pk-wall', glass, look), h('div.pk-bed', ...things), h('div.pk-foot', bag, go));
    ctx.host.append(page); hear.paper();
  });
}
