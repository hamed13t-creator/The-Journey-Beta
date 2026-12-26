/** The door of the tower is blocked: a piece of the railing fell in front of it. Two hands are not enough, but two hands and a beam are. */
import { dial } from '../island/act';
import { choose } from '../stage/hands';
import { hear } from '../stage/sound';
import { HOUSE as LONG } from '../terrain/lighthouse';
import { BEAM, EDGE_KG, PLACES, SLIDE, STONE, counts, effort, lifted, tries } from './lever';
import type { Outside } from './outside';
import { FRONT, out } from './places';

const FLOOR = LONG.base + 0.02, QUARTER = Math.PI / 2;
export async function forceTheDoor(o: Outside): Promise<void> {
  const { isle, hud, ctx, barrier: B, narrow } = o, hero = isle.hero, film = isle.film, [sx, sz] = B.at, dog = isle.pal.dog;
  const word = (t: string, x: number, y: number, z: number, big = false) => hud.word(t, o.at(x, FLOOR + y, z), { big, ms: 1000 }), face = (x: number, z: number) => { const p = out(x, z); hero.face(p.x, p.z); };
  const FRONTAL = { eye: narrow ? [1.5, 3.4, FRONT + 5.4] : [1.7, 2.9, FRONT + 4.5], look: narrow ? [0, 1.75, FRONT] : [0.2, 1.6, FRONT] } as const, SIDE = { eye: narrow ? [-1.45, 4.1, FRONT + 7.2] : [-1.2, 2.7, FRONT + 4.3], look: narrow ? [-1.25, 0.4, FRONT] : [-0.95, 0.75, FRONT] } as const;
  const look = (v: { eye: readonly number[]; look: readonly number[] }, s = 1.4) => film.shot({ eye: o.point(...(v.eye as [number, number, number])), look: o.point(...(v.look as [number, number, number])), s });
  const over = async (s: number, f: (k: number) => void) => { const t0 = hud.stage.time; for (;;) { const k = Math.min(1, (hud.stage.time - t0) / s); f(k); if (k >= 1 || o.closed) return; await o.wait(0.01); } };

  /* ---- it does not open ---- */
  void look(FRONTAL); isle.pal.free = true; await isle.walk([out(-0.1, FRONT + 0.95)]); face(0, FRONT);
  await o.press('pull-the-door', '🚪', 'Pull the door', async () => { isle.pose = 'use'; hear.creak(0.6); isle.buildings.open(0.07); await o.wait(0.45); hear.thud(); word('KLONK!', 0.2, 1.3, FRONT + 0.4, true); isle.buildings.open(0.03); isle.pose = null; await o.wait(0.6); return true; });
  await o.say('A big stone! The door cannot open.', 'It opens one finger wide and hits a stone. A piece of the railing up there. The storm has thrown it down, right in front of the door.');
  hud.mentor.hide(); await isle.walk([out(-0.56, FRONT + 0.74)]); face(sx, sz); let n = 0;
  await o.press('push-the-stone', '💪', 'Push the stone', async () => { n++; isle.pose = 'fix'; hear.drag(); word(n < 2 ? 'Hnnng!' : 'HNNNG!', -0.5, 1.9, FRONT + 0.7, n > 1); await over(0.8, (k) => B.lean(Math.sin(k * 20) * 0.006)); B.lean(0); isle.pose = null; await o.wait(0.25); if (n === 1) o.think(o.by('It does not move!', 'It does not even shake.'), 1.6); return n >= 2; });
  hear.whine(); await o.say('Hello, stone! You are too heavy for me.', "Hello, stone. I have full marks. You don't care, do you?"); hud.mentor.hide();

  /* ---- nobody gives a tip, but things lie around here ---- */
  const [wx, wz] = B.beamAt, sign = (id: string, icon: string, label: string, x: number, z: number) => { const v = o.at(x, FLOOR + 0.7, z); return { id, icon, label, x: v.x, y: v.y, z: v.z }; }; void look({ eye: narrow ? [-1.2, 5.4, FRONT + 11.4] : [-0.4, 3.6, FRONT + 6.4], look: [narrow ? -1.2 : -0.7, 0.9, FRONT + 0.4] });
  let still = true; void o.wait(9).then(async () => { if (!still) return; isle.pal.free = false; const q = out(wx + 0.6, wz + 0.25); await run(q.x, q.z); if (still) { dog.dogRest('idle'); hud.word('...', o.at(wx + 0.6, FLOOR + 0.9, wz + 0.25)); } });
  const how = await o.signs([sign('beam', '🪵', 'The old beam', wx + 0.2, wz), sign('spade', '⛏️', 'The spade', ...B.spadeAt), sign('rope', '🪢', 'The rope and the post', ...B.postAt)], o.by(`${ctx.dog} lies down on the old beam and looks at me.`, `${ctx.dog} lies down on the old beam and looks innocent.`)); still = false;
  if (how === 'beam') await lever(); else await otherWay(how === 'spade');
  o.well(); hear.bark(); await o.wait(0.4);


  /* ---- open ---- */
  void look(FRONTAL, 1.2); await isle.walk([out(-0.1, FRONT + 2.2), out(0.15, FRONT + 1.15)]); face(0, FRONT); B.away(); isle.pal.free = true;
  await o.press('open-the-door', '🚪', 'Open the door', async () => { isle.pose = 'use'; hear.creak(1.3); isle.buildings.open(1); word('CREEEAK!', 0, 2.4, FRONT + 0.3, true); await o.wait(1.3); isle.pose = null; return true; });
  await o.say('Dark in there. Hello?', 'Cold air, and it smells of salt.', o.by('In we go ▸', 'In we go ▸')); await o.enter();

  /** With the spade the ground on the low side goes away; with a rope around a post half of the strength is enough. Both take longer than a lever. */
  async function otherWay(spade: boolean) {
    const [gx, gz] = spade ? [0.95, FRONT + 1.05] : [-1.9, FRONT + 1.5]; void look(SIDE); await isle.walk([out(gx, gz)]); face(sx, sz); const tip = async () => { hear.drag(); await over(0.5, (k) => B.lean(QUARTER * k * k)); B.rolled(); hear.thud(); hear.drop('wood', 0.3); word('RUMMS!', B.at[0], 0.9, sz + 0.2, true); dog.joy(); };
    if (spade) { await o.press('dig-away', '⛏️', o.by('Dig!', 'Dig on the low side'), async (k) => { isle.pose = 'pick'; hear.scratch(); word('krsch', 0.8, 0.6, FRONT + 0.8); await over(0.6, (q) => B.lean(0.035 * (k - 1 + q))); isle.pose = null; return k >= 6; }); await tip(); await tip(); await o.say('It rolls by itself!', 'I have not lifted anything. I only took away what it stood on, and it went by itself. It took longer. But I am still here, and the stone is not.'); }
    else { await o.press('pull-the-rope', '🪢', o.by('Pull!', 'Rope around the post, and pull'), async (k) => { isle.pose = 'use'; hear.rope(); hear.creak(0.4); await over(0.7, (q) => B.lean(0.09 * (k - 1 + Math.sin(q * Math.PI)))); isle.pose = null; return k >= 4; }); await tip(); await o.press('pull-the-rope', '🪢', o.by('Again!', 'Once more'), async () => { isle.pose = 'use'; hear.rope(); await o.wait(0.5); isle.pose = null; return true; }); await tip(); await o.say('The post helps me! I only need half.', 'Around the stone, around the post, and back to me. The rope pulls twice, and I only pay once.'); } hud.mentor.hide();
  }
  async function lever() {
  const [bx, bz] = B.beamAt; isle.pal.free = false; const spot = out(bx + 0.2, bz + 0.75); void look({ eye: narrow ? [-1.4, 3.8, FRONT + 6.6] : [-1.2, 2.9, FRONT + 5.2], look: [-2.3, 1.2, FRONT + 0.4] }); await run(spot.x, spot.z);
    await o.press('take-the-beam', '🪵', 'Take the old beam', async () => { await isle.walk([out(bx + 0.9, bz + 0.75)]); face(bx, bz); isle.pose = 'pick'; await o.wait(0.6); hear.drag(); isle.pose = null; return true; });
    void o.think(o.by('A long stick helps!', `An old beam, longer than me. One end under the stone, a small stone under the beam, and I hang on the other end.`), 5); void look(SIDE); isle.pal.free = false; void run(...xz(out(1.75, FRONT + 1.1)));
  
    /* ---- where does the small stone lie? ---- */
    const press = (q: number) => (B.hands(q / 100) > 0.75 ? 'use' as const : 'fix' as const);
    let first = true, d: number = SLIDE.start; const counted = counts(ctx.stage), at = async () => { B.set(d / 100, 0); const g = out(B.grip - 0.42, sz + 0.05); isle.put(g.x, g.z, isle.follow.yaw, isle.body.y + 0.3); face(sx, sz); };
    await hud.dim(true, 250); await at(); await hud.dim(false, 300);
    for (const tried = new Set<string>(); ; ) {
      if (ctx.easy) { const c = await choose(o, 'hero', o.by('Where do I put the small stone?', ''), [{ id: 'near' as const, icon: '🪨', name: 'Close to the big stone', off: tried.has('near') }, { id: 'middle' as const, icon: '↔️', name: 'In the middle', off: tried.has('middle') }, { id: 'far' as const, icon: '🧍', name: 'Close to me', off: tried.has('far') }]); d = PLACES[c]; tried.add(c); }
      else { d = await dial(hud.mentor, 'hero', first ? 'How far from the big stone do I put the small one?' : 'And now? How far from the big stone?', { icon: '🪨', bare: true, ...SLIDE, start: d, unit: 'cm', live: (q) => { B.set(q / 100, 0); return ''; }, go: 'Press down ▸' }); hud.mentor.hide(); }
      await at(); await o.wait(0.4); const how = tries(d); if (first && how === 'good') ctx.noticed('logic', true); first = false; isle.pose = press(d); hear.creak(0.6);
      if (how === 'good') { hud.mentor.hide(); break; }
      if (how === 'heavy') {
        await over(1.1, (k) => B.set(d / 100, 0.1 * Math.sin(k * Math.PI) + Math.sin(k * 40) * 0.008)); word('Hnnnng!', B.grip, 1.7, sz, true); isle.pose = null; hear.whine();
        await o.say(d > 150 ? 'It does not move at all!' : 'Still too heavy!', counted ? `The stone does not care. With the small stone ${d} centimetres away I would have to press with ${Math.round(effort(d))} kilograms, and I only bring 40.` : `I hang on it with all my weight, and it does not care. ${d > 150 ? 'So near to me the beam does not help at all.' : 'A little better than with bare hands. A little.'}`, 'Again ▸');
      } else { await over(0.8, (k) => { B.set(d / 100, k, 0.02 * k); if (k > 0.4) isle.pose = 'fix'; }); hear.thud(); isle.pose = null; await o.say('So light! But it only moved a little bit.', `As light as a feather, and I am down at the ground already. The stone came up ${counted ? `${lifted(d).toFixed(0)} centimetres` : 'as high as my finger is thick'}, and fell back.`, 'Again ▸'); }
      hud.mentor.hide(); B.set(d / 100, 0);
    }
  
    /* ---- twice over ---- */
    let rolls = 0; const tip = Math.asin(Math.min(0.5, lifted(d) / 100 / STONE.w));
    const roll = async () => { isle.pose = press(d); hear.creak(0.8); await over(0.7, (k) => { B.set(d / 100, k * k, tip * k * k); if (k > 0.6) isle.pose = 'fix'; }); hear.drag(); await over(0.42, (k) => { B.lean(tip + (QUARTER - tip) * k * k); }); B.rolled(); hear.thud(); hear.drop('wood', 0.3); word('RUMMS!', B.at[0], 0.9, sz + 0.2, true); isle.pose = null; dog.joy(); rolls++; };
    await roll(); await o.wait(0.5); await o.say('It rolls! So easy!', counted ? `It rolls! ${Math.round(effort(d))} kilograms from me lift the ${EDGE_KG} on its edge: my arm of the beam is ${((BEAM * 100 - d) / d).toFixed(1)} times as long as the arm of the stone.` : 'It rolls! And I hardly had to press. My side of the beam is long, and the side of the stone is short.'); hud.mentor.hide(); await at(); await o.wait(0.3);
    await o.press('roll-the-stone', '💪', 'Once more', async () => { await roll(); return rolls >= 2; }); o.well(); hear.bark(); await o.wait(0.4);
  }
  function xz(p: { x: number; z: number }): [number, number] { return [p.x, p.z]; }
  /** The dog runs there and waits. */
  async function run(x: number, z: number) { isle.pal.free = true; await Promise.race([isle.pal.show(x, z, 12), o.wait(3)]); }
}
