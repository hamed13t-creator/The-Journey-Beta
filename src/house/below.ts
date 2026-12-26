/** The riddle from the tower: where is a place under a house that has no basement? The dog has known it since the first night. */
import * as THREE from 'three';
import { rings } from '../stage/rings';
import { choose } from '../stage/hands';
import { hear } from '../stage/sound';
import { did } from '../story/tale';
import { goDown } from './cellarplay';
import type { Doable, HouseCtx, HousePlay } from './houseplay';
import { call, indoors, RADIO, type House } from './indoors';
import { RIDDLE, openLetter } from './letter';
import { curious, seeIt } from './morningplay';
import { FURNITURE, HATCH } from './plan';

/** Six years old, four steps, five smiles (the old dog counts). */
export const NUMBERS = [6, 4, 5] as const;
const W = FURNITURE.woodbox, T = FURNITURE.table, AT_HATCH: [number, number] = [HATCH.x + 0.95, HATCH.z];
export async function theWoodBox(ctx: HouseCtx, onOpen: (p: HousePlay) => void, dry: boolean): Promise<void> {
  const { p, s } = await indoors(ctx, onOpen, { hour: 'morning', dry, open: false } satisfies House), dog = ctx.dog; let read = false, away = false, open = false, hints = 0, done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });
  const sit = () => { s.dogStays = true; return s.dogTo(W.x + 1.2, W.z + 0.95, true, [W.x, W.z]); }; void sit(); void p.hud.dim(false, 900); await p.wait(1.2);
  await p.say('hero', p.by("Grandma's riddle! And a key.", 'A key for a door that I cannot find, and a riddle. Good morning to you too, Grandma.')); p.hud.mentor.hide();
  p.list = () => {
    const out: Doable[] = [...curious(p), { id: 'riddle', icon: '📜', label: 'Read the riddle', x: T.x - 0.4, y: 1.0, z: T.z, stand: [T.x - 0.4, T.z - 0.8], next: !read }];
    if (!away) {
      out.push({ id: 'box', icon: '🪵', label: 'Push the wood box', x: W.x + 0.2, y: 0.85, z: W.z, stand: [W.x + 0.95, W.z], next: read && hints > 0 });
      if (read) out.push({ id: 'dog', icon: '🐾', label: `Ask ${dog}`, x: W.x + 1.2, y: 0.6, z: W.z + 0.95, stand: [W.x + 1.75, W.z + 1.2] }, { id: 'candle', icon: '🕯️', label: 'Carry a candle over the floor', x: T.x + 0.55, y: 1.0, z: T.z - 0.2, stand: [T.x + 0.95, T.z - 0.75] }, { id: 'knock', icon: '👊', label: 'Knock on the floor', x: -2.6, y: 0.3, z: 0.7, stand: [-2.6, 1.0] }, { ...RADIO, label: 'Call Samy', next: false });
    } else out.push({ id: 'hatch', icon: open ? '🪜' : '🔢', label: open ? 'Go down' : 'Turn the rings', x: HATCH.x + 0.2, y: 0.35, z: HATCH.z, stand: AT_HATCH, next: true });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list().find((q) => q.id === 'dog')!; return { x: d.stand![0], z: d.stand![1], think: d.id === 'riddle' ? 'What does the paper say?' : d.id === 'hatch' ? 'My age that night, the steps, the smiles.' : `What feeds a fire? And why does ${dog} not move?`, radio: 'Krrr... good morning, dear... krrr...' }; };
  p.act = async (id) => {
    if (id.startsWith('see')) await seeIt(p, id);
    else if (id === 'riddle') { s.hero.hold('use'); await openLetter(p.hud.el, p.hud.mentor, RIDDLE, 'mira', 'The riddle'); s.hero.hold(null); if (!read) void p.think(p.by('It feeds the fire? What is that?', 'It feeds the fire and never burns, and the cold sleeps under it.')); read = true; }
    else if (id === 'dog') { hints++; hear.bark(); s.dog.joy(0.8); hear.scratch(); p.hud.word('SKRT', new THREE.Vector3(W.x + 0.7, 0.4, W.z + 0.4)); await p.wait(0.9); await p.say('hero', p.by('The wood box?', 'You have been looking at that wood box since the first night. ... The wood box!')); }
    else if (id === 'candle') await candle();
    else if (id === 'knock') { hints++; s.hero.hold('pick'); for (const [x, t] of [[-2.4, 'tock'], [-2.9, 'tock'], [-3.4, 'TOOOM']] as [number, string][]) { await s.walk(x, 1.25, [x - 0.4, 0.7]); s.hero.hold('pick'); if (t === 'tock') hear.drop('wood', 0.2); else hear.thud(); p.hud.word(t, new THREE.Vector3(x - 0.2, 0.4, 0.8), { big: t !== 'tock' }); await p.wait(0.8); } s.hero.hold(null); await p.say('hero', p.by('Here it sounds hollow! Next to the wood box.', 'Tock, tock, tooom. Next to the wood box there is nothing under the boards.')); }
    else if (id === 'radio') await samy();
    else if (id === 'box') await push();
    else if (id === 'hatch') { if (open) { done(); return; } await lock(); }
    p.hud.mentor.hide(); s.look(null); if (!away) void sit();
  };
  p.free(true); await over; p.free(false);
  s.look({ x: HATCH.x + 0.3, y: 0.2, z: HATCH.z, dist: 3.7, pitch: 0.85 }, 2); await p.wait(0.4); await goDown(p, false, true);
  s.hero.put(...AT_HATCH, Math.PI / 2); s.dog.put(HATCH.x + 1.3, HATCH.z - 0.8, 0); s.look(null); s.cut(); void p.hud.dim(false, 800); await p.wait(1);
  await p.say('hero', p.by('First the lamp. Then we look what is behind the door!', `The books are found, ${dog}, and I could go home. But Grandma wrote: do it again, for the whole island. And there is a box with old bulbs in my bag.`)); p.hud.mentor.hide(); await p.hud.dim(true, 700); p.end();

  async function candle() {
    hints++; s.hero.hold('carry'); for (const [x, z] of [[-1.2, 1.2], [-2.6, 1.3], [-3.3, 0.9]] as const) { await s.walk(x, z); s.steam.puff(new THREE.Vector3(x - 0.2, 1, z), 0.02, 0.2, 0.08); await p.wait(0.3); } s.hero.face(W.x, W.z); hear.breath(false); p.hud.word('fffff', p.over(s.hero.at, 1.4), { cold: true, ms: 1400 }); await p.wait(1.2); s.hero.hold(null);
    await p.say('hero', p.by('The flame leans over! Cold air comes from the wood box.', 'The flame leans over. Cold air, out of the floor, right here beside the wood box.'));
  }
  async function samy() {
    await call(p, async () => {
      await p.say('hero', p.by('Samy, I have a riddle!', 'Samy, you like riddles. "I feed the fire and never burn."')); const a = await choose(p, 'cousin', p.by('What does a fire eat?', 'I love it already. What does a fire eat?'), [{ id: 'wood', icon: '🪵', name: 'Wood' }, { id: 'water', icon: '💧', name: 'Water' }, { id: 'stone', icon: '🪨', name: 'Stones' }]);
      ctx.noticed('logic', a === 'wood'); if (a !== 'wood') await p.say('cousin', p.by('No! It eats wood.', 'Interesting. Wrong, but interesting. It eats wood.')); await p.say('cousin', p.by('Good. And where does its food wait?', 'Good. And where does its food wait?')); hints++;
    });
  }
  async function push() {
    s.look({ x: W.x + 0.5, y: 0.4, z: W.z + 0.6, dist: 4.4, pitch: 0.6 }, 1.8); s.hero.hold('fix'); hear.drag(); await p.wait(0.5); hear.creak(0.6); s.dogStays = false; void s.dogTo(W.x + 1.5, W.z - 0.9, true, [W.x, W.z]); hear.drag(); await s.rollBox(true); hear.thud(); s.hero.hold(null); s.hero.put(...s.nearFree(...AT_HATCH), -Math.PI / 2); away = true;
    for (let i = 0; i < 6; i++) s.smoke.puff(new THREE.Vector3(HATCH.x + 0.4 - i * 0.15, 0.1, HATCH.z + (i % 3) * 0.3 - 0.3), 0.2, 0.25, 0.3); await p.wait(0.6); hear.bark(2); s.dog.joy(1.2); await p.say('hero', p.by('It rolls! A door in the floor!', `It rolls. This monster has wheels! And under it... ${dog}, you knew. You sat there the whole night and you knew.`));
    await p.say('hero', p.by('No chalk here. The thief did not find it!', did(ctx.tale(), 'chalk') ? 'And no chalk cross. So this is what the thief was looking for. And did not find.' : 'Three rings with numbers, and a hole for a key.'));
  }
  async function lock() {
    s.look({ x: HATCH.x + 0.2, y: 0.2, z: HATCH.z, dist: 3.7, pitch: 0.85 }, 2); s.hero.hold('pick'); const ok = await rings(p.hud, p.by('My age. The steps. The smiles.', 'How old I was, how many steps were missing, how many of us smile in the kitchen picture.'), NUMBERS, 'Look around again'); s.hero.hold(null); if (!ok) return;
    ctx.noticed('logic', true); s.openHatch(true); hear.creak(1.3); await p.wait(1.4); open = true; await p.say('hero', p.by('Open! It is dark down there.', `Six, four, five. Click. Steps, and cold dry air. After you, ${dog}. No? Fine. Together.`));
  }
}
