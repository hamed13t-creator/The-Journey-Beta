/** The evening of a free day: supper from what the day has brought, a call on the radio with a small wish from the cousin, and sleep. */
import { h } from '../game/dom';
import { HousePlay, type HouseCtx } from '../house/houseplay';
import { FURNITURE } from '../house/plan';
import { hear } from '../stage/sound';
import { lay } from '../stage/walk';
import { sfx } from '../island/sfx';
import { granted, nextWish, once, rain, sleep, type Free } from './free';
import { wish } from './wishes';

export async function freeEvening(ctx: HouseCtx, onOpen: (p: HousePlay) => void, f: Free, keep: (f: Free) => void): Promise<Free> {
  const p = new HousePlay(ctx), s = p.inside, bed = ctx.night.bed ?? [-3.1, 0.4], T = FURNITURE.table, S = FURNITURE.stove, { mentor } = p.hud; onOpen(p); await p.hud.dim(true, 0); const wet = rain(f.day + 1) > 0;
  s.setHour('night'); s.drips.on = false; s.rollCarpet(true, true); s.closeWindow(true, true); s.bedAt(lay(bed[0], bed[1], 0.95, 1.75, s.solidNow())); s.letter.visible = false; s.flames.power = 0.8; p.hud.air.set({ fire: 0.7, rain: wet ? 0.4 : 0, sea: 0.2, wind: 0.08 }); s.look(null); s.cut(); void p.hud.dim(false, 900); await p.wait(0.8);
  let step: 'supper' | 'radio' | 'sleep' = f.basket.fish || f.basket.green ? 'supper' : 'radio', over: () => void = () => {}; const slept = new Promise<void>((r) => { over = r; });
  if (step === 'radio') void p.think(p.by('Beans from the store. Good too!', 'Beans out of the tin tonight. Nothing in the basket, and still a good day.'));
  p.list = () => [step === 'supper' ? { id: 'supper', icon: '🍳', label: 'Cook what the day has brought', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35], next: true } : step === 'radio' ? { id: 'radio', icon: '📻', label: 'Call home', x: T.x + 0.4, y: 1.05, z: T.z, stand: [T.x + 0.3, T.z - 0.8], next: true } : { id: 'sleep', icon: '🌙', label: 'Go to sleep', x: bed[0], y: 0.6, z: bed[1], next: true }];
  p.help = () => { const d = p.list()[0]; return { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: step === 'supper' ? 'I am hungry. The stove is warm.' : step === 'radio' ? p.by('I call them!', 'They are waiting next to the radio, I know it.') : 'My eyes are closing.', radio: 'Hello? Is somebody there?' }; };
  p.act = async (id) => {
    if (id === 'supper') { s.hero.hold('use'); s.look({ x: S.x + 0.3, y: 1, z: S.z + 0.2, dist: 3.8 }, 1.4); for (let i = 0; i < 3; i++) { hear.hiss(); p.hud.word(['tsss', 'tssss', 'mmmh'][i], p.over(s.hero.at, 1.8), { ms: 700 }); await p.wait(0.6); } s.hero.hold(null); hear.munch(); const { fish, green } = f.basket;
      await p.say('hero', fish && green ? p.by('Fish and vegetables! So good!', 'Fish from my own bay, and beside it something from my own field. A king has nothing better.') : fish ? p.by('Fish! And I caught it myself!', `${fish > 1 ? `${fish} fish` : 'A fish'}, the fire, a little salt. It tastes of the whole day.`) : p.by('From my own garden! So good!', 'Out of my own earth. It crunches, and it tastes of rain and sun.')); mentor.hide(); step = 'radio'; s.look(null); return; }
    if (id === 'radio') { await call(); step = 'sleep'; s.look(null); return; }
    s.hero.hold('sit'); s.look({ x: bed[0] + 0.3, y: 0.4, z: bed[1], dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(bed[0] + 0.75, bed[1] + 0.5, false, [bed[0], bed[1]]); await p.wait(1.3); await p.say('hero', p.by(`Good night, ${ctx.dog}!`, `Good night, ${ctx.dog}. Tomorrow is ours again.`), ['🌙']); mentor.hide(); await p.hud.dim(true, 1500); over();
  };
  p.free(true); await slept; f = sleep(f); keep(f); const later = h('div.sc-later', 'Two weeks later'); p.hud.el.append(later); if (rain(f.day)) hear.drop('water'); await p.wait(1.7); p.end(); return f;

  async function call() {
    s.hero.hold('use'); s.look({ x: s.hero.at.x, y: 1, z: s.hero.at.z, dist: 4.2 }, 2); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.8); const w = wish(f.wish), last = w.id === 'come';
    if (!f.seen.includes('called')) { await p.say('mira', p.by('Good evening, dear! Somebody wants to talk to you.', 'Good evening, dear. We are not alone tonight. Somebody has been sitting next to the radio for an hour and says that it is only by accident.')); await p.say('cousin', p.by('Hello. It is me. I am not afraid. I only ask.', 'Hello. I am only here for the biscuits. ... Is it very dark there?')); keep((f = once(f, 'called'))); }
    if (last) { await p.say('cousin', p.by(...w.ask)); await p.say('hero', p.by('Yes! The best place is yours!', 'In the middle, I promise. And I know somebody with four legs who will sit next to you.')); }
    else if (granted(f)) {
      if (w.id === 'fish') await p.say('hero', p.by('I caught a fish!', `I have measured it for you: ${Math.max(...Object.values(f.best)).toFixed(1)} centimetres.`)); else if (w.id === 'over') await p.say('hero', p.by('A forest! I built a bridge.', 'A forest, as thick as a carpet. And a bridge leads there now.')); else if (w.id === 'nets') await p.say('hero', p.by('It was a seal!', 'The thing with the big eyes, do you remember? It is a seal. She lies on our beach and snores.')); else if (w.id === 'berries') await p.say('hero', p.by('Wild strawberries!', 'Strawberries, no bigger than my fingernail. I ate them until my hands were red.')); else if (w.id === 'basket') await p.say('hero', p.by('From our garden!', 'The first thing from the garden. It cracked between my teeth, and it was still warm from the sun.')); else await p.say('hero', p.by('I planted something for you!', 'There is a row in the old field with your name on it.'));
      sfx.badge(); await p.say('cousin', p.by(...w.thanks(f))); f = nextWish(f); keep(f); await p.say('cousin', p.by(...wish(f.wish).ask)); if (wish(f.wish).id === 'come') { await p.say('hero', p.by('Yes! The best place is yours!', 'In the middle, I promise. And I know somebody with four legs who will sit next to you.')); hear.bark(); s.dog.joy(1.2); }
    } else await p.say('cousin', f.seen.includes(`asked:${w.id}`) ? p.by('Do you still think of my wish?', `No hurry. But I have been thinking about it. ${w.ask[0]}`) : p.by(...w.ask));
    keep((f = once(f, `asked:${wish(f.wish).id}`))); await p.say('mira', p.by('Good night, dear!', 'Good night, dear. Eat enough, and close the window.')); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.5); s.hero.hold(null); mentor.hide();
  }
}
