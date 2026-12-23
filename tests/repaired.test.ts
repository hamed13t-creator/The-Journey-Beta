import { describe, expect, it, vi } from 'vitest';
import { newFarm, type Farm } from '../src/island/farm';
import { FIND, fogAll, newQuest, type Quest } from '../src/island/explore';
import type { Isle } from '../src/island/isle';
import { repaired } from '../src/island/repaired';
import { makeTerrain, type Placed } from '../src/island/world';
import { newStory, type Story } from '../src/story/save';

const LAND = makeTerrain();
/** As much of the island as a repair touches. */
function isle(items: Placed[] = []) {
  const forget = vi.fn(), g = {
    terrain: LAND, items, farm: newFarm() as Farm, quest: { ...newQuest(LAND), fog: fogAll(true) } as Quest, story: newStory() as Story, age: () => 10, build: { forget }, note: () => {}, learn: () => {}, jobs: { spotFor: () => ({ x: 7, z: 16 }) },
    setItems(l: Placed[]) { g.items = l; }, setFarm(f: Farm) { g.farm = f; }, setQuest(q: Quest) { g.quest = q; }, setStory(s: Partial<Story>) { g.story = { ...g.story, ...s }; },
  };
  return { g, forget };
}

describe('what a repair leaves on the island', () => {
  it('the well stands alone on its tile, also where a pipe was laid', () => {
    const { x, z } = FIND.oldwell, { g } = isle([{ id: 'p1', kind: 'pipe', x, z, r: 0 }]); repaired(g as unknown as Isle, 'well');
    expect(g.items.filter((q) => q.x === x && q.z === z).map((q) => q.kind)).toEqual(['well']); expect(g.story.done).toEqual(['well']);
  });
  it('a repair is a whole day: the night brings its rain, and Undo cannot go back behind it', () => {
    const { g, forget } = isle([{ id: 'hut1', kind: 'hut', x: 20, z: 20, r: 0, w: 3, d: 3 }, { id: 't1', kind: 'tank', x: 23, z: 20, r: 0 }]); g.farm = { ...g.farm, tanks: { t1: { cap: 500, stand: 'tall', L: 0, over: 0, broken: false } } } as Farm; const day = g.farm.day;
    const night = repaired(g as unknown as Isle, 'well'); expect(g.farm.day).toBe(day + 1); expect(g.quest.fedDay).toBe(day + 1); expect(g.farm.tanks.t1.L).toBe(night.rain); expect(night.rain).toBeGreaterThan(0); expect(forget).toHaveBeenCalled();
  });
});
