/** Supper on the first night: how much water the lentils drink. */
import { h } from '../game/dom';
import { dial } from '../island/act';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { LENTILS, POUR, soup, WATER_PER_CUP } from './night';

const cups = (n: number) => `${n === 0.5 ? 'half a' : String(n).replace(/\.5$/, '½')} ${n <= 1 ? 'cup' : 'cups'}`;

/** Cook it: pour the water, see what the lentils do with it. Returns the cups of water that were used. */
export async function cook(p: HousePlay): Promise<number> {
  const size = p.easy ? 'helper' : p.ctx.stage, dry = LENTILS[size], need = dry * WATER_PER_CUP, step = POUR[size]; let water = 0;          // the easy words speak of one cup
  for (;;) {
    const from = water, n = await dial(p.hud.mentor, from ? 'More water!' : p.easy ? 'One cup of lentils. How much water?' : `${cups(dry)[0].toUpperCase()}${cups(dry).slice(1)} of dry lentils. They drink a lot. How much water?`,
      { icon: '💧', min: Math.max(step, from), max: Math.ceil(need * 1.9), step, start: Math.max(step, from), unit: 'cups', pictures: p.easy, live: (k) => { const r = k / need; return p.easy ? (r < 0.5 ? '🫘 They are not covered.' : '🫘 They are under the water.') : r < 0.4 ? 'The lentils look out of the water.' : 'The lentils are under the water.'; }, go: '🍲 Cook it' });
    for (let i = 0; i < 3; i++) hear.pour(); water = n; p.hud.mentor.hide();
    await p.hud.dim(true, 600); const clock = h('div.sc-later', '🕐 20 minutes later'); p.hud.el.append(clock); for (let i = 0; i < 6; i++) { hear.bubble(); await p.wait(0.22); } clock.remove(); void p.hud.dim(false, 600);
    const r = soup(size, water); p.ctx.noticed('number', r === 'good');
    if (r === 'dry') { hear.hiss(); p.hud.word('TSSS', p.over(p.inside.hero.at, 1.6), { big: true }); await p.hint('No water left. It sticks to the pot!'); continue; }
    if (r === 'thick') { await p.hint('Very thick! A spoon can stand in it. A bit more water.'); continue; }
    p.hud.mentor.hide(); return water;
  }
}
