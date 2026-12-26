/** The evening of a free day: supper from what the day has brought, a call on the radio, and sleep. */
import { storyOver } from '../firstday/day';
import { h } from '../game/dom';
import type { HousePlay } from '../house/houseplay';
import { RADIO, call, goToBed, indoors, sleepAt } from '../house/indoors';
import { FURNITURE } from '../house/plan';
import { hear } from '../stage/sound';
import { sfx } from '../island/sfx';
import { did, note } from '../story/tale';
import { granted, nextWish, once, rain, sleep, type Free } from './free';
import { wish } from './wishes';
import type { OutCtx } from './world';

/** On the first evenings somebody at home has something to say. */
async function told(p: HousePlay, over: boolean): Promise<boolean> {
  const { ctx } = p, t = ctx.tale();
  if (!over && !did(t, 'samyknows') && !did(t, 'home')) {
    await p.say('cousin', p.by('Is it true? Is the light on?', '(very quietly) Is it true? Is the light on?')); await p.say('hero', p.by("It's on! And Samy, the howling comes from under the floor. You were right!", "It's on. And Samy, the howling. It comes from under the floor. You were right.")); p.hud.mentor.hide(); await p.wait(2.6);
    await p.say('cousin', p.by('... Say that again. Slowly. I write it down.', '... Say that again. Slowly. I want to write it down.')); if (did(t, 'marble')) await p.say('hero', p.by('And I found your marble!', 'I found your marble.')); await p.say('cousin', p.by('I should have come with you.', 'I should have come with you. I have calculated it. The chance that something happens to me there is small. The chance that I am sorry for the rest of my life is much bigger. I don\'t like this result.')); await p.say('hero', p.by('The boat has two seats!', 'The boat has two seats.')); ctx.tell(note(ctx.tale(), 'samyknows')); return true;
  }
  if (did(t, 'adamtold')) return false;
  await p.say('tamo', p.by('Somebody wrote to us about our old papers. Too polite. So we wanted the books at home.', 'Somebody wrote to us last spring and asked about our papers. Very polite. Too polite. That is why we wanted the books at home.')); await p.say('hero', p.by('And you tell me now?', 'And you tell me now?')); await p.say('tamo', p.by('Amira is asleep.', 'Amira is asleep.')); await p.say('mira', p.by('Amira is not asleep.', 'Amira is not asleep.')); ctx.tell(note(ctx.tale(), 'adamtold')); return true;
}

export async function freeEvening(ctx: OutCtx, onOpen: (p: HousePlay) => void, f: Free, keep: (f: Free) => void): Promise<Free> {
  const at = { day: ctx.day, tale: ctx.tale() }, over = storyOver(at), wet = rain(f.day + 1) > 0, { p, s, bed } = await indoors(ctx, onOpen, { hour: 'night', dry: true, open: true, rain: wet ? 0.4 : 0 }), S = FURNITURE.stove, { mentor } = p.hud; void p.hud.dim(false, 900); await p.wait(0.8);
  let step: 'supper' | 'radio' | 'sleep' = f.basket.fish || f.basket.green ? 'supper' : 'radio', end: () => void = () => {}; const slept = new Promise<void>((r) => { end = r; });
  if (step === 'radio') void p.think(p.by('Lentils again. Good too!', 'Lentils tonight. Nothing in the basket, and still a good day.'));
  p.list = () => [step === 'supper' ? { id: 'supper', icon: '🍳', label: 'Cook what the day has brought', x: S.x, y: 1.2, z: S.z, stand: [S.x + 0.75, S.z + 0.35], next: true } : step === 'radio' ? RADIO : sleepAt(bed), ...(step === 'radio' ? [{ ...sleepAt(bed), next: false }] : [])];
  p.help = () => { const d = p.list()[0]; return { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: step === 'supper' ? 'I am hungry. The stove is warm.' : step === 'radio' ? p.by('I call them!', 'They are waiting next to the radio, I know it.') : 'My eyes are closing.', radio: 'Hello? Is somebody there?' }; };
  p.act = async (id) => {
    if (id === 'supper') { s.hero.hold('use'); s.look({ x: S.x + 0.3, y: 1, z: S.z + 0.2, dist: 3.8 }, 1.4); for (let i = 0; i < 3; i++) { hear.hiss(); p.hud.word(['tsss', 'tssss', 'mmmh'][i], p.over(s.hero.at, 1.8), { ms: 700 }); await p.wait(0.6); } s.hero.hold(null); hear.munch(); const { fish, green } = f.basket;
      await p.say('hero', fish && green ? p.by('Fish and vegetables! So good!', 'Fish from my own bay, and beside it something from my own field. A king has nothing better.') : fish ? p.by('Fish! And I caught it myself!', `${fish > 1 ? `${fish} fish` : 'A fish'}, the fire, a little salt. It tastes of the whole day.`) : p.by('From my own garden! So good!', 'Out of my own earth. It crunches, and it tastes of rain and sun.')); mentor.hide(); step = 'radio'; s.look(null); return; }
    if (id === 'radio') { await call(p, async () => { if (!(await told(p, over)) && over) await wishes(); await p.say('mira', p.by('Good night, dear!', 'Good night, dear. Eat enough, and close the window.')); }); step = 'sleep'; return; }
    await goToBed(p, bed, [`Good night, ${ctx.dog}!`, `Good night, ${ctx.dog}. Tomorrow is ours again.`]); end();
  };
  p.free(true); await slept; f = sleep(f); keep(f); const later = h('div.sc-later', over ? 'Two weeks later' : 'Some days later'); p.hud.el.append(later); if (rain(f.day)) hear.drop('water'); await p.wait(1.7); p.end(); return f;

  async function wishes() {
    const w = wish(f.wish), last = w.id === 'come';
    if (last) { await p.say('cousin', did(ctx.tale(), 'home') ? p.by('Next time I take a better helmet!', 'I have thought about it. Next time I take a better helmet than a pot. And I want to sit in the middle again. Not at the edge.') : p.by(...w.ask)); await p.say('hero', p.by('Yes! The best place is yours!', 'In the middle, I promise. And I know somebody with four legs who will sit next to you.')); }
    else if (granted(f)) {
      if (w.id === 'fish') await p.say('hero', p.by('I caught a fish!', `I have measured it for you: ${Math.max(...Object.values(f.best)).toFixed(1)} centimetres.`)); else if (w.id === 'over') await p.say('hero', p.by('A forest! I built a bridge.', 'A forest, as thick as a carpet. And a bridge leads there now.')); else if (w.id === 'nets') await p.say('hero', p.by('It was a seal!', 'The thing with the big eyes, do you remember? It is a seal. She lies on our beach and snores.')); else if (w.id === 'berries') await p.say('hero', p.by('Wild strawberries!', 'Strawberries, no bigger than my fingernail. I ate them until my hands were red.')); else if (w.id === 'basket') await p.say('hero', p.by('From our garden!', 'The first thing from the garden. It cracked between my teeth, and it was still warm from the sun.')); else await p.say('hero', p.by('I planted something for you!', 'There is a row in the old field with your name on it.'));
      sfx.badge(); await p.say('cousin', p.by(...w.thanks(f))); f = nextWish(f); keep(f); await p.say('cousin', p.by(...wish(f.wish).ask)); if (wish(f.wish).id === 'come') { await p.say('hero', p.by('Yes! The best place is yours!', 'In the middle, I promise. And I know somebody with four legs who will sit next to you.')); hear.bark(); s.dog.joy(1.2); }
    } else await p.say('cousin', f.seen.includes(`asked:${w.id}`) ? p.by('Do you still think of my wish?', `No hurry. But I have been thinking about it. ${w.ask[0]}`) : p.by(...w.ask));
    keep((f = once(f, `asked:${wish(f.wish).id}`)));
  }
}
