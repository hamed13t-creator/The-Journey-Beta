/** Two pages that open over the island: the survival board, and the child's own map with a question now and then. */
import { h } from '../game/dom';
import { randomSeed, SeededRandom } from '../core/rng';
import { FIND, GOAL_INFO, mapQuestion, type FindId, type GoalView, type Quest } from './explore';
import type { Farm } from './farm';
import { mapPage } from './map';
import { Mentor } from './mentor';
import type { Stage } from './placement';
import { nextTier, tierOf } from './problems';
import { ask } from './water';
import { N, type Terrain } from './world';

export function boardPage(rows: GoalView[], explored: number, openMap: () => void): HTMLElement {
  const page = h('div.ob-page.bd-page', h('div.ob-card',
    h('div.row.between', h('h1', '📋 Survival board'), h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Close')),
    h('p.muted', 'Shelter, water, food, fire and tools keep you alive. Explore to find what you need.'),
    ...rows.map((g) => h('div.bd-row', { 'data-state': g.state }, h('span.bd-emoji', GOAL_INFO[g.goal].emoji),
      h('div', h('strong', GOAL_INFO[g.goal].name), h('p', g.next)), h('span.bd-state', ['Not found', 'Spotted', 'Good for now', 'Done ✓'][g.state]))),
    h('p.small.muted', `Explored: ${Math.round(explored * 100)}% of the island`),
    h('button.ob-btn.go', { type: 'button', onclick: () => { page.remove(); openMap(); } }, '🗺️ Open my map')));
  return page;
}

export interface MapCtx {
  pages: HTMLElement; terrain: Terrain; voice: () => boolean; stage: Stage;
  quest: () => Quest; setQuest: (q: Quest) => void; farm: () => Farm; saveFarm: (f: Farm) => void; learn: (id: string) => void;
}
/** Open the map. With `mayAsk`, a question about it comes once for every 3 new places found. */
export async function openMap(c: MapCtx, mayAsk: boolean): Promise<void> {
  const q = c.quest(), wantQ = mayAsk && q.finds.length >= (q.mapAsked + 1) * 3;
  await new Promise<void>((done) => {
    const { el, extra } = mapPage(c.terrain, q, c.stage, q.at, done);
    c.pages.append(el); if (!wantQ) return;
    const lvl = tierOf(c.farm().tiers, 'map', c.stage), pier = { x: c.terrain.boat % N, z: (c.terrain.boat / N) | 0, name: 'the pier' };
    const prob = mapQuestion(c.stage, lvl, pier, q.finds.map((id) => FIND[id as FindId]), new SeededRandom(randomSeed())); if (!prob) return;
    el.querySelector<HTMLButtonElement>('[data-act=close-map]')!.hidden = true;
    const box = h('div.map-q'), m = new Mentor(); extra.append(box); m.voice = c.voice(); box.append(m.el);
    void (async () => {
      const right = (await ask(m, 'tamo', prob)) === prob.answer, farm = c.farm();
      c.saveFarm({ ...farm, tiers: { ...farm.tiers, map: nextTier(lvl, right) } });
      c.setQuest({ ...c.quest(), mapAsked: c.quest().mapAsked + 1 }); c.learn('mapscale');
      await m.say('tamo', right ? `Yes! ${prob.explain}` : `Look again: ${prob.explain}`, ['Close the map ▸']);
      el.remove(); done();
    })();
  });
}
