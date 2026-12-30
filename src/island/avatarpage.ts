/** The avatar maker: the living hero on one side, everything that can be chosen on the other. At the start, and later at the wardrobe of the old house. */
import { h } from '../game/dom';
import { Stage } from '../stage/stage';
import { loadBeasts } from './beasts';
import { Mirror } from './mirror';
import { loadPeople, type Look } from './people';
import { sfx } from './sfx';
import { choose, COLOURS, fits, GROUPS, nameOf, OUTFITS, shapes, surprise, wear, wears } from './wear';

export interface MakerText { title: string; done: string; back: string; /** Only clothes: hair and skin stay as they are. */ clothes?: boolean }
/** Resolves with the new look, or null when the player went back. */
export async function avatarPage(root: HTMLElement, first: Look, text: MakerText): Promise<Look | null> {
  const groups = GROUPS.filter((g) => !text.clothes || (g.id !== 'hair' && g.id !== 'skin')); let look = fits(first), group = groups[0];
  const view = h('div.av-view', h('div.av-turn', { 'aria-hidden': 'true' }, '↔ turn me')), tabs = h('div.av-tabs', { role: 'tablist', 'aria-label': 'What to choose' }), opts = h('div.av-opts');
  const chip = (label: string, on: boolean, act: () => void, more: Record<string, unknown> = {}, ...inside: (HTMLElement | string)[]) => h('button.ob-chip', { type: 'button', 'aria-pressed': String(on), 'aria-label': label, onclick: () => { sfx.tap(); act(); }, ...more }, ...inside) as HTMLButtonElement;
  let mirror: Mirror | null = null;
  /** While the hair is chosen, the hat waits: it would hide the hair. */
  const seen = (): Look => (group.id === 'hair' && look.hat !== 'hijab' ? { ...look, hat: 'none' } : look);
  const change = (l: Look, happy = false) => { look = l; mirror?.dress(seen(), happy); show(); };
  function show() {
    const keep = opts.scrollTop; for (const b of tabs.children) b.setAttribute('aria-selected', String((b as HTMLElement).dataset.group === group.id));
    const { shape, colour } = group, some = !shape || look[shape] !== 'none', rows: HTMLElement[] = [];
    if (group.id === 'outfit') rows.push(h('div.ob-chips', ...OUTFITS.map((o) => chip(o.name, wears(look, o), () => change(wear(look, o), true), { 'data-outfit': o.id }, h('span', o.icon), o.name))));
    if (shape) rows.push(h('div.ob-chips', ...shapes(shape, look.body).map((v) => chip(nameOf(v), look[shape] === v, () => change(choose(look, shape, v)), { 'data-shape': v }, nameOf(v)))));
    if (colour && some) rows.push(h('div.ob-chips.av-colours', { role: 'group', 'aria-label': 'Colour' }, ...COLOURS[colour].map((c, i) => { const b = chip(`Colour ${i + 1}`, look[colour] === c, () => change(choose(look, colour, c)), { 'data-colour': c }); b.classList.add('sw'); b.style.background = c; return b; })));
    opts.replaceChildren(...rows); opts.scrollTop = keep;
  }
  for (const g of groups) tabs.append(h('button.av-tab', { type: 'button', role: 'tab', 'data-group': g.id, onclick: (e: Event) => { const was = seen().hat; group = g; sfx.tap(); mirror?.closer(!!g.face); if (seen().hat !== was) mirror?.dress(seen()); show(); opts.scrollTop = 0; (e.currentTarget as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } }, h('span', g.icon), g.name));
  let end: (l: Look | null) => void = () => {}; const picked = new Promise<Look | null>((r) => { end = r; });
  const page = h('div.ob-page.av', h('div.av-card', view, h('div.av-side', h('h1', text.title), tabs, opts,
    h('div.av-foot', h('button.ob-btn', { type: 'button', 'data-act': 'back', onclick: () => end(null) }, text.back), h('button.ob-btn', { type: 'button', 'data-act': 'dice', 'aria-label': 'Surprise me', onclick: () => { sfx.tap(); change(surprise(look, text.clothes), true); } }, '🎲'),
      h('button.ob-btn.go', { type: 'button', 'data-act': 'done', onclick: () => { sfx.right(); end(look); } }, text.done)))));
  root.append(page); show();
  await Promise.all([loadPeople(), loadBeasts()]);
  let stage: Stage | null = null; if (page.isConnected) { stage = new Stage(view); stage.show(mirror = new Mirror(seen())); mirror.closer(!!group.face); }
  try { return await picked; } finally { stage?.destroy(); page.remove(); }
}
