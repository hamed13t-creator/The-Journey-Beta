/** The second night: the rain comes, and it stays outside. A call on the radio, and a dry bed. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { HousePlay, type HouseCtx } from '../house/houseplay';
import { FURNITURE } from '../house/plan';
import { lay } from '../stage/walk';

export async function secondNight(ctx: HouseCtx, onOpen: (p: HousePlay) => void): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts()]); const p = new HousePlay(ctx), s = p.inside, bed = ctx.night.bed ?? [-3.1, 0.4], T = FURNITURE.table, { mentor } = p.hud; onOpen(p); await p.hud.dim(true, 0);
  s.setHour('night'); s.drips.on = false; s.rollCarpet(true, true); s.closeWindow(true, true); s.bedAt(lay(bed[0], bed[1], 0.95, 1.75, s.solidNow())); s.letter.visible = false; s.flames.power = 0.7; p.hud.air.set({ rain: 0.55, wind: 0.15, fire: 0.6 }); s.look(null); s.cut(); void p.hud.dim(false, 1200); await p.wait(1.6);
  await p.say('hero', p.by('Listen! It rains, and it is dry in here.', 'Last night it said plic, and ploc, and ping. Tonight it only rustles, far up there. I made that.')); mentor.hide();
  let called = false, slept: () => void = () => {}; const over = new Promise<void>((r) => { slept = r; });
  p.list = () => [called ? { id: 'sleep', icon: '🌙', label: 'Go to sleep', x: bed[0], y: 0.6, z: bed[1], next: true } : { id: 'radio', icon: '📻', label: 'Call home', x: T.x + 0.4, y: 1.05, z: T.z, stand: [T.x + 0.3, T.z - 0.8], next: true }];
  p.help = () => { const d = p.list()[0]; return { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: called ? 'My eyes are closing.' : p.by('I call Grandma and Grandpa!', 'They want to know if I am dry. And I want to know something too.'), radio: called ? 'Good night, dear.' : 'Hello? Is somebody there? We are sitting next to the radio.' }; };
  p.act = async (id) => {
    if (id === 'sleep') { s.sitDown(bed[0], bed[1]); s.look({ x: bed[0] + 0.3, y: 0.4, z: bed[1], dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(bed[0] + 0.75, bed[1] + 0.5, false, [bed[0], bed[1]]); await p.wait(1.4); await p.say('hero', p.by(`Good night, ${ctx.dog}. Tomorrow we make light!`, `One door, four steps, one roof. And no light yet. Tomorrow, ${ctx.dog}. Tomorrow.`), ['🌙']); mentor.hide(); await p.hud.dim(true, 2000); slept(); return; }
    s.hero.hold('use'); s.look({ x: s.hero.at.x, y: 1, z: s.hero.at.z, dist: 4.2 }, 2); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.8);
    await p.say('mira', p.by('Are you dry, dear?', 'There you are! It is raining on the radio. Is it raining on you too?')); await p.say('hero', p.by('No! I repaired the roof. And the stairs!', 'Not one drop. I closed the roof. And your stairs have four new steps, Grandpa.'));
    await p.say('tamo', p.by('Four steps! Bravo!', 'Four steps... So you were in the tower. And? How is my lamp?')); await p.say('hero', p.by('It says click, and nothing happens.', 'It says click. And then it says nothing.')); hear.laugh(); await p.wait(0.5);
    await p.say('tamo', p.by('Click! Haha! Sleep well!', 'Click, and nothing! ... Hm. Strange. Very strange. Haha! Sleep well.')); hear.laugh(); await p.say('mira', p.by('Good night, dear!', 'Tamo, be quiet! ... Good night, dear. Sleep. It is easier to think in the morning.')); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.6);
    s.hero.hold(null); await p.say('hero', p.by('Why do they laugh again?', `He builds a light for a whole island, it is broken, and he laughs. Do you understand that, ${ctx.dog}?`)); mentor.hide(); called = true; s.look(null);
  };
  p.free(true); await over; p.end();
}
