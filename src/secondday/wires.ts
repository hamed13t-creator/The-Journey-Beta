/** Wires that somebody has shuffled, and Grandpa on the radio: a dog shows what electricity needs. Then the cabinet, a folded paper, what the hero still knows from helping Grandpa, and a ring of wires. */
import * as THREE from 'three';
import { h, svg } from '../game/dom';
import { openBook, type Lines } from '../firstday/book';
import type { Open } from '../firstday/tower';
import { BOARD, CABINET, GLASS_ROOM, SWITCH, nights, ring } from '../repairs/tower/handwork';
import { FLOORS, spot } from '../repairs/tower/plan';
import { board, shuffled } from '../repairs/tower/rules';
import { choose } from '../stage/hands';
import { sfx } from '../island/sfx';
import type { PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';
import { lampRoom } from './bulb';

const Y = FLOORS[2], RING = 0.98, NOTE: Lines = [
  ['tamo', 'You did not only change the bulb. You looked where the way of the electricity ends. Good.'], ['tamo', 'I shuffled these wires myself. Not one is missing. You stood next to me on the little stool every summer, and you held the lamp. So you know how I do it.'],
  ['tamo', 'Red switch off first, Captain. Always.'],
];
/** The way around the lamp, from angle to angle (degrees). */
const around = (from: number, to: number): [number, number][] => Array.from({ length: Math.ceil(Math.abs(to - from) / 24) }, (_, i, n = Math.ceil(Math.abs(to - from) / 24)) => spot(from + ((to - from) * (i + 1)) / n, RING));

/** The page with the wires, as he drew it: out of the battery, through everything, and home again. */
function page(fuse: boolean, colours: boolean): string {
  const [a, b, c, d] = colours ? ['#C4553A', '#E0A53A', '#3E7FA0', '#E0A53A'] : ['#35508a', '#35508a', '#35508a', '#35508a'], pen = 'fill="none" stroke-width="3.4" stroke-linecap="round"', ink = 'fill="none" stroke="#3b2d22" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  return `<svg viewBox="0 0 330 214" aria-hidden="true"><path d="M52 66 C52 30 80 30 112 32" ${pen} stroke="${a}"/><path d="M186 32 C240 28 278 34 282 ${fuse ? 66 : 120}" ${pen} stroke="${b}"/>${fuse ? `<path d="M282 122 C282 168 240 170 196 168" ${pen} stroke="${d}"/>` : `<path d="M282 120 C282 168 240 170 196 168" ${pen} stroke="${b}"/>`}<path d="M116 168 C74 170 52 168 52 138" ${pen} stroke="${c}"/>
  <path d="M30 70 h44 v64 h-44 Z M42 70 v-6 h20 v6" ${ink}/><text x="52" y="93" text-anchor="middle" font-size="24" font-weight="800" fill="#c4553a">+</text><text x="52" y="126" text-anchor="middle" font-size="26" font-weight="800" fill="#3e7fa0">−</text><path d="M112 32 h16 M170 32 h16 M128 32 l36 -16" ${ink}/><circle cx="128" cy="32" r="3.5" fill="#3b2d22"/><circle cx="170" cy="32" r="3.5" fill="#3b2d22"/>
  ${fuse ? `<path d="M272 66 h20 v56 h-20 Z M282 70 v48" ${ink}/>` : ''}<circle cx="156" cy="168" r="22" ${ink}/><path d="M116 168 h18 M178 168 h18 M144 176 q6 -20 12 0 q6 -20 12 0" ${ink}/><g stroke="#e0a53a" stroke-width="2.6" stroke-linecap="round"><path d="M156 138 v-8 M134 146 l-6 -6 M178 146 l6 -6"/></g>
  <g font-family="Caveat, cursive" font-size="21" fill="#35508a"><text x="149" y="62" text-anchor="middle">switch</text>${fuse ? '<text x="262" y="99" text-anchor="end">fuse</text>' : ''}<text x="156" y="208" text-anchor="middle">lamp</text><text x="84" y="106">battery</text></g></svg>`;
}
function openPage(host: HTMLElement, fuse: boolean, colours: boolean, go: string): Promise<void> {
  return new Promise((done) => { const el = h('div.letter', { role: 'dialog', 'aria-label': 'The page with the wires' }, h('div.letter-paper.nb.wire-page', h('h2', 'Out, and home again.'), svg(page(fuse, colours))), h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'close-page', onclick: () => { hear.paper(); el.remove(); done(); } }, go))); host.append(el); hear.paper(); });
}

export async function wires(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await lampRoom(ctx, onOpen, true), { mentor } = p.hud, dog = ctx.dog, over = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z); let go: () => void = () => {}; const step = () => new Promise<void>((r) => { go = r; });
  s.bucket.visible = false; s.stand(2, 12, 1.35, 0); s.cut(); void p.hud.dim(false, 900); await p.wait(0.8); s.look(null);

  /* ---- the call ---- */
  const at = spot(14, 1.2); p.list = () => [{ id: 'radio', icon: '📻', label: 'Call Grandpa', x: at[0], y: Y + 1.5, z: at[1], next: true }]; p.help = () => ({ x: at[0], z: at[1], think: p.by('I ask Grandpa!', 'He built it. He must know.'), radio: 'We are sitting next to the radio, dear.' }); p.act = async () => { go(); }; let wait = step(); p.free(true); await wait; p.begin();
  s.hero.face(...spot(18, 4)); s.hero.hold('use'); s.look({ x: s.hero.at.x, y: Y + 1.15, z: s.hero.at.z, dist: 4.4, yaw: 0.25, pitch: 0.08, low: 0.35 }, 1.8); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.8);
  await p.say('hero', p.by('Grandpa! Everything is new, and still it is dark!', 'Grandpa, the windows are clean, the wind wheel turns, the bulb is good. And it says click!')); await p.say('tamo', p.by('Hm! What does electricity do all day?', 'How strange. Tell me, what does electricity do all day?')); await p.say('hero', p.by('It runs?', 'It... runs? From the battery to the lamp?'));
  await p.say('tamo', p.by(`It goes out, does its work, and comes home. Like a good dog! Let ${dog} run around the lamp.`, `Electricity goes out, does its work, and comes home again. Like a good dog. Is ${dog} there? Let ${dog} run once around the lamp.`)); mentor.hide(); s.hero.hold(null);

  /* ---- the dog is the electricity ---- */
  s.look({ x: 0, y: Y + 0.75, z: 0, dist: 6.4, yaw: 0.12, pitch: 0.42, tall: { dist: 5.6, y: Y + 0.3, pitch: 0.34 } }, 1.8); s.dogStays = true; void s.dogTo(...spot(30, RING)); await s.walk(...spot(318, 1.52), [0, 0]); const lap = async (to: number) => { let runs = true; hear.bark(); s.dog.dogRest('idle'); void (async () => { for (; runs; await p.wait(0.3)) p.hud.word('⚡', p.over(s.dog.at, 0.55), { ms: 700 }); })(); await s.dog.go(around(30, to), 'run'); runs = false; };
  p.list = () => [{ id: 'run', icon: '🐕', label: `Run, ${dog}!`, x: s.dog.at.x, y: Y + 0.9, z: s.dog.at.z, stand: [s.hero.at.x, s.hero.at.z], next: true }]; p.help = () => ({ x: s.dog.at.x, z: s.dog.at.z, think: `Run, ${dog}!`, radio: 'Say "run", dear!' }); p.act = async () => { go(); }; wait = step(); p.free(true); await wait; p.begin(); s.dogStays = true;
  await lap(390); await lap(390); s.dog.joy(0.8); hear.star(2); await p.say('tamo', p.by('Around and home again. That is how it shines!', `Around, and home again. As long as ${dog} runs, the lamp shines. Now go and stand in the way.`)); if (p.easy) await p.say('tamo', `And now stand in the way of ${dog}!`); mentor.hide();
  const way = spot(338, RING); p.list = () => [{ id: 'stand', icon: '✋', label: 'Stand in the way', x: way[0], y: Y + 1.2, z: way[1], stand: way, next: true }]; p.help = () => ({ x: way[0], z: way[1], think: p.by('I stand there!', 'I am the gap in the way.'), radio: `Between the lamp and the window, dear. ${dog} must not get past you.` }); p.act = async () => { go(); }; wait = step(); p.free(true); await wait; p.begin(); s.dogStays = true;
  s.hero.face(...spot(280, RING)); void s.look({ x: way[0] * 0.6, y: Y + 0.7, z: way[1] * 0.6, dist: 5.4, yaw: 0.05, pitch: 0.3, tall: { dist: 4.6 } }, 1.5); await lap(286); s.dog.face(s.hero.at.x, s.hero.at.z); p.hud.word('?', p.over(s.dog.at, 0.8), { big: true }); await p.wait(0.6); hear.bark(); await p.wait(0.5);
  await p.say('hero', p.by(`${dog} stops!`, `${dog} does not run slower. ${dog} does not run at all.`)); await p.say('tamo', p.by('See? One gap, and everything stands still. Look into the big cabinet!', 'One gap, anywhere, and it is dark. The bulb was never the only thing in the ring. It all comes together in the big cabinet. And before you open it?')); await p.say('hero', p.by('Switch off first!', 'Switch off. I know, Grandpa.')); hear.laugh(); mentor.hide(); hear.hiss(); s.dogFree(); s.dogStays = false; s.look(null);

  /* ---- the cabinet ---- */
  let off = false; const box = { ...CABINET, y: Y + 1.55 };
  p.list = () => [...(off ? [] : [{ id: 'main', icon: '🔌', label: 'Turn the switch off', ...SWITCH, y: Y + 1.15 }]), { id: 'box', icon: '🚪', label: 'Open the cabinet', ...box, next: true }]; p.help = () => ({ x: box.stand[0], z: box.stand[1], think: off ? p.by('The big cabinet!', 'And now the cabinet.') : p.by('First the switch!', 'First off, then open.'), radio: 'Off first, dear. Then you may look.' });
  p.act = async (id) => { if (id === 'main') { s.hero.hold('use'); await p.wait(0.4); hear.click(); s.cupboard.flip(false); off = true; s.hero.hold(null); p.hud.word('CLICK', over(SWITCH.x, Y + 1.3, SWITCH.z)); return; } if (!off) { await p.say('hero', p.by('Stop! First the switch.', 'Stop. I have just promised it. First the switch.')); mentor.hide(); return; } go(); }; wait = step(); p.free(true); await wait; p.begin();
  await s.walk(...CABINET.stand, [box.x, box.z]); s.look(BOARD, 1.7); s.hero.hold('use'); hear.creak(0.7); await s.over(1.1, (k) => s.cupboard.open(k * k * (3 - 2 * k))); s.hero.hold(null); await p.wait(0.5);
  await p.say('hero', p.by('Oh no! All the wires are mixed up!', 'Oh, Grandpa. So many wires. Every single one is still here, and not one is where it belongs. Somebody has shuffled them like a pack of cards.')); await p.say('tamo', p.by('No! Who does such a thing?', 'No! Who would do such a thing?')); await p.say('mira', p.by('Adam.', 'Adam.')); mentor.hide();
  await p.say('hero', p.by('And here is a paper!', 'And between them lies a folded paper. I know this handwriting.'), ['Unfold it ▸']); mentor.hide(); await openBook(p.hud.el, mentor, NOTE, 'A paper from the cabinet', 'Fold it ▸');
  await p.say('hero', p.by('You did it, Grandpa!', 'You did this. You mixed up your own lamp!')); await p.say('tamo', p.by('Whoever lights it should understand it! You helped me so often. Remember!', 'Whoever lights it should understand it. And you do. Nobody else ever held the lamp for me. Close your eyes, Captain. How did we do it?')); mentor.hide();

  await remembered();

  /* ---- a ring of wires ---- */
  const parts = board(p.easy ? 'helper' : ctx.stage), fuse = parts.includes('fuse');
  await ring(p, (el) => { el.querySelector('.mt-btns')?.prepend(h('button.mt-btn', { type: 'button', 'data-act': 'page', 'aria-label': 'Look at the page with the wires in the notebook', onclick: () => void openPage(p.hud.el, fuse, p.easy, 'Close ▸') }, '📖')); }, shuffled);
  s.cupboard.tidy(); await nights(p); s.look(GLASS_ROOM, 1.6); s.dog.joy(1); hear.hiss(); await p.say('tamo', p.by('I can hear you smile! Now wait for the evening.', 'I hear nothing. When somebody is so quiet, it shines. Am I right? ... Now switch it off again and save the battery. A lighthouse is for the evening.')); hear.laugh(); mentor.hide(); await p.hud.dim(true, 900); p.end();

  /** The hero as a child on the little stool: three rules, and every one comes back by thinking of what he did, not of what he said. */
  async function remembered() {
    await p.hud.dim(true, 700); const card = h('div.sc-later', p.by('The little stool, long ago', 'A little stool next to the cabinet, many summers ago')); p.hud.el.append(card); await p.wait(2); card.remove(); void p.hud.dim(false, 900); await p.wait(0.6);
    const RULES = [
      { ask: ['What did Grandpa do first?', 'I hold the lamp with both hands. He looks at the wires for a long time. And then, what does he do first?'], good: 'off', items: [['guess', '🎲', 'Try one after the other'], ['off', '🧹', 'Take them all off'], ['cut', '✂️', 'Cut the long ones']], no: ['No. He never did that!', 'No. For that he would have sent me to bed. He did something else.'], says: ['First empty, then right!', 'First make it empty, then make it right. Nobody can tidy up a full drawer.'] },
      { ask: ['Where did he begin?', 'Now the board is empty. He puts his finger on it. Where does he begin?'], good: 'plus', items: [['lamp', '💡', 'At the lamp'], ['switch', '🔘', 'At the switch'], ['plus', '🔋', 'At the battery']], no: ['No. Where does it all come from?', 'No. He always asked: where does it come from? You begin where it comes from.'], says: ['Red goes out, blue comes home!', 'Begin where it comes from. Red goes out of the house, blue comes home. Like you and me.'] },
      { ask: ['How many wires in his hand?', 'He takes wire out of the basket. How many does he hold in his hand?'], good: 'one', items: [['all', '🖐️', 'All of them'], ['two', '✌️', 'Two, to be faster'], ['one', '☝️', 'Only one']], no: ['No. That makes a knot!', 'No. That is how the knot was made in the first place.'], says: ['One wire, and a finger on it!', 'One wire at a time, and a finger that walks along it to the end. Then you can stop for tea and still know where you are.'] },
    ] as const;
    for (const q of RULES) {
      const gone = new Set<string>(); for (;;) { const c = await choose(p, 'hero', p.by(q.ask[0], q.ask[1]), q.items.map(([id, icon, name]) => ({ id: id as string, icon, name, off: gone.has(id) }))); ctx.noticed('logic', c === q.good); if (c === q.good) break; gone.add(c); await p.say('hero', p.by(q.no[0], q.no[1]), ['Think again ▸']); }
      sfx.right(); await p.say('tamo', p.by(q.says[0], q.says[1])); mentor.hide();
    }
    await p.say('hero', p.by('I know it again!', 'It is all still there. My hands know it. They only waited until somebody asked.')); mentor.hide();
  }
}
