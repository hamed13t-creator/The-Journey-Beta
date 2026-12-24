/** Supper on the first night: which old food is still good, and how much water the lentils drink. */
import { h } from '../game/dom';
import { dial } from '../island/act';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { FURNITURE } from './plan';
import { LENTILS, POUR, soup, WATER_PER_CUP, type Food } from './night';

const SHELF = { x: FURNITURE.shelf.x + 0.2, y: 1.0, z: FURNITURE.shelf.z, dist: 3.4, yaw: 0.35, pitch: 0.32 };
const FOODS: { id: Food; icon: string; name: string }[] = [{ id: 'jar', icon: '🫙', name: 'Beans, the lid is round like a ball' }, { id: 'bread', icon: '🍞', name: 'Bread, green and furry' }, { id: 'lentils', icon: '🥫', name: 'Lentils, dry, the tin is shut tight' }];
const cups = (n: number) => `${n === 0.5 ? 'half a' : String(n).replace(/\.5$/, '½')} ${n <= 1 ? 'cup' : 'cups'}`;

/** Find something safe to eat. */
export async function chooseFood(p: HousePlay): Promise<void> {
  const s = p.inside; s.look(SHELF, 2.2); const out = new Set<Food>(); let first = true;
  for (;;) {
    const f = await new Promise<Food>((done) => { void p.hud.mentor.say('hero', p.by('What can we still eat?', out.size ? 'Not that one. What else?' : 'This food waited here for years. What can we still eat?'), [], h('div.mt-extra.col', h('div.sc-fuel.foods', ...FOODS.map((q) => h('button.sc-item', { type: 'button', 'data-food': q.id, disabled: out.has(q.id), onclick: () => done(q.id) }, h('span', q.icon), q.name))))); });
    p.hud.mentor.hide();
    if (f === 'lentils') { p.ctx.noticed('logic', first); sfx.right(); await p.say('hero', p.by('Dry and shut. Good!', 'Dry, dark and sealed without air: lentils can wait ten years and more.')); break; }
    first = false; out.add(f); sfx.hmm(); await s.dogTo(s.hero.at.x + 0.5, s.hero.at.z + 0.25, true, [s.hero.at.x, s.hero.at.z]); hear.whine();
    await p.say('hero', f === 'jar' ? p.by('The lid is round. Something grew inside! Away with it.', 'A lid that bulges means that something is alive in there and makes gas. We never taste it. Away.') : p.by('Green fur! Yuck. Away with it.', 'The green fur is mould, and its threads go deeper than we can see. Away.'));
  }
  s.look(null); p.hud.mentor.hide();
}

/** Cook it: pour the water, see what the lentils do with it. Returns the cups of water that were used. */
export async function cook(p: HousePlay): Promise<number> {
  const size = p.easy ? 'helper' : p.ctx.stage, dry = LENTILS[size], need = dry * WATER_PER_CUP, step = POUR[size]; let water = 0;          // the easy words speak of one cup
  for (;;) {
    const from = water, n = await dial(p.hud.mentor, 'hero', from ? p.by('More water!', 'I pour some more. How much is in the pot now?') : p.easy ? 'One cup of lentils. How much water?' : `${cups(dry)[0].toUpperCase()}${cups(dry).slice(1)} of dry lentils. They swell, and they drink a lot. How much water do I pour in?`,
      { icon: '💧', min: Math.max(step, from), max: Math.ceil(need * 1.9), step, start: Math.max(step, from), unit: 'cups', pictures: p.easy, live: (k) => { const r = k / need; return p.easy ? (r < 0.5 ? '🫘 They are not covered.' : '🫘 They are under the water.') : r < 0.4 ? 'The lentils look out of the water.' : 'The lentils are under the water.'; }, go: '🍲 Cook it' });
    for (let i = 0; i < 3; i++) hear.pour(); water = n; p.hud.mentor.hide();
    await p.hud.dim(true, 600); const clock = h('div.sc-later', '🕐 20 minutes later'); p.hud.el.append(clock); for (let i = 0; i < 6; i++) { hear.bubble(); await p.wait(0.22); } clock.remove(); void p.hud.dim(false, 600);
    const r = soup(size, water); p.ctx.noticed('number', r === 'good');
    if (r === 'dry') { hear.hiss(); p.hud.word('TSSS', p.over(p.inside.hero.at, 1.6), { big: true }); await p.say('hero', p.by('No water left. It sticks to the pot!', 'All the water is gone, and they are still hard. They are thirstier than I thought.'), ['More water ▸']); continue; }
    if (r === 'thick') { await p.say('hero', p.by('Very thick! A spoon can stand in it. A bit more water.', 'So thick that the spoon stands up, and still a bit hard. It wants more water.'), ['More water ▸']); continue; }
    const tell = p.easy ? 'One cup of lentils drinks three cups of water.' : `Now I know it: one cup of lentils drinks three cups of water. ${cups(dry)}, so ${cups(need)}.`;
    await p.say('hero', r === 'good' ? `Mmm! ${tell}` : `${p.by('It is like tea with lentils. But it is warm!', 'More a tea than a soup. But it is hot, and it is ours.')} ${tell}`); p.hud.mentor.hide(); return water;
  }
}
