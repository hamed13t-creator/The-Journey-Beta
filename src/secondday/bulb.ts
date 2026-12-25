/** In the lamp room on the second day: water for the windows and for the panel of the sun, and a new bulb out of an old box. It still says click. */
import * as THREE from 'three';
import { h, svg } from '../game/dom';
import { inside, type Open } from '../firstday/tower';
import type { Mentor } from '../island/mentor';
import { sfx } from '../island/sfx';
import type { TowerPlay } from '../repairs/tower/climb';
import { GLASS_ROOM, SWITCH, cleanGlass } from '../repairs/tower/handwork';
import { FLOORS, STAIR, TOP, spot } from '../repairs/tower/plan';
import { PER_NIGHT } from '../repairs/tower/rules';
import type { Shaft } from '../repairs/tower/shaft';
import { holdUntil } from '../stage/hands';
import type { PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';
import { BATTERY, DAY_WH, box, tryBulb, type Bulb } from './bulbs';

const Y = FLOORS[2];
export const DIRTY = 0.8;
/** The whole glass room and the panel outside it, so that everything there is to do can be seen at once. */
const ROOMY = { ...GLASS_ROOM, x: 0.45, tall: { dist: 8.4, x: 0.55, y: Y + 0.9 } };
/** The lamp room as somebody finds it who comes up again; `done` = the windows shine and the new bulb is in. */
export async function lampRoom(ctx: PlayCtx, onOpen: Open, done: boolean): Promise<{ s: Shaft; p: TowerPlay }> {
  const q = await inside(ctx, onOpen), { s, p } = q; s.secondDay(); s.dirt.fill(done ? 0 : DIRTY); s.soiled = done ? 0 : 0.95; if (done) s.lamp.screwIn(); s.stand(2, TOP + 8, STAIR.r, -0.6); p.hud.air.set({ wind: 0.3, sea: 0.5, birds: 0.35 }); s.look(GLASS_ROOM, 1.3); s.cut(); return q;
}
/** One bulb, held against the light. */
function picture(b: Bulb, easy: boolean): string {
  const wire = b.wire === 'whole' ? 'M36 62 L30 40 Q34 30 38 40 Q42 30 46 40 Q50 30 54 40 L48 62' : b.wire === 'torn' ? 'M36 62 L30 40 Q34 30 38 40 M54 40 L48 62 M40 52 l3 5' : 'M36 62 L33 50 M50 50 L48 62';
  return `<svg viewBox="0 0 84 104" aria-hidden="true"><path d="M42 6 C64 6 74 22 74 38 C74 54 60 60 56 74 H28 C24 60 10 54 10 38 C10 22 20 6 42 6 Z" fill="${b.wire === 'burnt' ? '#8d8677' : '#eef5f0'}" stroke="#14222a" stroke-width="3"/>${b.wire === 'burnt' ? '<ellipse cx="42" cy="24" rx="24" ry="14" fill="#2b2620" opacity=".75"/>' : '<path d="M22 28 Q26 16 38 14" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'}<path d="${wire}" fill="none" stroke="#3a2c1c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 62 V76 M48 62 V76" stroke="#6a6458" stroke-width="3"/><rect x="28" y="74" width="28" height="18" rx="3" fill="#c9a24c" stroke="#14222a" stroke-width="3"/><path d="M28 80 H56 M28 86 H56" stroke="#8a6c2a" stroke-width="2"/><rect x="36" y="92" width="12" height="7" rx="2" fill="#4b4a48"/>${easy ? '' : `<g><rect x="16" y="75" width="52" height="16" rx="4" fill="#fff8e6" stroke="#14222a" stroke-width="2"/><text x="42" y="87.5" text-anchor="middle" font-size="12" font-weight="800" fill="#14222a">${b.volt} V</text></g>`}</svg>`;
}
function pick(m: Mentor, text: string, list: Bulb[], gone: Set<string>): Promise<Bulb> {
  return new Promise((done) => { void m.say('hero', text, [], h('div.mt-extra.col', h('div.bb-row', ...list.map((b, i) => h('button.bb', { type: 'button', 'data-take': b.id, 'aria-label': `Bulb ${i + 1}, ${b.volt} volts, wire ${b.wire}`, disabled: gone.has(b.id), onclick: () => { sfx.tap(); m.hide(); done(b); } }, svg(picture(b, list.length < 4))))))); });
}

export async function newBulb(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await lampRoom(ctx, onOpen, false), { mentor } = p.hud, dog = ctx.dog, up = new THREE.Vector3(0, Y + 2, 0);
  const card = h('div.sc-later', p.by('🪣 Up the hill!', '🪣 Up the hill, up 32 steps, and still almost full')); p.hud.el.append(card); for (let i = 0; i < 6; i++) { hear.step('wood'); await p.wait(0.3); } card.remove(); void p.hud.dim(false, 900); await s.walk(-0.62, 1.25, [0, 0]);
  await p.say('hero', p.by('So dirty! And there is a panel for the sun.', `Salt and seagulls on every window, and on the panel out there too. No sun goes in, no light comes out. And somewhere in here is the reason why it says click.`)); mentor.hide(); s.look(ROOMY, 1.4);

  /* ---- three things to do, in any order; the switch goes off before anybody touches the lamp ---- */
  const [px, pz] = spot(68, 2.98), [ix, iz] = spot(64, 2.5); let panel = false, off = false, bulb = false;
  await cleanGlass(p, {
    shot: ROOMY,
    list: () => [...(panel ? [] : [{ id: 'panel', icon: '☀️', label: 'Wash the panel', x: px, y: Y + 1.35, z: pz, stand: [ix, iz] as [number, number], next: true }]), ...(off || bulb ? [] : [{ id: 'main', icon: '🔌', label: 'Turn the switch off', ...SWITCH }]), ...(bulb ? [] : [{ id: 'bulb', icon: '💡', label: 'Change the bulb', x: 0, y: Y + 1.9, z: 0, stand: [0.1, 0.82] as [number, number], next: true }])],
    help: () => (panel ? bulb ? null : off ? { x: 0.1, z: 0.82, think: p.by('Now the old bulb!', 'The switch is off. Now the old bulb may come out.'), radio: 'Gently, dear. Turn it, do not pull it.' } : { x: SWITCH.stand[0], z: SWITCH.stand[1], think: p.by('First the red switch!', 'Before I touch the lamp, the red switch.'), radio: 'Is it switched off, dear? Then you may touch it.' } : { x: ix, z: iz, think: p.by('The panel is so dirty!', 'The panel eats sun. With this crust on it, it has been hungry for years.'), radio: 'A wet cloth, dear, and no sand. Sand makes scratches.' }),
    act: async (id) => {
      if (id === 'panel') { await wash(); return; }
      if (id === 'main') { s.hero.hold('use'); await p.wait(0.4); hear.click(); off = true; s.hero.hold(null); p.hud.word('CLICK', new THREE.Vector3(SWITCH.x, Y + 1.4, SWITCH.z)); void p.think(p.by('Off! Now it is safe.', 'Off. Whatever is in those wires, now it stays there.')); return; }
      if (!off) { await p.say('hero', p.by('Stop! First the red switch.', 'Stop. First the red switch. Dead or not dead: nobody puts their hands into a lamp that is switched on.')); mentor.hide(); return; }
      await change(); bulb = true;
    },
  });
  sfx.badge(); s.look(GLASS_ROOM, 1.5); s.dog.joy(1); await p.wait(0.8);

  /* ---- and now? ---- */
  let on: () => void = () => {}, tries = 0; const over = new Promise<void>((r) => { on = r; }); s.look(ROOMY, 1.4);
  p.list = () => [{ id: 'light', icon: '🔘', label: 'Switch it on', ...SWITCH, next: true }]; p.help = () => ({ x: SWITCH.stand[0], z: SWITCH.stand[1], think: p.by('And now: light!', 'Clean windows, a fed battery, a good bulb. Now it has no excuse.'), radio: 'Go on, dear. We are listening.' });
  p.act = async () => {
    s.look({ x: 0.2, y: Y + 1.45, z: 0, dist: 5, yaw: 0.1, pitch: 0.08, low: 0.3, tall: { dist: 4.4 } }, 2); s.hero.hold('use'); await p.wait(0.6); hear.click(); tries++; p.hud.word(tries < 2 ? 'click' : 'CLICK!', new THREE.Vector3(SWITCH.x, Y + 1.5, SWITCH.z), { big: tries > 1 }); await p.wait(1.1); s.hero.hold(null); s.hero.face(0, 0); if (tries < 2) { void p.think(p.by('Nothing? Again!', 'No. No, no, no. Once more.')); return; }
    hear.whine(); await p.say('hero', p.by('Still dark! But everything is new!', 'Clean glass, sun on the panel, a bulb with a whole wire. And it says click. So it was never the bulb.')); await p.say('hero', p.by('I must ask Grandpa.', `I have repaired everything that I can see, ${dog}. What is broken must be something that I cannot see. I need somebody who knows this lamp.`)); on();
  };
  p.free(true); await over; p.begin(); mentor.hide(); await p.hud.dim(true, 700); p.end();

  async function wash() {
    s.look({ x: px * 0.8, y: Y + 1.05, z: pz * 0.8, dist: 4.6, yaw: 0.5, pitch: 0.24, tall: { dist: 4 } }, 1.6); s.hero.hold('use'); let g = 0, tick = 0; hear.splash(); await holdUntil(p, '🧽', p.by('Rub!', 'Rub'), 'wash', (dt) => { g += dt / 2.2; if (dt && (tick += dt) > 0.3) { tick = 0; hear.scratch(); } s.soiled = Math.max(0, 0.95 * (1 - g)); return g >= 1; }); s.hero.hold(null); hear.star(3); panel = true;
    await p.say('hero', p.by('It is blue! Now the sun can come in.', `Blue! It makes 100 watts out of good sun. In five hours that is ${DAY_WH} watt hours, and the lamp only wants ${Math.round(PER_NIGHT)} for a whole night.`)); mentor.hide(); s.look(ROOMY, 1.4);
  }
  async function change() {
    s.look({ x: 0, y: Y + 1.45, z: 0, dist: 4.4, yaw: 0.15, pitch: 0.1, low: 0.2, tall: { dist: 4 } }, 1.6); let k = 0, tick = 0; const turn = (dt: number, way: number) => { k += dt / 1.8; if (dt && (tick += dt) > 0.3) { tick = 0; hear.creak(0.3); (way > 0 ? s.lamp.old : s.lamp.fresh).rotation.y += 0.7 * way; } return k >= 1; };
    s.hero.hold('fix'); await holdUntil(p, '🔧', p.by('Turn!', 'Unscrew it'), 'unscrew', (dt) => turn(dt, 1)); s.hero.hold(null); s.lamp.old.visible = false; hear.thud(); await p.wait(0.3); await p.say('hero', p.by('The old one is brown and burnt. Here is a box with others!', 'Brown on top, and it rattles. That one has seen its last ship. But he has left a box: "Bulbs. Some good, some not. Look!"')); mentor.hide();
    const list = box(p.easy), gone = new Set<string>(); let fine = true;
    for (;;) {
      const b = await pick(mentor, p.by('Which wire is whole? Take that one!', gone.size ? 'Which one, then?' : `I hold them against the sky. The battery has ${BATTERY} volts. Which one do I take?`), list, gone), why = tryBulb(b); if (why === 'good') break; fine = false; gone.add(b.id); hear.thud(); s.hero.hold(null);
      await p.say('hero', why === 'broken' ? p.by('The little wire is torn. No way for the light!', b.wire === 'burnt' ? 'Black as a chimney. There the wire went up in smoke.' : 'The little wire is torn. That is not a bulb any more, that is a rattle.') : `${b.volt} volts. That one waits for a wall in a city. My ${BATTERY} volts would not even make it blush.`, ['Another one ▸']); mentor.hide();
    }
    ctx.noticed('logic', fine); s.lamp.screwIn(); k = 0; s.hero.hold('fix'); await holdUntil(p, '🔧', p.by('Turn it in!', 'Screw it in'), 'screw', (dt) => turn(dt, -1)); s.hero.hold(null); sfx.right(); p.hud.word('Tight!', up.clone()); await p.wait(0.6); s.look(ROOMY, 1.4);
  }
}
