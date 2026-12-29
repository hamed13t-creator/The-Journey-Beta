/** The last evening of part one: a call home, an honest answer, and a picture that is not on its nail. */
import type { DayCtx } from '../firstday';
import type { OnOpen } from '../firstday/outside';
import { finished } from '../firstday/day';
import { h } from '../game/dom';
import { RADIO, call, indoors } from '../house/indoors';
import { openBack, openShip, openWhole } from '../house/photo';
import { FURNITURE, SEEN } from '../house/plan';
import { hear } from '../stage/sound';

const D = FURNITURE.desk, D_AT: [number, number] = [D.x - 0.2, D.z - 0.6];
export async function lastEvening(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  const { p, s } = await indoors(ctx, onOpen, { hour: 'night', dry: finished(ctx, 'roof'), open: true }), one = (f: () => Promise<void>) => new Promise<void>((done) => { p.act = async () => { await f(); done(); }; });
  s.lastFrame(); void p.hud.dim(false, 1200); await p.wait(1.8); p.list = () => [{ ...RADIO, icon: '✏️', label: 'Put the drawing on the table' }]; p.help = () => ({ x: RADIO.stand![0], z: RADIO.stand![1], hint: 'They must see this ship.' });
  const called = one(async () => { s.hero.hold('use'); hear.paper(); await openShip(p.hud.el); await call(p, () => p.talk('ship')); }); p.free(true); await called; p.begin(); hear.click(); await p.wait(1.2);

  /* ---- a nail, and a pale square ---- */
  const k = SEEN.picture; s.hero.face(k.x, k.z); await p.wait(0.8); s.look({ x: k.x, y: k.y, z: k.z + 0.3, dist: 3.4 }, 1); hear.breath(true); await p.wait(3.2); s.look(null);
  p.list = () => [{ id: 'photo', icon: '🖼️', label: 'What lies on the table in the next room?', x: D.x - 0.2, y: 1.1, z: D.z, stand: D_AT, next: true }]; p.help = () => ({ x: D_AT[0], z: D_AT[1], hint: 'The next room. On the table!' });
  const read = one(async () => { s.hero.hold('use'); await openBack(p.hud.el); await openWhole(p.hud.el); s.hero.hold(null); }); p.free(true); await read; p.begin(); hear.hum(); hear.whine(); await p.wait(2);
  const back = one(async () => { s.hero.hold('use'); s.look({ x: s.hero.at.x, y: 1.1, z: s.hero.at.z, dist: 3.4 }, 1.2); hear.click(); hear.hiss(); await p.talk('end'); }); p.list = () => [RADIO]; p.help = () => ({ x: RADIO.stand![0], z: RADIO.stand![1], hint: 'The radio!' }); p.free(true); await back; p.begin();
  hear.hiss(); await p.wait(1.4); for (const i of [true, false, true, false]) { hear.breath(i); await p.wait(1.7); } hear.hum(); void p.hud.dim(true, 2400); await p.wait(3); hear.hum();
  await new Promise<void>((done) => p.hud.el.append(h('div.tw-end.th-end', { role: 'dialog', 'aria-label': 'End of part one' }, h('i.th-beam', { 'aria-hidden': 'true' }), h('h2', 'End of part one'), h('p.th-thanks', 'Thank you for playing. The island stays open for you.'), h('button.mt-btn.go', { type: 'button', 'data-act': 'end', onclick: () => done() }, 'To the island ▸')))); p.end();
}
