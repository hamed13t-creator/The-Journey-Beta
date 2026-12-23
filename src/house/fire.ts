/** Work at the stove: what goes in, the match, what happens; and the kettle that has to boil for a whole minute. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { STOVE_DOOR } from './inside';
import { FUELS, light, type Flame, type Fuel, type Night } from './night';

const CLOSE = { x: STOVE_DOOR.x + 0.3, y: 0.7, z: STOVE_DOOR.z - 0.25, dist: 3.5, yaw: 0.98, pitch: 0.4 };
export const adultsOnly = (young: boolean) => (young ? h('p.sc-care', '🧑‍🦰 In real life, only grown-ups light a fire or boil water.') : null);
const AFTER: Record<Exclude<Flame, 'burns'>, [string, string]> = {
  nothing: ['The log does not burn. It is too thick!', 'A match cannot heat a thick log. Something thinner has to burn first.'],
  flash: ['Whoosh! And it is gone.', 'Dry grass burns fast, and then it is over. It needs something a bit thicker on top.'],
  short: ['A nice fire! Oh. It is small again.', 'The sticks burned well, but only for a minute. Now something big for the whole night.'],
  smoke: ['Cough, cough! So much smoke!', 'The log is wet. The fire has to dry it first, and all the heat goes into the water.'],
};

/** Build the fire. Resolves true when it burns, false when the player steps back. */
export async function buildFire(p: HousePlay, n: Night): Promise<boolean> {
  const s = p.inside; s.look(CLOSE, 2.4); let burnt = 0;
  for (;;) {
    let into: Fuel[] = []; s.setStove(into);
    const go = await new Promise<boolean>((done) => {
      const match = h('button.mt-btn.go', { type: 'button', 'data-act': 'match', disabled: true, onclick: () => done(true) }, '🔥 Strike a match') as HTMLButtonElement;
      const row = h('div.sc-fuel', ...FUELS.map((f) => h('button.sc-item', { type: 'button', 'data-fuel': f.id, 'aria-pressed': 'false', onclick: (e: Event) => {
        const on = !into.includes(f.id); into = on ? [...into, f.id] : into.filter((q) => q !== f.id); (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(on)); hear.drag(); s.setStove(into); match.disabled = !into.length;
      } }, h('span', f.icon), f.name)));
      void p.hud.mentor.say('hero', p.by('What burns first? Put it in the stove.', burnt ? 'Again. What goes in this time?' : 'The wood box is almost empty. What do I put in the stove?'), [], h('div.mt-extra.col', row, adultsOnly(!p.over12), h('div.mt-btns', h('button.mt-btn', { type: 'button', onclick: () => done(false) }, 'Step back'), match)));
    });
    if (!go) { s.setStove([]); s.look(null); p.hud.mentor.hide(); return false; }
    p.hud.mentor.hide(); hear.match(); s.hero.hold('fix'); await p.wait(0.8); const r = light(into); p.ctx.noticed('logic', r === 'burns');
    if (r === 'burns') {
      s.flames.power = 0.55; await p.wait(1); s.flames.power = 1; p.hud.word('FWOOSH', new THREE.Vector3(STOVE_DOOR.x + 0.3, 1.2, STOVE_DOOR.z), { big: true }); p.hud.air.set({ rain: 1, wind: 0.5, fire: 1 }); s.hero.hold(null); n.stove = into; n.fire = true; sfx.right();
      await p.wait(1.1); s.dog.joy(); void s.dogTo(STOVE_DOOR.x + 1.3, STOVE_DOOR.z + 0.55, true, [STOVE_DOOR.x, STOVE_DOOR.z]).then(() => s.dog.dogRest('idle'));
      s.look(null);
      await p.say('hero', p.by('Grass, sticks, log. Small first, then big!', 'Grass lit the sticks, and the sticks lit the log. Every step only had to be a little bigger than the one before.'));
      p.hud.mentor.hide(); return true;
    }
    burnt++;
    if (r === 'nothing') { await p.wait(0.6); hear.hiss(); }
    else if (r === 'flash') { s.flames.power = 1; p.hud.word('PFFF', new THREE.Vector3(STOVE_DOOR.x + 0.3, 1.1, STOVE_DOOR.z)); await p.wait(1.1); s.flames.power = 0; }
    else if (r === 'short') { s.flames.power = 0.8; await p.wait(2.2); s.flames.power = 0; }
    else { s.flames.power = 0.35; hear.hiss(); for (let i = 0; i < 26; i++) { s.smoke.puff(new THREE.Vector3(STOVE_DOOR.x + 0.1, 0.6, STOVE_DOOR.z), 0.12, 0.6, 0.45); await p.wait(0.07); } p.hud.word('COUGH', p.over(s.hero.at, 1.7)); s.flames.power = 0; }
    s.hero.hold(null); s.setStove(into.filter((f) => f === 'log' || f === 'wetlog')); await p.wait(0.5);
    await p.say('hero', p.by(...AFTER[r]), ['Try again ▸']);
  }
}

const TOP = { x: STOVE_DOOR.x - 0.15, y: 1.0, z: STOVE_DOOR.z - 0.2, dist: 3.2, yaw: 0.85, pitch: 0.46 };
/** Seconds of play for: getting warm, the first small bubbles, and the one real minute at a rolling boil. */
const WARM = 3.2, SMALL = 3.6, MINUTE = 6;
/** Watch the kettle and take it off in time. Resolves when the water is safe. */
export async function boil(p: HousePlay): Promise<void> {
  const s = p.inside; s.look(TOP, 2.2); let state: 'warm' | 'small' | 'rolling' | 'safe' = 'warm', early = 0;
  const clock = h('div.sc-minute', h('i'), h('b', '')), face = clock.querySelector('b')!, line = h('p.dl-live');
  await new Promise<void>((done) => {
    const off = h('button.mt-btn.go', { type: 'button', 'data-act': 'off', onclick: () => {
      if (state === 'safe') { done(); return; }
      early++; sfx.hmm(); hear.whine();
      line.textContent = state === 'warm' ? p.by('Only warm. Tiny germs like warm water!', 'It is only warm. Germs feel fine in warm water.') : state === 'small' ? p.by('Small bubbles. Not yet!', 'Small bubbles come before the water boils. Not hot enough yet.') : p.by('Big bubbles! Wait one minute.', 'It boils now. One full minute, then nothing alive is left in it.');
    } }, 'Take it off the fire');
    void p.hud.mentor.say('hero', p.by('When is the water safe?', 'Rain from an old roof. When is it safe to drink?'), [], h('div.mt-extra.col', h('div.sc-boil', clock, line), adultsOnly(!p.over12), h('div.mt-btns', off)));
    void (async () => {
      const bubbles = async (secs: number, every: number, up: number) => { for (let t = 0; t < secs; t += every) { s.steam.puff(s.kettleSpout, 0.02, up, 0.08); if (Math.random() < 0.6) hear.bubble(); await p.wait(every); } };
      await bubbles(WARM, 0.8, 0.25); state = 'small'; line.textContent = p.by('Blub. Blub.', 'Small bubbles rise from the bottom.'); await bubbles(SMALL, 0.35, 0.4);
      state = 'rolling'; line.textContent = p.by('BLUB BLUB BLUB!', 'Now it rolls: big bubbles that no spoon can stop.'); p.hud.word('BLUB BLUB', s.kettleSpout.clone().setY(1.55), { big: true, ms: 1500 }); clock.classList.add('on');
      const shake = s.over(MINUTE, (k) => { s.kettle.position.y = 0.87 + Math.abs(Math.sin(k * 160)) * 0.008; clock.style.setProperty('--k', String(k)); face.textContent = `${Math.round(k * 60)} s`; });
      await Promise.all([shake, bubbles(MINUTE, 0.11, 0.75)]);
      state = 'safe'; clock.classList.add('done'); face.textContent = '✓'; line.textContent = p.by('One minute! Now it is safe.', 'One minute of rolling boil. Now it is safe.'); sfx.right(); off.classList.add('ready');
    })();
  });
  p.ctx.noticed('logic', early < 2); p.hud.mentor.hide(); s.look(null);
}
