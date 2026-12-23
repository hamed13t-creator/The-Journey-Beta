/**
 * The work on the island: what comes next, and the scenes for it (water, the field or the sea, building a hut, the
 * mill, the farm's day). It joins the scenes to the island; their rules and words are in their own files.
 */
import { h } from '../game/dom';
import { petJob, sunHat, morning as campMorning, type CampCtx } from './camp';
import { FIND, findPath, reveal } from './explore';
import { distances, overloaded, seasonOf, type DayReport } from './farm';
import { nextCall, runCall } from './fixits';
import { aboutPlan, drawOnLand, goInside, type DrawCtx, type RoomCtx } from './housedraw';
import { gatherScene, stormTest, type HutCtx } from './hutwork';
import type { Isle } from './isle';
import { fixMill } from './mill';
import { channelNet } from './paths';
import { nextTier, tierOf, type Family, type Problem } from './problems';
import { RECIPES, SITES, canMake, missing } from './resources';
import { morningPlan, type PlanItem } from './rhythm';
import { sfx } from './sfx';
import { daysLeft, logsNeeded, newHouse, progress, type House } from './shelter';
import { gatherAt, makeIt, type SiteCtx } from './sites';
import { tripRates } from './tools';
import { ask, drainTank, tankSetup, waterDay, type WaterCtx } from './water';
import { landStep, pathChoice, seaStep, waterIntro, wellDig, type PathCtx } from './waterpaths';
import { workshop } from './workshop';
import { HINT_AFTER, QUESTION, atTower, hint, understand } from './riddle';
import { nextRepair } from '../story/repairs';
import { PLAYED } from '../repairs/list';
import { DOOR, N, WOODS, idx, inside, newId, shelterSpot, turnedSize, whyNot, type Kind, type Placed } from './world';

export interface Job { label: string; run: () => Promise<unknown> }

export class Jobs {
  readonly button = h('button.is-job', { type: 'button', onclick: () => { const j = this.now(); if (j) void this.g.run(j.run); } }) as HTMLButtonElement;
  readonly water: WaterCtx; readonly sites: SiteCtx; readonly paths: PathCtx; readonly hutwork: HutCtx; private camping: CampCtx; private drawing: DrawCtx; private room: RoomCtx;
  /** A placement that a scene asked for starts when the scene is over (the speech bubble is gone). */
  private next: Kind | null = null;

  constructor(private g: Isle, private weather: { storm: (on: boolean) => void; nightfall: () => Promise<void>; didYouKnow: () => Promise<void> }) {
    const base = { mentor: g.mentor, root: g.pages, terrain: g.terrain, stage: () => g.stage(), easy: () => g.easy(), age: () => g.age(), nick: () => g.name(), day: () => g.farm.day, quest: () => g.quest, setQuest: g.setQuest, learn: g.learn, say: g.say, refresh: g.refresh, items: () => g.items, view: () => g.view! };
    const level = (f: Family) => tierOf(g.farm.tiers, f, g.stage()), askP = (p: Problem) => this.ask(p);
    const swap = (q: Placed[]) => g.setItems(q);
    this.water = { ...base, farm: () => g.farm, saveFarm: g.setFarm, walk: async (from, to, trips) => { await g.view?.walkPerson('kid', from, to, trips); } };
    this.sites = base;
    this.hutwork = {
      ...base, noticed: g.noticed, donkey: () => !!g.quest.donkey, house: () => g.quest.house, setHouse: (house: House) => g.setQuest({ ...g.quest, house }),
      walk: async (id, from, to, trips, prop) => { await g.view?.walkPerson(id, from, to, trips, 800, prop); },
      hutTile: () => this.hutTile(), woods: [WOODS.x - 2, WOODS.z], reeds: () => this.nearestBank(...this.hutTile()),
      storm: weather.storm, finished: () => g.setQuest({ ...g.quest, shelter: 2 }), rates: () => tripRates(g.quest.tools, !!g.quest.donkey),
      morning: () => campMorning(this.camping, (g.quest.house?.logs ?? 0) > 0), focus: () => this.focusHut(),
    };
    this.camping = {
      ...base, pet: () => g.profile.pet, ask: askP, level: () => level('gather'), donkeyOn: () => g.view?.setDonkey(true), petJoy: () => g.view?.petJoy(),
      petRound: async (tiles) => { g.view?.bring('pet'); await g.view?.petWalk(tiles, 320); },
    };
    this.drawing = { ...base, petName: () => g.dog(), spot: () => { const s = shelterSpot(g.terrain); return { x: s.x - 3, z: s.z - 1 }; }, stand: (x, z) => g.walk.stand(idx(x, z)), rates: () => this.hutwork.rates() };
    this.room = { ...this.drawing, hut: () => this.hut()!, door: () => g.quest.house?.door, pieces: () => g.quest.room ?? [], setPieces: (room) => g.setQuest({ ...g.quest, room }), learn: g.learn };
    this.paths = {
      ...base, interests: () => g.profile.interests, season: () => seasonOf(g.farm.day), ask: askP, level, place: (kind) => { this.next = kind; }, channelMode: () => { this.next = 'channel'; },
      setDam: () => { const tile = g.terrain.riverPath[Math.min(4, g.terrain.riverPath.length - 1)]; g.setQuest({ ...g.quest, dam: tile }); g.view?.setDam(tile); g.view?.flyTo(tile % N, (tile / N) | 0, 7); },
      plough: async () => { const f = g.items.find((q) => q.kind === 'field'); if (!f || !g.view) return; const { w, d } = turnedSize('field', f.r, f); g.view.flyTo(f.x + w / 2, f.z + d / 2, 7); await g.view.ploughField(f.x, f.z, w, d); },
      setCrop: (crop) => { g.setQuest({ ...g.quest, crop }); g.refresh(); },
      toFishing: async () => { const f = FIND.fishing; await g.walk.to(idx(f.x - 1, f.z)); g.view?.flyTo(f.x, f.z, 7); },
      raftOn: () => { const at = this.beach(); if (at && !g.items.some((q) => q.kind === 'raft')) { swap([...g.items, { id: newId('raft', g.items), kind: 'raft', ...at, r: 0 }]); g.view?.flyTo(at.x, at.z, 7); } },
    };
  }

  /* ---------- places ---------- */
  hut() { return this.g.items.find((q) => q.id === this.g.quest.house?.id); }
  /** Where the evening fire burns: at the hut, or in front of the old house. */
  camp(): { x: number; z: number } { return this.hut() ?? { x: DOOR.x, z: DOOR.z - 1 }; }
  private hutTile(): [number, number] { const hut = this.hut(), s = shelterSpot(this.g.terrain); return hut ? [hut.x, hut.z + turnedSize('hut', hut.r, hut).d] : [s.x - 1, s.z + 2]; }
  private focusHut() {
    const { g } = this, hut = this.hut(); if (!hut || !g.view) return; const { w, d } = turnedSize('hut', hut.r, hut), [x, z] = this.hutTile();
    g.walk.stand(idx(x, z)); if (g.quest.donkey) g.view.bring('donkey'); g.view.flyTo(hut.x + w / 2, hut.z + d / 2 + 0.5, 9);
  }
  private nearestBank(x: number, z: number): [number, number] {
    const { terrain: t } = this.g; let best: [number, number] = [x, z], bd = Infinity;
    for (const i of t.riverPath) for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = (i % N) + ax, nz = ((i / N) | 0) + az; if (!inside(nx, nz) || t.river[idx(nx, nz)] || !t.h[idx(nx, nz)]) continue;
      const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; best = [nx, nz]; }
    }
    return best;
  }
  /** The free tile nearest to (x, z) that this thing fits on. */
  private spotFor(kind: Kind, level: number, x: number, z: number, id?: string): { x: number; z: number } | null {
    const { terrain: t, items } = this.g; let best: { x: number; z: number } | null = null, bd = Infinity;
    for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
      if (t.h[idx(a, b)] !== level || whyNot(t, items, { kind, x: a, z: b, r: 0, id }) !== null) continue;
      const d = Math.abs(a - x) + Math.abs(b - z); if (d < bd) { bd = d; best = { x: a, z: b }; }
    }
    return best;
  }
  private beach() { const b = this.g.terrain.boat; return this.spotFor('raft', 1, b % N, (b / N) | 0); }

  /* ---------- what comes next ---------- */
  private hasPen() { return this.g.items.some((q) => q.kind === 'pen'); }
  private call() { const { farm: f } = this.g; return nextCall(f.calls, f.day, f.callDay, f.doneToday); }
  private hutState(): 'storm' | 'logs' | 'reeds' | 'rest' | null {
    const hs = this.g.quest.house; if (!hs?.id || hs.tested) return null;
    return progress(hs).done ? 'storm' : hs.day !== this.g.farm.day ? (hs.logs < logsNeeded(hs) ? 'logs' : 'reeds') : 'rest';
  }
  /** The next step of the story of the island: water, then the land or the sea, then the mill and its oil. */
  private story(): Job | null {
    const { g } = this, q = g.quest, c = this.paths, st = q.pathStep ?? 0, first = this.light(); if (first) return first; if (q.house && !q.house.tested) return null;
    if (!q.water) return { label: '💧 Plan our water', run: () => waterIntro(c) };
    if (!q.waterDone) return null;
    if (!q.path) return { label: '🧭 What next?', run: () => pathChoice(c) };
    if (q.path === 'land' && st < 2 && g.items.some((i) => i.kind === 'field')) return { label: '🌱 Sow the field', run: () => landStep(c) };
    if (q.path === 'sea' && st < 2 && q.pathDay !== g.farm.day) return { label: st ? '🛶 Build a raft' : '🎣 Go fishing', run: async () => { await seaStep(c); g.setQuest({ ...g.quest, pathDay: g.farm.day }); } };
    if (st < 2) return null;
    if (!q.mill) return { label: '🌬️ Repair the windmill', run: () => fixMill({ mentor: g.mentor, view: () => g.view!, stage: () => g.stage(), easy: () => g.easy(), quest: () => g.quest, setQuest: g.setQuest, walkKid: (t) => g.walk.to(t) }) };
    const oil = RECIPES.find((r) => r.id === 'oil')!, no = canMake(q, oil);
    if (no === 'made') return null;
    if (no === 'short') return q.gathered?.olives === g.farm.day ? null : { label: '🫒 Fetch olives', run: () => this.fetchOlives(missing(q, oil)[0][1]) };
    return { label: '🫗 Press the olives', run: async () => { await g.walk.to(idx(FIND.windmill.x - 1, FIND.windmill.z + 1)); makeIt(this.sites, oil); await g.mentor.say('hero', oil.done, ['▸']); } };
  }
  /** The way back to the light: the riddle, then one repair after the other. */
  private light(): Job | null {
    const { g } = this, { riddle, done } = g.story, r = nextRepair(done);
    if (riddle === 'open') return { label: '✨ The empty nail', run: async () => { await g.walk.to(idx(DOOR.x, DOOR.z)); await g.enterHome(); } };
    if (riddle === 'remembered') return { label: '💭 Where is such a light?', run: () => hint(g) };
    return r && PLAYED.includes(r.id) ? { label: `${r.icon} ${r.go}`, run: () => g.repair(r.id) } : null;
  }
  /** The hero came to a tile: maybe it is the answer. */
  reached(tile: number) { const { g } = this; this.still = 0; if (g.story.riddle === 'remembered' && !g.busy && atTower(tile)) void g.run(() => understand(g)); }
  private still = 0;
  /** Nothing happened for some seconds: whoever is stuck at the riddle gets the next hint. */
  quiet(seconds: number) { const { g } = this; if (g.story.riddle !== 'remembered' || g.story.hints > 3 || !g.walk.free()) return; this.still += seconds; if (this.still >= HINT_AFTER) { this.still = 0; void g.run(() => hint(g)); } }
  private now(): Job {
    const { g } = this, day = g.farm.day, hs = this.hutState(), story = this.story(), end = { label: `🌙 End day ${day}`, run: this.weather.nightfall };
    if (story) return story;
    if (hs === 'logs') return { label: `🪵 Gather logs · day ${day}`, run: () => gatherScene(this.hutwork) };
    if (hs === 'reeds') return { label: `🌾 Cut reeds · day ${day}`, run: () => gatherScene(this.hutwork) };
    if (hs === 'storm') return { label: '🌧️ Is the roof dry?', run: () => stormTest(this.hutwork) };
    if (!this.hasPen()) return end;
    if (!g.farm.doneToday) return { label: `💧 Water the farm · day ${day}`, run: () => waterDay(this.water) };
    const call = this.call(); return call ? { label: '🔧 Oki needs help!', run: async () => { await runCall(this.water, call); await this.weather.didYouKnow(); } } : end;
  }
  showButton() {
    const { g } = this; this.button.hidden = g.profile.step !== 'free' || g.busy || g.build.active || !!g.build.selected;
    if (!this.button.hidden) this.button.textContent = this.now().label;
  }
  /** What the player is in the middle of (shown on the goal line). */
  pending(): string | null {
    const { quest: q, items, story } = this.g; if (story.riddle !== 'understood') return story.riddle === 'open' ? 'What chased the dark away when you were six?' : QUESTION;
    if (q.water && !q.waterDone) return q.water === 'channel' ? 'Water plan: dig a channel from the stream (🏞️ Channel)' : q.water === 'well' ? 'Water plan: place the 🪣 well' : 'Water plan: place the 🛢️ rain tank';
    if (q.path === 'land' && !items.some((i) => i.kind === 'field')) return 'Land: place a 🥕 field near water';
    return null;
  }
  plan(): PlanItem[] {
    const { g } = this, out: PlanItem[] = [], hs = this.hutState(), story = this.story(), pend = this.pending(), left = SITES.filter((s) => !g.quest.finds.includes(s)).length;
    if (hs) out.push(hs === 'storm' ? { text: 'Test the roof in the rain', done: false } : { text: hs === 'reeds' ? 'Cut reeds for the roof' : 'Carry logs for the hut', done: hs === 'rest' });
    if (story) out.push({ text: story.label.replace(/^\S+\s/, ''), done: false }); else if (pend) out.push({ text: pend.replace(/\s*\(.*\)$/, ''), done: false });
    if (left) out.push({ text: `Explore the island (${SITES.length - left} of ${SITES.length} places)`, done: false });
    if (this.hasPen()) out.push({ text: 'Water the animals', done: g.farm.doneToday });
    if (this.hasPen() && g.farm.doneToday && this.call()) out.push({ text: 'Help Oki', done: false });
    return morningPlan(out);
  }

  /* ---------- answers to what the player builds ---------- */
  /** A scene is over: start the placement it asked for. */
  after() { if (this.next) { const k = this.next; this.next = null; this.g.build.start(k); } }
  built(kind: Kind, id: string) {
    const { g } = this, q = g.quest;
    if (kind === 'tank') void g.run(async () => { await tankSetup(this.water, id); if (g.quest.water === 'tank' && !g.quest.waterDone) g.setQuest({ ...g.quest, waterDone: true }); });
    if (kind === 'well' && q.water === 'well' && !q.waterDone) void g.run(() => this.digWell(id));
    if (kind === 'field' && q.path === 'land') g.say('Field ready! Press 🌱 Sow the field.');
    if (kind === 'shed') void g.run(() => workshop(this.water));
  }
  /** What can be done at a thing that was picked: button text, what it does, and a name for tests. */
  doorsOf(p: Placed): [string, () => void, string?][] {
    const { g } = this, tk = g.farm.tanks[p.id], out: [string, () => void, string?][] = [], go = (f: () => Promise<unknown>) => () => void g.run(f);
    if (p.kind === 'tank' && tk && overloaded(tk)) out.push(['💧 Let water out', go(() => drainTank(this.water, p.id))]);
    if (p.id === g.quest.house?.id && g.quest.house.tested) out.push(['🚪 Go inside', go(() => goInside(this.room)), 'go-in']);
    if (p.kind === 'shed') out.push(['🛠️ Open workshop', go(() => workshop(this.water))]);
    if (p.kind === 'tank' && (!tk || tk.broken)) out.push(['🔨 New stand', go(() => tankSetup(this.water, p.id))]);
    return out;
  }
  async channelDone() {
    const { g } = this, cn = channelNet(g.terrain, g.items);
    if (!cn.wet.size) { g.say('No water flows yet: start right next to the stream and go downhill.'); return; }
    g.learn('downhill'); if (g.quest.water !== 'channel' || g.quest.waterDone) return;
    g.setQuest({ ...g.quest, waterDone: true });
    await g.run(() => g.mentor.say('tamo', `Water is flowing in ${cn.wet.size} metres of channel! Now the nearest water is ${distances(g.terrain, g.items).river} steps from the animals. Where it drops steeply, line it with stones, or the water digs it away. And boil it before you drink it.`, ['Great ▸']));
  }
  private async digWell(id: string) {
    const { g } = this;
    for (let k = 0; k < 3; k++) {
      const w = g.items.find((q) => q.id === id); if (!w || (await wellDig(this.paths, w.x, w.z)) !== 'moved') return;
      const at = this.spotFor('well', 2, w.x, w.z, id); if (!at) return;            // the nearest flat spot further from the sea
      g.setItems(g.items.map((q) => (q.id === id ? { ...q, ...at } : q))); g.view?.flyTo(at.x, at.z, 8);
    }
  }
  private async fetchOlives(n: number) {
    const { g } = this, o = FIND.olives;
    await g.mentor.say('mira', `The mill needs ${n} more bags of olives. The old trees stand in the Highlands, far in the east. I planted them.`, ['Let\'s go ▸']); g.mentor.hide();
    await g.walk.to(idx(o.x, o.z)); if (g.quest.finds.includes('olives')) await gatherAt(this.sites, 'olives');
  }
  /** The player draws the hut on the ground; the building site is there at once. */
  async designHut() {
    const { g } = this, at = this.drawing.spot(), lit = reveal(g.quest.fog, at.x + 1, at.z + 1, 6);        // the building site lies clear
    if (lit.fresh.length) { g.setQuest({ ...g.quest, fog: lit.fog }); g.view?.clearFog(lit.fresh); }
    const { x, z, plan } = await drawOnLand(this.drawing).finally(() => g.view?.setClearing(0, 0, 0)), id = newId('hut', g.items), hs: House = { ...newHouse(plan), id };
    g.setQuest({ ...g.quest, house: hs }); g.setItems([...g.items, { id, kind: 'hut', x, z, r: 0, w: plan.w, d: plan.d, ...(plan.cells ? { cells: plan.cells } : {}) }]); g.build.forget(); sfx.place();
    this.focusHut(); g.learn('area');
    await g.mentor.say('tamo', aboutPlan(plan, g.stage(), daysLeft(hs, this.hutwork.rates())), ['Let\'s build it ▸']);
  }
  /** After the night: the dog's job (first night with a pen), sun hats when the dry season starts. */
  async afterNight(r: DayReport) {
    const { g } = this, pen = g.items.find((q) => q.kind === 'pen');
    if (pen && !g.quest.petJob && g.profile.pet) {
      const { w, d } = turnedSize('pen', pen.r, pen); g.view?.flyTo(pen.x + w / 2, pen.z + d / 2, 8);
      await petJob(this.camping, [idx(pen.x - 1, pen.z + d), idx(pen.x - 1, pen.z - 1), idx(pen.x + w, pen.z - 1), idx(pen.x + w, pen.z + d), idx(pen.x - 1, pen.z + d)]);
    }
    if ((r.seasonTurned || seasonOf(g.farm.day) === 'dry') && !g.quest.clothes?.includes('sunhat')) { await sunHat(this.camping); g.walk.show(); }
  }
  /** A short question inside a scene; its level moves with the answers. */
  private async ask(p: Problem): Promise<boolean> {
    const { g } = this, right = (await ask(g.mentor, 'tamo', p)) === p.answer, lvl = tierOf(g.farm.tiers, p.family, g.stage());
    g.setFarm({ ...g.farm, tiers: { ...g.farm.tiers, [p.family]: nextTier(lvl, right) } }); return right;
  }
  /** The way for the dog or the donkey, if there is one. */
  way(from: number, to: number) { return findPath(this.g.terrain, this.g.walk.solid(), from, to); }
}
