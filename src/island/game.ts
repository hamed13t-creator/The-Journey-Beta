/**
 * The island screen: it holds the state of the game, the 3D view, the buttons at the top and the pages, and it joins
 * the parts: the way into the story (arrive.ts), walking (walker.ts), building (builder.ts), the work (jobs.ts) and the
 * evening (evening.ts). Everything is saved on the device.
 */
import { h, clear } from '../game/dom';
import '../stage/stage.css';
import { Arrival } from './arrive';
import { openMap } from './boardpage';
import { Builder } from './builder';
import { avatarPage } from './avatarpage';
import { albumPage } from './campfire';
import { didYouKnow, learned, nightfall } from './evening';
import { FINDS, loadQuest, newQuest, openQuest, saveQuest } from './explore';
import { loadFarm, rainsOn, saveFarm, seasonOf } from './farm';
import { badges, modelOpts } from './farmlook';
import { parentArea, restPage, type GrownupsCtx } from './grownups';
import type { Isle } from './isle';
import { Jobs } from './jobs';
import { CARD, dueCards, journalPage, journalQuiz, learn } from './journal';
import { libraryPage } from './library';
import { heroIs, Mentor, wait } from './mentor';
import { HERO0, normLook } from './people';
import { isEasy, notice, stageSoFar } from './placement';
import { addPlay, loadProfile, localDate, minutesLeft, saveProfile } from './profile';
import { CARD_NOTE, addPhoto, changes, loadAlbum, noteDid, saveAlbum, storySoFar, timeState } from './rhythm';
import { quickButtons } from './press';
import { hush, sound } from './sfx';
import { bagPage } from './sites';
import { TopBar } from './topbar';
import { IslandView, hasWebGL } from './view';
import { DEEP, Walker } from './walker';
import { DOOR, LIGHT, N, footprint, idx, inside, isHome, loadItems, makeTerrain, saveItems } from './world';
import { Stage } from '../stage/stage';
import { loadStory, saveStory } from '../story/save';
import { chooseLook, nextLook, tooSlow } from './quality';

export function islandGame(root: HTMLElement): () => void {
  clear(root);
  const terrain = makeTerrain(), pages = h('div.ob-layer'), mentor = new Mentor(), first = loadProfile();
  let album = loadAlbum(); chooseLook();

  /* ---------- the state, and what every part may ask for ---------- */
  const g: Isle = {
    terrain, pages, mentor, view: null, busy: false, profile: { ...first, sessions: first.sessions + 1 }, items: loadItems(terrain), farm: loadFarm(), story: loadStory(),
    quest: loadQuest(terrain) ?? (first.step === 'free' ? openQuest(terrain) : newQuest(terrain)),
    walk: null!, build: null!, jobs: null!,
    setProfile: (p) => { g.profile = p; saveProfile(p); mentor.easy = g.easy(); mentor.voice = p.voice; sound.on = p.sound; },
    setItems: (items) => { g.items = items; saveItems(items); g.refresh(); },
    setFarm: (f) => { g.farm = f; saveFarm(f); },
    setStory: (s) => { g.story = { ...g.story, ...s }; saveStory(g.story); },
    setQuest: (q) => {
      const ch = changes(g.quest, q); let t = q.today; for (const n of ch.notes) t = noteDid(t, g.farm.day, n);        // what was done today, for the evening
      g.quest = t ? { ...q, today: t } : q; saveQuest(g.quest); top?.refresh(); for (const p of ch.photos) takePhoto(p.id, p.caption);
    },
    stage: () => g.profile.start?.stage ?? stageSoFar(g.profile.runs, g.profile), easy: () => isEasy(g.profile), age: () => g.profile.age ?? 8, name: () => g.profile.nickname ?? 'explorer', dog: () => g.profile.pet?.name ?? 'Pip',
    noticed: (skill, ok, ms) => g.setProfile({ ...g.profile, runs: notice(g.profile.runs, skill, ok, g.profile, ms) }),
    say, goal: (text, at) => { goalLine.textContent = text ?? ''; goalLine.classList.toggle('on', !!text); g.view?.setBeacon(at ?? null); },
    learn: (id) => { const r = learn(g.farm, id, localDate()); if (!r.isNew) return; g.setFarm(r.farm); g.note(`${CARD_NOTE}: ${CARD[id].title}`); say(`📔 New Field Journal card: ${CARD[id].title}`); },
    note: (text) => { g.quest = { ...g.quest, today: noteDid(g.quest.today, g.farm.day, text) }; saveQuest(g.quest); },
    photo: (id, caption) => takePhoto(id, caption), enter: (place) => arrival.visit(place), repair: (id) => arrival.repair(id),
    run: async (task) => {
      if (g.busy) return; g.busy = true; g.build.drop(); g.build.render();
      try { await task(); } finally { g.busy = false; document.body.classList.remove('cine'); mentor.hide(); g.view?.release(); g.refresh(); }
    },
    refresh: () => {
      const free = g.profile.step === 'free', state = { terrain, items: g.items, farm: g.farm, quest: g.quest }, season = seasonOf(g.farm.day);
      g.view?.setItems(g.items, modelOpts(state)); g.view?.setBadges(free ? badges(state, g.build.laying) : {}); if (free) g.view?.setSeason(season === 'dry' ? 1 : 0);
      if (free) { rain.classList.toggle('on', rainsOn(g.farm.day)); g.goal(g.jobs.pending()); }
      top?.refresh(); g.build.render();
    },
  };

  /* ---------- the screen ---------- */
  const layer = h('div.is-anchors'), stage = h('div.is-stage', layer), toast = h('div.is-toast', { role: 'status', 'aria-live': 'polite' }), rain = h('div.is-rain', { 'aria-hidden': 'true' });
  const goalLine = h('div.is-goal', { role: 'status' }); let top: TopBar | null = null;
  g.build = new Builder(g); g.walk = new Walker(g);
  g.jobs = new Jobs(g, {
    storm: (on) => { rain.classList.toggle('storm', on); rain.classList.toggle('on', on || rainsOn(g.farm.day)); g.view?.setSky(on ? 0.45 : 0, undefined, on ? 0.7 : 0); },
    nightfall: () => nightfall(g, () => rest(true)), didYouKnow: () => didYouKnow(g),
  });
  const arrival = new Arrival(g, { open: () => { makeView(); g.refresh(); }, close: () => { g.view?.destroy(); g.view = null; } }, () => parentArea(grown));
  const grown: GrownupsCtx = { pages, terrain, profile: () => g.profile, save: g.setProfile, quest: () => g.quest, farm: () => g.farm, album: () => album, switched };
  stage.append(rain, g.jobs.button, g.build.box, g.walk.door, goalLine, g.walk.pad.el);
  top = new TopBar(g, {
    zoom: (k) => g.view?.zoomBy(k), whole: () => g.view?.overview(), map: () => showMap(), bag: () => { if (!g.busy) bagPage(g.jobs.sites); }, look: () => cycleLook(), parents: () => parentArea(grown),
    voice: () => { const on = !(g.profile.voice || g.profile.sound); g.setProfile({ ...g.profile, voice: on, sound: on }); switched(); }, hasAlbum: () => album.length > 0, album: () => albumPage(pages, album, () => {}),
    clothes: () => { if (!g.busy) void changeClothes(); }, journal: () => { if (!g.busy) pages.append(journalPage(g.farm, () => {}, () => pages.append(libraryPage(g.farm.trails, mentor, () => {}, learned(g))))); },
  });
  root.append(h('div.is-screen', top.el, stage, toast, mentor.el, g.build.bar, g.build.tray, arrival.el, pages));
  function switched() { top?.switched(); if (!g.profile.voice) mentor.hush(); arrival.switched(); }

  if (!hasWebGL()) {
    clear(root); g.walk.destroy();
    root.append(h('div.is-screen', h('div.is-nogl', h('p', 'This phone can\'t show the 3D island.'), h('p.muted', 'Try another phone or a newer browser.'), h('a.btn', { href: './classic.html' }, 'Play the classic beta'))));
    return () => {};
  }

  let toastT = 0;
  function say(text: string) { toast.textContent = text; toast.classList.toggle('on', !!text); clearTimeout(toastT); toastT = window.setTimeout(() => toast.classList.remove('on'), 3200); }
  /** A photo for the album at a big moment (after the scene has drawn). */
  function takePhoto(id: string, caption: string) {
    if (album.some((p) => p.id === id)) return;
    window.setTimeout(() => { const src = g.view?.snapshot(); if (!src) return; album = addPhoto(album, { id, caption, day: g.farm.day, src }); saveAlbum(album); top?.switched(); say(`📷 New photo in your album: ${caption}`); }, 900);
  }
  const showMap = () => { if (!g.busy) void openMap({ pages, terrain, voice: () => g.profile.voice, stage: g.stage(), quest: () => g.quest, setQuest: g.setQuest, farm: () => g.farm, saveFarm: g.setFarm, learn: g.learn }, g.profile.step === 'free'); };

  /** Other clothes, on any day. The island is put away meanwhile: two pictures at once are too much for a phone. */
  async function changeClothes() {
    const called = (['pet', 'donkey'] as const).filter((w) => g.view?.called(w)); g.view?.destroy(); g.view = null;
    const look = await avatarPage(pages, normLook(g.profile.look ?? HERO0), { title: 'What do I wear today?', done: 'Put it on ▸', back: '◂ Back' });
    if (look) { g.setProfile({ ...g.profile, look }); heroIs(g.name(), look); }
    const v = makeView(); for (const w of called) v.call(w, true);
  }

  /* ---------- the 3D view ---------- */
  function makeView(): IslandView {
    const old = g.view, cam = old?.camState(), called = (['pet', 'donkey'] as const).filter((w) => old?.called(w)); old?.destroy();
    const v = g.view = new IslandView(stage, layer, terrain, {
      tapTile, dragGhost: (x, z) => g.build.move(x, z), tapItem: (id) => g.build.select(id),
      mayDrive: g.walk.free, open: (i) => g.walk.open(i), entered: (i) => g.walk.entered(i), parked: () => g.walk.parked(), stuck: (i) => { if (terrain.river[i]) say(DEEP); },
      slow: () => { if (!tooSlow()) return; if (g.busy || g.profile.step !== 'free') { g.view?.soften(); return; } makeView(); say('Switched to the light look so the island moves smoothly.'); },
    }, chooseLook(), g.story.done);
    v.onTurn = (yaw) => g.walk.pad.turned(yaw);
    v.ghostAt = (x, z) => { const k = g.build.ghost; return !!k && footprint(k.kind, k.x, k.z, k.r, k).some(([a, b]) => a === x && b === z); };
    v.setFog(g.quest.fog); v.setFinds(); v.setGhost(g.build.ghost); if (g.quest.mill) v.setMill(true);
    v.setLight(g.story.done.includes('tower') ? 1 : 0); g.refresh(); g.walk.show();
    if (old && cam) { v.setCam(cam); v.setSky(...old.mood.sky); v.moor(old.mood.berth, true); } else { v.overview(); v.flyTo(g.quest.at % N, Math.floor(g.quest.at / N) - 1.3, 11, 0); }                     // come home; ⌂ shows the whole island
    for (const w of called) v.call(w, true);
    top?.switched(); return v;
  }
  function cycleLook() { const name = nextLook(); makeView(); say(`Look: ${name}`); }
  function tapTile(x: number, z: number) {
    if (g.build.active ? g.busy : !g.walk.free()) return;
    if (g.profile.step === 'free' && g.build.tap(x, z)) return;
    const door = idx(DOOR.x, DOOR.z), tower = Math.abs(x - LIGHT.x) <= 1 && z <= LIGHT.z && z >= LIGHT.z - 4; if (!inside(x, z) || (!terrain.h[idx(x, z)] && !tower)) return;          // the open sea
    if (tower) { void g.walk.to(idx(LIGHT.x, LIGHT.z + 1)).then(() => g.walk.goIn()); return; }          // the tower is tall: a tap on its top meets the ground behind it
    if (!isHome(x, z)) { void g.walk.to(idx(x, z)); return; }
    void g.walk.to(door).then(() => g.walk.goIn());
  }

  /* ---------- the way in, and today's play time ---------- */
  const usual = quickButtons(); g.setProfile(g.profile);
  void (async () => {
    if (g.profile.step === 'free') makeView(); else g.refresh();
    await arrival.run(); mentor.hide(); g.refresh();
    const back = first.step === 'free', quiz = dueCards(g.farm, localDate()).length > 0 && g.farm.lastQuiz !== localDate();
    if (back) await g.run(async () => {
      while (g.view && !g.view.frames) await wait(120); await wait(400);          // first the island, then the words
      await mentor.say('tamo', storySoFar(g.quest, g.story.done, g.name(), g.dog()), ['Let\'s go on ▸']);
      if (quiz) await journalQuiz(mentor, g.farm, localDate(), g.setFarm);
    });
    if (g.quest.house && !g.quest.house.id) g.build.start('hut');
  })();

  let last = performance.now(), warned = false;
  const tick = window.setInterval(() => {
    if (!document.hidden) g.jobs.quiet(15);
    const now = performance.now(); if (!document.hidden && g.profile.step !== 'profile') g.setProfile(addPlay(g.profile, now - last)); last = now;
    const left = minutesLeft(g.profile), limit = g.profile.limitMin;
    if (limit > 0 && g.profile.step !== 'profile' && left <= 0) rest();
    else if (g.profile.step === 'free' && timeState(limit, left) === 'soon' && !warned) { warned = true; say('🌅 The sun is getting low: a few minutes left today. Finish this job, then end the day at the fire.'); }
  }, 15000);
  /** The play time is over: everything stands still until a grown-up gives more. */
  function rest(afterFire = false) {
    if (pages.querySelector('.ob-rest')) return; mentor.hush(); arrival.scene?.mentor.hush(); Stage.hold(true); hush('rest', true);
    restPage(grown, afterFire, () => { Stage.hold(false); hush('rest', false); });
  }

  // test and debug hook (no player data in it)
  (window as unknown as { __island: unknown }).__island = {
    quest: () => structuredClone(g.quest), house: () => g.quest.house && { ...g.quest.house }, walkTo: (x: number, z: number) => { void g.walk.to(idx(x, z)); }, finds: () => FINDS.map((f) => ({ id: f.id, x: f.x, z: f.z })),
    items: () => structuredClone(g.items), farm: () => structuredClone(g.farm), busy: () => g.busy, profile: () => structuredClone(g.profile), ghost: () => g.build.ghost && { ...g.build.ghost }, view: () => g.view?.info(), cam: () => g.view?.camState(),
    v3: () => g.view, scene: () => arrival.scene, steer: (x: number, y: number) => g.view?.steer(x, y), snap: () => g.view?.snapshot() ?? '', tileToScreen: (x: number, z: number) => g.view?.tileToScreen(x, z), terrain: () => ({ h: terrain.h.slice(), river: terrain.river.slice(), boat: terrain.boat, spring: terrain.spring }),
  };
  return () => { clearInterval(tick); usual(); top?.destroy(); g.walk.destroy(); mentor.hush(); arrival.end(); g.view?.destroy(); };
}
