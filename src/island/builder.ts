/** Putting things on the island: the ghost that is dragged, Turn, Move, Put away and Undo, laying pipes and digging channels, and the bars at the bottom. */
import { h, clear } from '../game/dom';
import type { Isle } from './isle';
import { pipesFree, STAND } from './farm';
import { comfort } from './interior';
import { channelNet } from './paths';
import { sfx } from './sfx';
import { small } from './topbar';
import type { Ghost } from './view';
import { KINDS, KIND_ORDER, N, WHY_TEXT, footprint, newId, turnedSize, whyNot, type Kind, type Placed, type Turn } from './world';

export class Builder {
  ghost: Ghost | null = null;
  /** Laying pipes or digging a channel, tile by tile. */
  laying: 'pipe' | 'channel' | null = null;
  selected: string | null = null;
  readonly bar = h('div.is-bar'); readonly tray = h('div.is-tray');
  /** On a phone the things to build stay in their box until somebody wants to build. */
  readonly box = h('button.is-build', { type: 'button', 'data-act': 'build', onclick: () => { this.boxOpen = true; sfx.tap(); this.render(); } }, h('span', '🔨'), 'Build') as HTMLButtonElement;
  private boxOpen = false;
  readonly undoBtn = h('button.is-chip', { type: 'button', 'aria-label': 'Undo', onclick: () => this.undo() }, '↶ Undo') as HTMLButtonElement;
  private past: Placed[][] = [];
  constructor(private g: Isle) {}

  get active() { return !!this.ghost || !!this.laying; }
  /** Put everything down, for example because a scene begins. */
  drop() { this.ghost = null; this.selected = null; this.laying = null; this.g.view?.setGhost(null); }
  forget() { this.past.length = 0; }

  private commit(next: Placed[]) { this.past.push(this.g.items.map((p) => ({ ...p }))); if (this.past.length > 30) this.past.shift(); this.g.setItems(next); }
  private undo() { const prev = this.past.pop(); if (!prev) return; this.ghost = null; this.selected = null; this.g.view?.setGhost(null); this.g.setItems(prev); }
  private why(p: Omit<Placed, 'id'> & { id?: string }) { return whyNot(this.g.terrain, this.g.items, p); }
  private check(k: Omit<Ghost, 'ok'>): Ghost { return { ...k, ok: this.why(k) === null }; }
  private centred(kind: Kind, r: Turn, x: number, z: number, size?: { w?: number; d?: number }) { const { w, d } = turnedSize(kind, r, size); return { x: x - Math.floor((w - 1) / 2), z: z - Math.floor((d - 1) / 2) }; }
  private show(k: Ghost | null) { this.ghost = k; this.g.view?.setGhost(k); this.render(); }

  start(kind: Kind, id?: string) {
    const { g } = this; this.selected = null;
    if ((kind === 'channel' || kind === 'pipe') && !id) {
      this.laying = kind; g.refresh();
      g.say(kind === 'channel' ? 'Tap next to the stream to start, then tile by tile toward the farm. Tap a channel to fill it in.' : 'Tap the ground to lay a pipe. Tap a pipe to take it away.'); return;
    }
    if (!id && g.items.filter((p) => p.kind === kind).length >= KINDS[kind].max) { g.say(WHY_TEXT.limit); this.render(); return; }
    const from = id ? g.items.find((p) => p.id === id) : undefined, hs = g.quest.house;
    const size = from?.w ? { w: from.w, d: from.d, cells: from.cells } : kind === 'hut' && hs && !hs.id ? { w: hs.w, d: hs.d, cells: hs.cells } : {};
    this.show(from ? this.check({ kind, x: from.x, z: from.z, r: from.r, id, ...size }) : this.nearest(kind, size));
    g.say(id ? 'Drag it or tap where it should go.' : `Drag the ${KINDS[kind].name.toLowerCase()} or tap the island, then press Place.`);
  }
  /** The nearest good spot to the middle of the screen. */
  private nearest(kind: Kind, size: { w?: number; d?: number; cells?: string }): Ghost {
    const cam = this.g.view!.camState(), cx = Math.round(cam.x + N / 2 - 0.5), cz = Math.round(cam.z + N / 2 - 0.5), at = (x: number, z: number) => this.check({ kind, ...size, ...this.centred(kind, 0, x, z, size), r: 0 });
    for (let rad = 0; rad < N; rad++) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
      const c = at(cx + dx, cz + dz); if (c.ok) return c;
    }
    return at(cx, cz);
  }
  move(x: number, z: number) {
    if (!this.ghost) return; const c = this.centred(this.ghost.kind, this.ghost.r, x, z, this.ghost);
    if (c.x !== this.ghost.x || c.z !== this.ghost.z) this.show(this.check({ ...this.ghost, ...c }));
  }
  private turnGhost() { if (this.ghost) this.show(this.check({ ...this.ghost, r: ((this.ghost.r + 1) % 4) as Turn })); }
  private place() {
    const { g, ghost: k } = this; if (!k) return;
    const why = this.why(k); if (why) { g.say(WHY_TEXT[why]); return; }
    const id = k.id ?? newId(k.kind, g.items), hs = g.quest.house;
    const next = k.id ? g.items.map((p) => (p.id === id ? { ...p, x: k.x, z: k.z, r: k.r } : p)) : [...g.items, { id, kind: k.kind, x: k.x, z: k.z, r: k.r, ...(k.w ? { w: k.w, d: k.d, ...(k.cells ? { cells: k.cells } : {}) } : {}) }];
    if (k.kind === 'hut' && !k.id && hs && !hs.id) g.setQuest({ ...g.quest, house: { ...hs, id } });
    this.show(null); this.commit(next); sfx.place();
    g.say(k.kind === 'hut' && hs && !hs.tested && !k.id ? 'Hut site marked! Press 🪵 Gather to start bringing logs.' : `${KINDS[k.kind].name} ${k.id ? 'moved' : 'built'}!`);
    if (!k.id) g.jobs.built(k.kind, id);
  }
  cancel() { this.selected = null; this.show(null); }

  /** A tap on the ground while something is being placed or laid, or on a thing that stands there. True when it was for the builder. */
  tap(x: number, z: number): boolean {
    const { g } = this;
    if (this.ghost) { this.move(x, z); return true; }
    if (this.laying) { this.lay(this.laying, x, z); return true; }
    const hit = g.items.find((p) => footprint(p.kind, p.x, p.z, p.r, p).some(([a, b]) => a === x && b === z));
    if (hit) { this.select(hit.id); return true; }
    if (this.selected) { this.selected = null; this.render(); return true; }
    return false;
  }
  private lay(kind: 'pipe' | 'channel', x: number, z: number) {
    const { g } = this, there = g.items.find((q) => q.kind === kind && q.x === x && q.z === z);
    if (there) { this.commit(g.items.filter((q) => q !== there)); return; }
    if (kind === 'pipe' && pipesFree(g.farm, g.items) <= 0) { g.say('No pipe pieces left. Make more from bamboo in the workshop 🛠️.'); return; }
    const why = this.why({ kind, x, z, r: 0 });
    if (why) { g.say(kind === 'channel' && why === 'river' ? 'That is the stream itself. Dig right next to it.' : WHY_TEXT[why]); return; }
    this.commit([...g.items, { id: newId(kind, g.items), kind, x, z, r: 0 }]); sfx.tap();
  }
  select(id: string) {
    if (this.ghost || this.g.busy) return;
    if (this.laying) { const q = this.g.items.find((p) => p.id === id); if (q) this.lay(this.laying, q.x, q.z); return; }
    this.selected = this.selected === id ? null : id; this.render();
  }
  private turnSelected() {
    const p = this.g.items.find((q) => q.id === this.selected); if (!p) return;
    const r = ((p.r + 1) % 4) as Turn, why = this.why({ ...p, r });
    if (why) { this.g.say('No room to turn it here. ' + WHY_TEXT[why]); return; }
    this.commit(this.g.items.map((q) => (q.id === p.id ? { ...q, r } : q)));
  }
  private remove() {
    const { g } = this, p = g.items.find((q) => q.id === this.selected); if (!p) return; this.selected = null;
    if (g.quest.house?.id === p.id) g.setQuest({ ...g.quest, house: { ...g.quest.house, id: undefined } });       // the materials stay; it can be put down again
    this.commit(g.items.filter((q) => q.id !== p.id)); g.say(`${KINDS[p.kind].name} put away. Undo brings it back.`);
  }

  /* ---------- the bars at the bottom ---------- */
  render() {
    const { g, bar, tray } = this, free = g.profile.step === 'free' && !g.busy, open = this.boxOpen || !small.matches;
    this.undoBtn.hidden = g.profile.step !== 'free' || !this.past.length; clear(bar); clear(tray);
    const what = free ? (this.laying ? this.layBar(this.laying) : this.ghost ? this.ghostBar(this.ghost) : this.pickBar()) : null;
    bar.classList.toggle('on', !!what); tray.classList.toggle('off', !free || !!what || !open); this.box.hidden = !free || !!what || open;
    if (what) bar.append(...what); else if (free && open) tray.append(...(small.matches ? [h('button.is-card.shut', { type: 'button', 'aria-label': 'Close the box', onclick: () => { this.boxOpen = false; this.render(); } }, '✕')] : []), ...this.cards());
    g.jobs.showButton();
  }
  private btn(text: string, act: () => void, more: Record<string, unknown> = {}, ok = false) { return h('button.is-btn' + (ok ? '.ok' : ''), { type: 'button', onclick: act, ...more }, text); }
  private layBar(kind: 'pipe' | 'channel') {
    const { g } = this, done = () => { this.laying = null; g.refresh(); if (kind === 'channel') void g.jobs.channelDone(); else if (g.items.some((q) => q.kind === 'pipe')) g.learn('downhill'); };
    return [kind === 'channel'
      ? h('span.is-what', `🏞️ Channel · ${channelNet(g.terrain, g.items).wet.size} with water`, h('small', 'Start next to the stream. Water runs only downhill or along flat ground. 💧 = water flows, ⬆️✖ = uphill, · = not joined.'))
      : h('span.is-what', `🔧 Pipes · ${pipesFree(g.farm, g.items)} pieces left`, h('small', 'Water flows only to ground lower than the water in the tank. 💧 = water arrives, ⬆️✖ = too high, · = not joined to a tank.')),
    this.btn('✓ Done', done, { 'data-act': `${kind}-done` }, true)];
  }
  private ghostBar(k: Ghost) {
    return [h('span.is-what', `${KINDS[k.kind].emoji} ${KINDS[k.kind].name}`, h('small', k.ok ? 'Good spot' : WHY_TEXT[this.why(k)!])),
      this.btn('⟳ Turn', () => this.turnGhost()), this.btn('✓ Place', () => this.place(), { disabled: !k.ok }, true), this.btn('✕', () => this.cancel(), { 'aria-label': 'Cancel' })];
  }
  private pickBar(): HTMLElement[] | null {
    const { g } = this, p = g.items.find((q) => q.id === this.selected); if (!p) return null;
    const { farm, quest } = g, tk = p.kind === 'tank' ? farm.tanks[p.id] : undefined, lived = p.id === quest.house?.id && !!quest.house.tested;
    const info = tk ? `${tk.L}/${tk.cap} L on a ${tk.stand} stand (holds ${STAND[tk.stand].kg} kg)${tk.broken ? ', stand broken' : ''}` : lived ? `Comfort ${'❤️'.repeat(comfort(quest.house!, quest.room ?? [], g.age()).hearts) || '🤍'}` : KINDS[p.kind].hint;
    return [h('span.is-what', `${KINDS[p.kind].emoji} ${KINDS[p.kind].name}`, h('small', info)),
      ...g.jobs.doorsOf(p).map(([text, act, id]) => this.btn(text, act, id ? { 'data-act': id } : {}, true)),
      this.btn('✥ Move', () => this.start(p.kind, p.id)), ...(lived && quest.room?.length ? [] : [this.btn('⟳ Turn', () => this.turnSelected())]),
      this.btn('⤓ Put away', () => this.remove()), this.btn('✕', () => this.cancel(), { 'aria-label': 'Close' })];
  }
  private cards(): HTMLElement[] {
    const { g } = this, hs = g.quest.house;
    return [...KIND_ORDER, ...(g.quest.water === 'channel' ? ['channel' as Kind] : [])].map((k) => {
      const left = KINDS[k].max - g.items.filter((p) => p.kind === k).length, draw = k === 'hut' && !hs, building = k === 'hut' && !!hs?.id && !hs.tested;
      return h('button.is-card', { type: 'button', 'data-kind': k, disabled: left <= 0, onclick: () => (draw ? void g.run(() => g.jobs.designHut()) : this.start(k)) },
        h('span.is-emoji', KINDS[k].emoji), h('span', KINDS[k].name), h('small', draw ? 'Draw it on the ground' : building ? 'Building' : left > 0 ? `${left} to build` : 'Built'));
    });
  }
}
