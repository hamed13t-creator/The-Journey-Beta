/** The third night: a call home, about which nobody at home is surprised. Then the last page of the story as it is today. */
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { HousePlay, type HouseCtx } from '../house/houseplay';
import { FURNITURE } from '../house/plan';
import { drawSign } from '../stage/sign';
import { hear } from '../stage/sound';
import { lay } from '../stage/walk';

/** What the hero wrote down on these three days: believed, and really found out. */
const LOG: [easy: boolean, believed: string, really: string][] = [
  [true, 'The straight way is the shortest.', 'Not against the wind.'], [false, 'The lamp was broken.', 'It only waited for somebody who tries.'], [true, 'The posts are an old pier.', 'They are the ribs of a ship.'], [false, 'I am here to fetch some books.', 'I am here to find out why.'],
];
export async function thirdNight(ctx: HouseCtx, onOpen: (p: HousePlay) => void): Promise<void> {
  const p = new HousePlay(ctx), s = p.inside, bed = ctx.night.bed ?? [-3.1, 0.4], T = FURNITURE.table, { mentor } = p.hud; onOpen(p); await p.hud.dim(true, 0); s.setHour('night'); s.drips.on = false; s.rollCarpet(true, true); s.closeWindow(true, true); s.bedAt(lay(bed[0], bed[1], 0.95, 1.75, s.solidNow())); s.letter.visible = false; s.flames.power = 0.8; p.hud.air.set({ wind: 0.1, fire: 0.7, sea: 0.2 });
  s.look(null); s.cut(); void p.hud.dim(false, 1200); await p.wait(1.4); await p.say('hero', p.by('Now I call them. They must tell me!', 'The fire is burning, the paper lies on the table, and I have a question.')); mentor.hide(); let over: () => void = () => {}; const called = new Promise<void>((r) => { over = r; });
  p.list = () => [{ id: 'radio', icon: '📻', label: 'Call home', x: T.x + 0.4, y: 1.05, z: T.z, stand: [T.x + 0.3, T.z - 0.8], next: true }]; p.help = () => ({ x: T.x + 0.3, z: T.z - 0.8, think: p.by('The radio is on the table!', 'The radio stands on the table, where it always stands.'), radio: 'Hello? Is somebody there? We are sitting next to the radio.' });
  p.act = async () => {
    s.hero.hold('use'); s.look({ x: s.hero.at.x, y: 1, z: s.hero.at.z, dist: 4.2 }, 2); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.9);
    await p.say('hero', p.by('We found a ship! And she has the sign of our door!', `Behind the mountains lies a ship, older than all of us. And on her stern is the same sign as on the locked door under your house.`)); mentor.hide(); hear.hiss(); await p.wait(2.4); await p.say('hero', p.by('Hello? Grandpa?', 'Hello? ... Grandpa? Are you still there?')); mentor.hide(); await p.wait(1.6);
    await p.say('tamo', p.by('So you have found her.', '... So you have found her.')); await p.say('hero', p.by('You knew it!', 'You knew it! The light, the star ball, the shells. All the time you knew it!')); await p.say('mira', p.by('Of course, dear! But finding it yourself is nicer.', 'Of course we knew it, dear. But if we had told you, you would only know it. Now you have found it.'));
    await p.say('hero', p.by('And what is behind the door?', 'Then tell me one thing. What is behind the door?')); await p.say('tamo', p.by('Krrr! Bad line! Krrrr!', 'What did you say? Krrr... the line is... krrrrr... so bad tonight... krrr!')); hear.laugh(); await p.wait(0.4); await p.say('mira', p.by('Tamo, that is you! Good night, dear!', 'Tamo, you are doing that with your mouth. ... Good night, dear. We are so proud of you that he cannot even make a proper krrr.')); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.6);
    s.hero.hold(null); s.dog.joy(1); hear.bark(); await p.say('hero', p.by(`They have a secret, ${ctx.dog}. We will find it!`, `They will not tell us, ${ctx.dog}. Good. Then we will find that out too.`)); mentor.hide(); over();
  };
  p.free(true); await called; p.begin(); await lastPage(p); p.end();
}
async function lastPage(p: HousePlay): Promise<void> {
  const pic = h('canvas') as HTMLCanvasElement; pic.width = pic.height = 240; drawSign(pic.getContext('2d')!, 120, 120, 104, '#f2bd6d'); sfx.badge(); hear.star(7); const rows = LOG.filter(([easy]) => easy || !p.easy);
  await new Promise<void>((done) => p.hud.el.append(h('div.tw-end.th-end', { role: 'dialog', 'aria-label': 'End of the beta' }, pic, h('h2', 'End of the beta'), h('dl.th-log', h('dt.head', 'I believed'), h('dd.head', 'It was really'), ...rows.flatMap(([, a, b]) => [h('dt', a), h('dd', b)])),
    h('p.th-thanks', p.by('Thank you for playing! The door stays locked for now. The island is yours.', 'Thank you for playing. The door stays locked for now, and the story goes on another day. Until then the island is yours: walk, fish, plant, build, and look around.')), h('button.mt-btn.go', { type: 'button', 'data-act': 'end', onclick: () => done() }, 'To the island ▸')))); await p.hud.dim(true, 900);
}
