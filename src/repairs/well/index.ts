/** The well, played in two parts: how deep is it, and what is broken; then, with a new wheel and a new rope, a rope that is long enough, a bucket that arms can lift, and water that is clear but not yet safe. */
import * as THREE from 'three';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { Gauge, choose, holdUntil } from '../../stage/hands';
import { Play, type PlayCtx } from '../../stage/play';
import { hear } from '../../stage/sound';
import type { Place } from '../../stage/place';
import { BUCKETS, DAY, DEEP, DIP, NOTED, OVER, ROPE_MAX, WELL, WHEEL, bucketsFor, fallen, gap, litresFor, reaches, splashAfter, waterAt, weight, ARMS, type BucketId } from './rules';
import { PULL, openYard } from './yard';

const DOWN = { x: WELL.x, y: WELL.rim - 0.2, z: WELL.z, dist: 2, yaw: 0.25, pitch: 1.05 }, SIDE = { x: 0.25, y: 1.25, z: -0.2, dist: 5.6, yaw: 0.62, pitch: 0.17 }, DEEP_IN = { x: WELL.x - 0.1, y: WELL.rim - DEEP, z: WELL.z, dist: 4.3, yaw: 0.4, pitch: 1.47, tall: { dist: 3 } };
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), rim = at(WELL.x, 1.2, WELL.z);
const m = (n: number) => `${Math.round(n * 10) / 10} m`;

/** The first look at it: the water is there, the rope and the wheel are not any more. */
export async function lookAtWell(ctx: PlayCtx, onOpen: (p: Play<Place>) => void): Promise<void> {
  const s = await openYard(ctx.look), p = new Play(ctx, s, 'sand'), { mentor } = p.hud, sign = new Gauge(p), dog = ctx.dog; onOpen(p);

  /* ---- what is left of it ---- */
  p.hud.air.set({ birds: 0.8, wind: 0.2 }); await p.hud.dim(true, 0); void p.hud.dim(false, 900); await p.wait(1); void s.dogTo(-1.0, 0.35, true, [WELL.x, WELL.z]); await p.wait(1.1); hear.bark(); p.hud.word('Woof!', p.over(s.dog.at, 0.8)); await p.wait(0.7); hear.bark(); p.hud.word('woof...', rim.clone(), { cold: true }); await p.wait(0.6);
  await p.say('hero', p.by('There is a well! It is deep.', `The old well. ${dog} barks into it, and somebody barks back. The notebook says: "Water stands ${NOTED} metres down." Let us see.`)); mentor.hide();
  const looked = new Set<string>(); let ready: () => void = () => {}; const all = new Promise<void>((r) => { ready = r; });
  p.list = () => [
    ...(looked.has('stone') ? [] : [{ id: 'stone', icon: '🪨', label: 'Drop a stone into it', x: WELL.x + 0.5, y: 1.0, z: WELL.z + 0.6, stand: [PULL.x + 0.25, PULL.z] as [number, number], next: true }]),
    ...(looked.has('rope') ? [] : [{ id: 'rope', icon: '🪢', label: 'Pull at the old rope', x: WELL.x, y: 1.6, z: WELL.z, stand: [PULL.x - 0.3, PULL.z] as [number, number] }]),
  ];
  p.act = async (id) => { looked.add(id); if (id === 'rope') await old(); else await stone(); if (looked.size === 2) ready(); };
  p.help = () => ({ x: PULL.x, z: PULL.z, think: 'How deep is it? I cannot see the water.', radio: 'Let a stone fall and listen, dear. That is how I did it.' });
  p.free(true); await all; p.begin();
  s.look(SIDE, 1.4); s.hero.face(-3, 0.6); await p.wait(0.6); await p.say('hero', p.by('Wait! I saw a new wheel in Grandpa\'s workshop. And a rope!', 'No wheel, no water. ... Wait. If I remember right, I saw a brand new one in Grandpa\'s workshop. And a rope hung beside it.'), ['To the workshop ▸']); mentor.hide(); s.dog.joy(1); hear.bark(); await p.hud.dim(true, 700); p.end();

  async function old() {
    s.look(SIDE, 1.8); s.hero.hold('use'); await p.wait(0.6); hear.creak(0.8); await p.wait(0.4); hear.rope(); p.hud.word('KRRRK', at(0, 1.8, WELL.z), { big: true }); await s.over(1.15, (k) => { s.old.position.y = WHEEL - 9.81 / 2 * (k * 1.15) ** 2; s.old.rotation.z = k * 2.5; }); s.old.visible = false; s.splash(1.6); hear.splash(); p.hud.word('SPLOSH', rim.clone(), { cold: true }); s.hero.hold(null);
    await p.say('hero', p.by('Rope and wheel are broken!', 'Rotten rope, rusty wheel. Both gone. Good that this happened before I hung a full bucket on them.')); mentor.hide(); s.look(null);
  }
  async function stone() {
    s.hero.hold('pick'); await p.wait(0.5); s.look(DOWN, 1.9); s.inShaft = true; await p.wait(1.0); s.hero.hold('use'); s.drop(); const wait = splashAfter(DEEP); void (async () => { for (let i = 0; i <= 11; i++) { sign.set(`${(i / 10).toFixed(1)} s`); await p.wait(wait / 11); } })(); await p.wait(wait); hear.splash(); hear.bubble(); p.hud.word('PLOP!', at(WELL.x, 0.1, WELL.z), { big: true, cold: true, ms: 1300 }); await p.wait(1.2); s.hero.hold(null);
    await p.say('hero', p.by('Plop! It took a whole second. That is deep!', `A little more than one second. In the first second a stone falls ${Math.round(fallen(1))} metres. So the water is about ${DEEP} metres down now, not ${NOTED}. I will write that into the notebook.`)); mentor.hide(); sign.set(null); s.inShaft = false; s.look(null);
  }

}

/** The hero is back with the new wheel and the rope, and brings the water up. */
export async function playWell(ctx: PlayCtx, onOpen: (p: Play<Place>) => void): Promise<boolean> {
  const s = await openYard(ctx.look, true), p = new Play(ctx, s, 'sand'), { mentor } = p.hud, sign = new Gauge(p), dog = ctx.dog; onOpen(p); let rope = 0, bucket = 0, tried = 0;
  p.hud.air.set({ birds: 0.8, wind: 0.2 }); await p.hud.dim(true, 0); void p.hud.dim(false, 900); await p.wait(0.8);

  /* ---- a new wheel, and a rope ---- */
  await s.walk(PULL.x, PULL.z, [WELL.x, WELL.z]); s.look(SIDE, 1.8); s.hero.hold('fix'); hear.creak(0.5); await p.wait(0.9); s.wheel.visible = true; hear.thud(); sfx.right(); await p.wait(0.7); s.hero.hold(null);
  await p.say('hero', p.by('The new wheel turns. Now the rope!', `The new wheel turns. Now the rope: from my hands up over the wheel, and then all the way down. How much do I take?`)); mentor.hide();
  await cutRope(p.by('Pull', 'Pull out rope')); s.coil.visible = false; s.hang('small'); s.water = 'brown'; await p.wait(0.4); await lower();
  while (!reaches(rope)) {
    const short = gap(rope); s.inShaft = true; s.look(DOWN, 2.6); s.nudge(0.2); p.ctx.noticed('number', false); await p.wait(1.1); s.look(DEEP_IN, 1.9); await p.wait(1.7); hear.creak(0.4); await p.say('hero', p.by('It hangs in the air! The rope is too short.', short > 0.05 ? `The bucket swings ${m(short)} above the water. The rope also has to go up over the wheel and back to my hands. I forgot that part.` : 'It kisses the water, but it cannot dive in. A little more.'), ['More rope ▸']); mentor.hide(); s.look(DOWN, 2.6); await p.wait(1); s.inShaft = false; s.look(SIDE, 1.6);
    await up(false); await cutRope('Tie on more'); await lower();
  }
  p.ctx.noticed('number', tried === 1);

  async function cutRope(label: string) {
    const from = rope, step = ctx.easy ? 2 : 1; s.coil.visible = true; tried++; let sure = false, last = Math.floor(from); s.look({ x: 0.55, y: 0.7, z: 0.4, dist: 4.4, yaw: 0.5, pitch: 0.3 }, 1.8); s.hero.face(1.0, 0.75); const done = p.hud.el.querySelector('.sc-rope-ok'); done?.remove();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sc-act sc-rope-ok'; b.dataset.act = 'cut'; b.innerHTML = '<span>✂️</span>That is enough'; b.hidden = true; b.onclick = () => { sure = true; }; p.hud.el.append(b);
    s.hero.hold('use'); const show = () => sign.set(ctx.easy ? '➰'.repeat(Math.max(1, Math.round(rope / step))) : m(rope)); show();
    await holdUntil(p, '🪢', label, 'rope', (dt) => { if (dt && rope < ROPE_MAX) { rope = Math.min(ROPE_MAX, rope + dt * 2.1); if (Math.floor(rope) !== last) { last = Math.floor(rope); hear.rope(); s.coil.scale.y = 1 - (rope / ROPE_MAX) * 0.75; show(); } } b.hidden = rope < from + 0.9; return sure; });
    b.remove(); rope = Math.round(rope * 10) / 10; hear.scratch(); s.hero.hold(null); sign.set(null); s.look(SIDE, 1.8);
  }
  /** As deep as the rope lets it, with the sound of the wheel. */
  async function lower() {
    await s.walk(PULL.x, PULL.z, [WELL.x, WELL.z]); s.hero.hold('use'); const end = Math.min(DEEP + DIP, rope - OVER); let tick = 0;
    await holdUntil(p, '⬇️', p.by('Down', 'Let it down'), 'down', (dt) => { s.depth = Math.min(end, s.depth + dt * 2.6); if (dt && (tick += dt) > 0.3) { tick = 0; hear.creak(0.18); } if (!ctx.easy) sign.set(m(Math.max(0, s.depth))); return s.depth >= end - 0.01; }); sign.set(null); s.hero.hold(null);
    if (reaches(rope)) { s.splash(1.2); hear.splash(); p.hud.word('SPLASH', rim.clone(), { cold: true }); await p.wait(0.5); hear.bubble(); s.full = 1; await p.wait(0.5); }
  }
  /** Pull it up hand over hand. A heavy bucket comes slowly. */
  async function up(by = true): Promise<void> {
    const kg = s.hook ? weight(s.hook) * (s.full ? 1 : 0.15) : 1, speed = Math.max(0.9, 2.9 - kg * 0.12); let tick = 0;
    if (!by) { await s.over(1.1, (k) => { s.depth = Math.min(s.depth, (1 - k) * DEEP - 0.5 * k); }); s.depth = -0.5; return; }
    s.hero.hold('use'); await holdUntil(p, '⬆️', p.by('Up', 'Pull it up'), 'up', (dt) => { s.depth = Math.max(-0.55, s.depth - dt * speed); if (dt) { s.nudge(dt * 0.12); if ((tick += dt) > 0.42) { tick = 0; hear.creak(0.2); if (s.full > 0.3) hear.drop('water', 0.4, 0.6, 0.6); } } return s.depth <= -0.54; }); s.hero.hold(null);
  }

  /* ---- buckets ---- */
  const gone: BucketId[] = []; await up(false); s.hang(null);
  for (;;) {
    const id = await choose(p, 'hero', p.by('Which bucket?', 'Rope and wheel are ready. Which bucket do I hang on the hook?'), (Object.keys(BUCKETS) as BucketId[]).map((b) => ({ id: b, icon: BUCKETS[b].icon, name: BUCKETS[b].name, off: gone.includes(b) })));
    if (!gone.length) p.ctx.noticed('logic', id === 'small'); s.hang(id); s.water = 'brown'; hear.thud(); await p.wait(0.6); await lower();
    if (id === 'small') break; gone.push(id);
    if (id === 'tub') {
      s.hero.hold('use'); for (let i = 0; i < 3; i++) { p.hud.word(['Nnngh', 'NNNGH', 'NNNNGH!'][i], p.over(s.hero.at, 1.8), { big: i === 2 }); hear.creak(0.6); await s.over(0.6, (k) => { s.depth = DEEP + DIP - Math.sin(k * Math.PI) * 0.12 * (i + 1); }); } s.hero.hold(null);
      await p.say('hero', p.by('Too heavy! Water is so heavy.', `Not a chance. 30 litres of water are 30 kilograms, and the tub weighs ${BUCKETS.tub.own} more. The wheel turns my pull around, but it does not make the load lighter. My arms manage about ${ARMS}.`), ['Let it go ▸']);
    } else {
      s.depth -= 0.2; await up(); s.full = 0; for (let i = 0; i < 4; i++) { hear.drop('water', 0.5, 0.3); await p.wait(0.14); }
      await p.say('hero', p.by('Empty! It has holes.', 'As light as a feather at the top, and I know why. The water is back where it came from: three holes in the bottom.'), ['Another one ▸']);
    }
    mentor.hide(); s.hang(null);
  }
  for (bucket = 0; bucket < 3; bucket++) {
    s.water = waterAt(bucket); if (bucket) { s.full = 0; await lower(); s.water = waterAt(bucket); } await up(); s.look({ x: WELL.x - 0.1, y: 1.25, z: WELL.z, dist: 2.4, yaw: 0.5, pitch: 0.75 }, 2.2); await p.wait(0.9);
    if (bucket === 0) await p.say('hero', p.by('Yuck, brown! Pour it away.', 'Brown, and it smells like old leaves. This water has been standing there for years. Out with it, so that fresh water can come in from the ground.'), ['Pour it away ▸']);
    else if (bucket === 1) await p.say('hero', p.by('Better! One more.', 'Better, but I still cannot see the bottom. Once more.'), ['Pour it away ▸']);
    mentor.hide(); if (bucket < 2) { hear.pour(); hear.splash(); await s.over(0.6, (k) => { s.full = 1 - k; }); } s.look(SIDE, 1.8);
  }

  /* ---- clear is not yet safe ---- */
  sfx.right(); const drink = await p.say('hero', p.by('Clear! Can we drink it now?', `Clear as glass. I am thirsty, and ${dog} is too. Can we drink it now?`), ['🥛 Drink it now', '🔥 Boil it first']); mentor.hide(); p.ctx.noticed('logic', drink === 1);
  if (drink === 0) { void s.dogTo(0.55, 0.55, true, [WELL.x, WELL.z]); s.hero.hold('use'); await p.wait(0.8); await p.say('mira', p.by('Stop! First we boil it.', 'Stop! Clear only means that nothing swims in it that you can see. What makes you ill is much smaller. One minute of boiling, dear, even here.')); }
  else await p.say('mira', p.by('Yes! First we boil it.', 'That is my grandchild. Clear does not mean clean. One minute of boiling, and it is safe.'));
  mentor.hide(); s.hero.hold(null);

  /* ---- how much a day needs ---- */
  const need = litresFor(ctx.stage), want = bucketsFor(need), parts = DAY[ctx.stage].map((d) => `${d.litres} litre${d.litres === 1 ? '' : 's'} for ${d.what}`).join(', '), one = BUCKETS.small.litres;
  for (let first = true; ; first = false) {
    const n = await dial(mentor, 'hero', ctx.easy ? 'We drink, cook and wash. How many buckets do we carry home?' : `One day needs ${parts}. One bucket holds ${one} litres. How many buckets do I carry home?`, { icon: '🪣', min: 1, max: 9, start: 1, unit: 'buckets', pictures: ctx.easy, live: (k) => (ctx.easy ? (k < want ? '🐕 Still thirsty...' : '🐕 Everybody can drink!') : `${k * one} litres`), go: 'Carry them ▸' }); mentor.hide();
    await p.hud.dim(true, 500); for (let i = 0; i < Math.min(3, n); i++) { hear.pour(); await p.wait(0.35); } void p.hud.dim(false, 600); if (first) p.ctx.noticed('number', n === want);
    if (n >= want) { await p.say('hero', p.by('Enough for everybody!', n === want ? `${n} buckets, ${n * one} litres. Enough for today. And every litre weighs one kilogram: I will feel this evening what I carried.` : `${n * one} litres. More than today needs, but the barrel will still be full tomorrow. My arms wish I had counted first.`)); break; }
    await p.say('hero', p.by('It is empty already!', `Noon, and the barrel is empty. ${need - n * one} litres are missing.`), ['Go again ▸']); mentor.hide();
  }
  if (ctx.age < 12) await p.say('mira', 'In real life a well is only for grown-ups. Never lean over the edge, and never open the lid alone.');
  mentor.hide(); s.look({ x: 0, y: 1.2, z: -0.6, dist: 7.5, yaw: 0.1, pitch: 0.2 }, 0.9); s.dog.joy(3); hear.bark(2); sfx.badge(); p.hud.word('Water!', at(WELL.x, WHEEL + 1.1, WELL.z), { big: true, ms: 1800 }); await p.wait(2.2); await p.hud.dim(true, 900); p.end(); return true;
}
