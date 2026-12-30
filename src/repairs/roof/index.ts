/** The roof, played: a ladder that stands well, and tiles that carry the water down, before the rain comes. */
import * as THREE from 'three';
import { h } from '../../game/dom';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { Gauge } from '../../stage/hands';
import { Play, type PlayCtx } from '../../stage/play';
import { hear } from '../../stage/sound';
import type { Place } from '../../stage/place';
import { HOLE, NEXT, TILE_KG, angle, has, lay, leaks, lift, stands, type Laid } from './rules';
import { LADDER, RoofYard } from './yard';

export async function playRoof(ctx: PlayCtx, onOpen: (p: Play<Place>) => void): Promise<boolean> {
  const size = ctx.easy ? HOLE.helper : HOLE[ctx.stage], s = new RoofYard(ctx.look, [size, NEXT[ctx.easy ? 'helper' : ctx.stage], NEXT[ctx.easy ? 'helper' : ctx.stage]]), p = new Play(ctx, s, 'sand'), { mentor } = p.hud, sign = new Gauge(p); onOpen(p);
  const SIDE = { x: LADDER.x, y: 1.65, z: 5.7, dist: 6.6, yaw: 1.5, pitch: 0.06 }, work = () => { const c = s.at((s.rows - 1) / 2, (s.cols - 1) / 2); return { x: c.x + (s.side ? -0.25 : 0.25), y: c.y, z: c.z, dist: 3.7, yaw: s.side + 0.12, pitch: 0.72 }; };
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /* ---- three holes ---- */
  s.late(0.42); p.hud.air.set({ wind: 0.6 }); await p.hud.dim(true, 0); void p.hud.dim(false, 900); await p.wait(1.4); hear.hiss(); await p.talk('roof');
  const seen = new Set<string>(); let go: () => void = () => {}; const ladder = new Promise<void>((r) => { go = r; });
  p.list = () => [{ id: 'ladder', icon: '🪜', label: 'Take the ladder', x: LADDER.x + 0.2, y: 0.8, z: 5.5, stand: [LADDER.x - 0.3, 6.0], next: true }, ...(seen.has('tiles') ? [] : [{ id: 'tiles', icon: '🧱', label: 'Lift one tile', x: 1.85, y: 0.9, z: 5.3, stand: [1.6, 5.95] as [number, number] }])];
  p.act = async (id) => { if (id === 'ladder') { go(); return; } seen.add(id); s.hero.hold('pick'); await p.wait(0.8); hear.thud(); s.hero.hold(null); };
  p.help = () => ({ x: LADDER.x, z: 5.9, hint: 'I need the ladder to get up there.' });
  p.free(true); await ladder; p.begin();

  /* ---- the ladder ---- */
  s.hero.hold('pick'); await p.wait(0.6); s.lying = false; s.out = 1.9; hear.thud(); s.hero.hold(null); s.look(SIDE, 1.8); await s.walk(LADDER.x, 7.1, [LADDER.x, 4.4]); await p.wait(0.4);
  const tell = () => sign.set(ctx.easy ? null : `${Math.round(angle(s.out))}°`); let tries = 0;
  for (;;) {
    let climb: () => void = () => {}; const now = new Promise<void>((r) => { climb = r; }); s.onMove = () => { tell(); }; tell(); s.hands('ladder');
    if (!tries) void p.hint('Slide the ladder. How does it stand well?');
    p.help = () => ({ x: LADDER.x, z: 6, hint: 'Not too close, not too far!' }); p.put = { label: '🪜 Climb ▸', go: async () => climb() }; p.free(true); await now; s.hands('none'); p.begin(); tries++; sign.set(null);
    const how = stands(s.out); if (tries === 1) ctx.noticed('logic', how === 'good');
    await s.walk(LADDER.x, 4.45 + s.out + 0.42, [LADDER.x, 4.4]);
    if (how === 'good') break; await s.over(0.6, (k) => { s.climb(k * 0.12); });
    if (how === 'steep') { hear.creak(0.8); void s.over(1.1, (k) => { s.tipped = k * k * 0.42; s.climb(0.12 * (1 - k)); }); p.hud.word('WOOOAH', p.over(s.hero.at, 2), { big: true, ms: 1300 }); hear.bark(2); await p.wait(1.2); s.hero.put(LADDER.x, s.hero.at.z + 0.5, Math.PI); await p.hint('It falls on me! Too close to the wall.'); await s.over(0.4, (k) => { s.tipped = 0.42 * (1 - k); }); }
    else { hear.drag(); const o = s.out; void s.over(0.8, (k) => { s.out = Math.min(2.6, o + k * k * 0.7); s.climb(0.12 * (1 - k)); }); p.hud.word('SKRRRR', at(LADDER.x, 0.6, 4.6 + o), { big: true, ms: 1200 }); await p.wait(0.8); hear.thud(); hear.bark(); s.hero.put(LADDER.x, s.hero.at.z + 0.4, Math.PI); await p.hint('It slides away! Too far from the wall.'); await s.over(0.4, (k) => { s.out = Math.min(2.6, o + 0.7) + (o - Math.min(2.6, o + 0.7)) * k; }); }
    mentor.hide(); s.hero.put(LADDER.x, 7.1, Math.PI);
  }
  sfx.right(); s.hero.hold('use'); await s.over(2.6, (k) => { s.climb(k); if (Math.floor(k * 9) !== Math.floor((k - 0.01) * 9)) hear.step('wood'); }); s.hero.hold(null); s.onRoof(); s.look({ ...work(), dist: 4.5, low: 0.75 }, 1.6); await p.wait(0.9);
  mentor.hide();

  /* ---- three holes, one after the other ---- */
  for (let i = 0; i < s.holes; i++) {
    if (i) { await p.hud.dim(true, 500); s.goTo(i); s.onRoof(); s.late(0.42 + i * 0.15); s.look(work(), 2); s.cut(); await p.hud.dim(false, 600); mentor.hide(); }
    await tiles();
  }
  async function tiles() {
    const size = { rows: s.rows, cols: s.cols }, need = size.rows * size.cols, WORK = work(); let laid: Laid = [], stock = 0; const fetch = async (missing: number) => {
      const n = await dial(mentor, missing === need ? 'How many tiles for the hole?' : 'How many more?', { icon: '🧱', min: 1, max: 20, start: 1, unit: 'tiles', pictures: ctx.easy, live: (k) => (ctx.easy ? '' : `${k * TILE_KG} kg on the rope, a few at a time`), go: 'Pull them up ▸' }); mentor.hide(); if (missing === need) ctx.noticed('number', n === need);
      stock += n; for (let i = 0; i < Math.min(4, n); i++) { hear.creak(0.25); await p.wait(0.3); hear.thud(); } return n;
    };
    const first = await fetch(need); if (first > need) { await p.hint('Too many. The rest goes down again.'); mentor.hide(); }
    s.show(laid); const count = () => sign.set(`🧱 ${Math.max(0, stock - laid.length)}`); count(); let finished: () => void = () => {}, tests = 0; const tight = new Promise<void>((r) => { finished = r; });
    s.onSlot = (row, col) => {
      if (has(laid, row, col)) { laid = lift(laid, row, col); hear.drag(); } else if (stock - laid.length <= 0) { hear.hiss(); void p.run(async () => { await fetch(need - laid.length); count(); buttons(); }); return; } else { laid = lay(laid, row, col); hear.thud(); hear.drop('tin', 0.8, 0, 0.5); p.hud.word('clack', s.at(row, col, 0.3), { ms: 500 }); s.hero.act('use', 0.5); }
      s.show(laid); count(); buttons();
    };
    const test = async () => {
      const bad = leaks(laid, size); tests++; if (tests === 1) ctx.noticed('logic', bad.length === 0); s.look({ ...WORK, dist: 3.3, pitch: 0.55 }, 2); s.hero.hold('use'); await p.wait(0.6); hear.pour(); hear.splash(); s.pour(bad); await p.wait(2.2); s.hero.hold(null);
      if (!bad.length) { hear.splash(); await p.wait(0.6); finished(); return; }
      for (let i = 0; i < 4; i++) { hear.drop('wood', 0.5, 0, 1); await p.wait(0.22); } p.hud.word('plic plic', s.at(bad[0].row, bad[0].col, 0.4), { cold: true, ms: 1400 }); await p.wait(0.4);
      await p.hint('It runs in! The upper tile must lie on top.'); mentor.hide();
      if (ctx.easy || tests > 1) await p.hint('Begin at the bottom!'); mentor.hide(); s.look(WORK, 2);
    };
    const buttons = () => { p.put = laid.length === need ? { label: '💧 Pour water over it ▸', go: test } : null; p.refresh(); };
    p.help = () => ({ x: s.hero.at.x, z: s.hero.at.z, hint: laid.length < need ? 'Tap a gap to lay a tile!' : 'Now the test with water.' });
    p.hud.canWalk = false; s.look(WORK, 1.8); s.hands('tiles'); void p.hint('Tap the gaps!'); p.free(true); const slots = keys(s); p.hud.el.append(slots); await tight; slots.remove(); s.hands('none'); p.begin(); sign.set(null); sfx.right();
    mentor.hide();
  }

  /* ---- down again, and here is the rain ---- */
  await p.hud.dim(true, 700); s.lying = true; s.hero.put(-2.75, 5.0, 0.35); s.dog.put(-3.5, 5.15, 0.2); s.hero.hold('sit'); s.storm(1); p.hud.air.set({ rain: 0.8, wind: 0.35 }); s.look({ x: -2.0, y: 1.5, z: 4.6, dist: 6.4, yaw: 0.35, pitch: 0.12, low: 0.95 }, 0.8); s.cut(); void p.hud.dim(false, 1200); await p.wait(2.4); hear.thunder(); await p.wait(1.2);
  if (ctx.age < 12) await p.hint('In real life only grown-ups climb onto a roof, with a rope and a helper.');
  mentor.hide(); s.dog.joy(2.5); sfx.badge(); await p.wait(1.4); await p.hud.dim(true, 1000); p.end(); return true;
}
/** One button for every place of a tile, for a keyboard or a switch: they show up as soon as one of them is reached. */
function keys(s: RoofYard): HTMLElement {
  return h('div.sc-slots', { role: 'group', 'aria-label': 'The hole in the roof', style: `--cols: ${s.cols}`, onfocusout: () => s.reach(-1, -1) }, ...Array.from({ length: s.rows * s.cols }, (_, i) => { const row = Math.floor(i / s.cols), col = i % s.cols; return h('button', { type: 'button', 'aria-label': `Row ${row + 1} from the top, tile ${col + 1}`, onfocus: () => s.reach(row, col), onclick: () => s.onSlot(row, col) }); }));
}
