/** The screen: it holds what is saved, the menu, and the story that runs on the stage (arrive.ts). */
import { h, clear } from '../game/dom';
import '../stage/stage.css';
import { percent } from '../firstday/day';
import { Stage } from '../stage/stage';
import { loadStory, saveStory } from '../story/save';
import { Arrival } from './arrive';
import type { Isle } from './isle';
import { openMenu } from './menu';
import { isEasy, notice, stageSoFar } from './placement';
import { quickButtons } from './press';
import { loadProfile, saveProfile } from './profile';
import { chooseLook } from './quality';
import { hush, sound } from './sfx';

const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

export function islandGame(root: HTMLElement): void {
  clear(root); chooseLook(); const pages = h('div.ob-layer'), first = loadProfile();
  const g: Isle = {
    pages, profile: { ...first, sessions: first.sessions + 1 }, story: loadStory(),
    setProfile: (p) => { g.profile = p; saveProfile(p); sound.on = p.sound; }, setStory: (s) => { g.story = { ...g.story, ...s }; saveStory(g.story); },
    stage: () => stageSoFar(g.profile.runs, g.profile), easy: () => isEasy(g.profile), age: () => g.profile.age ?? 8, name: () => g.profile.nickname ?? 'explorer', dog: () => g.profile.pet?.name ?? 'Pip',
    noticed: (skill, ok) => g.setProfile({ ...g.profile, runs: notice(g.profile.runs, skill, ok, g.profile) }),
  };
  if (!hasWebGL()) { root.append(h('div.is-screen', h('div.is-nogl', h('p', 'This device cannot show the 3D island.'), h('p.muted', 'Try another one, or a newer browser.')))); return; }

  const menu = async () => {
    if (pages.querySelector('.mn')) return; Stage.hold(true); hush('rest', true); arrival.scene?.mentor.hush();
    await openMenu({ pages, profile: () => g.profile, save: (p) => { g.setProfile(p); arrival.switched(); }, percent: () => percent(g.profile.step, g.story) }); chooseLook(); Stage.hold(false); hush('rest', false);
  };
  const arrival = new Arrival(g, () => void menu());
  root.append(h('div.is-screen', arrival.el, pages)); quickButtons(); g.setProfile(g.profile);
  void menu().then(() => arrival.run());

  // test and debug hook (no player data in it)
  (window as unknown as { __island: unknown }).__island = { profile: () => structuredClone(g.profile), story: () => structuredClone(g.story), scene: () => arrival.scene, set: (s: object) => g.setStory(s) };
}
