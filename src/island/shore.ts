/** The evening on the shore: tie up the boat, see the dark tower, find the old house and push its door open. */
import { h } from '../game/dom';
import type { Isle } from './isle';
import type { Scene } from './arrive';
import { reveal } from './explore';
import { sfx } from './sfx';
import { hear, Ambience } from '../stage/sound';
import { wait } from './mentor';
import { DOOR, LIGHT, N, idx } from './world';

/** How dark it is, and how much of the sky is rain clouds. */
const DUSK = 0.62, CLOUDS = 0.92;
/** Quiet seconds before the dog and then a thought help on the way to the house. */
const HELP = [9, 19];

export async function eveningOnTheShore(g: Isle, dark: (on: boolean, ms?: number) => Promise<void>, onOpen: (s: Scene) => void): Promise<void> {
  const v = g.view!, m = g.mentor, air = new Ambience(), easy = g.easy(), by = (a: string, b: string) => (easy ? a : b), pier = g.terrain.boat, [px, pz] = [pier % N, (pier / N) | 0], door = idx(DOOR.x, DOOR.z);
  const act = h('button.sc-act.on-shore', { type: 'button', hidden: true }) as HTMLButtonElement; g.goal(null); document.querySelector('.is-stage')?.append(act);
  let over = false; const end = () => { over = true; air.destroy(); act.remove(); }; onOpen({ mentor: m, air, end });
  /** One big button, pressed as often as it takes; every push gets its answer. */
  const press = (icon: string, label: string, times: number, each: (k: number) => void | Promise<void>) => new Promise<void>((done) => {
    let k = 0; act.dataset.do = label.toLowerCase().replace(/\W+/g, '-'); act.replaceChildren(h('span', icon), label); act.hidden = false;
    act.onclick = async () => { if (act.disabled) return; act.disabled = true; k++; await each(k); act.disabled = false; if (k >= times) { act.hidden = true; done(); } };
  });
  g.busy = true;
  const fog = reveal(g.quest.fog, px, pz, 5.4); g.setQuest({ ...g.quest, fog: fog.fog }); v.setFog(g.quest.fog);
  g.walk.stand(pier, [px, pz + 3]); v.setSky(DUSK, undefined, CLOUDS); v.setLight(0); v.moor(0, true); v.gaze(24, 0.6, true); v.flyTo(px + 0.4, pz + 0.7, 6, 0);
  document.querySelector('.is-rain')?.classList.add('on'); air.set({ rain: 0.45, wind: 0.6, sea: 0.7 });
  await wait(500); await dark(false, 1300);

  void m.note('hero', by('The boat floats away. Pull the rope!', 'Land! Now quick, before the wind takes the boat again.'), 5);
  await press('🪢', 'Pull the rope', 3, async (k) => { hear.rope(); hear.splash(); v.moor(k / 3); v.doing('kid', 'pick'); await wait(520); v.doing('kid', null); });
  hear.thud(); sfx.right(); hear.bark(); v.petJoy(); await wait(500);

  // the tower, for one moment
  const lit = reveal(g.quest.fog, LIGHT.x, LIGHT.z, 3.4); g.setQuest({ ...g.quest, fog: lit.fog }); v.clearFog(lit.fresh);
  v.gaze(5, 2.6); v.flyTo(LIGHT.x, LIGHT.z, 10, 2100); await wait(2300); hear.thunder(); await v.lightning(); await wait(250);
  await m.say('hero', by('A tower! But it is dark.', 'The lighthouse. They always said that you can see it from everywhere. Nobody has lit it for years.'), ['▸']);
  v.gaze(30, 0.5); v.flyTo(px, pz - 1.6, 6.5, 1700); await wait(1000);
  await m.say('hero', by(`It is cold. Come, ${g.dog()}, we find the house!`, `We are wet, it gets dark, and the house has to be right behind the beach. Come, ${g.dog()}!`), ['▸']);

  // the player walks
  v.gaze(null); g.busy = false; v.call('pet', true); g.goal('Find the old house', DOOR);
  let quiet = 0, helped = 0, at = g.quest.at;
  while (!over && g.quest.at !== door) {
    await wait(250); if (g.quest.at !== at) { at = g.quest.at; quiet = 0; } else if (!m.el.classList.contains('on')) quiet += 0.25;
    if (helped < HELP.length && quiet > HELP[helped]) { helped++; hear.bark(2); v.petJoy(); if (helped === 1) g.say(`${g.dog()} barks at the old house.`); else void m.note('hero', by('Tap the door of the house!', 'The arrow shows the door. I can tap where I want to go, or use the arrows.')); }
  }
  if (over) return;
  g.busy = true; v.stopWalk('kid'); g.walk.stand(door); v.doing('kid', null, [DOOR.x, DOOR.z - 2]); g.goal(null); v.setSky(DUSK, { x: DOOR.x, z: DOOR.z }, CLOUDS); v.gaze(17, 0.75); v.flyTo(DOOR.x + (innerWidth < innerHeight ? -0.35 : 0.2), DOOR.z - 0.4, 3.6, 1300); await wait(900);
  void m.note('hero', by('The door is stuck. Push!', 'It is not locked, only swollen from the rain. Push!'), 4);
  await press('🚪', 'Push the door', 3, async (k) => { v.doing('kid', 'use'); hear.creak(0.7 + k * 0.15); hear.thud(); await Promise.race([v.openHome([0.12, 0.3, 1][k - 1]), wait(1500)]); v.doing('kid', null); });
  m.hide(); hear.bark(); await wait(350); await dark(true, 900); end();
  document.querySelector('.is-rain')?.classList.remove('on'); g.busy = false;
}
