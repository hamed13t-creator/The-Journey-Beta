/** Somebody eats our beans. Nobody can catch a goat; but a goat can decide to come. Hens decide with their stomach. */
import { sfx } from '../../island/sfx';
import { hear } from '../../stage/sound';
import type { Field } from '.';
import { first } from '../../stage/walk';
import { REACH, SIGHT, newShy, shy, trail } from './rules';
import { PEN, type FieldYard } from './yard';

/** The camera keeps the hero and the shy one in the picture. */
const both = (s: FieldYard, a: { x: number; z: number }, b: { x: number; z: number }) => s.look({ x: (a.x + b.x) / 2, y: 0.5, z: (a.z + b.z) / 2, dist: Math.min(11.5, 6 + Math.hypot(a.x - b.x, a.z - b.z) * 0.75), yaw: 0.12, pitch: 0.46 }, 1.8);

export async function befriend(f: Field): Promise<void> {
  const { p, s, sign } = f, { ctx } = p, { mentor } = p.hud, dog = ctx.dog;
  /* ---- the thief ---- */
  await p.hud.dim(true, 700); f.eaten = Math.min(3, Math.ceil(f.beans / 5)); s.grow(f.beans, 0.27, { eaten: f.eaten }); s.day(0.04); s.goat.put(-1.45, 0.95, 1.4); s.goat.dogRest('eat'); s.kid.put(-1.9, 1.5, 1.2); s.kid.dogRest('eat'); s.hero.put(2.4, 3.6, -2.4); s.dog.put(3.0, 3.9, -2.2); s.look({ x: -0.8, y: 0.45, z: 0.9, dist: 4.3, yaw: 0.35, pitch: 0.2, low: 0.4 }, 9); s.cut(); void p.hud.dim(false, 800); await p.wait(0.9); hear.munch(); p.hud.word('munch', s.goat.at.clone().setY(1)); await p.wait(0.9); hear.munch(); await p.wait(0.5);
  await p.say('hero', p.by('A goat! She eats our beans!', 'The next morning. A goat, and she has a kid with her. And between her teeth: my beans.')); mentor.hide();
  void s.dogTo(-0.3, 1.9, true, [-1.4, 0.9]); hear.bark(3); p.hud.word('WOOF WOOF!', p.over(s.dog.at, 0.9), { big: true }); await p.wait(0.5); hear.bleat(); s.goat.dogRest('idle'); s.kid.dogRest('idle'); s.look({ x: -2, y: 0.6, z: 0.6, dist: 7, yaw: 0.2, pitch: 0.3 }, 2.2); s.flee(); await p.wait(2.1);
  await p.say('hero', p.by('Stop! If we run after her, she runs away.', `Stop, ${dog}! She has four legs and she knows every stone here. Whoever runs after her has lost already. I want her to come by herself.`)); mentor.hide(); s.dogFree(); s.dogStays = true; void s.dogTo(3.0, 3.6).then(() => s.dog.dogRest('idle'));

  /* ---- something she likes ---- */
  s.goat.dogRest('eat'); s.kid.dogRest('eat'); s.look(null); let got: () => void = () => {}; const twig = new Promise<void>((r) => { got = r; });
  p.list = () => [{ id: 'leaves', icon: '🍃', label: 'Pick fresh fig leaves', x: 2.3, y: 1.1, z: -1.5, stand: [2.2, -0.95], next: true }]; p.act = async () => { s.hero.hold('pick'); for (let i = 0; i < 3; i++) { hear.paper(); await p.wait(0.25); } s.leaves.visible = true; s.hero.hold(null); got(); };
  p.help = () => ({ x: 2.2, z: -0.8, think: p.by('What do goats like? Leaves!', 'What does a goat like better than beans?'), radio: 'She always stole the leaves of my fig tree, dear. And her mother before her.' }); p.free(true); await twig; p.begin();

  /* ---- move only when she does not look ---- */
  s.look(null); await p.say('hero', p.by('When she looks at me, I stand still.', 'Now slowly. While her head is down I may walk. When she looks up, I am a tree.')); mentor.hide();
  let a = newShy(ctx.stage), mood = a.mood, scared = 0; p.help = () => ({ x: s.hero.at.x + 0.5, z: s.hero.at.z + 0.4, think: 'Closer, when she eats. Still, when she looks.', radio: 'You do not have to do anything, dear. That is the hard part.' }); const help = p.helpAfter, tap = s.onTap; p.helpAfter = [20, 30, 50]; s.onTap = (to) => { const w = s.way(s.hero, to.x, to.z) ?? s.way(s.hero, ...s.nearFree(to.x, to.z)); if (w) { s.steer(0, 0); void s.hero.go(first(s.hero.at, w, 1.5)); } }; p.free(true);          // a tap is only a few steps here
  for (let near = 0, then = p.clock; near < 0.2; ) {
    await p.wait(1 / 30); const h = s.hero, d = Math.hypot(h.at.x - s.goat.at.x, h.at.z - s.goat.at.z), dt = p.clock - then; then = p.clock; a = shy(a, ctx.stage, { dist: d, moving: h.walking || h.drive > 0 }, dt);
    if (a.mood !== mood) {
      mood = a.mood; if (mood === 'look') { s.goat.dogRest('idle'); s.kid.dogRest('idle'); s.goat.face(h.at.x, h.at.z); hear.bleat(false, 0.35); p.hud.word('?', p.over(s.goat.at, 1.25), { big: true, ms: 900 }); sign.set(ctx.easy ? '👀 Stop!' : '👀', 'bad'); }
      else if (mood === 'flee') { scared++; hear.bleat(); p.hud.word('MEEEH!', p.over(s.goat.at, 1.3).clone(), { big: true }); s.flee(); sign.set(null); void p.think(scared === 1 ? p.by('I moved, and she saw me!', 'She looked, and I moved. Again, and slower.') : p.by('Stand still when you see the eyes!', 'As soon as her head goes up, I must already stand.')); }
      else { s.goat.dogRest('eat'); s.kid.dogRest('eat'); sign.set(d < 7 ? '🌿' : null, 'good'); }
    }
    if (mood === 'eat' && d < 7) sign.set('🌿', 'good'); both(s, h.at, s.goat.at); near = mood !== 'flee' && (d < REACH || (a.trust >= 0.99 && d < 4)) ? near + dt : 0;
  }
  ctx.noticed('logic', scared === 0); p.begin(); p.helpAfter = help; s.onTap = tap; sign.set(null); s.hero.stop(); s.hero.face(s.goat.at.x, s.goat.at.z); const mid = { x: (s.hero.at.x + s.goat.at.x) / 2, z: (s.hero.at.z + s.goat.at.z) / 2 }; s.look({ ...mid, y: 0.85, dist: 4.5, yaw: 0.5, pitch: 0.16, low: 0.3 }, 1.4); s.hero.hold('use'); s.leaves.position.set(0, 0.95, 0.62); await p.wait(1.1);
  const dx = s.goat.at.x - s.hero.at.x, dz = s.goat.at.z - s.hero.at.z, len = Math.hypot(dx, dz) || 1; await s.goat.go([[s.hero.at.x + (dx / len) * 1.15, s.hero.at.z + (dz / len) * 1.15]]); s.goat.face(s.hero.at.x, s.hero.at.z); s.goat.dogRest('eat'); for (let i = 0; i < 3; i++) { hear.munch(); p.hud.word('munch', p.over(s.goat.at, 1.1), { ms: 600 }); await p.wait(0.7); } void s.lead(s.kid, s.goat.at.x + 0.5, s.goat.at.z + 0.5); hear.star(1); hear.star(3); hear.bleat(true, 0.6);
  await p.say('hero', p.by('She came to me! All by herself.', 'She came. I did nothing at all, and that was the most difficult thing I have done this week.')); mentor.hide(); s.hero.hold(null); s.leaves.position.set(0.12, 1.05, 0.42);

  /* ---- she comes along, at her own speed ---- */
  s.look(null); s.goat.dogRest('idle'); void p.think(p.by('Slowly to the pen. Is she coming?', 'And now slowly to the pen, with the leaves in my hand.')); let next = 0, t = 0, home = false; p.help = () => ({ x: PEN.x - 2, z: PEN.gate, think: 'Through the gate, and she comes behind me.', radio: 'Not faster than she can chew.' }); p.list = () => [{ id: 'in', icon: '🏡', label: 'Into the pen', x: PEN.x, y: 0.9, z: PEN.z + 0.5, stand: [PEN.x - 0.2, PEN.gate + 0.4], next: true }]; p.act = async () => {}; p.free(true);
  const began = p.clock; while (!home) {
    await p.wait(1 / 30); t = p.clock - began; const h = s.hero.at, g = s.goat, d = Math.hypot(h.x - g.at.x, h.z - g.at.z);
    if (t > next) { next = t + 0.5; if (d > 5) { if (!g.walking) { g.face(h.x, h.z); hear.bleat(false, 0.4); next = t + 1.6; void p.think(p.by('Too fast! She waits.', 'Too fast for her. I go back a little.')); } } else if (d > 1.5) { const k = 1.15 / d; void s.lead(g, h.x + (g.at.x - h.x) * k, h.z + (g.at.z - h.z) * k); void s.lead(s.kid, h.x + (g.at.x - h.x) * k * 1.7, h.z + (g.at.z - h.z) * k * 1.7 + 0.2, 'run'); } }
    if (d > 5 && d < 5.4 && !g.walking) void s.lead(g, h.x, h.z); home = h.x > PEN.x - 1.15 && Math.abs(h.z - PEN.z) < 1.5 && d < 2.6;
  }
  p.begin(); s.leaves.visible = false; void s.lead(s.goat, PEN.x - 0.1, PEN.z + 0.95).then(() => s.goat.dogRest('eat')); void s.lead(s.kid, PEN.x - 0.7, PEN.z + 0.9).then(() => s.kid.dogRest('eat')); await s.walk(PEN.x - 2.2, PEN.gate, [PEN.x, PEN.z]); s.look({ x: PEN.x - 0.6, y: 0.6, z: PEN.z, dist: 6.2, yaw: 0.05, pitch: 0.35, low: 0.4 }, 1.6); await p.wait(0.7); hear.munch(); sfx.right();
}

export async function callHens(f: Field): Promise<void> {
  const { p, s, sign } = f, { ctx } = p, { mentor } = p.hud, full = ctx.easy ? 9 : 7; let stock = full, inside = false, busy = false, used = 0;
  await p.say('hero', p.by('And the hens? They like grain!', 'One family has a home. Now the hens. Leaves will not help me there, but I still have a tin of old grain.')); mentor.hide(); s.hens.forEach((n, i) => { n.put(-3.9 + i * 0.5, 2.7 + (i % 2) * 0.45, 1); n.dogRest('idle'); }); s.look({ x: -3.2, y: 0.4, z: 2.6, dist: 6, yaw: 0.12, pitch: 0.4 }, 1.7); await p.wait(1.3); hear.cluck(4); p.hud.word('pok?', p.over(s.hens[1].at, 0.6), { ms: 1100 }); await p.wait(1.1);
  const count = () => sign.set(ctx.easy ? '🌾'.repeat(stock) || '–' : `🌾 ${stock}`); count(); void p.think(p.by('I drop grain. The hens follow!', 'A trail of grain, from their beaks to the pen. How far can a hen see a grain?'));
  const strew = { label: '🌾 Drop grain', go: async () => { if (!stock) { hear.hiss(); void p.think(p.by('Empty! Quick, more grain.', 'The tin is empty. I fetch another one, and this time I count my steps.')); stock = full; count(); return; } stock--; used++; s.strew(s.hero.at.x + Math.sin(s.hero.heading) * 0.3, s.hero.at.z + Math.cos(s.hero.heading) * 0.3); hear.scratch(); p.hud.word('tsss', p.over(s.hero.at, 0.6), { ms: 500 }); count(); } };
  p.put = strew; p.help = () => { const n = s.hens[0].at; return s.spread.length ? { x: n.x, z: n.z, think: p.by('They do not see it. Closer to them!', `They only see what lies near. Less than ${SIGHT.toFixed(0) === '2' ? 'two steps' : 'a step'} from beak to grain.`), radio: 'A hen thinks from one grain to the next, dear. Never further.' } : { x: n.x + 0.8, z: n.z, think: 'The first grains right in front of them.', radio: 'Start at the hens, dear, not at the pen.' }; }; p.free(true);
  while (!inside) {
    await p.wait(1 / 20); both(s, s.hero.at, s.hens[0].at); if (busy) continue; const lead = s.hens[0], seen = trail(lead.at, s.spread); if (!seen.length) { inside = lead.at.x > PEN.x - 1.3 && Math.abs(lead.at.z - PEN.z) < 1.5; continue; }
    busy = true; const g = s.spread[seen[0]]; hear.cluck(3, 0.8); s.hens.forEach((n, i) => { n.dogRest('idle'); void s.lead(n, g.x + [0, -0.28, 0.12][i], g.z + [0.12, 0.05, -0.25][i], 'run').then(() => { n.face(g.x, g.z); n.dogRest('eat'); if (!i) p.hud.word('pok pok', p.over(n.at, 0.5), { ms: 700 }); }); }); void p.wait(1.9).then(() => { const i = s.spread.indexOf(g); if (i >= 0) s.pick(i); busy = false; });
  }
  p.begin(); sign.set(null); ctx.noticed('logic', used <= full); s.hens.forEach((n, i) => void s.lead(n, PEN.x + 0.3 + i * 0.35, PEN.z + 0.1 + (i % 2) * 0.35).then(() => n.dogRest('eat')));
  if (s.hero.at.x > PEN.x - 1.7) await s.walk(PEN.x - 2.2, PEN.gate, [PEN.x, PEN.z]);
  let shut: () => void = () => {}; const gate = new Promise<void>((r) => { shut = r; }); p.list = () => [{ id: 'gate', icon: '🚪', label: 'Close the gate', x: PEN.x - PEN.w / 2, y: 1.1, z: PEN.gate, stand: [PEN.x - PEN.w / 2 - 0.6, PEN.gate], next: true }]; p.act = async () => { s.hero.hold('use'); s.close(true); hear.creak(0.7); await p.wait(0.6); hear.thud(); hear.lock(); s.hero.hold(null); shut(); }; p.help = () => ({ x: PEN.x - 2.1, z: PEN.gate, think: 'The gate is still open!', radio: 'The gate, dear. The gate!' }); p.free(true); await gate; p.begin();
  s.dogStays = false; void s.dogTo(PEN.x - 2.4, PEN.gate + 0.9, true, [PEN.x, PEN.z]); s.look({ x: PEN.x - 0.8, y: 0.6, z: PEN.z, dist: 6.4, yaw: 0.1, pitch: 0.35, low: 0.4 }, 1.6); await p.wait(0.8); hear.cluck(4);
  await p.say('hero', p.by('Everybody is home!', 'One goat, one kid, three hens. Nobody was caught. They all walked in by themselves.')); mentor.hide();
}
