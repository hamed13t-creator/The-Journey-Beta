/** The notebook of the grandparents, open at the page that is needed: the way back to the light, step by step, with what the player wrote in the margin. */
import { h } from '../game/dom';
import { hear } from '../stage/sound';
import type { Isle } from './isle';
import { finishedDays } from '../firstday/day';
import { REPAIRS, nextRepair } from '../story/repairs';

export function notebook(g: Isle, first = false): Promise<void> {
  const easy = g.easy(), done = g.story.done, next = nextRepair(done), lit = finishedDays(g.story.day);
  return new Promise((close) => {
    const row = (r: (typeof REPAIRS)[number]) => {
      const state = done.includes(r.id) ? 'done' : r === next ? 'now' : 'later';
      return h(`li.nb-row.${state}`, { 'data-repair': r.id }, h('span.nb-pic', { 'aria-hidden': 'true' }, r.icon), h('div', h('strong', r.name), state === 'now' ? h('p', r.why[easy ? 0 : 1]) : null, state === 'later' && !easy ? h('p.nb-gives', r.gives) : null,
        r.note && (state !== 'later') ? h('p.nb-old', state === 'done' ? h('s', r.note[0]) : r.note[0], state === 'done' ? h('em', ` ${r.note[1]}`) : null) : null), state === 'done' ? h('span.nb-tick', '✓') : null);
    };
    const shut = () => { hear.paper(); page.remove(); g.mentor.hush(); close(); };
    const page = h('div.letter', { role: 'dialog', 'aria-label': 'The notebook' }, h('div.letter-paper.nb', h('h2', 'The way back to the light'), h('ol.nb-list', ...REPAIRS.filter((r) => r.id !== 'port' || !lit).map(row)), first ? h('p.nb-end', easy ? 'First the well!' : 'Read it from the end: for the lamp we need the port, for the stairs the workshop, for the tools a dry roof. And for all of it, water and food.') : null),
      h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'close-notebook', onclick: shut }, first ? 'Let\'s begin ▸' : 'Close ▸')));
    g.pages.append(page); hear.paper(); if (next) g.mentor.speak(`${next.name}. ${next.why[easy ? 0 : 1]}`, 'hero');
  });
}
