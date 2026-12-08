/**
 * The island screen. M1: free placement of the hut, goat pen, fields, well and rain tanks with Turn, Move, Put away and Undo.
 * M2: onboarding (parent setup, profile, storm, shelter, placement tasks), the parent area and the daily play-time limit.
 * Everything is saved on the device.
 */
import { h, clear } from '../game/dom';
import { IslandView, hasWebGL, type Ghost } from './view';
import { makeTerrain, KINDS, KIND_ORDER, WHY_TEXT, whyNot, footprint, newId, loadItems, saveItems, shelterSpot, idx, N, type Kind, type Placed, type Turn } from './world';
import { Mentor } from './mentor';
import { KID0, TAMO, MIRA } from './people';
import { loadProfile, saveProfile, addPlay, minutesLeft, grownUpQuestion, blank, KEYS_TO_DELETE, type Profile } from './profile';
import { SKILL_NAME, STAGE_NAME, type Skill } from './placement';
import { loadFarm, saveFarm, needs, pipeNet, seasonOf, overloaded, pipesFree, STAND, FARM_KEY, type Farm } from './farm';
import { workshop } from './workshop';
import { nextCall, runCall, CALL_ORDER } from './fixits';
import { learn, journalQuiz, journalPage, dueCards, CARD, CARDS } from './journal';
import { libraryPage, nextTrail } from './library';
import { localDate } from './profile';
import { sfx, sound } from './sfx';
import { readLog, summary } from './log';
import { waterDay, endTheDay, tankSetup, drainTank, type WaterCtx } from './water';
import { FAMILY_NAME, type Family } from './problems';
import { stageForAge } from './placement';
import type { ModelOpts } from './models';
import { parentSetup, profileSetup, stormOpening, shelterBuild, placementTasks, nightScene, reportScene, type StoryCtx } from './story';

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
  const terrain = makeTerrain();
  let items: Placed[] = loadItems(terrain);
  const undo: Placed[][] = [];
  let ghost: Ghost | null = null;
  let selected: string | null = null;
  let autoLight = false;
  let profile: Profile = loadProfile();
  profile = { ...profile, sessions: profile.sessions + 1 };
  saveProfile(profile);
  const mentor = new Mentor();
  mentor.voice = profile.voice;
  sound.on = profile.sound;
  const pages = h('div.ob-layer');
  let farm: Farm = loadFarm();
  let busy = false;
  let pipeMode = false;

  const stage = h('div.is-stage');
  const layer = h('div.is-anchors');
  stage.append(layer);
  const toast = h('div.is-toast', { role: 'status', 'aria-live': 'polite' });
  const lookBtn = h('button.is-chip', { type: 'button', onclick: () => cycleLook() });
  const title = h('div.is-title', h('strong', 'My island'), h('span.is-sub', 'Phase 1 preview'));
  const jobBtn = h('button.is-job', { type: 'button', onclick: () => job() }) as HTMLButtonElement;
  const rain = h('div.is-rain', { 'aria-hidden': 'true' });
  const voiceBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Voice on or off', onclick: () => {
    const on = !(profile.voice || profile.sound);
    profile = { ...profile, voice: on, sound: on }; saveProfile(profile); mentor.voice = on; sound.on = on; if (!on) mentor.hush();
    voiceBtn.textContent = on ? '🔊' : '🔇';
  } }, profile.voice || profile.sound ? '🔊' : '🔇');
  const undoBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Undo', onclick: () => doUndo() }, '↶ Undo') as HTMLButtonElement;
  const top = h('div.is-top',
    title,
    h('div.is-tools',
      undoBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Zoom in', onclick: () => view?.zoomBy(0.8) }, '＋'),
      h('button.is-chip', { type: 'button', 'aria-label': 'Zoom out', onclick: () => view?.zoomBy(1.25) }, '－'),
      h('button.is-chip', { type: 'button', 'aria-label': 'Whole island', onclick: () => view?.overview() }, '⌂'),
      voiceBtn,
      h('button.is-chip', { type: 'button', 'aria-label': 'Field Journal', onclick: () => openJournal() }, '📔'),
      h('button.is-chip', { type: 'button', 'aria-label': 'Parents', onclick: () => parentArea() }, '👪'),
      lookBtn));
  const tray = h('div.is-tray');
  const bar = h('div.is-bar');
  const screen = h('div.is-screen', top, stage, toast, mentor.el, bar, tray, pages);
  stage.append(rain, jobBtn);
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
    view?.destroy();
    const pref = getPref();
    const light = pref === 'light' || (pref === 'auto' && (weakPhone() || autoLight));
    view = new IslandView(stage, layer, terrain, {
      tapTile, dragGhost: (x, z) => moveGhost(x, z), tapItem: (id) => select(id),
      slow: () => { if (getPref() === 'auto' && !autoLight) { autoLight = true; makeView(); say('Switched to the light look so the island moves smoothly.'); } },
    }, light);
    view.ghostAt = (x, z) => !!ghost && footprint(ghost.kind, ghost.x, ghost.z, ghost.r).some(([a, b]) => a === x && b === z);
    view.setItems(items, modelOpts());
    view.setGhost(ghost);
    if (cam) { view.setCam(cam); if (profile.step === 'free') { placeFriends(); view.setBadges(badges()); } }
    else view.overview();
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
    for (const q of items) for (const [x, z] of footprint(q.kind, q.x, q.z, q.r)) at.set(idx(x, z), q.kind);
    const joins = (x: number, z: number) => { const k = at.get(idx(x, z)); return k === 'pipe' || k === 'tank' || k === 'pen' || k === 'field'; };
    for (const q of items) {
      if (q.kind === 'pen') o[q.id] = { trough: n.goats + n.hens ? farm.trough / (n.goats + n.hens) : 0 };
      if (q.kind === 'field') { const need = n.fields.find((f) => f.id === q.id)?.L ?? 10; o[q.id] = { dry: farm.doneToday ? 1 - (farm.field[q.id] ?? 0) / need : seasonOf(farm.day) === 'dry' ? 0.55 : 0.2 }; }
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
      if (q.kind === 'pipe' && pipeMode) { const i = idx(q.x, q.z); b[q.id] = net.wet.has(i) ? '💧' : net.why.get(i) === 'uphill' ? '⬆️✖' : '·'; }
    }
    return b;
  }
  function refresh() {
    view?.setItems(items, modelOpts());
    view?.setBadges(badges());
    const season = seasonOf(farm.day);
    title.replaceChildren(h('strong', 'My island'), h('span.is-sub', profile.step === 'free' ? `Day ${farm.day} · ${season === 'rainy' ? '🌧️ rainy' : '☀️ dry'} season${farm.drought ? ' · drought' : ''}` : 'Phase 1 preview'));
    rain.classList.toggle('on', profile.step === 'free' && season === 'rainy');
    render();
  }
  const wctx: WaterCtx = {
    mentor, terrain, items: () => items, farm: () => farm, saveFarm: (f) => { farm = f; saveFarm(f); },
    stage: () => profile.start?.stage ?? stageForAge(profile.age ?? 8), age: () => profile.age ?? 8, nick: () => profile.nickname ?? 'explorer',
    walk: (from, to, trips) => view ? view.walkPerson('kid', from, to, trips) : Promise.resolve(),
    refresh: () => refresh(),
    learn: (id) => { const r = learn(farm, id, localDate()); if (r.isNew) { farm = r.farm; saveFarm(farm); say(`📔 New Field Journal card: ${CARD[id].title}`); } },
  };
  async function run(task: () => Promise<unknown>) {
    if (busy) return;
    busy = true; ghost = null; selected = null; pipeMode = false; view?.setGhost(null); render();
    try { await task(); } finally { busy = false; mentor.hide(); refresh(); }
  }
  const pendingCall = () => nextCall(farm.calls, farm.day, farm.callDay, farm.doneToday);
  function job() {
    if (!farm.doneToday) { run(() => waterDay(wctx)); return; }
    const call = pendingCall();
    if (call) { run(async () => { await runCall(wctx, call); await didYouKnow(); }); return; }
    run(async () => { const r = await endTheDay(wctx); if (r.happy && !farm.trails.length) await didYouKnow(); });
  }
  /** After a success, never during a task: a "Did you know?" that opens the next Library trail. */
  async function didYouKnow() {
    const t = nextTrail(farm.trails); if (!t) return;
    farm = { ...farm, trails: [...farm.trails, t.id] }; saveFarm(farm);
    const i = await mentor.say('mira', `${t.emoji} ${t.teaser}`, ['Later', '📚 Open the Library']);
    if (i === 1) { mentor.hide(); await new Promise<void>((done) => pages.append(libraryPage(farm.trails, mentor, done))); }
  }
  function openJournal() {
    if (busy) return;
    pages.append(journalPage(farm, () => {}, () => pages.append(libraryPage(farm.trails, mentor, () => {}))));
  }

  /* ---------- placement ---------- */
  const check = (g: Omit<Ghost, 'ok'>): Ghost => ({ ...g, ok: whyNot(terrain, items, g) === null });
  const centred = (kind: Kind, r: Turn, x: number, z: number) => {
    const k = KINDS[kind], w = r % 2 ? k.d : k.w, d = r % 2 ? k.w : k.d;
    return { x: x - Math.floor((w - 1) / 2), z: z - Math.floor((d - 1) / 2) };
  };

  function startPlacing(kind: Kind, id?: string) {
    selected = null;
    if (kind === 'pipe' && !id) { pipeMode = true; say('Tap the ground to lay a pipe. Tap a pipe to take it away.'); refresh(); return; }
    if (!id && items.filter((p) => p.kind === kind).length >= KINDS[kind].max) { say(WHY_TEXT.limit); render(); return; }
    const from = id ? items.find((p) => p.id === id) : undefined;
    let g: Ghost | null = from ? check({ kind, x: from.x, z: from.z, r: from.r, id }) : null;
    if (!g) {                                             // the nearest good spot to the middle of the screen
      const cam = view!.camState(), cx = Math.round(cam.x + N / 2 - 0.5), cz = Math.round(cam.z + N / 2 - 0.5);
      for (let rad = 0; rad < N && !g?.ok; rad++)
        for (let dz = -rad; dz <= rad && !g?.ok; dz++) for (let dx = -rad; dx <= rad && !g?.ok; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
          const c = check({ kind, ...centred(kind, 0, cx + dx, cz + dz), r: 0 });
          if (c.ok) g = c;
        }
      g ??= check({ kind, ...centred(kind, 0, cx, cz), r: 0 });
    }
    ghost = g;
    view!.setGhost(ghost);
    say(id ? 'Drag it or tap where it should go.' : `Drag the ${KINDS[kind].name.toLowerCase()} or tap the island, then press Place.`);
    render();
  }
  function moveGhost(x: number, z: number) {
    if (!ghost) return;
    const c = centred(ghost.kind, ghost.r, x, z);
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
      : [...items, { id: newId(g.kind, items), kind: g.kind, x: g.x, z: g.z, r: g.r }];
    ghost = null; view?.setGhost(null);
    commit(next);
    sfx.place();
    say(`${KINDS[g.kind].name} ${g.id ? 'moved' : 'built'}!`);
    if (g.kind === 'tank' && !g.id) { const id = next[next.length - 1].id; run(() => tankSetup(wctx, id)); }
    if (g.kind === 'shed' && !g.id) run(() => workshop(wctx));
  }
  function cancel() { ghost = null; selected = null; view?.setGhost(null); render(); }

  function tapTile(x: number, z: number) {
    if (profile.step !== 'free' || busy) return;
    if (ghost) { moveGhost(x, z); return; }
    if (pipeMode) {
      const there = items.find((q) => q.kind === 'pipe' && q.x === x && q.z === z);
      if (there) { commit(items.filter((q) => q !== there)); return; }
      if (pipesFree(farm, items) <= 0) { say('No pipe pieces left. Make more from bamboo in the workshop 🛠️.'); return; }
      const why = whyNot(terrain, items, { kind: 'pipe', x, z, r: 0 });
      if (why) { say(WHY_TEXT[why]); return; }
      commit([...items, { id: newId('pipe', items), kind: 'pipe', x, z, r: 0 }]); sfx.tap();
      return;
    }
    const hit = items.find((p) => footprint(p.kind, p.x, p.z, p.r).some(([a, b]) => a === x && b === z));
    if (hit) select(hit.id);
    else if (selected) { selected = null; render(); }
    else if (terrain.h[idx(x, z)] && terrain.river[idx(x, z)]) say('The river. Its water comes from the spring on the hill.');
  }
  function select(id: string) {
    if (ghost || busy) return;
    if (pipeMode) { const q = items.find((p) => p.id === id); if (q) tapTile(q.x, q.z); return; }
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
    selected = null; commit(items.filter((q) => q.id !== p.id));
    say(`${KINDS[p.kind].name} put away. Undo brings it back.`);
  }

  /* ---------- bottom bars ---------- */
  function render() {
    undoBtn.disabled = !undo.length;
    undoBtn.hidden = profile.step !== 'free';
    clear(bar); clear(tray);
    const free = profile.step === 'free' && !busy;
    stage.classList.toggle('piping', pipeMode);
    jobBtn.hidden = !free || !!ghost || pipeMode || !!selected || !items.some((q) => q.kind === 'pen');
    jobBtn.textContent = !farm.doneToday ? `💧 Water the farm · day ${farm.day}` : pendingCall() ? '🔧 Oki needs help!' : `🌙 End day ${farm.day}`;
    if (!free) { bar.classList.remove('on'); tray.classList.add('off'); return; }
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
      const info = tk ? `${tk.L}/${tk.cap} L on a ${tk.stand} stand (holds ${STAND[tk.stand].kg} kg)${tk.broken ? ', stand broken' : ''}` : KINDS[sel.kind].hint;
      bar.append(
        h('span.is-what', `${KINDS[sel.kind].emoji} ${KINDS[sel.kind].name}`, h('small', info)),
        ...(tk && overloaded(tk) ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => drainTank(wctx, sel.id)) }, '💧 Let water out')] : []),
        ...(sel.kind === 'shed' ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => workshop(wctx)) }, '🛠️ Open workshop')] : []),
        ...(tk?.broken || (sel.kind === 'tank' && !tk) ? [h('button.is-btn.ok', { type: 'button', onclick: () => run(() => tankSetup(wctx, sel.id)) }, '🔨 New stand')] : []),
        h('button.is-btn', { type: 'button', onclick: () => startPlacing(sel.kind, sel.id) }, '✥ Move'),
        h('button.is-btn', { type: 'button', onclick: turnSelected }, '⟳ Turn'),
        h('button.is-btn', { type: 'button', onclick: remove }, '⤓ Put away'),
        h('button.is-btn', { type: 'button', 'aria-label': 'Close', onclick: cancel }, '✕'));
      return;
    }
    for (const k of KIND_ORDER) {
      const left = KINDS[k].max - items.filter((p) => p.kind === k).length;
      tray.append(h('button.is-card', { type: 'button', 'data-kind': k, disabled: left <= 0, onclick: () => startPlacing(k) },
        h('span.is-emoji', KINDS[k].emoji), h('span', KINDS[k].name), h('small', left > 0 ? `${left} to build` : 'Built')));
    }
  }

  makeView();
  render();

  /* ---------- onboarding flow ---------- */
  const ctx: StoryCtx = {
    root: pages, view: () => view!, terrain, mentor,
    profile: () => profile,
    save: (p) => { profile = p; saveProfile(p); },
    hutAt: (x, z) => { if (!items.some((q) => q.kind === 'hut')) { items = [...items, { id: newId('hut', items), kind: 'hut', x, z, r: 0 }]; saveItems(items); view?.setItems(items); } },
  };
  async function flow() {
    for (;;) {
      const st = profile.step;
      if (st === 'parent') await parentSetup(ctx);
      else if (st === 'profile') await profileSetup(ctx);
      else if (st === 'story') await stormOpening(ctx);
      else if (st === 'shelter') await shelterBuild(ctx);
      else if (st === 'tasks1') { await placementTasks(ctx, ['labels', 'crates']); ctx.save({ ...profile, step: 'night' }); }
      else if (st === 'night') await nightScene(ctx);
      else if (st === 'tasks2') {
        const sp = terrain.spring, sx = sp % N, sz = (sp / N) | 0;
        view!.setPerson('kid', profile.look ?? KID0, sx - 3, sz + 2, [sx, sz]);
        view!.setPerson('tamo', TAMO, sx - 2, sz + 3, [sx, sz]);
        view!.flyTo(sx - 2, sz + 2, 9);
        await placementTasks(ctx, ['path', 'route']); ctx.save({ ...profile, step: 'report' });
      }
      else if (st === 'report') await reportScene(ctx);
      else break;
    }
    mentor.hide();
    placeFriends();
    refresh();
    if (dueCards(farm, localDate()).length && farm.lastQuiz !== localDate()) run(() => journalQuiz(mentor, farm, localDate(), (f) => { farm = f; saveFarm(f); }));
    say(items.length > 1 ? `Welcome back, ${profile.nickname}!` : 'Pick something to build, then choose its place on the island.');
  }
  function placeFriends() {
    const hut = items.find((q) => q.kind === 'hut'), at = hut ?? shelterSpot(terrain);
    view?.setPerson('kid', profile.look ?? KID0, at.x - 1, at.z + 2, [at.x, at.z + 4]);
    view?.setPerson('tamo', TAMO, at.x + 2, at.z + 2, [at.x, at.z + 4]);
    view?.setPerson('mira', MIRA, at.x - 1, at.z + 3, [at.x, at.z + 4]);
  }
  flow();

  /* ---------- daily play-time limit ---------- */
  let last = performance.now();
  const tick = window.setInterval(() => {
    const now = performance.now();
    if (!document.hidden && profile.consentAt) { profile = addPlay(profile, now - last); saveProfile(profile); }
    last = now;
    if (profile.limitMin > 0 && profile.step !== 'parent' && minutesLeft(profile) <= 0 && !pages.querySelector('.ob-rest')) rest();
  }, 15000);
  function rest() {
    mentor.hush();
    const page = h('div.ob-page.ob-rest', h('div.ob-card.center',
      h('h1', 'Time to rest 🌙'),
      h('p', `Your island will wait for you, ${profile.nickname ?? 'explorer'}. The goats are sleeping too.`),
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
        for (const k of [...KEYS_TO_DELETE, FARM_KEY]) try { localStorage.removeItem(k); } catch { /* ignore */ }
        profile = blank(); location.reload();
      } }, 'Delete all data on this phone');
      const page = h('div.ob-page', h('div.ob-card',
        h('div.row.between', h('h1', 'Parent area'), h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Close')),
        h('p', `${profile.nickname ?? 'Your child'}, age ${profile.age ?? '?'}. Played today: ${Math.round(profile.today.ms / 60000)} min${profile.limitMin ? `, ${left} min left` : ''}.`),
        st ? h('div.ob-report',
          h('h2', `Starting level: ${STAGE_NAME[st.stage]}`),
          h('p', `Strengths: ${st.strengths.map((k) => SKILL_NAME[k]).join(' and ')}. Area to grow: ${SKILL_NAME[st.grow]}.`),
          h('table.ob-table', h('tbody', ...lv)),
          h('p.small.muted', 'Measured quietly during the story (labels, counting, patterns, remembering a route). Levels run from 1 to 5. Your child never sees a score.'))
          : h('p.muted', 'The starting level appears after the first story (about 20 minutes of play).'),
        h('h2', 'Farm'),
        h('p', `Day ${farm.day}. Days the animals had enough water: ${farm.happyDays}. Master planner stamps: ${farm.stamps}. Eggs ${farm.eggs}, milk ${farm.milk} L.`),
        Object.keys(farm.tiers).length ? h('table.ob-table', h('tbody', ...Object.entries(farm.tiers).map(([k, v]) => h('tr', h('td', FAMILY_NAME[k as Family] ?? k), h('td', `level ${v} of 5`))))) : null,
        h('p', `Safety badge: ${farm.safety ? 'earned 🦺' : 'not yet'}. Oki's fix-it calls: ${farm.calls.length} of ${CALL_ORDER.length}. Field Journal: ${Object.keys(farm.journal).length} of ${CARDS.length} cards. Library trails: ${farm.trails.length} of 3.`),
        h('p.small.muted', 'Fix-its teach the safety order (close the valve first). Children under 12 are always told to stop and ask an adult in real life.'),
        ...practice(),
        h('label.ob-field', 'Play time ', mins),
        h('label.ob-check', toggle(profile.voice, (v) => { profile = { ...profile, voice: v }; mentor.voice = v; if (!v) mentor.hush(); }), ' Mentors speak aloud (the phone\'s own voice)'),
        h('label.ob-check', toggle(profile.sound, (v) => { profile = { ...profile, sound: v }; sound.on = v; }), ' Sound effects'),
        h('button.ob-btn', { type: 'button', onclick: () => downloadLog() }, '⬇ Download the answer log (JSON)'),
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
  function downloadLog() {
    const blob = new Blob([JSON.stringify({ app: 'The Journey phase 1', exported: new Date().toISOString(), note: 'Answers only: no name, age or device id.', answers: readLog() }, null, 1)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `journey-answers-${localDate()}.json` }) as HTMLAnchorElement;
    document.body.append(a); a.click(); a.remove();
  }

  // test and debug hook (no child data in it)
  (window as unknown as { __island: unknown }).__island = {
    items: () => items.map((p) => ({ ...p })), farm: () => JSON.parse(JSON.stringify(farm)), busy: () => busy, profile: () => JSON.parse(JSON.stringify(profile)), ghost: () => ghost && { ...ghost }, view: () => view?.info(), cam: () => view?.camState(),
    tileToScreen: (x: number, z: number) => view?.tileToScreen(x, z), terrain: () => ({ h: terrain.h.slice(), river: terrain.river.slice(), boat: terrain.boat, spring: terrain.spring }),
  };
  return () => { clearInterval(tick); mentor.hush(); view?.destroy(); };
}
