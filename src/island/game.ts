/**
 * The island screen. M1: free placement of the hut, goat pen, fields, well and rain tanks with Turn, Move, Put away and Undo.
 * M2: onboarding (parent setup, profile, storm, shelter, placement tasks), the parent area and the daily play-time limit.
 * Everything is saved on the device.
 */
import { h, clear } from '../game/dom';
import { IslandView, hasWebGL, type Ghost } from './view';
import { makeTerrain, KINDS, KIND_ORDER, WHY_TEXT, whyNot, footprint, turnedSize, newId, loadItems, saveItems, shelterSpot, idx, inside, N, WOODS, LIGHT, type Kind, type Placed, type Turn } from './world';
import { Controls } from './controls';
import { Mentor, wait } from './mentor';
import { KID0, TAMO, MIRA } from './people';
import { loadProfile, saveProfile, addPlay, minutesLeft, grownUpQuestion, blank, KEYS_TO_DELETE, dropOldSaves, type Profile } from './profile';
import { loadQuest, saveQuest, newQuest, openQuest, reveal, findsNear, findPath, blockedSet, canStand, boardOf, mapQuestion, seenShare, GOAL_INFO, FIND, FINDS, PAGES, type Quest, type FindId, type Find, type SiteId } from './explore';
import { mapPage } from './map';
import { ask } from './water';
import { SeededRandom, randomSeed } from '../core/rng';
import type { Problem } from './problems';
import { SKILL_NAME, STAGE_NAME, isEasy, notice, levelNow, type Skill } from './placement';
import { loadFarm, saveFarm, needs, pipeNet, seasonOf, overloaded, pipesFree, STAND, FARM_KEY, type Farm } from './farm';
import { workshop } from './workshop';
import { nextCall, runCall, CALL_ORDER } from './fixits';
import { learn, journalQuiz, journalPage, dueCards, CARD, CARDS } from './journal';
import { libraryPage, nextTrail } from './library';
import { localDate } from './profile';
import { sfx, sound } from './sfx';
import { readLog, summary } from './log';
import { waterDay, endTheDay, tankSetup, drainTank, type WaterCtx } from './water';
import { FAMILY_NAME, tierOf, nextTier, type Family } from './problems';
import { stageForAge } from './placement';
import type { ModelOpts } from './models';
import { parentSetup, profileSetup, reportScene, type StoryCtx } from './story';
import { stormOpening, firstDay, shelterBuild, nightScene, springStones } from './opening';
import { gatherScene, stormTest, type HutCtx } from './hutwork';
import { drawOnLand, goInside, aboutPlan, type DrawCtx, type RoomCtx } from './housedraw';
import { storyLight, lightReach, pagesOf } from './noor';
import { readClue, afterPage, petLeads, nextPage, evening, remember, offerPage, fixMill, lightLamp, teachLio, type NoorCtx } from './noorscenes';
import { SITES, RECIPES, canGather, canMake, missing } from './resources';
import { gatherAt, bagPage, makeIt, type SiteCtx } from './sites';
import { comfort } from './interior';
import { progress, logsNeeded, newHouse, daysLeft, type House } from './shelter';
import { morning as campMorning, petJob, sunHat, type CampCtx } from './camp';
import { tripRates, needOf, NEED_INFO } from './tools';
import { waterIntro, wellDig, pathChoice, landStep, seaStep, type PathCtx } from './waterpaths';
import { channelNet } from './paths';
import { distances } from './farm';
import type { DayReport } from './farm';
import { noteDid, changes, recap, morningPlan, storySoFar, loadAlbum, addPhoto, saveAlbum, loadFeelings, addFeeling, askedToday, timeState, sleepAfterCampfire, FEEL_KEY, CARD_NOTE, FEELS, type PlanItem } from './rhythm';
import { feelingsCheck, albumPage } from './campfire';
import { PETS } from './animals';

type LookPref = 'auto' | 'light' | 'full';
const LOOK_KEY = 'journey.look';
const getPref = (): LookPref => { try { const v = localStorage.getItem(LOOK_KEY); return v === 'light' || v === 'full' ? v : 'auto'; } catch { return 'auto'; } };
const setPref = (v: LookPref) => { try { localStorage.setItem(LOOK_KEY, v); } catch { /* ignore */ } };
const weakPhone = () => {
  const n = navigator as Navigator & { deviceMemory?: number };
  return (n.deviceMemory !== undefined && n.deviceMemory <= 2) || (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2);
};
const LOOK_NAME: Record<LookPref, string> = { auto: 'Auto', light: 'Light (smoother)', full: 'Full' };

export function islandGame(root: HTMLElement): () => void {
  clear(root);
  dropOldSaves();
  const terrain = makeTerrain();
  let items: Placed[] = loadItems(terrain);
  const undo: Placed[][] = [];
  let ghost: Ghost | null = null;
  let selected: string | null = null;
  let autoLight = false;
  let profile: Profile = loadProfile();
  let quest: Quest = loadQuest(terrain) ?? (profile.step === 'free' ? openQuest(terrain) : newQuest(terrain));
  const setQuest = (q: Quest) => {
    const ch = changes(quest, q);
    let t = q.today;
    for (const n of ch.notes) t = noteDid(t, farm.day, n);       // S5: what we did today, for the campfire
    const before = storyLight(quest);
    quest = t ? { ...q, today: t } : q; saveQuest(quest); renderBoard();
    if (storyLight(quest) > before) shine();
    for (const ph of ch.photos) takePhoto(ph.id, ph.caption);
  };
  /** The lighthouse shines as far as the story has come, and its light melts the fog around it. */
  function shine() {
    const k = storyLight(quest), r = lightReach(k);
    view?.setLight(k);
    const lit = reveal(quest.fog, LIGHT.x, LIGHT.z, r);
    if (lit.fresh.length) { quest = { ...quest, fog: lit.fog }; saveQuest(quest); view?.clearFog(lit.fresh); }
  }
  const note = (text: string) => { quest = { ...quest, today: noteDid(quest.today, farm.day, text) }; saveQuest(quest); };
  /** S5: a photo for the album at a big moment (after the scene has drawn). */
  function takePhoto(id: string, caption: string) {
    if (album.some((p) => p.id === id)) return;
    window.setTimeout(() => {
      const src = view?.snapshot(); if (!src) return;
      album = addPhoto(album, { id, caption, day: farm.day, src }); saveAlbum(album); albumBtn.hidden = false;
      say(`📷 New photo in your album: ${caption}`);
    }, 900);
  }
  let album = loadAlbum();
  const firstStep = profile.step;
  profile = { ...profile, sessions: profile.sessions + 1 };
  saveProfile(profile);
  const mentor = new Mentor();
  mentor.voice = profile.voice;
  const petName = () => profile.pet?.name ?? 'your friend';
  const easy = () => isEasy(profile);
  mentor.easy = easy();
  sound.on = profile.sound;
  const pages = h('div.ob-layer');
  let farm: Farm = loadFarm();
  let busy = false;
  let pipeMode = false;
  let chanMode = false;

  const stage = h('div.is-stage');
  const layer = h('div.is-anchors');
  stage.append(layer);
  const toast = h('div.is-toast', { role: 'status', 'aria-live': 'polite' });
  const lookBtn = h('button.is-chip', { type: 'button', onclick: () => cycleLook() });
  const title = h('div.is-title', h('strong', 'My island'), h('span.is-sub', 'The Last Light'));
  const board = h('div.is-board', { role: 'group', 'aria-label': 'Survival board' });
  const goalLine = h('div.is-goal', { role: 'status' });
  const jobBtn = h('button.is-job', { type: 'button', onclick: () => job() }) as HTMLButtonElement;
  const rain = h('div.is-rain', { 'aria-hidden': 'true' });
  const voiceBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Voice on or off', onclick: () => {
    const on = !(profile.voice || profile.sound);
    profile = { ...profile, voice: on, sound: on }; saveProfile(profile); mentor.voice = on; sound.on = on; if (!on) mentor.hush();
    voiceBtn.textContent = on ? '🔊' : '🔇';
  } }, profile.voice || profile.sound ? '🔊' : '🔇');
  const albumBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Photo album', onclick: () => albumPage(pages, album, () => {}) }, '📷') as HTMLButtonElement;
  albumBtn.hidden = !loadAlbum().length;
  const bagBtn = h('button.is-chip', { type: 'button', 'aria-label': 'My bag', onclick: () => { if (!busy) bagPage(sctx); } }, '🎒') as HTMLButtonElement;
  bagBtn.hidden = true;
  const planEl = h('div.is-plan', { role: 'status' });
  planEl.hidden = true;
  let planOpen = !matchMedia('(orientation: landscape) and (max-height: 500px)').matches;   // folded on a sideways phone
  const undoBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Undo', onclick: () => doUndo() }, '↶ Undo') as HTMLButtonElement;
  const top = h('div.is-top',
    h('div.is-left', title, board, planEl),
    h('div.is-tools',
      undoBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Zoom in', onclick: () => view?.zoomBy(0.8) }, '＋'),
      h('button.is-chip', { type: 'button', 'aria-label': 'Zoom out', onclick: () => view?.zoomBy(1.25) }, '－'),
      h('button.is-chip', { type: 'button', 'aria-label': 'Whole island', onclick: () => view?.overview() }, '⌂'),
      voiceBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Map', onclick: () => openMap() }, '🗺️'),
      bagBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Field Journal', onclick: () => openJournal() }, '📔'),
      albumBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Parents', onclick: () => parentArea() }, '👪'),
      lookBtn));
  const tray = h('div.is-tray');
  const bar = h('div.is-bar');
  const screen = h('div.is-screen', top, stage, toast, mentor.el, bar, tray, pages);
  /** May the explorer walk where the child wants: no story scene, no open page, nothing being placed. */
  const mayWalk = () => (profile.step === 'explore' || profile.step === 'free') && !busy && !announcing && !ghost && !pipeMode && !chanMode && !mentor.el.classList.contains('on') && !pages.childElementCount;
  const pad = new Controls({
    steer: (x, y) => { if ((x || y) && mayWalk() && !steering) { steering = true; walking++; if (selected) { selected = null; render(); } } else if (!x && !y) steering = false; view?.steer(x, y); },
    jump: () => { if (mayWalk() && view?.jump()) sfx.tap(); },
    slide: (x, y) => view?.slide(x, y), turn: (d) => view?.turnBy(d), north: () => view?.northUp(), zoom: (k) => view?.zoomBy(k),
    call: (who) => callFriend(who),
  });
  let steering = false;
  stage.append(rain, jobBtn, goalLine, pad.el);
  /** Which buttons fit what is happening right now. */
  function syncPad() {
    const scene = busy || announcing || mentor.el.classList.contains('on') || !!pages.childElementCount;
    pad.show(mayWalk(), !scene && (profile.step === 'explore' || profile.step === 'free'));
    const has = (w: 'pet' | 'donkey') => view?.tileOfFriend(w) != null, pet = profile.pet;
    pad.setFriends([...(pet && has('pet') ? [{ who: 'pet' as const, emoji: PETS.find((p) => p.id === pet.kind)!.emoji, name: pet.name, called: view!.called('pet') }] : []),
      ...(quest.donkey && has('donkey') ? [{ who: 'donkey' as const, emoji: '🫏', name: 'Dusty', called: view!.called('donkey') }] : [])]);
  }
  const padTick = window.setInterval(syncPad, 150);
  /** Call an animal, or tell it to stay. Animals live their own life until they are called. */
  function callFriend(who: 'pet' | 'donkey') {
    if (!view || !mayWalk()) return;
    const on = !view.called(who), name = who === 'pet' ? petName() : 'Dusty', from = view.tileOfFriend(who), to = view.tileOf('kid');
    view.call(who, on, on && from !== null && to !== null ? findPath(terrain, solid(), from, to) ?? [] : []);
    sfx.tap(); say(on ? `${name} is coming!` : `${name} stays here. Call when you need ${name}.`); syncPad();
  }
  root.append(screen);

  if (!hasWebGL()) {
    clear(stage); top.querySelector('.is-tools')?.remove();
    stage.append(h('div.is-nogl', h('p', 'This phone can\'t show the 3D island.'), h('p.muted', 'Try another phone or a newer browser.'),
      h('a.btn', { href: './classic.html' }, 'Play the classic beta')));
    return () => {};
  }

  let view: IslandView | null = null;
  const makeView = () => {
    const cam = view?.camState();      // a look change keeps the camera where the child left it
    const with1 = (['pet', 'donkey'] as const).filter((w) => view?.called(w));
    view?.destroy();
    const pref = getPref();
    const light = pref === 'light' || (pref === 'auto' && (weakPhone() || autoLight));
    view = new IslandView(stage, layer, terrain, {
      tapTile, dragGhost: (x, z) => moveGhost(x, z), tapItem: (id) => select(id),
      mayDrive: mayWalk, open: (i) => canStand(terrain, solid(), i), entered: (i) => entered(i), parked: () => parked(), stuck: (i) => { if (terrain.river[i]) say(DEEP); },
      slow: () => { if (getPref() === 'auto' && !autoLight) { autoLight = true; makeView(); say('Switched to the light look so the island moves smoothly.'); } },
    }, light);
    view.onTurn = (yaw) => pad.turned(yaw);
    view.ghostAt = (x, z) => !!ghost && footprint(ghost.kind, ghost.x, ghost.z, ghost.r, ghost).some(([a, b]) => a === x && b === z);
    view.setItems(items, modelOpts());
    view.setGhost(ghost);
    view.setFog(quest.fog);
    view.setFinds(quest.finds);
    if (quest.dam !== undefined) view.setDam(quest.dam);
    if (quest.keepsake) view.setKeepsake(quest.keepsake);
    if (quest.mill) view.setMill(true);
    if (quest.ending) view.setFarLight(true);
    view.setLight(storyLight(quest));
    if (cam) { view.setCam(cam); if (profile.step === 'free') { placeFriends(); view.setBadges(badges()); } }
    else {
      view.overview();
      const home = items.find((q) => q.kind === 'hut') ?? items.find((q) => q.kind === 'leanto') ?? items[0];
      if (profile.step === 'free' && home) view.flyTo(home.x + 1, home.z + 1, 17, 0);      // come home to the camp; ⌂ shows the whole island
    }
    if (cam && profile.step !== 'free' && profile.step !== 'parent' && profile.step !== 'profile' && profile.step !== 'story') placeKid();
    for (const w of with1) view.call(w, true);
    lookBtn.textContent = '⚙ ' + (pref === 'auto' ? `Auto (${light ? 'light' : 'full'})` : LOOK_NAME[pref]);
  };

  function cycleLook() {
    const order: LookPref[] = ['auto', 'light', 'full'];
    const next = order[(order.indexOf(getPref()) + 1) % 3];
    setPref(next); autoLight = false; makeView();
    say('Look: ' + LOOK_NAME[next]);
  }

  let toastT = 0;
  function say(text: string) {
    toast.textContent = text; toast.classList.add('on');
    clearTimeout(toastT); toastT = window.setTimeout(() => toast.classList.remove('on'), 3200);
  }

  function commit(next: Placed[]) {
    undo.push(items.map((p) => ({ ...p }))); if (undo.length > 30) undo.shift();
    items = next; saveItems(items); refresh();
  }
  function doUndo() {
    const prev = undo.pop(); if (!prev) return;
    items = prev; saveItems(items); ghost = null; selected = null; view?.setGhost(null); refresh();
  }

  /* ---------- the farm: how things look, badges, the day's job ---------- */
  function modelOpts(): Record<string, ModelOpts> {
    const n = needs(items, farm.day), net = pipeNet(terrain, items, farm), o: Record<string, ModelOpts> = {};
    const at = new Map<number, string>();
    for (const q of items) for (const [x, z] of footprint(q.kind, q.x, q.z, q.r, q)) at.set(idx(x, z), q.kind);
    const joins = (x: number, z: number) => { const k = at.get(idx(x, z)); return k === 'pipe' || k === 'tank' || k === 'pen' || k === 'field'; };
    for (const q of items) {
      if (q.kind === 'hut' && quest.house && quest.house.id === q.id) {
        const hs = quest.house, pr = progress(hs);
        o[q.id] = { house: { w: hs.w, d: hs.d, cells: hs.cells, door: hs.door, wins: hs.wins, stone: quest.made?.includes('stonehouse'), pitch: hs.pitch, layers: hs.layers, walls: pr.walls, roof: pr.done ? 1 : pr.roof } };
      }
      if (q.kind === 'channel') { const cn = channelNet(terrain, items), j = (x: number, z: number) => inside(x, z) && (terrain.river[idx(x, z)] || at.get(idx(x, z)) === 'channel'); o[q.id] = { wet: cn.wet.has(idx(q.x, q.z)), arms: [j(q.x + 1, q.z), j(q.x - 1, q.z), j(q.x, q.z + 1), j(q.x, q.z - 1)] }; }
      if (q.kind === 'field' && quest.crop && q.id === items.find((f) => f.kind === 'field')?.id) o[q.id] = { crop: quest.crop };
      if (q.kind === 'pen') o[q.id] = { trough: n.goats + n.hens ? farm.trough / (n.goats + n.hens) : 0 };
      if (q.kind === 'field') { const need = n.fields.find((f) => f.id === q.id)?.L ?? 10; o[q.id] = { ...o[q.id], dry: farm.doneToday ? 1 - (farm.field[q.id] ?? 0) / need : seasonOf(farm.day) === 'dry' ? 0.55 : 0.2 }; }
      if (q.kind === 'tank') { const tk = farm.tanks[q.id] ?? { cap: 100, stand: 'short', L: 0, over: 0, broken: false }; o[q.id] = { tank: { cap: tk.cap, tall: tk.stand === 'tall', fill: tk.L / tk.cap, lean: overloaded(tk) ? 1 : 0, broken: tk.broken } }; }
      if (q.kind === 'pipe') o[q.id] = { wet: net.wet.has(idx(q.x, q.z)), arms: [joins(q.x + 1, q.z), joins(q.x - 1, q.z), joins(q.x, q.z + 1), joins(q.x, q.z - 1)] };
    }
    return o;
  }
  function badges(): Record<string, string> {
    if (profile.step !== 'free') return {};
    const n = needs(items, farm.day), net = pipeNet(terrain, items, farm), b: Record<string, string> = {};
    for (const q of items) {
      if (q.kind === 'pen') b[q.id] = !farm.doneToday ? '🐐 thirsty' : farm.trough >= n.goats + n.hens ? '🐐 😊' : '🐐 😟';
      if (q.kind === 'tank') { const tk = farm.tanks[q.id]; if (tk) b[q.id] = tk.broken ? '💥 broken stand' : `${overloaded(tk) ? '⚠️ ' : ''}${tk.L}/${tk.cap} L`; }
      if (q.kind === 'channel' && chanMode) { const i = idx(q.x, q.z), cn = channelNet(terrain, items); b[q.id] = cn.wet.has(i) ? '💧' : cn.uphill.has(i) ? '⬆️✖' : '·'; }
      if (q.kind === 'pipe' && pipeMode) { const i = idx(q.x, q.z); b[q.id] = net.wet.has(i) ? '💧' : net.why.get(i) === 'uphill' ? '⬆️✖' : '·'; }
    }
    return b;
  }
  let shownSeason = '';
  /** S5: today's plan (top left): up to 3 jobs with ✓, then the campfire. Tap the header to fold it. */
  function planItems(): PlanItem[] {
    const out: PlanItem[] = [], hs = hutState(), dir = director(), pend = pending();
    if (quest.house?.id && !quest.house.tested) out.push(hs === 'storm' ? { text: 'Test the roof in the rain', done: false } : { text: hs === 'reeds' ? 'Cut reeds for the roof' : 'Carry logs for the hut', done: hs === 'rest' });
    if (dir) out.push({ text: dir.label.replace(/^\S+\s/, ''), done: false });
    else if (pend) out.push({ text: pend.replace(/\s*\(.*\)$/, ''), done: false });
    const newPlaces = SITES.filter((s) => !quest.finds.includes(s)).length;
    if (!dir && quest.waterDone && newPlaces) out.push({ text: `Explore the far lands (${SITES.length - newPlaces} of ${SITES.length} places)`, done: false });
    if (hasPen()) out.push({ text: 'Water the animals', done: farm.doneToday });
    if (hasPen() && farm.doneToday && pendingCall()) out.push({ text: 'Help Oki', done: false });
    return morningPlan(out);
  }
  function renderPlan() {
    const show = profile.step === 'free' && !!quest.house;
    planEl.hidden = !show; if (!show) return;
    const list = planItems();
    planEl.replaceChildren(h('button.is-plan-h', { type: 'button', 'aria-expanded': String(planOpen), onclick: () => { planOpen = !planOpen; renderPlan(); } }, `📋 Day ${farm.day} plan ${planOpen ? '▾' : '▸'}`),
      ...(planOpen ? list.map((it) => h('div.is-plan-i' + (it.done ? '.done' : ''), it.done ? '✓ ' : '○ ', it.text)) : []));
  }
  function refresh() {
    view?.setItems(items, modelOpts());
    view?.setBadges(badges());
    const season = seasonOf(farm.day);
    title.replaceChildren(h('strong', 'My island'), h('span.is-sub', profile.step === 'free' ? `Day ${farm.day} · ${season === 'rainy' ? '🌧️ rainy' : '☀️ dry'} season${farm.drought ? ' · drought' : ''}` : 'The Last Light'));
    bagBtn.hidden = profile.step !== 'free' || !quest.house;
    renderBoard();
    renderPlan();
    if (profile.step === 'free' && season !== shownSeason) { shownSeason = season; view?.setSeason(season === 'dry' ? 1 : 0); }
    if (profile.step === 'free') goal(pending());
    rain.classList.toggle('on', rain.classList.contains('storm') || (profile.step === 'free' && season === 'rainy'));
    render();
  }
  const wctx: WaterCtx = {
    mentor, terrain, items: () => items, farm: () => farm, saveFarm: (f) => { farm = f; saveFarm(f); },
    stage: () => profile.start?.stage ?? stageForAge(profile.age ?? 8), age: () => profile.age ?? 8, nick: () => profile.nickname ?? 'explorer',
    walk: (from, to, trips) => view ? view.walkPerson('kid', from, to, trips) : Promise.resolve(),
    refresh: () => refresh(),
    learn: (id) => { const r = learn(farm, id, localDate()); if (r.isNew) { farm = r.farm; saveFarm(farm); note(`${CARD_NOTE}: ${CARD[id].title}`); say(`📔 New Field Journal card: ${CARD[id].title}`); } },
  };
  async function run(task: () => Promise<unknown>) {
    if (busy) return;
    busy = true; ghost = null; selected = null; pipeMode = false; chanMode = false; view?.setGhost(null); render();
    try { await task(); } finally {
      busy = false; document.body.classList.remove('cine'); mentor.hide(); view?.release(); refresh();
      if (pendingPlace) { const k = pendingPlace; pendingPlace = null; startPlacing(k); }
    }
  }
  const pendingCall = () => nextCall(farm.calls, farm.day, farm.callDay, farm.doneToday);
  const hutState = () => {
    const hs = quest.house;
    if (!hs?.id || hs.tested) return null;
    return progress(hs).done ? 'storm' : hs.day !== farm.day ? (hs.logs < logsNeeded(hs) ? 'logs' : 'reeds') : 'rest';
  };
  const hasPen = () => items.some((q) => q.kind === 'pen');
  function job() {
    const dir = director();
    if (dir) { run(dir.run); return; }
    const hs = hutState();
    if (hs === 'logs' || hs === 'reeds') { run(() => gatherScene(hctx)); return; }
    if (hs === 'storm') { run(() => stormTest(hctx)); return; }
    if (!hasPen()) { run(() => nightfall()); return; }
    if (!farm.doneToday) { run(() => waterDay(wctx)); return; }
    const call = pendingCall();
    if (call) { run(async () => { await runCall(wctx, call); await didYouKnow(); }); return; }
    run(() => nightfall());
  }
  /** S5: the evening. Campfire recap, feelings check, the night report, then morning with today's plan (or sleep, if play time is nearly up). */
  async function nightfall() {
    const nick = profile.nickname ?? 'explorer', helper = (profile.start?.stage ?? stageForAge(profile.age ?? 8)) === 'helper';
    if (hasPen() && farm.doneToday) note('watered the animals');
    const home = items.find((q) => q.kind === 'hut') ?? items.find((q) => q.kind === 'leanto') ?? shelterSpot(terrain);
    view?.flyTo(home.x + 1, home.z + 2, 8);
    view?.setSky(0.88, { x: home.x + 1, z: home.z + 3 });
    sfx.tap();
    await mentor.say('tamo', `${recap(quest.today?.day === farm.day ? quest.today.did : [], nick, helper)} Look up: the stars are out.`, ['🔥 Next ▸']);
    await evening(nctx);
    await offerPage(nctx);
    const date = localDate(), fl = loadFeelings();
    if (!askedToday(fl, date)) {
      mentor.hide();
      const f = await feelingsCheck(pages, mentor, nick);
      if (f) try { localStorage.setItem(FEEL_KEY, JSON.stringify(addFeeling(fl, { date, day: farm.day, f }))); } catch { /* storage full */ }
    }
    const r = await endTheDay(wctx);
    if (sleepAfterCampfire(profile.limitMin, minutesLeft(profile))) { mentor.hide(); rest(true); view?.setSky(0); return; }
    view?.setSky(0.3); await wait(500); view?.setSky(0);
    await afterNight(r);
    await remember(nctx);
    const plan = planItems().filter((it) => !it.done).map((it) => it.text.toLowerCase());
    await mentor.say('tamo', `Good morning, ${nick}! It's day ${farm.day}. Today's plan: ${plan.join(', then ')}.`, ['Let\'s go ▸']);
    if (r.happy && !farm.trails.length) await didYouKnow();
  }
  /** After a success, never during a task: a "Did you know?" that opens the next Library trail. */
  async function didYouKnow() {
    const t = nextTrail(farm.trails); if (!t) return;
    farm = { ...farm, trails: [...farm.trails, t.id] }; saveFarm(farm);
    const i = await mentor.say('mira', `${t.emoji} ${t.teaser}`, ['Later', '📚 Open the Library']);
    if (i === 1) { mentor.hide(); await new Promise<void>((done) => pages.append(libraryPage(farm.trails, mentor, done, theBook()))); }
  }
  function openJournal() {
    if (busy) return;
    pages.append(journalPage(farm, () => {}, () => pages.append(libraryPage(farm.trails, mentor, () => {}, theBook()))));
  }
  function theBook() {
    return {
      pages: FINDS.filter((f) => f.page && quest.finds.includes(f.id)).map((f) => ({ n: f.page!, ...PAGES[f.page! - 1] })),
      learned: CARDS.filter((c) => farm.journal[c.id]).map((c) => ({ emoji: c.emoji, title: c.title, text: c.text })),
    };
  }

  /* ---------- placement ---------- */
  const check = (g: Omit<Ghost, 'ok'>): Ghost => ({ ...g, ok: whyNot(terrain, items, g) === null });
  const centred = (kind: Kind, r: Turn, x: number, z: number, size?: { w?: number; d?: number }) => {
    const { w, d } = turnedSize(kind, r, size);
    return { x: x - Math.floor((w - 1) / 2), z: z - Math.floor((d - 1) / 2) };
  };

  function startPlacing(kind: Kind, id?: string) {
    selected = null;
    if (kind === 'channel' && !id) { chanMode = true; say('Tap next to the stream to start, then tile by tile toward the farm. Tap a channel to fill it in.'); refresh(); return; }
    if (kind === 'pipe' && !id) { pipeMode = true; say('Tap the ground to lay a pipe. Tap a pipe to take it away.'); refresh(); return; }
    if (!id && items.filter((p) => p.kind === kind).length >= KINDS[kind].max) { say(WHY_TEXT.limit); render(); return; }
    const from = id ? items.find((p) => p.id === id) : undefined;
    const size = from?.w ? { w: from.w, d: from.d, cells: from.cells } : kind === 'hut' && quest.house && !quest.house.id ? { w: quest.house.w, d: quest.house.d, cells: quest.house.cells } : {};
    let g: Ghost | null = from ? check({ kind, x: from.x, z: from.z, r: from.r, id, ...size }) : null;
    if (!g) {                                             // the nearest good spot to the middle of the screen
      const cam = view!.camState(), cx = Math.round(cam.x + N / 2 - 0.5), cz = Math.round(cam.z + N / 2 - 0.5);
      for (let rad = 0; rad < N && !g?.ok; rad++)
        for (let dz = -rad; dz <= rad && !g?.ok; dz++) for (let dx = -rad; dx <= rad && !g?.ok; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
          const c = check({ kind, ...size, ...centred(kind, 0, cx + dx, cz + dz, size), r: 0 });
          if (c.ok) g = c;
        }
      g ??= check({ kind, ...size, ...centred(kind, 0, cx, cz, size), r: 0 });
    }
    ghost = g;
    view!.setGhost(ghost);
    say(id ? 'Drag it or tap where it should go.' : `Drag the ${KINDS[kind].name.toLowerCase()} or tap the island, then press Place.`);
    render();
  }
  function moveGhost(x: number, z: number) {
    if (!ghost) return;
    const c = centred(ghost.kind, ghost.r, x, z, ghost);
    if (c.x === ghost.x && c.z === ghost.z) return;
    ghost = check({ ...ghost, ...c }); view?.setGhost(ghost); render();
  }
  function turnGhost() {
    if (!ghost) return;
    ghost = check({ ...ghost, r: ((ghost.r + 1) % 4) as Turn }); view?.setGhost(ghost); render();
  }
  function place() {
    if (!ghost) return;
    const why = whyNot(terrain, items, ghost);
    if (why) { say(WHY_TEXT[why]); return; }
    const g = ghost;
    const next = g.id ? items.map((p) => (p.id === g.id ? { ...p, x: g.x, z: g.z, r: g.r } : p))
      : [...items, { id: newId(g.kind, items), kind: g.kind, x: g.x, z: g.z, r: g.r, ...(g.w ? { w: g.w, d: g.d, ...(g.cells ? { cells: g.cells } : {}) } : {}) }];
    if (g.kind === 'hut' && !g.id && quest.house && !quest.house.id) quest = { ...quest, house: { ...quest.house, id: next[next.length - 1].id } }, saveQuest(quest);
    ghost = null; view?.setGhost(null);
    commit(next);
    sfx.place();
    say(g.kind === 'hut' && quest.house && !quest.house.tested && !g.id ? 'Hut site marked! Press 🪵 Gather to start bringing logs.' : `${KINDS[g.kind].name} ${g.id ? 'moved' : 'built'}!`);
    if (g.kind === 'tank' && !g.id) { const id = next[next.length - 1].id; run(async () => { await tankSetup(wctx, id); if (quest.water === 'tank' && !quest.waterDone) setQuest({ ...quest, waterDone: true }); }); }
    if (g.kind === 'well' && !g.id && quest.water === 'well' && !quest.waterDone) { const id = next[next.length - 1].id; run(() => digWell(id)); }
    if (g.kind === 'field' && !g.id && quest.path === 'land') say('Field ready! Press 🌱 Sow the field.');
    if (g.kind === 'shed' && !g.id) run(() => workshop(wctx));
  }
  function cancel() { ghost = null; selected = null; view?.setGhost(null); render(); }

  function tapTile(x: number, z: number) {
    if (profile.step === 'explore' && !busy && !announcing && !mentor.el.classList.contains('on')) { walkTo(idx(x, z)); return; }
    if (profile.step !== 'free' || busy || announcing) return;
    if (ghost) { moveGhost(x, z); return; }
    if (chanMode) {
      const there = items.find((q) => q.kind === 'channel' && q.x === x && q.z === z);
      if (there) { commit(items.filter((q) => q !== there)); return; }
      const why = whyNot(terrain, items, { kind: 'channel', x, z, r: 0 });
      if (why) { say(why === 'river' ? 'That is the stream itself. Dig right next to it.' : WHY_TEXT[why]); return; }
      commit([...items, { id: newId('channel', items), kind: 'channel', x, z, r: 0 }]); sfx.tap();
      return;
    }
    if (pipeMode) {
      const there = items.find((q) => q.kind === 'pipe' && q.x === x && q.z === z);
      if (there) { commit(items.filter((q) => q !== there)); return; }
      if (pipesFree(farm, items) <= 0) { say('No pipe pieces left. Make more from bamboo in the workshop 🛠️.'); return; }
      const why = whyNot(terrain, items, { kind: 'pipe', x, z, r: 0 });
      if (why) { say(WHY_TEXT[why]); return; }
      commit([...items, { id: newId('pipe', items), kind: 'pipe', x, z, r: 0 }]); sfx.tap();
      return;
    }
    const hit = items.find((p) => footprint(p.kind, p.x, p.z, p.r, p).some(([a, b]) => a === x && b === z));
    if (hit) select(hit.id);
    else if (selected) { selected = null; render(); }
    else if (inside(x, z) && terrain.h[idx(x, z)]) walkTo(idx(x, z));
  }

  /* ---------- S1: walking, fog, finds, the board, the map ---------- */
  let announcing = false;
  let walking = 0;
  const findWaiters: { ids: FindId[]; done: () => void }[] = [];
  const kidTile = () => quest.at;
  /** The explorer's look, with the palm-leaf sun hat in the dry season once Mira has made it. */
  const kidLook = () => { const L = profile.look ?? KID0; return quest.clothes?.includes('sunhat') && seasonOf(farm.day) === 'dry' ? { ...L, hat: 'straw', hatc: '#E8B57A' } : L; };
  function placeKid() {
    const at = quest.at, x = at % N, z = (at / N) | 0;
    view?.setPerson('kid', kidLook(), x, z);
    if (!view) return;
    if (profile.pet) { if (view.tileOfFriend('pet') === null) { view.setPet(profile.pet.kind); view.petTo(at); } else if (view.called('pet')) view.petTo(at); }
    if (quest.donkey && view.tileOfFriend('donkey') === null) {                // Dusty grazes near the camp
      const home = items.find((q) => q.kind === 'hut') ?? items.find((q) => q.kind === 'leanto'), near = home && findPath(terrain, solid(), at, idx(home.x + 3, home.z + 3));
      view.setDonkey(true, near?.length ? near[near.length - 1] : undefined);
    }
  }
  const DEEP = 'The water is too deep here. Cross on the stepping stones.';
  let solidOf: Placed[] | null = null, solidSet = new Set<number>();
  /** Tiles nobody can walk on; worked out again only when something was built or moved. */
  const solid = () => { if (solidOf !== items) { solidOf = items; solidSet = blockedSet(terrain, items); } return solidSet; };
  /** The explorer comes onto a tile: the fog lifts, and places close by may be found. */
  function reach(i: number, also: Find[] = []): Find[] {
    const x = i % N, z = (i / N) | 0, r = reveal(quest.fog, x, z);
    quest = { ...quest, at: i, fog: r.fog };
    if (r.fresh.length) view?.clearFog(r.fresh);
    return holdFinds ? [] : findsNear(x, z, [...quest.finds, ...also.map((f) => f.id)], quest.fog, terrain);
  }
  /** Walking with the pad: the same things happen as on a walk to a tapped place. */
  function entered(i: number) {
    const found = reach(i);
    if (refused && !nearSite(refused)) refused = null;
    checkArrive();
    if (found.length) { saveQuest(quest); void (async () => { for (const f of found) await announce(f); })(); }
  }
  function parked() { saveQuest(quest); offerSite(); }
  const nearSite = (s: SiteId) => Math.max(Math.abs(FIND[s].x - (quest.at % N)), Math.abs(FIND[s].z - ((quest.at / N) | 0))) <= 1;
  let refused: SiteId | null = null;                             // asked here already: not again until the child has walked away
  /** Standing at a place where something can be gathered today. */
  function offerSite() {
    const site = profile.step === 'free' && !busy && !announcing && !ghost && !pipeMode && !chanMode ? SITES.find((s) => nearSite(s) && s !== refused && canGather(quest, s, farm.day)) : undefined;
    if (!site) return;
    refused = site;
    run(async () => {
      const i = await mentor.say(site === 'wreck' || site === 'quarry' || site === 'bamboo' ? 'tamo' : 'mira', `${FIND[site].emoji} ${FIND[site].name}. Shall we take some?`, ['Not now', '🧺 Yes ▸']);
      if (i === 1) { if (quest.donkey) view?.bring('donkey'); await gatherAt(sctx, site); }
    });
  }
  /** Walk the explorer to a tile; clears fog on the way and stops to announce finds. */
  async function walkTo(tile: number): Promise<void> {
    if (!view) return;
    const from = view.tileOf('kid') ?? quest.at;
    view.stopWalk('kid');
    const path = findPath(terrain, solid(), from, tile);
    if (!path) { say(terrain.h[tile] && terrain.river[tile] ? DEEP : 'You can\'t walk there.'); return; }
    if (!path.length) { await announceNear(); return; }
    const my = ++walking;
    const found: Find[] = [];
    sfx.tap();
    await view.walkPath('kid', path, (i) => {
      const seen = reach(i, found);
      if (seen.length) { found.push(...seen); view?.stopWalk('kid'); }
    }, path.length > 14 ? 190 : 330);
    saveQuest(quest);
    checkArrive();
    if (my !== walking && !found.length) return;
    for (const f of found) await announce(f);
    // found something on the way: carry on to where the child tapped
    if (found.length && my === walking && quest.at !== tile && (profile.step === 'free' || profile.step === 'explore') && !mentor.el.classList.contains('on')) { await walkTo(tile); return; }
    refused = null;                                                // the child walked here on purpose
    offerSite();
  }
  /** Scenes that wait until the child has walked somewhere. */
  const arrivals: { tile: number; done: () => void }[] = [];
  function checkArrive() {
    const x = quest.at % N, z = (quest.at / N) | 0;
    for (const a of arrivals.slice()) if (Math.max(Math.abs((a.tile % N) - x), Math.abs(((a.tile / N) | 0) - z)) <= 1) { arrivals.splice(arrivals.indexOf(a), 1); a.done(); }
  }
  /** While the child follows Noor's map, the cave does not give itself away. */
  let holdFinds = false;
  async function announceNear() {
    const x = quest.at % N, z = (quest.at / N) | 0;
    for (const f of findsNear(x, z, quest.finds, quest.fog, terrain)) await announce(f);
  }
  async function announce(f: Find) {
    if (quest.finds.includes(f.id)) return;
    const outer = announcing;
    announcing = true;
    view?.stopWalk('kid');
    if (f.page) { view?.bring('pet'); await readClue(nctx, f); }
    view?.petJoy(); sfx.right();
    setQuest({ ...quest, finds: [...quest.finds, f.id] });
    if (f.page) view?.setFinds(quest.finds);
    const wasOn = mentor.el.classList.contains('on');
    try {
      if (f.page) {
        const pg = PAGES[f.page - 1];
        const i = await mentor.say('tamo', `${f.say} 📜 Page ${f.page} of 5 of Noor's journal: "${pg.title}".`, ['Keep it', '📖 Read it']);
        if (i === 1) await mentor.say('tamo', pg.text, ['Put it in my journal ▸']);
        say(`📖 Noor's journal: ${quest.finds.filter((id) => FIND[id as FindId]?.page).length} of 5 pages`);
        holdFinds = f.id === 'page2';
        try { await afterPage(nctx, f); } finally { holdFinds = false; }
      } else {
        await mentor.say(profile.step === 'free' && (f.id === 'figs' || f.id === 'soil' || f.id === 'fishing') ? 'mira' : 'tamo', `${f.emoji} ${f.name}! ${f.say}`, ['On my map ▸']);
        if (f.id === 'stream' || f.id === 'spring') wctx.learn('boil');
        if (f.goal) say(`${GOAL_INFO[f.goal].emoji} ${GOAL_INFO[f.goal].name}: ${boardView().find((g) => g.goal === f.goal)!.next}`);
      }
    } finally {
      announcing = outer;
      if (!busy && !announcing) view?.release();
      if (!wasOn) mentor.hide();
    }
    for (const w of findWaiters.slice()) if (w.ids.every((id) => quest.finds.includes(id))) { findWaiters.splice(findWaiters.indexOf(w), 1); w.done(); }
  }
  const boardView = () => boardOf({ finds: quest.finds, shelter: quest.shelter, fireLit: quest.fireLit, boiled: quest.boiled, tools: quest.tools, food: quest.food, hutPct: quest.house?.id ? Math.round(50 * (progress(quest.house).walls + progress(quest.house).roof)) : undefined });
  function renderBoard() {
    const show = !['parent', 'profile', 'story'].includes(profile.step);
    board.hidden = !show;
    if (!show) return;
    const need = needOf(quest.fedDay ?? 0, quest.house?.day ?? 0, farm.day), ni = NEED_INFO[need];
    board.replaceChildren(...boardView().map((g) => h('button.is-goalchip', { type: 'button', 'data-goal': g.goal, 'data-state': g.state, 'aria-label': `${GOAL_INFO[g.goal].name}: ${g.next}`, onclick: () => openBoard() },
      h('span', GOAL_INFO[g.goal].emoji), h('i', { 'aria-hidden': 'true' }))),
      ...(profile.step === 'free' && quest.house ? [h('button.is-goalchip.need', { type: 'button', 'data-need': need, 'aria-label': ni.text, onclick: () => say(ni.text) }, h('span', ni.emoji))] : []));
  }
  function openBoard() {
    const rows = boardView().map((g) => h('div.bd-row', { 'data-state': g.state }, h('span.bd-emoji', GOAL_INFO[g.goal].emoji),
      h('div', h('strong', GOAL_INFO[g.goal].name), h('p', g.next)), h('span.bd-state', ['Not found', 'Spotted', 'Good for now', 'Done ✓'][g.state])));
    const page = h('div.ob-page.bd-page', h('div.ob-card',
      h('div.row.between', h('h1', '📋 Survival board'), h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Close')),
      h('p.muted', 'Shelter, water, food, fire and tools keep you alive. Explore to find what you need.'),
      ...rows,
      h('p.small.muted', `Explored: ${Math.round(seenShare(terrain, quest.fog) * 100)}% of the island · Journal pages: ${quest.finds.filter((id) => FIND[id as FindId]?.page).length} of 5`),
      h('button.ob-btn.go', { type: 'button', onclick: () => { page.remove(); void openMap(); } }, '🗺️ Open my map')));
    pages.append(page);
  }
  function goal(text: string | null, at?: { x: number; z: number } | null) {
    goalLine.textContent = text ?? ''; goalLine.classList.toggle('on', !!text);
    view?.setBeacon(at ?? null);
  }
  /** Open the map. A question about it comes once for every 3 new places found. */
  async function openMap(): Promise<void> {
    const stg = profile.start?.stage ?? stageForAge(profile.age ?? 8);
    const places = quest.finds.filter((id) => !FIND[id as FindId]?.page).length;
    const wantQ = profile.step === 'free' && places >= (quest.mapAsked + 1) * 3;
    await new Promise<void>((done) => {
      const { el, extra } = mapPage(terrain, quest, stg, kidTile(), done);
      pages.append(el);
      if (!wantQ) return;
      const lvl = tierOf(farm.tiers, 'map', stg);
      const bx = terrain.boat % N, bz = (terrain.boat / N) | 0;
      const prob = mapQuestion(stg, lvl, { x: bx, z: bz, name: 'the boat' }, quest.finds.map((id) => FIND[id as FindId]), new SeededRandom(randomSeed()));
      if (!prob) return;
      el.querySelector<HTMLButtonElement>('[data-act=close-map]')!.hidden = true;
      const box = h('div.map-q');
      extra.append(box);
      const m2 = new Mentor(); m2.voice = mentor.voice;
      box.append(m2.el);
      (async () => {
        const right = await askOn(m2, prob);
        farm = { ...farm, tiers: { ...farm.tiers, map: nextTier(lvl, right) } }; saveFarm(farm);
        setQuest({ ...quest, mapAsked: quest.mapAsked + 1 });
        wctx.learn('mapscale');
        await m2.say('tamo', right ? `Yes! ${prob.explain}` : `Look again: ${prob.explain}`, ['Close the map ▸']);
        el.remove(); done();
      })();
    });
  }
  async function askOn(m: Mentor, p: Problem): Promise<boolean> {
    const g = await ask(m, 'tamo', p);
    return g === p.answer;
  }
  function select(id: string) {
    if (ghost || busy) return;
    if (pipeMode || chanMode) { const q = items.find((p) => p.id === id); if (q) tapTile(q.x, q.z); return; }
    selected = selected === id ? null : id; render();
  }
  function turnSelected() {
    const p = items.find((q) => q.id === selected); if (!p) return;
    const r = ((p.r + 1) % 4) as Turn, why = whyNot(terrain, items, { ...p, r });
    if (why) { say('No room to turn it here. ' + WHY_TEXT[why]); return; }
    commit(items.map((q) => (q.id === p.id ? { ...q, r } : q)));
  }
  function remove() {
    const p = items.find((q) => q.id === selected); if (!p) return;
    selected = null;
    if (quest.house?.id === p.id) setQuest({ ...quest, house: { ...quest.house, id: undefined } });   // the materials stay; it can be put down again
    commit(items.filter((q) => q.id !== p.id));
    say(`${KINDS[p.kind].name} put away. Undo brings it back.`);
  }

  /* ---------- bottom bars ---------- */
  function render() {
    undoBtn.disabled = !undo.length;
    undoBtn.hidden = profile.step !== 'free';
    clear(bar); clear(tray);
    const free = profile.step === 'free' && !busy;
    stage.classList.toggle('piping', pipeMode || chanMode);
    const hs = hutState(), dir = director();
    jobBtn.hidden = !free || !!ghost || pipeMode || chanMode || !!selected || (!hasPen() && !hs && !dir && !quest.house);
    jobBtn.textContent = dir ? dir.label : hs === 'logs' ? `🪵 Gather logs · day ${farm.day}` : hs === 'reeds' ? `🌾 Cut reeds · day ${farm.day}` : hs === 'storm' ? '🌧️ Is the roof dry?'
      : !hasPen() ? `🌙 End day ${farm.day}` : !farm.doneToday ? `💧 Water the farm · day ${farm.day}` : pendingCall() ? '🔧 Oki needs help!' : `🌙 End day ${farm.day}`;
    if (!free) { bar.classList.remove('on'); tray.classList.add('off'); return; }
    if (chanMode) {
      const cn = channelNet(terrain, items);
      bar.classList.add('on'); tray.classList.add('off');
      bar.append(h('span.is-what', `🏞️ Channel · ${cn.wet.size} with water`, h('small', 'Start next to the stream. Water runs only downhill or along flat ground. 💧 = water flows, ⬆️✖ = uphill, · = not joined.')),
        h('button.is-btn.ok', { type: 'button', 'data-act': 'channel-done', onclick: () => { chanMode = false; refresh(); void channelDone(); } }, '✓ Done'));
      return;
    }
    if (pipeMode) {
      bar.classList.add('on'); tray.classList.add('off');
      bar.append(h('span.is-what', `🔧 Pipes · ${pipesFree(farm, items)} pieces left`, h('small', 'Water flows only to ground lower than the water in the tank. 💧 = water arrives, ⬆️✖ = too high, · = not joined to a tank.')),
        h('button.is-btn.ok', { type: 'button', onclick: () => { pipeMode = false; if (items.some((q) => q.kind === 'pipe')) wctx.learn('downhill'); refresh(); } }, '✓ Done'));
      return;
    }
    bar.classList.toggle('on', !!(ghost || selected));
    tray.classList.toggle('off', !!(ghost || selected));
    if (ghost) {
      bar.append(
        h('span.is-what', `${KINDS[ghost.kind].emoji} ${KINDS[ghost.kind].name}`, h('small', ghost.ok ? 'Good spot' : WHY_TEXT[whyNot(terrain, items, ghost)!])),
        h('button.is-btn', { type: 'button', onclick: turnGhost }, '⟳ Turn'),
        h('button.is-btn.ok', { type: 'button', onclick: place, disabled: !ghost.ok }, '✓ Place'),
        h('button.is-btn', { type: 'button', 'aria-label': 'Cancel', onclick: cancel }, '✕'));
      return;
    }
    const sel = items.find((p) => p.id === selected);
    if (sel) {
      const tk = sel.kind === 'tank' ? farm.tanks[sel.id] : undefined;
      const info = tk ? `${tk.L}/${tk.cap} L on a ${tk.stand} stand (holds ${STAND[tk.stand].kg} kg)${tk.broken ? ', stand broken' : ''}` : sel.id === quest.house?.id && quest.house.tested ? `Comfort ${'❤️'.repeat(comfort(quest.house, quest.room ?? [], profile.age ?? 8).hearts) || '🤍'}` : KINDS[sel.kind].hint;
      bar.append(
        h('span.is-what', `${KINDS[sel.kind].emoji} ${KINDS[sel.kind].name}`, h('small', info)),
        ...(tk && overloaded(tk) ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => drainTank(wctx, sel.id)) }, '💧 Let water out')] : []),
        ...(sel.id === quest.house?.id && quest.house.tested ? [h('button.is-btn.ok', { type: 'button', 'data-act': 'go-in', onclick: () => run(() => goInside(rctx)) }, '🚪 Go inside')] : []),
        ...(sel.kind === 'shed' ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => workshop(wctx)) }, '🛠️ Open workshop')] : []),
        ...(tk?.broken || (sel.kind === 'tank' && !tk) ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => tankSetup(wctx, sel.id)) }, '🔨 New stand')] : []),
        h('button.is-btn', { type: 'button', onclick: () => startPlacing(sel.kind, sel.id) }, '✥ Move'),
        ...(sel.id === quest.house?.id && quest.room?.length ? [] : [h('button.is-btn', { type: 'button', onclick: turnSelected }, '⟳ Turn')]),
        h('button.is-btn', { type: 'button', onclick: remove }, '⤓ Put away'),
        h('button.is-btn', { type: 'button', 'aria-label': 'Close', onclick: cancel }, '✕'));
      return;
    }
    for (const k of [...KIND_ORDER, ...(quest.water === 'channel' ? ['channel' as Kind] : [])]) {
      const left = KINDS[k].max - items.filter((p) => p.kind === k).length;
      const drawFirst = k === 'hut' && quest.shelter === 1 && !quest.house;
      const building = k === 'hut' && !!quest.house?.id && !quest.house.tested;
      tray.append(h('button.is-card', { type: 'button', 'data-kind': k, disabled: left <= 0, onclick: () => (drawFirst ? run(() => designHut()) : startPlacing(k)) },
        h('span.is-emoji', KINDS[k].emoji), h('span', KINDS[k].name), h('small', drawFirst ? 'Draw it on the ground' : building ? 'Building' : left > 0 ? `${left} to build` : 'Built')));
    }
  }

  makeView();
  view!.setLight(storyLight(quest));
  render();

  /* ---------- onboarding flow ---------- */
  const ctx: StoryCtx = {
    root: pages, view: () => view!, terrain, mentor,
    profile: () => profile,
    save: (p) => { profile = p; saveProfile(p); mentor.easy = easy(); if (p.voice !== mentor.voice) { mentor.voice = p.voice; } renderBoard(); },
    leantoAt: (x, z) => { if (!items.some((q) => q.kind === 'leanto')) { items = [...items, { id: newId('leanto', items), kind: 'leanto', x, z, r: 0 }]; saveItems(items); view?.setItems(items); } },
    quest: () => quest,
    setQuest,
    walkKid: (tile) => walkTo(tile),
    waitFinds: (ids) => ids.every((id) => quest.finds.includes(id)) ? Promise.resolve() : new Promise((done) => findWaiters.push({ ids, done })),
    goal,
    arrive: (tile) => { const x = quest.at % N, z = (quest.at / N) | 0; return Math.max(Math.abs((tile % N) - x), Math.abs(((tile / N) | 0) - z)) <= 1 ? Promise.resolve() : new Promise((done) => arrivals.push({ tile, done })); },
    openMap,
    stage: () => profile.start?.stage ?? stageForAge(profile.age ?? 8),
    easy,
    noticed: (skill, ok, ms) => { profile = { ...profile, runs: notice(profile.runs, skill, ok, profile, ms) }; saveProfile(profile); },
    level: (skill) => levelNow(profile.runs, skill, profile),
    learn: (id) => wctx.learn(id),
  };
  /** A short question inside a scene; its level moves with the answers. */
  const askP = async (p: Problem): Promise<boolean> => { const right = await askOn(mentor, p); const lvl = tierOf(farm.tiers, p.family, profile.start?.stage ?? stageForAge(profile.age ?? 8)); farm = { ...farm, tiers: { ...farm.tiers, [p.family]: nextTier(lvl, right) } }; saveFarm(farm); return right; };
  const nearestBank = (x: number, z: number): [number, number] => {
    let best: [number, number] = [x, z], bd = Infinity;
    for (const i of terrain.riverPath) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = (i % N) + ax, nz = ((i / N) | 0) + az;
      if (!inside(nx, nz) || terrain.river[idx(nx, nz)] || !terrain.h[idx(nx, nz)]) continue;
      const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; best = [nx, nz]; }
    }
    return best;
  };
  const hutTile = (): [number, number] => { const hut = items.find((q) => q.id === quest.house?.id), s0 = shelterSpot(terrain); return hut ? [hut.x, hut.z + turnedSize('hut', hut.r, hut).d] : [s0.x - 1, s0.z + 2]; };
  const famLevel = (f: Family) => tierOf(farm.tiers, f, ctx.stage());
  const hctx: HutCtx = {
    mentor, easy, noticed: ctx.noticed, donkey: () => !!quest.donkey,
    stage: ctx.stage, nick: () => profile.nickname ?? 'explorer',
    house: () => quest.house, setHouse: (hs: House) => setQuest({ ...quest, house: hs }),
    walk: (id, from, to, trips, prop) => view ? view.walkPerson(id, from, to, trips, 800, prop) : Promise.resolve(),
    hutTile, woods: [WOODS.x - 2, WOODS.z], reeds: () => { const [x, z] = hutTile(); return nearestBank(x, z); },
    storm: (on) => { rain.classList.toggle('storm', on); rain.classList.toggle('on', on || (profile.step === 'free' && seasonOf(farm.day) === 'rainy')); view?.setSky(on ? 0.45 : 0); },
    refresh: () => refresh(), learn: (id) => wctx.learn(id), day: () => farm.day,
    finished: () => setQuest({ ...quest, shelter: 2 }),
    rates: () => tripRates(quest.tools, !!quest.donkey),
    morning: () => campMorning(cctx, (quest.house?.logs ?? 0) > 0),
    focus: () => {
      const hut = items.find((q) => q.id === quest.house?.id); if (!hut || !view) return;
      const { w, d } = turnedSize('hut', hut.r, hut), [kx, kz] = hutTile();
      quest = { ...quest, at: idx(kx, kz) }; placeKid(); if (quest.donkey) view.bring('donkey');
      view.setPerson('tamo', TAMO, hut.x + w, hut.z + d, [hut.x, hut.z]);
      view.flyTo(hut.x + w / 2, hut.z + d / 2 + 0.5, 9);
    },
  };
  const cctx: CampCtx = {
    mentor, stage: hctx.stage, age: () => profile.age ?? 8, nick: hctx.nick, pet: () => profile.pet,
    quest: () => quest, setQuest, ask: (p) => askP(p), level: () => famLevel('gather'), learn: (id) => wctx.learn(id), day: () => farm.day,
    donkeyOn: () => view?.setDonkey(true), petJoy: () => view?.petJoy(),
    petRound: (tiles) => { view?.bring('pet'); return view ? view.petWalk(tiles, 320) : Promise.resolve(); },
    say,
  };
  const dctx: DrawCtx = {
    root: pages, view: () => view!, terrain, items: () => items, mentor, stage: ctx.stage, easy, age: () => profile.age ?? 8,
    petName, spot: () => { const s = shelterSpot(terrain); return { x: s.x - 3, z: s.z - 1 }; },
    stand: (x, z) => { quest = { ...quest, at: idx(x, z) }; view?.setPerson('kid', kidLook(), x, z); }, say, rates: () => hctx.rates(),
  };
  const rctx: RoomCtx = {
    ...dctx, hut: () => items.find((q) => q.id === quest.house?.id)!, door: () => quest.house?.door,
    pieces: () => quest.room ?? [], setPieces: (room) => setQuest({ ...quest, room }), learn: (id) => wctx.learn(id),
  };
  const nctx: NoorCtx = {
    root: pages, mentor, view: () => view!, terrain, stage: ctx.stage, easy, nick: hctx.nick, look: kidLook, pet: petName, day: () => farm.day,
    quest: () => quest, setQuest, walkKid: (tile) => walkTo(tile), goal, learn: (id) => wctx.learn(id), say,
    petWalk: (to) => { const from = view?.tileOfFriend('pet') ?? view?.tileOf('kid') ?? quest.at, path = findPath(terrain, solid(), from, to); return view && path?.length ? view.petWalk(path.slice(0, 6), 240) : Promise.resolve(); },
    home: () => items.find((q) => q.id === quest.house?.id) ?? shelterSpot(terrain),
  };
  const sctx: SiteCtx = { root: pages, mentor, stage: ctx.stage, easy, day: () => farm.day, quest: () => quest, setQuest, learn: (id) => wctx.learn(id), say, refresh: () => refresh() };
  /* ---------- S4: the needs director (water plan, then Land or Sea) ---------- */
  function director(): { label: string; run: () => Promise<void> } | null {
    if (!quest.house?.tested) return null;
    if (!quest.water) return { label: '💧 Plan our water', run: () => waterIntro(pctx) };
    if (!quest.waterDone) return null;
    // Noor's story comes back every day: the animal friend finds the next page
    const pages5 = pagesOf(quest) >= 5;
    if (!pages5 && quest.sniffDay !== farm.day && nextPage(quest)) return { label: `🐾 Follow ${petName()}`, run: () => { view?.bring('pet'); return petLeads(nctx); } };
    if (!quest.path) return { label: '🧭 What next?', run: async () => { await pathChoice(pctx); } };
    const st = quest.pathStep ?? 0;
    if (quest.path === 'land' && st < 2 && items.some((q) => q.kind === 'field')) return { label: '🌱 Sow the field', run: () => landStep(pctx) };
    if (quest.path === 'sea' && st < 2 && quest.pathDay !== farm.day) return { label: st ? '🛶 Build a raft' : '🎣 Go fishing', run: async () => { await seaStep(pctx); setQuest({ ...quest, pathDay: farm.day }); } };
    if (!pages5 || st < 2) return null;
    if (!quest.mill) return { label: '🌬️ Repair the windmill', run: () => fixMill(nctx) };
    if (!quest.relit) {
      const oil = RECIPES.find((r) => r.id === 'oil')!, no = canMake(quest, oil);
      if (no === 'made') return { label: '🔥 Light the lamp', run: () => lightLamp(nctx) };
      if (no === 'short') return quest.gathered?.olives === farm.day ? null : { label: '🫒 Fetch olives for the lamp', run: () => fetchOlives(missing(quest, oil)[0][1]) };
      return { label: '🫗 Press the olives', run: async () => { await walkTo(idx(FIND.windmill.x - 1, FIND.windmill.z + 1)); makeIt(sctx, oil); await mentor.say('tamo', oil.done, ['To the tower! ▸']); } };
    }
    if (!quest.ending) return { label: '👋 Somebody on the beach', run: () => teachLio(nctx) };
    return null;
  }
  async function fetchOlives(n: number) {
    await mentor.say('mira', quest.finds.includes('olives') ? `The lamp needs oil: ${n} more bags of olives. Back to the old trees!` : `The lamp needs oil, and oil comes from olives: ${n} bags. Noor wrote about old olive trees in the Highlands, far in the east. Nobody has been there since.`, ['Let\'s go ▸']);
    mentor.hide();
    await walkTo(idx(FIND.olives.x, FIND.olives.z));
    if (quest.finds.includes('olives')) await gatherAt(sctx, 'olives');
  }
  /** What the child is in the middle of (shown on the goal line). */
  function pending(): string | null {
    if (profile.step !== 'free' || !quest.house?.tested) return null;
    if (quest.water && !quest.waterDone) return quest.water === 'channel' ? 'Water plan: dig a channel from the stream (🏞️ Channel)' : quest.water === 'well' ? 'Water plan: place the 🪣 well' : 'Water plan: place the 🛢️ rain tank by the hut';
    if (quest.path === 'land' && !items.some((q) => q.kind === 'field')) return 'Land: place a 🥕 field near water';
    return null;
  }
  async function channelDone() {
    const cn = channelNet(terrain, items);
    if (!cn.wet.size) { say('No water flows yet: start right next to the stream and go downhill.'); return; }
    wctx.learn('downhill');
    if (quest.water === 'channel' && !quest.waterDone) {
      setQuest({ ...quest, waterDone: true });
      await run(() => mentor.say('tamo', `Water is flowing in ${cn.wet.size} metres of channel! Now the nearest water is ${distances(terrain, items).river} steps from the goat pen. Where it drops steeply we line it with stones, or the water digs it away. And we still boil it before drinking.`, ['Great ▸']));
    }
  }
  async function digWell(id: string) {
    for (let k = 0; k < 3; k++) {
      const w = items.find((q) => q.id === id); if (!w) return;
      const r = await wellDig(pctx, w.x, w.z);
      if (r !== 'moved') return;
      // Tamo points to the nearest flat plain spot further from the sea
      let best: { x: number; z: number } | null = null, bd = Infinity;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        if (terrain.h[idx(x, z)] !== 2 || whyNot(terrain, items, { kind: 'well', x, z, r: 0, id }) !== null) continue;
        const d = Math.abs(x - w.x) + Math.abs(z - w.z); if (d < bd) { bd = d; best = { x, z }; }
      }
      if (!best) return;
      items = items.map((q) => (q.id === id ? { ...q, ...best! } : q)); saveItems(items); refresh();
      view?.flyTo(best.x, best.z, 8);
    }
  }
  const pctx: PathCtx = {
    mentor, root: pages, terrain, stage: hctx.stage, age: () => profile.age ?? 8, nick: hctx.nick, interests: () => profile.interests,
    season: () => seasonOf(farm.day), quest: () => quest, setQuest, ask: (p) => askP(p), level: famLevel, learn: (id) => wctx.learn(id), say,
    place: (kind) => { pendingPlace = kind; },
    channelMode: () => { pendingPlace = 'channel'; },
    setDam: () => { const tile = terrain.riverPath[Math.min(4, terrain.riverPath.length - 1)]; setQuest({ ...quest, dam: tile }); view?.setDam(tile); const x = tile % N, z = (tile / N) | 0; view?.flyTo(x, z, 7); },
    plough: async () => { const f = items.find((q) => q.kind === 'field'); if (!f || !view) return; const { w, d } = turnedSize('field', f.r, f); view.flyTo(f.x + w / 2, f.z + d / 2, 7); await view.ploughField(f.x, f.z, w, d); },
    setCrop: (c) => { setQuest({ ...quest, crop: c }); refresh(); },
    toFishing: async () => { const f = FIND.fishing; await walkTo(idx(f.x - 1, f.z)); view?.flyTo(f.x, f.z, 7); },
    raftOn: () => {
      if (items.some((q) => q.kind === 'raft')) return;
      const bx = terrain.boat % N, bz = (terrain.boat / N) | 0;
      let best: { x: number; z: number } | null = null, bd = Infinity;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        if (terrain.h[idx(x, z)] !== 1 || whyNot(terrain, items, { kind: 'raft', x, z, r: 0 }) !== null) continue;
        const d = Math.abs(x - bx) + Math.abs(z - bz); if (d < bd) { bd = d; best = { x, z }; }
      }
      if (best) { items = [...items, { id: newId('raft', items), kind: 'raft', ...best, r: 0 }]; saveItems(items); refresh(); view?.flyTo(best.x, best.z, 7); }
    },
  };
  /** A placement the director asked for starts when its scene is over (the mentor is gone). */
  let pendingPlace: 'well' | 'tank' | 'field' | 'channel' | null = null;

  /** After the night: the animal friend's job (first night with a pen), sun hats when the dry season starts. */
  async function afterNight(r: DayReport) {
    const pen = items.find((q) => q.kind === 'pen');
    if (pen && !quest.petJob && profile.pet) {
      const { w, d } = turnedSize('pen', pen.r, pen);
      view?.flyTo(pen.x + w / 2, pen.z + d / 2, 8);
      await petJob(cctx, [idx(pen.x - 1, pen.z + d), idx(pen.x - 1, pen.z - 1), idx(pen.x + w, pen.z - 1), idx(pen.x + w, pen.z + d), idx(pen.x - 1, pen.z + d)]);
    }
    if ((r.seasonTurned || seasonOf(farm.day) === 'dry') && !quest.clothes?.includes('sunhat')) { await sunHat(cctx); placeKid(); }
  }
  async function flow() {
    for (;;) {
      const st = profile.step;
      if (st === 'parent') await parentSetup(ctx);
      else if (st === 'profile') await profileSetup(ctx);
      else if (st === 'story') await stormOpening(ctx);
      else if (st === 'explore') { placeKid(); view!.setPerson('tamo', TAMO, (terrain.boat % N) + 2, ((terrain.boat / N) | 0) - 2); view!.flyTo(quest.at % N, (quest.at / N) | 0, 9); view!.call('pet', true); await firstDay(ctx); }
      else if (st === 'shelter') await shelterBuild(ctx);
      else if (st === 'tasks1') ctx.save({ ...profile, step: 'night' });
      else if (st === 'night') await nightScene(ctx);
      else if (st === 'tasks2') {
        const sp = terrain.spring, sx = sp % N, sz = (sp / N) | 0;
        if (!quest.finds.includes('spring')) {
          const s0 = shelterSpot(terrain);
          quest = { ...quest, at: idx(s0.x - 1, s0.z + 2) }; placeKid();
          view!.setPerson('tamo', TAMO, s0.x + 2, s0.z + 2);
          view!.flyTo(s0.x, s0.z, 9);
          await mentor.say('tamo', 'Good morning! Let\'s follow the stream up to the spring, where it begins. Lead the way, I\'ll follow.', ['Go to the spring ▸']);
          mentor.hide();
          await walkTo(idx(sx, sz + 1));
          if (!quest.finds.includes('spring')) await announce(FIND.spring);
        }
        view!.setPerson('tamo', TAMO, sx + 1, sz + 2, [sx, sz]);
        view!.flyTo(sx, sz + 1, 9);
        await springStones(ctx);
      }
      else if (st === 'report') await reportScene(ctx);
      else if (st === 'hut') {
        placeFriends();
        if (!quest.house) await designHut();
        ctx.save({ ...profile, step: 'free' });
      }
      else break;
    }
    mentor.hide();
    placeFriends(); view?.call('pet', false);
    refresh();
    const back = firstStep === 'free' && profile.sessions > 1 && quest.house?.id && quest.finds.length;
    const quiz = dueCards(farm, localDate()).length && farm.lastQuiz !== localDate();
    if (back || quiz) run(async () => {
      if (back) await mentor.say('tamo', storySoFar(quest, profile.nickname ?? 'explorer', profile.pet?.name), ['Let\'s go on ▸']);
      if (quiz) await journalQuiz(mentor, farm, localDate(), (f) => { farm = f; saveFarm(f); });
    });
    if (quest.house && !quest.house.id) startPlacing('hut');
    else say(items.length > 1 ? `Welcome back, ${profile.nickname}!` : 'Pick something to build, then choose its place on the island.');
  }
  /** The child draws the hut on the ground; the building site is there at once. */
  async function designHut() {
    const at = dctx.spot(), lit = reveal(quest.fog, at.x + 1, at.z + 1, 6);        // the building site lies clear
    if (lit.fresh.length) { quest = { ...quest, fog: lit.fog }; saveQuest(quest); view?.clearFog(lit.fresh); }
    const { x, z, plan } = await drawOnLand(dctx).finally(() => view?.setClearing(0, 0, 0)), id = newId('hut', items), hs: House = { ...newHouse(plan), id };
    items = [...items, { id, kind: 'hut', x, z, r: 0, w: plan.w, d: plan.d, ...(plan.cells ? { cells: plan.cells } : {}) }]; saveItems(items);
    setQuest({ ...quest, house: hs }); undo.length = 0; refresh(); sfx.place();
    hctx.focus(); wctx.learn('area');
    await mentor.say('tamo', aboutPlan(plan, ctx.stage(), daysLeft(hs, hctx.rates())), ['Let\'s build it ▸']);
  }
  function placeFriends() {
    const hut = items.find((q) => q.kind === 'hut'), at = hut ?? shelterSpot(terrain), sz = hut ? turnedSize('hut', hut.r, hut) : { w: 2, d: 2 };
    placeKid();
    view?.setPerson('tamo', TAMO, at.x + sz.w, at.z + sz.d, [at.x, at.z + sz.d + 2]);
    view?.setPerson('mira', MIRA, at.x - 1, at.z + sz.d + 1, [at.x, at.z + sz.d + 2]);
  }
  flow();

  /* ---------- daily play-time limit ---------- */
  let last = performance.now(), warned = false;
  const tick = window.setInterval(() => {
    const now = performance.now();
    if (!document.hidden && profile.consentAt) { profile = addPlay(profile, now - last); saveProfile(profile); }
    last = now;
    if (profile.limitMin > 0 && profile.step !== 'parent' && minutesLeft(profile) <= 0 && !pages.querySelector('.ob-rest')) rest();
    else if (profile.step === 'free' && timeState(profile.limitMin, minutesLeft(profile)) === 'soon' && !warned) {
      warned = true; say('🌅 The sun is getting low: a few minutes left today. Finish this job, then end the day at the campfire.');
    }
  }, 15000);
  function rest(afterFire = false) {
    mentor.hush();
    if (pages.querySelector('.ob-rest')) return;
    const page = h('div.ob-page.ob-rest', h('div.ob-card.center',
      h('h1', 'The island sleeps 🌙'),
      h('p', afterFire ? `Great work today, ${profile.nickname ?? 'explorer'}. The fire is low and everyone is asleep. Come back tomorrow: the story goes on.` : `The sun has set, ${profile.nickname ?? 'explorer'}. Your island will wait for you, and the animals are sleeping too.`),
      h('p.muted.small', 'Your grown-up chose today\'s play time.'),
      h('button.ob-btn', { type: 'button', onclick: () => gate(() => { profile = { ...profile, today: { ...profile.today, extraMin: profile.today.extraMin + 10 } }; saveProfile(profile); page.remove(); }) }, 'Grown-up: 10 more minutes')));
    pages.append(page);
  }

  /* ---------- grown-up gate and parent area ---------- */
  function gate(ok: () => void) {
    const q = grownUpQuestion();
    const input = h('input.ob-input', { type: 'number', inputmode: 'numeric', 'aria-label': 'Answer' }) as HTMLInputElement;
    const msg = h('p.small.muted');
    const page = h('div.ob-page.ob-gate', h('div.ob-card.center',
      h('h2', 'For grown-ups'), h('p', `What is ${q.text}?`), input, msg,
      h('div.row', h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Back'),
        h('button.ob-btn.go', { type: 'button', onclick: () => { if (Number(input.value) === q.answer) { page.remove(); ok(); } else msg.textContent = 'Not quite.'; } }, 'Open'))));
    pages.append(page);
    input.focus();
  }
  function parentArea() {
    gate(() => {
      const st = profile.start, left = Math.max(0, Math.round(minutesLeft(profile)));
      const lv = st ? (Object.keys(st.levels) as Skill[]).map((k) => h('tr', h('td', SKILL_NAME[k]), h('td', `${st.levels[k]} of 5`))) : [];
      const mins = h('select.ob-input', { 'aria-label': 'Daily play time' }, ...[10, 15, 20, 30, 45, 60, 0].map((m) => h('option', { value: m, selected: m === profile.limitMin }, m ? `${m} minutes a day` : 'No limit'))) as HTMLSelectElement;
      mins.addEventListener('change', () => { profile = { ...profile, limitMin: Number(mins.value) }; saveProfile(profile); });
      let sure = false;
      const del = h('button.ob-btn.danger', { type: 'button', onclick: () => {
        if (!sure) { sure = true; del.textContent = 'Tap again to delete everything'; return; }
        for (const k of [...KEYS_TO_DELETE, FARM_KEY, 'journey.quest.v1']) try { localStorage.removeItem(k); } catch { /* ignore */ }
        profile = blank(); location.reload();
      } }, 'Delete all data on this phone');
      const page = h('div.ob-page', h('div.ob-card',
        h('div.row.between', h('h1', 'Parent area'), h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Close')),
        h('p', `${profile.nickname ?? 'Your child'}, age ${profile.age ?? '?'}. Played today: ${Math.round(profile.today.ms / 60000)} min${profile.limitMin ? `, ${left} min left` : ''}.`),
        st ? h('div.ob-report',
          h('h2', `Starting level: ${STAGE_NAME[st.stage]}`),
          h('p', `Strengths: ${st.strengths.map((k) => SKILL_NAME[k]).join(' and ')}. Area to grow: ${SKILL_NAME[st.grow]}.`),
          h('table.ob-table', h('tbody', ...lv)),
          h('p.small.muted', 'Noticed quietly from what your child does in the story (carrying, planning, reading labels, remembering a signal). There is no test. Levels run from 1 to 5, and your child never sees them.'))
          : h('p.muted', 'The starting level appears after the first story (about 20 minutes of play).'),
        h('h2', 'Exploring'),
        h('p', `Island explored: ${Math.round(seenShare(terrain, quest.fog) * 100)}%. Places found: ${quest.finds.filter((id) => !FIND[id as FindId]?.page).length}. Noor's journal pages: ${quest.finds.filter((id) => FIND[id as FindId]?.page).length} of 5.${profile.pet ? ` Animal friend: ${profile.pet.name}.` : ''}`),
        h('h2', 'Farm'),
        h('p', `Day ${farm.day}. Days the animals had enough water: ${farm.happyDays}. Master planner stamps: ${farm.stamps}. Eggs ${farm.eggs}, milk ${farm.milk} L.`),
        Object.keys(farm.tiers).length ? h('table.ob-table', h('tbody', ...Object.entries(farm.tiers).map(([k, v]) => h('tr', h('td', FAMILY_NAME[k as Family] ?? k), h('td', `level ${v} of 5`))))) : null,
        h('p', `Safety badge: ${farm.safety ? 'earned 🦺' : 'not yet'}. Oki's fix-it calls: ${farm.calls.length} of ${CALL_ORDER.length}. Field Journal: ${Object.keys(farm.journal).length} of ${CARDS.length} cards. Library trails: ${farm.trails.length} of 3.`),
        h('p.small.muted', 'Fix-its teach the safety order (close the valve first). Children under 12 are always told to stop and ask an adult in real life.'),
        ...practice(),
        ...feelingsRows(),
        album.length ? h('button.ob-btn', { type: 'button', onclick: () => albumPage(pages, album, () => {}) }, `📷 Island album (${album.length} photos)`) : null,
        h('label.ob-field', 'Play time ', mins),
        h('label.ob-check', toggle(profile.voice, (v) => { profile = { ...profile, voice: v }; mentor.voice = v; if (!v) mentor.hush(); }), ' Mentors speak aloud (the phone\'s own voice)'),
        h('label.ob-check', toggle(profile.sound, (v) => { profile = { ...profile, sound: v }; sound.on = v; }), ' Sound effects'),
        h('button.ob-btn', { type: 'button', onclick: () => downloadLog() }, '⬇ Download the answers and feelings (JSON)'),
        h('p', h('a', { href: './classic.html' }, 'Open the first beta (Island Workshop)')),
        del));
      pages.append(page);
    });
  }

  function toggle(on: boolean, set: (v: boolean) => void) {
    const box = h('input', { type: 'checkbox', checked: on }) as HTMLInputElement;
    box.addEventListener('change', () => { set(box.checked); saveProfile(profile); voiceBtn.textContent = profile.voice || profile.sound ? '🔊' : '🔇'; });
    return box;
  }
  /** What the child practised in the last 7 days, by kind of problem. */
  function practice(): HTMLElement[] {
    const sm = summary(readLog(), 7), rows = Object.entries(sm).sort((a, b) => b[1].n - a[1].n);
    if (!rows.length) return [h('h2', 'This week'), h('p.muted', 'No problems solved yet this week.')];
    return [h('h2', 'This week'), h('table.ob-table', h('tbody',
      h('tr', h('th', 'Practised'), h('th', 'Problems'), h('th', 'Right')),
      ...rows.map(([k, v]) => h('tr', h('td', FAMILY_NAME[k as Family] ?? k), h('td', String(v.n)), h('td', `${Math.round((100 * v.right) / v.n)}%`))))),
      h('p.small.muted', 'Mistakes are part of learning here: each one shows a consequence and a Why?, then the child tries the fix.')];
  }
  /** S5: the child's own "how did today feel" answers (on this phone only). */
  function feelingsRows(): HTMLElement[] {
    const fl = loadFeelings().slice(-7);
    if (!fl.length) return [];
    return [h('h2', 'How it felt'), h('p', fl.map((x) => `${x.date.slice(5)} ${FEELS.find((f) => f.id === x.f)?.emoji ?? '·'}`).join('   ')),
      h('p.small.muted', 'Your child answers once a day at the campfire, or skips. It stays on this phone and is in the download below.')];
  }
  function downloadLog() {
    const blob = new Blob([JSON.stringify({ app: 'The Journey: The Last Light', exported: new Date().toISOString(), note: 'Answers and daily feelings only: no name, age or device id.', answers: readLog(), feelings: loadFeelings().map(({ day, f }) => ({ day, f })) }, null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `journey-answers-${localDate()}.json` }) as HTMLAnchorElement;
    document.body.append(a); a.click(); a.remove();
  }

  // test and debug hook (no child data in it)
  (window as unknown as { __island: unknown }).__island = {
    quest: () => JSON.parse(JSON.stringify(quest)), house: () => quest.house && { ...quest.house }, walkTo: (x: number, z: number) => { void walkTo(idx(x, z)); }, finds: () => FINDS.map((f) => ({ id: f.id, x: f.x, z: f.z })),
    items: () => items.map((p) => ({ ...p })), farm: () => JSON.parse(JSON.stringify(farm)), busy: () => busy, profile: () => JSON.parse(JSON.stringify(profile)), ghost: () => ghost && { ...ghost }, view: () => view?.info(), cam: () => view?.camState(),
    v3: () => view, steer: (x: number, y: number) => view?.steer(x, y), snap: () => view?.snapshot() ?? '', tileToScreen: (x: number, z: number) => view?.tileToScreen(x, z), terrain: () => ({ h: terrain.h.slice(), river: terrain.river.slice(), boat: terrain.boat, spring: terrain.spring }),
  };
  return () => { clearInterval(tick); clearInterval(padTick); pad.destroy(); mentor.hush(); view?.destroy(); };
}
