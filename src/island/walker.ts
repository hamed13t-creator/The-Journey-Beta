/** The hero on the island: walking with the pad or to a tapped place, the fog that lifts, places that are found, and the dog and the donkey that come when called. */
import { h } from '../game/dom';
import { PETS } from './animals';
import { Controls } from './controls';
import { FIND, GOAL_INFO, blockedSet, boardOf, canStand, findPath, findsNear, reveal, type BoardInput, type Find, type SiteId } from './explore';
import { seasonOf } from './farm';
import type { Isle } from './isle';
import { HERO0, type Look } from './people';
import { SITES, canGather } from './resources';
import { sfx } from './sfx';
import { progress } from './shelter';
import { gatherAt } from './sites';
import type { Friend } from './view';
import { DOOR, LIGHT, N, idx, type Placed } from './world';

export const DEEP = 'The water is too deep here. Cross on the stepping stones.';
export const xz = (i: number): [number, number] => [i % N, (i / N) | 0];
const near = (a: number, b: number, d = 1) => Math.max(Math.abs((a % N) - (b % N)), Math.abs(((a / N) | 0) - ((b / N) | 0))) <= d;

export class Walker {
  readonly pad: Controls;
  /** At the door of the old house, or of the tower once it is repaired: go in. */
  readonly door = h('button.is-home', { type: 'button', hidden: true, 'data-act': 'go-home', onclick: () => this.goIn() }, '🚪 Go in') as HTMLButtonElement;
  /** A place that was found is being shown. */
  announcing = false;
  private count = 0; private steering = false;
  private arrivals: { tile: number; done: () => void }[] = [];
  private refused: SiteId | null = null;                         // asked here already: not again until the hero has walked away
  private solidOf: Placed[] | null = null; private solidSet = new Set<number>();
  private timer: number;

  constructor(private g: Isle) {
    this.pad = new Controls({
      steer: (x, y) => {
        if ((x || y) && this.free() && !this.steering) { this.steering = true; this.count++; if (g.build.selected) g.build.cancel(); } else if (!x && !y) this.steering = false;
        g.view?.steer(x, y);
      },
      jump: () => { if (this.free() && g.view?.jump()) sfx.tap(); },
      slide: (x, y) => g.view?.slide(x, y), turn: (d) => g.view?.turnBy(d), north: () => g.view?.northUp(), zoom: (k) => g.view?.zoomBy(k),
      call: (who) => this.call(who),
    });
    this.timer = window.setInterval(() => this.sync(), 150);
  }
  destroy() { clearInterval(this.timer); this.pad.destroy(); }

  private get outside() { return this.g.profile.step === 'shore' || this.g.profile.step === 'free'; }
  private get talking() { const m = this.g.mentor.el.classList; return m.contains('on') && !m.contains('note'); }
  /** May the hero walk where the player wants: no scene, no open page, nothing being placed. */
  free = () => this.outside && !!this.g.view && !this.g.busy && !this.announcing && !this.g.build.active && !this.talking && !this.g.pages.childElementCount;
  /** Which buttons fit what is happening right now. */
  private sync() {
    const { g } = this, v = g.view, pet = g.profile.pet, has = (w: Friend) => v?.tileOfFriend(w) != null;
    this.pad.show(this.free(), this.outside && !!v && !g.busy && !this.announcing && !this.talking && !g.pages.childElementCount);
    const at = this.free() && this.atDoor(); this.door.hidden = !at; if (at) this.door.textContent = at === 'tower' ? '🚪 Go into the tower' : '🚪 Go in';
    this.pad.setFriends([...(pet && has('pet') ? [{ who: 'pet' as const, emoji: PETS.find((p) => p.id === pet.kind)!.emoji, name: pet.name, called: v!.called('pet') }] : []),
      ...(g.quest.donkey && has('donkey') ? [{ who: 'donkey' as const, emoji: '🫏', name: 'Dusty', called: v!.called('donkey') }] : [])]);
  }
  /** Call an animal, or tell it to stay. Animals live their own life until they are called. */
  private call(who: Friend) {
    const { g } = this, v = g.view; if (!v || !this.free()) return;
    const on = !v.called(who), name = who === 'pet' ? g.dog() : 'Dusty', from = v.tileOfFriend(who), to = v.tileOf('kid');
    v.call(who, on, on && from !== null && to !== null ? findPath(g.terrain, this.solid(), from, to) ?? [] : []);
    sfx.tap(); g.say(on ? `${name} is coming!` : `${name} stays here. Call when you need ${name}.`); this.sync();
  }

  /** At which door the hero stands. */
  private atDoor(): 'house' | 'tower' | null { const { at } = this.g.quest; return this.g.profile.step !== 'free' ? null : at === idx(DOOR.x, DOOR.z) ? 'house' : at === idx(LIGHT.x, LIGHT.z + 1) && this.g.story.done.includes('tower') ? 'tower' : null; }
  goIn() { const to = this.atDoor(); if (!to || !this.free()) return; this.door.hidden = true; void this.g.run(() => this.g.enter(to)); }
  /** Tiles nobody can walk on; worked out again only when something was built or moved. */
  solid(): Set<number> { if (this.solidOf !== this.g.items) { this.solidOf = this.g.items; this.solidSet = blockedSet(this.g.terrain, this.g.items); } return this.solidSet; }
  open(i: number) { return canStand(this.g.terrain, this.solid(), i); }

  /** The hero's look, with the palm-leaf sun hat in the dry season once there is one. */
  look(): Look { const { g } = this, L = g.profile.look ?? HERO0; return g.quest.clothes?.includes('sunhat') && seasonOf(g.farm.day) === 'dry' ? { ...L, hat: 'straw', hatc: '#E8B57A' } : L; }
  /** Put the hero (and the animals that have no place yet) into the picture. */
  show(face?: [number, number]) {
    const { g } = this, v = g.view; if (!v) return;
    const at = g.quest.at, [x, z] = xz(at); v.setPerson('kid', this.look(), x, z, face);
    if (g.profile.pet) { if (v.tileOfFriend('pet') === null) { v.setPet(g.profile.pet.kind); v.petTo(at); } else if (v.called('pet')) v.petTo(at); }
    if (g.quest.donkey && v.tileOfFriend('donkey') === null) {                 // Dusty grazes near the camp
      const home = g.jobs.camp(), way = findPath(g.terrain, this.solid(), at, idx(home.x + 3, home.z + 3));
      v.setDonkey(true, way?.length ? way[way.length - 1] : undefined);
    }
  }
  stand(tile: number, face?: [number, number]) { this.g.quest = { ...this.g.quest, at: tile }; this.show(face); }

  /** The hero comes onto a tile: the fog lifts, and places close by may be found. */
  private reach(i: number, also: Find[] = []): Find[] {
    const { g } = this, [x, z] = xz(i), r = reveal(g.quest.fog, x, z);
    g.quest = { ...g.quest, at: i, fog: r.fog }; if (r.fresh.length) g.view?.clearFog(r.fresh);
    return g.profile.step === 'free' ? findsNear(x, z, [...g.quest.finds, ...also.map((f) => f.id)], g.quest.fog, g.terrain) : [];
  }
  /** Walking with the pad: the same things happen as on a walk to a tapped place. */
  entered(i: number) {
    const found = this.reach(i);
    if (this.refused && !this.atSite(this.refused)) this.refused = null;
    this.checkArrive();
    if (!found.length) this.g.jobs.reached(i);
    if (found.length) { this.g.setQuest(this.g.quest); void (async () => { for (const f of found) await this.announce(f); })(); }
  }
  parked() { this.g.setQuest(this.g.quest); this.offerSite(); this.g.jobs.reached(this.g.quest.at); }
  /** Walk to a tile; the fog clears on the way, and the walk stops where something is found. */
  async to(tile: number): Promise<void> {
    const { g } = this, v = g.view; if (!v) return;
    const from = v.tileOf('kid') ?? g.quest.at; v.stopWalk('kid');
    const path = findPath(g.terrain, this.solid(), from, tile);
    if (!path) { g.say(g.terrain.h[tile] && g.terrain.river[tile] ? DEEP : 'You can\'t walk there.'); return; }
    if (!path.length) { const [x, z] = xz(g.quest.at); if (g.profile.step === 'free') for (const f of findsNear(x, z, g.quest.finds, g.quest.fog, g.terrain)) await this.announce(f); return; }
    const my = ++this.count, found: Find[] = []; sfx.tap();
    await v.walkPath('kid', path, (i) => { const seen = this.reach(i, found); if (!seen.length) return; if (g.story.riddle === 'remembered') seen.forEach((f) => void this.announce(f)); else { found.push(...seen); g.view?.stopWalk('kid'); } }, path.length > 14 ? 190 : 330);
    g.setQuest(g.quest); this.checkArrive();
    if (my !== this.count && !found.length) return;
    for (const f of found) await this.announce(f);
    if (found.length && my === this.count && g.quest.at !== tile && this.outside && !this.talking) { await this.to(tile); return; }      // carry on to where the player tapped
    this.refused = null; this.offerSite(); g.jobs.reached(g.quest.at);
  }
  /** Resolves when the hero stands on or next to this tile (the player walks there freely). */
  arrive(tile: number): Promise<void> { return near(tile, this.g.quest.at) ? Promise.resolve() : new Promise((done) => this.arrivals.push({ tile, done })); }
  private checkArrive() { for (const a of this.arrivals.slice()) if (near(a.tile, this.g.quest.at)) { this.arrivals.splice(this.arrivals.indexOf(a), 1); a.done(); } }

  private atSite(s: SiteId) { return near(idx(FIND[s].x, FIND[s].z), this.g.quest.at); }
  /** Standing at a place where something can be gathered today. */
  private offerSite() {
    const { g } = this; if (g.profile.step !== 'free' || !this.free()) return;
    const site = SITES.find((s) => this.atSite(s) && s !== this.refused && canGather(g.quest, s, g.farm.day)); if (!site) return;
    this.refused = site;
    void g.run(async () => {
      const i = await g.mentor.say('hero', `${FIND[site].emoji} ${FIND[site].name}. Shall we take some?`, ['Not now', '🧺 Yes ▸']);
      if (i === 1) { if (g.quest.donkey) g.view?.bring('donkey'); await gatherAt(g.jobs.sites, site); }
    });
  }
  async announce(f: Find): Promise<void> {
    const { g } = this; if (g.quest.finds.includes(f.id)) return;
    if (g.story.riddle === 'remembered') {          // the riddle comes first: what lies on the way goes onto the map without a talk
      g.setQuest({ ...g.quest, finds: [...g.quest.finds, f.id] }); if (f.id === 'stream' || f.id === 'spring') g.learn('boil'); sfx.tap(); g.say(`${f.emoji} ${f.name}: on my map`); return;
    }
    const outer = this.announcing, wasOn = g.mentor.el.classList.contains('on'); this.announcing = true;
    g.view?.stopWalk('kid'); g.view?.petJoy(); sfx.right(); g.setQuest({ ...g.quest, finds: [...g.quest.finds, f.id] });
    try {
      await g.mentor.say(f.id === 'figs' || f.id === 'soil' || f.id === 'fishing' ? 'mira' : 'tamo', `${f.emoji} ${f.name}! ${f.say}`, ['On my map ▸']);
      if (f.id === 'stream' || f.id === 'spring') g.learn('boil');
      if (f.goal) g.say(`${GOAL_INFO[f.goal].emoji} ${GOAL_INFO[f.goal].name}: ${this.board().find((b) => b.goal === f.goal)!.next}`);
    } finally { this.announcing = outer; if (!g.busy && !outer) g.view?.release(); if (!wasOn) g.mentor.hide(); }
  }
  board() {
    const { quest: q } = this.g, pr = q.house?.id ? progress(q.house) : null, b: BoardInput = { finds: q.finds, shelter: q.shelter, fireLit: q.fireLit, boiled: q.boiled, tools: q.tools, food: q.food, hutPct: pr ? Math.round(50 * (pr.walls + pr.roof)) : undefined };
    return boardOf(b);
  }
}
