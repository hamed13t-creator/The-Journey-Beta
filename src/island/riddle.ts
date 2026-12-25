/**
 * The riddle of the letter on the open island. The player walks to the answer alone; whoever does not see it gets one
 * hint after the other: a thought, the old photo, the dog, a question on the radio. At the tower everything falls into place.
 */
import type { Isle } from './isle';
import { findPath } from './explore';
import { sfx } from './sfx';
import { wait } from './mentor';
import { hear } from '../stage/sound';
import { openPhoto } from '../house/photo';
import { reveal } from './explore';
import { LIGHT, N, idx } from './world';
import { notebook } from './notebook';

/** Quiet time on the island before the next hint comes by itself (seconds). */
export const HINT_AFTER = 50;
export const atTower = (tile: number) => Math.max(Math.abs((tile % N) - LIGHT.x), Math.abs(((tile / N) | 0) - LIGHT.z)) <= 1;
export const QUESTION = 'A light that turns, for a whole island. Where?';

/** Give the next hint. Each one says a little more, and the last one can come again. */
export async function hint(g: Isle): Promise<void> {
  const n = Math.min(3, g.story.hints), by = (a: string, b: string) => (g.easy() ? a : b), dog = g.dog(); g.setStory({ hints: n + 1 });
  if (n === 0) await g.mentor.say('hero', by('A big, big lamp. It must stand very high!', "Grandma's lamp was small, and it filled one room. For a whole island it would have to be big. And it would have to stand very high."), ['▸']);
  else if (n === 1) { await g.mentor.say('hero', by('Look, a photo of that night!', 'Something is still in the envelope. A photo of that night!'), ['Look at it ▸']); g.mentor.hide(); await openPhoto(g.pages); await g.mentor.say('hero', by('Two lamps! A small one, and one far away.', 'Two lamps on one photo. The small one on its stool. And the other one, far behind the window...'), ['▸']); }
  else if (n === 2) {
    const v = g.view!, from = v.tileOfFriend('pet') ?? g.quest.at, to = idx(LIGHT.x, LIGHT.z + 1), way = findPath(g.terrain, g.walk.solid(), from, to) ?? [], part = way.slice(0, Math.min(way.length, 9)); hear.bark(2); v.petJoy(); await wait(500);
    if (part.length) { let fog = g.quest.fog; const fresh = part.flatMap((i) => { const r = reveal(fog, i % N, (i / N) | 0, 2.2); fog = r.fog; return r.fresh; }); g.setQuest({ ...g.quest, fog }); v.clearFog(fresh); v.bring('pet'); v.flyTo(from % N, (from / N) | 0, 8, 900); await wait(900); hear.bark(2); await v.petWalk(part, 300, true); hear.bark(2); v.petJoy(); await wait(500); }
    const lit = reveal(g.quest.fog, LIGHT.x, LIGHT.z, 3.4); g.setQuest({ ...g.quest, fog: lit.fog }); v.clearFog(lit.fresh); v.flyTo(LIGHT.x, LIGHT.z, 12, 1800); await wait(1900); await g.mentor.say('hero', by(`${dog} looks at the tower!`, `${dog} looks up at the old tower and does not stop barking. What do you want to tell me?`), ['▸']);
  } else { await g.mentor.say('mira', by('What did I light for you every evening?', 'Tell me, dear: what did Grandma do every evening? And what did Grandpa do at the same time, up on his hill?'), ['▸']); await g.mentor.say('hero', by('Grandpa lit the big lamp, in the tower!', 'She lit the small lamp. And he went up the tower...'), ['▸']); }
  g.mentor.hide();
}

/** At the foot of the tower. */
export async function understand(g: Isle): Promise<void> {
  const v = g.view!, m = g.mentor, by = (a: string, b: string) => (g.easy() ? a : b), foot = idx(LIGHT.x, LIGHT.z + 1), lit = reveal(g.quest.fog, LIGHT.x, LIGHT.z, 4.2);
  g.setQuest({ ...g.quest, fog: lit.fog }); v.clearFog(lit.fresh); g.goal(null); g.say(''); v.stopWalk('kid'); if (g.walk.open(foot)) { const way = findPath(g.terrain, g.walk.solid(), g.quest.at, foot); if (way?.length) await v.walkPath('kid', way, () => {}, 330); g.walk.stand(foot, [LIGHT.x, LIGHT.z]); }
  const wide = innerWidth > innerHeight; v.gaze(6, wide ? 2.5 : 2.2); v.flyTo(LIGHT.x, LIGHT.z, wide ? 11 : 7.5, 2000); await wait(2200); hear.star(0); await wait(260); hear.star(4); await wait(260); hear.star(7); await wait(500);
  await m.say('hero', by('The big lamp! It is the big lamp of the tower!', "The small lamp and the ball that turned. The big lamp, and the light that went round and round behind our window. It is the same thing. It is the tower!"), ['▸']);
  g.setStory({ riddle: 'understood' }); sfx.badge(); v.petJoy(); hear.bark(2); await m.say('hero', by('I will light it again!', '"Just follow the big light." But nobody has lit it for years. So I have to light it first.'), ['Open the door ▸']); m.hide();
  v.doing('kid', 'use'); hear.creak(1.2); await wait(900); v.doing('kid', null); hear.thud(); hear.drag(); await wait(700);
  await m.say('hero', by('Oh no. The stairs are broken, and the lamp is dead.', 'The first step breaks under my foot. Half of the stairs are gone, there is a crack in the wall, and far above me the lamp is black and dead.'), ['▸']);
  await m.say('tamo', by('Then we repair it! One thing after the other.', 'So you have found it. No, you cannot climb up today. In a book it is one page: "Repair the tower". On an island it begins somewhere else. Open my notebook.'), ['📖 Open the notebook ▸']); m.hide();
  await notebook(g, true);
}
