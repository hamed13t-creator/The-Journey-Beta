/**
 * The first day, a different one for each child (Ak, 2026-12-22: "that is what the profile creation stands for").
 * - Age picks the opening: 5-7 follow their animal friend, 8-10 save the wreck and build, 11-14 investigate and plan
 *   the last hours of light, 15+ lead the others.
 * - Interests pick the first mission, and it leaves something at the camp to keep.
 * - The school year moves the starting level; a child who does not read alone gets pictures and voice at any age.
 * There are no quiz screens: levels are noticed from what the child does (placement.ts).
 *
 * Real figures:
 * - Hand rule for daylight: each finger between the sun and the horizon is about 15 minutes, so a hand of 4 fingers is
 *   about an hour (US Forest Service / National Geographic outdoor guides).
 * - At sunset the sun is roughly in the west (exactly west only at the equinoxes), so north is to its right.
 * - Fire needs fuel, heat and oxygen (US National Park Service).
 */
import { h } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import { wait } from './mentor';
import { KID0, TAMO } from './people';
import { crateItem, insideCrate, stoneItem, signalItem, type Stage } from './placement';
import { shelterSpot, idx, N } from './world';
import { PETS, PET_NAMES, type Pet } from './animals';
import { FIND, type FindId, type KeepsakeKind } from './explore';
import { sfx } from './sfx';
import { dial, tapAll } from './act';
import type { StoryCtx } from './story';

const rng = () => new SeededRandom(randomSeed());

/* ====================================================================== the storm */
export async function stormOpening(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), t = ctx.terrain, bx = t.boat % N, bz = (t.boat / N) | 0, stage = ctx.stage();
  const storm = h('div.storm', h('div.rain'), h('div.storm-text'));
  ctx.root.append(storm);
  const line = storm.querySelector('.storm-text')!;
  let skipped = false;
  if (ctx.profile().sessions > 1) storm.append(h('button.ob-skip', { type: 'button', onclick: () => { skipped = true; } }, 'Skip ▸▸'));
  v.setSky(0.9);
  v.flyTo(15, 8, 9, 0);
  const lines = stage === 'helper'
    ? ['Big waves! Your little boat goes up and down.', 'Look for the lighthouse! Where is its light?', 'Oh no. The lighthouse is dark…']
    : ['Night. A storm. You steer for Hope Island.', 'Every boat finds its way here by one light.', 'Tonight it is dark.'];
  for (const s of lines) {
    if (skipped) break;
    line.textContent = s; ctx.mentor.speak(s); await wait(2600);
  }
  storm.classList.add('clear');
  v.setSky(0.25);
  v.flyTo(12, 12, 30, skipped ? 0 : 3000);
  await wait(skipped ? 300 : 3200);
  storm.remove();
  const p = ctx.profile(), pet = p.pet ?? { kind: 'dog' as Pet, name: PET_NAMES.dog }, kidAt = idx(bx, bz - 1);
  v.setPerson('kid', p.look ?? KID0, bx, bz - 1, [bx, bz - 4]);
  v.flyTo(bx, bz - 1, 7);
  await wait(skipped ? 200 : 1300);
  const kind = PETS.find((a) => a.id === pet.kind)!;
  v.setPet(pet.kind, t.boat);
  await ctx.mentor.say('tamo', `Something moves in the boat… It's ${pet.name}, your ${kind.name.toLowerCase()}! ${pet.name} made it through the storm too.`, ['Hug ' + pet.name + ' ▸']);
  await v.petWalk([idx(bx + 1, bz), idx(bx + 1, bz - 1)]);
  v.petJoy(); sfx.right();
  await wait(600);
  v.setPerson('tamo', TAMO, bx + 2, bz - 2, [bx, bz - 1]);
  v.flyTo(bx + 1, bz - 2, 8);
  await wait(900);
  v.wave('tamo');
  await ctx.mentor.say('tamo', stage === 'helper'
    ? `Hello! I'm Tamo. My boat broke too. You are ${p.nickname}! And who is this? ${pet.name}! Hello, ${pet.name}.`
    : `Hey! Are you all right? I'm Tamo, I build things. My boat hit the same rocks. No light, you see. You must be ${p.nickname}. And this is ${pet.name}?`);
  if (stage !== 'helper') await ctx.mentor.say('tamo', 'See the tower on the hill? That is the lighthouse. Somebody called Noor kept its lamp burning every night, for years. So why is it dark? And where is Noor?', ['We\'ll find out ▸']);
  ctx.setQuest({ ...ctx.quest(), at: kidAt });
  ctx.save({ ...ctx.profile(), step: 'explore' });
}

/* ====================================================================== the first mission, from the child's interests */
interface Mission { emoji: string; keep: KeepsakeKind; go: (easy: boolean, pet: string) => string; act: (ctx: StoryCtx) => Promise<{ line: string; colour?: string }> }
/** Tap things in the right order; a wrong tap just wobbles (stack the big stone first). */
function inOrder(ctx: StoryCtx, text: string, things: [string, string, number][]): Promise<boolean> {
  return new Promise((done) => {
    let next = 1, clean = true;
    const row = h('div.task-choices.three');
    for (const [e, name, n] of things) row.append(h('button.task-choice.big', { type: 'button', 'data-order': n, style: { fontSize: '1rem' }, onclick: (ev: Event) => {
      const b = ev.currentTarget as HTMLButtonElement;
      if (n !== next) { clean = false; sfx.hmm(); b.classList.remove('wob'); void b.offsetWidth; b.classList.add('wob'); return; }
      b.disabled = true; sfx.place(); next++;
      if (next > things.length) setTimeout(() => done(clean), 450);
    } }, h('span', e), ' ', name));
    ctx.mentor.say('tamo', text, [], h('div.mt-extra.col', row));
  });
}
const MISSIONS: Record<string, Mission> = {
  animals: { emoji: '🐾', keep: 'tracks', go: (_, pet) => `${pet} found tracks in the sand! You love animals. Let's follow them.`,
    act: async (ctx) => {
      const i = await ctx.mentor.say('tamo', 'Small round prints, no claws and no toes. Who walked here?', ['🐶 A dog', '🐦 A bird', '🫏 A donkey']);
      ctx.noticed('logic', i === 2);
      return { line: `${i === 2 ? 'Yes!' : 'Look closer: a dog leaves toes and claws, a bird leaves thin lines.'} Hoofs! A donkey lives on this island, all alone. We put out some water. Maybe one day it will trust us.` };
    } },
  machines: { emoji: '⚙️', keep: 'lamp', go: () => 'Something shiny came out of the wreck: a broken signal lamp! You like machines. Can we fix it?',
    act: async (ctx) => { const ok = await inOrder(ctx, 'Put it back together: the tank at the bottom, then the wick, then the glass.', [['🫙', 'Glass', 3], ['🛢️', 'Oil tank', 1], ['🧵', 'Wick', 2]]); ctx.noticed('logic', ok); return { line: 'It works! The wick drinks the oil, the flame burns the oil, and the glass keeps the wind out. We hang it at our camp.' }; } },
  plants: { emoji: '🌱', keep: 'figs', go: () => 'I smell something sweet over there. You know plants. Come and look!',
    act: async (ctx) => {
      const i = await ctx.mentor.say('tamo', 'Three plants. I am hungry! Which one do we take?', ['🟣 The figs we know', '🍄 The pretty mushrooms', '🔴 The red berries']);
      ctx.noticed('logic', i === 0);
      return { line: `${i === 0 ? 'Good choice.' : `${ctx.profile().pet?.name ?? 'Your friend'} pushes your hand away. Smart animal!`} We only eat plants we know for sure. We take the figs, and leave everything else.` };
    } },
  space: { emoji: '🚀', keep: 'sundial', go: () => 'The storm took my watch, and I don\'t know which way is north. You like the sky. Can the sun help us?',
    act: async (ctx) => {
      const i = await ctx.mentor.say('tamo', 'We put a stick in the sand. The sun is low now, and it sets in the west. Where does the shadow of the stick point?', ['⬅️ Towards the sun', '➡️ Away from the sun', '⬆️ Straight up']);
      ctx.noticed('logic', i === 1);
      return { line: 'Look: the shadow points away from the sun, so now it points east. We lay a stone at its tip. Every hour the shadow moves, and we add a stone. That is a clock made of sky!' };
    } },
  building: { emoji: '🧱', keep: 'cairn', go: () => 'If we walk into the woods, how do we find our camp again? You like building. Let\'s build a sign!',
    act: async (ctx) => { const ok = await inOrder(ctx, 'Stack the stones so the tower does not fall. Which goes first?', [['🪨', 'Middle stone', 2], ['🟤', 'Small stone', 3], ['⛰️', 'Big stone', 1]]); ctx.noticed('logic', ok); return { line: 'Heavy and wide at the bottom, light at the top. Walkers call it a cairn. We can see it from far away.' }; } },
  art: { emoji: '🎨', keep: 'flag', go: () => 'A piece of sail came to the beach. You like art. Our camp needs a flag!',
    act: async (ctx) => {
      const cols: [string, string][] = [['🔴 Red', '#D8483C'], ['🔵 Blue', '#3F74C9'], ['🟢 Green', '#4B9A4F'], ['🟡 Yellow', '#F0B429']];
      const i = await ctx.mentor.say('tamo', 'We can press colour from berries, leaves and clay. Which colour is ours?', cols.map((c) => c[0]));
      return { line: 'Beautiful! Now everybody can see who lives here.', colour: cols[i][1] };
    } },
};
/** The first interest with a mission; the pick order is the child's own. */
export const missionFor = (interests: string[]): string => interests.find((i) => i in MISSIONS) ?? 'building';

async function firstMission(ctx: StoryCtx): Promise<void> {
  if (ctx.quest().keepsake) return;
  const id = missionFor(ctx.profile().interests), ms = MISSIONS[id], m = ctx.mentor, pet = ctx.profile().pet?.name ?? 'Your friend', at = { x: 16, z: 19 };
  await m.say('tamo', `${ms.emoji} ${ms.go(ctx.easy(), pet)}`, ['Let\'s go ▸']);
  m.hide();
  ctx.goal(`${ms.emoji} Walk to the arrow`, at);
  await ctx.arrive(idx(at.x, at.z));
  ctx.goal(null, null);
  const r = await ms.act(ctx);
  ctx.setQuest({ ...ctx.quest(), keepsake: { kind: ms.keep, x: 14, z: 19, colour: r.colour } });
  ctx.view().setKeepsake(ctx.quest().keepsake!); ctx.view().petJoy(); sfx.right();
  await m.say('tamo', r.line, ['Next ▸']);
}

/* ====================================================================== crates from the wreck (reading, for those who read) */
async function openCrates(ctx: StoryCtx, rounds: number): Promise<void> {
  const m = ctx.mentor, R = rng();
  for (let k = 0; k < rounds; k++) {
    const lvl = ctx.level('reading'), it = crateItem(R, lvl), t0 = performance.now();
    const text = k ? `We also need ${it.ask}.` : `Crates from the wreck! The sea takes them back soon, so we open the right one first. We need ${it.ask}.`;
    const i = await new Promise<number>((done) => m.say('tamo', text, [], h('div.mt-extra.col', h('div.task-choices' + (lvl >= 4 ? '.wide' : '.three'), ...it.choices.map((c, j) =>
      h('button.task-choice.crate', { type: 'button', 'data-crate': j, onclick: () => done(j) }, lvl >= 4 ? c : c.toUpperCase()))))));
    ctx.noticed('reading', i === it.answer, performance.now() - t0);
    sfx.place();
    await m.say('tamo', `The lid creaks open… ${insideCrate(it.choices[i])} ${i === it.answer ? 'Exactly what we need!' : `Hm, not what we need now, but we keep it. The other one was "${it.choices[it.answer]}": ${insideCrate(it.choices[it.answer])}.`}`, ['Next ▸']);
  }
}

/* ====================================================================== planning the last light (11 and up) */
interface Job { id: string; emoji: string; name: string; min: number; must?: string }
const JOBS: Job[] = [
  { id: 'wood', emoji: '🌳', name: 'Find wood', min: 30, must: 'no wood, no shelter' },
  { id: 'water', emoji: '💧', name: 'Find fresh water', min: 30, must: 'we were thirsty all night' },
  { id: 'shelter', emoji: '⛺', name: 'Build a shelter', min: 45, must: 'we slept in the wind' },
  { id: 'hill', emoji: '⛰️', name: 'Climb to the lighthouse', min: 60 },
  { id: 'swim', emoji: '🌊', name: 'Dive for more crates', min: 40 },
  { id: 'fire', emoji: '🔥', name: 'Light a signal fire', min: 15, must: 'nobody could see us' },
];
/** Fits the plan in the light? `who` = one list for each person. Pure, for the tests. */
export function judgePlan(who: string[][], light: number): { late: number; missing: Job[]; ok: boolean } {
  const time = who.map((l) => l.reduce((a, id) => a + JOBS.find((j) => j.id === id)!.min, 0)), all = who.flat();
  const missing = JOBS.filter((j) => j.must && !all.includes(j.id)), late = Math.max(0, Math.max(...time) - light);
  return { late, missing, ok: !late && !missing.length };
}
/** Tap jobs onto the plan. One person: in or out. Two people: nobody, you, Tamo. */
function planBoard(ctx: StoryCtx, text: string, light: number, two: boolean): Promise<string[][]> {
  return new Promise((done) => {
    const at: Record<string, number> = {};
    const names = two ? ['You', 'Tamo'] : ['Together'];
    const list = h('div.pl-jobs'), cols = h('div.pl-cols');
    const draw = () => {
      list.replaceChildren(...JOBS.map((j) => h('button.pl-job', { type: 'button', 'data-job': j.id, 'data-who': at[j.id] ?? 0, onclick: () => { at[j.id] = ((at[j.id] ?? 0) + 1) % (names.length + 1); sfx.tap(); draw(); } },
        h('span', j.emoji), h('b', j.name), h('small', `${j.min} min`), at[j.id] ? h('i', two ? names[at[j.id] - 1] : '✓') : null)));
      cols.replaceChildren(...names.map((n, k) => { const mine = JOBS.filter((j) => at[j.id] === k + 1); return h('div.pl-col', h('b', n), h('div.pl-bar', ...mine.map((j) => h('span', { style: { width: `${(j.min / (light * 1.3)) * 100}%` } }, j.emoji)), h('em', { style: { left: `${100 / 1.3}%` } }))); }));
    };
    draw();
    ctx.mentor.say('tamo', text, [], h('div.mt-extra.col', list, cols, h('div.mt-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'plan-done', onclick: () => done(names.map((_, k) => JOBS.filter((j) => at[j.id] === k + 1).map((j) => j.id))) }, 'That\'s our plan ▸'))));
  });
}
async function planEvening(ctx: StoryCtx, stage: Stage): Promise<void> {
  const m = ctx.mentor, two = stage === 'planner', fingers = two ? 6 : 8, light = fingers * 15;
  await m.say('tamo', `Hold your hand up to the sun like this. Each finger between the sun and the sea is about 15 minutes of light. I count ${fingers} fingers.`, ['Got it ▸']);
  const plan = await planBoard(ctx, two ? 'I freeze when things go wrong. You decide who does what. The red line is sunset.' : 'What do we do before dark, and what waits until tomorrow? The red line is sunset.', light, two);
  const j = judgePlan(plan, light);
  ctx.noticed('logic', !j.missing.length); ctx.noticed('number', !j.late);
  await m.say('tamo', j.ok ? `${fingers} fingers are ${light} minutes, and your plan fits. Shelter, water, wood and fire first. The lighthouse has waited a long time. It can wait one more night.`
    : j.missing.length ? `Hm. Think about tonight without this: ${j.missing[0].name.toLowerCase()}. In the morning we would say: "${j.missing[0].must}". I put it back on our list.`
      : `${fingers} fingers are ${light} minutes, and this is ${j.late} minutes too much. We would be stumbling home in the dark. Let's leave something for tomorrow.`, ['Let\'s move ▸']);
}

/* ====================================================================== day 1 */
export async function firstDay(ctx: StoryCtx): Promise<void> {
  const m = ctx.mentor, stage = ctx.stage(), easy = ctx.easy(), pet = ctx.profile().pet?.name ?? 'your friend', q = ctx.quest();
  const fresh = !q.finds.includes('woods') && !q.finds.includes('stream') && !q.keepsake;
  if (fresh) {
    if (stage === 'helper') {
      await m.say('tamo', `${pet} is hungry. Me too! Look, my basket did not break.`, ['Open it ▸']);
      await tapAll(m, 'tamo', `Give one to everybody: you, me and ${pet}.`, [['🍎', 'For me'], ['🍎', 'For Tamo'], ['🍎', `For ${pet}`]]);
      await m.say('tamo', `One, two, three! Everybody has one. ${pet} says thank you.`, ['Yum ▸']);
    } else if (stage === 'builder') {
      await m.say('tamo', 'Quick! The waves are pulling our boats apart. Those planks are worth gold here.', ['Save them! ▸']);
      const n = await dial(m, 'tamo', 'How many planks do you take in one go? The next big wave is coming!', { icon: '🟫', min: 1, max: 9, start: 1, unit: 'planks', pictures: easy, live: (k) => (k > 5 ? 'Your arms: 😣' : k > 3 ? 'Your arms: 😀' : 'Your arms: 🙂'), go: '🏃 Run! ▸' });
      ctx.noticed('number', n >= 3 && n <= 5);
      await m.say('tamo', n > 5 ? `You drop half of them, and the wave takes two. We still saved ${n - 3}! Not too many, not too few: that is the trick.` : n < 3 ? `Safe and dry! But the sea got the rest. We saved ${n}. You are stronger than you think.` : `${n} planks, and you even beat the wave! They will be our door one day.`, ['Phew ▸']);
      if (!easy) await openCrates(ctx, 2);
    } else {
      await m.say('tamo', 'Before we run around: look at the beach. What does it tell us? You have good eyes.', ['Look around ▸']);
      const i = await m.say('tamo', 'I would sleep right here on the soft sand. See the line of dry seaweed up there, behind us? Is this a good place?',
        ['Yes, soft and flat', 'No: the sea comes up to that line', 'No: seaweed smells']);
      ctx.noticed('logic', i === 1);
      await m.say('tamo', `${i === 1 ? 'Right.' : 'Touch the sand: wet.'} The seaweed marks how high the water came last night. We camp above that line, near the trees, out of the wind.`, ['Clever ▸']);
      if (!easy) await openCrates(ctx, stage === 'planner' ? 1 : 2);
    }
    await firstMission(ctx);
    if (stage === 'engineer' || stage === 'planner') await planEvening(ctx, stage);
  } else if (!q.keepsake) await firstMission(ctx);

  const need: FindId[] = ['woods', 'stream'];
  const missing = () => need.filter((id) => !ctx.quest().finds.includes(id));
  if (missing().length) {
    await m.say('tamo', stage === 'helper' ? `Now ${pet} wants to show you something. Walk with the round pad, or tap the ground. Follow the arrow!`
      : `First ${stage === 'planner' ? 'on your list' : 'things first'}: wood for a shelter, and fresh water. Walk with the round pad, or tap the ground. ${pet} comes along until you say stay.`, ['Go! ▸']);
    m.hide();
    const show = () => {
      const left = missing(), help = easy ? left.map((id) => FIND[id])[0] : null;
      ctx.goal(left.length ? `Find: ${left.map((id) => (id === 'woods' ? '🌳 wood' : '💧 fresh water')).join(' · ')}` : null, help ? { x: help.x, z: help.z } : null);
    };
    show();
    for (const id of need) { await ctx.waitFinds([id]); show(); }
    ctx.goal(null, null);
  }
  if (!easy) {
    await m.say('tamo', 'Let\'s draw what we found, so we never get lost. North is always at the top.', ['🗺️ Our map']);
    m.hide();
    await ctx.openMap();
  }
  const spot = shelterSpot(ctx.terrain);
  await m.say('tamo', 'Back to the beach! We build our shelter between the woods and the water.', ['Walk back ▸']);
  m.hide();
  await ctx.walkKid(idx(spot.x - 1, spot.z + 2));
  ctx.save({ ...ctx.profile(), step: 'shelter' });
}

/* ====================================================================== shelter before dark: a lean-to */
// A lean-to: a ridge pole on two forked posts, branches leaned on it steeply (bushcraft guides lean them at about
// 60 degrees; grass thatch needs at least 45, FAO), then leaves and grass on top. 4 sections of n branches.
const PER_PART: Record<Stage, number> = { helper: 3, builder: 5, engineer: 6, planner: 8 };

export async function shelterBuild(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), m = ctx.mentor, p = ctx.profile(), stage = ctx.stage(), easy = ctx.easy(), n = PER_PART[stage];
  const spot = shelterSpot(ctx.terrain), logs = [0, 0, 0, 0];
  const show = (roof = false) => v.setShelter(spot, logs, n, roof);
  v.setPerson('kid', p.look ?? KID0, spot.x - 1, spot.z + 2, [spot.x, spot.z]);
  v.setPerson('tamo', TAMO, spot.x + 2, spot.z + 2, [spot.x, spot.z]);
  v.flyTo(spot.x + 1, spot.z + 1, 8);
  v.setSky(0.35, { x: spot.x + 2, z: spot.z + 2 });
  show();
  await m.say('tamo', 'A long pole between two forks, then branches leaning on it, steep like a slide. So the rain runs off. Watch, I do the first part.', ['Show me ▸']);
  m.hide();
  for (let i = 1; i <= n; i++) { logs[0] = i; show(); m.speak(String(i)); sfx.place(); await wait(easy ? 650 : 380); }

  if (easy) {
    for (const w of [1, 2, 3]) {
      for (;;) {
        const k = await dial(m, 'tamo', w === 1 ? 'Now you! Make your part the same as mine: no gaps.' : 'Great! And the next part.',
          { icon: '🪵', min: 0, max: n + 3, start: 0, pictures: true, live: (x) => { logs[w] = x; show(); return x > n ? '😮' : ''; }, go: 'Done ▸' });
        logs[w] = k; show();
        if (w > 1) ctx.noticed('number', k === n);
        if (k === n) { sfx.right(); break; }
        await m.say('tamo', k < n ? 'Whoosh! Feel the wind? There is a hole in the wall. Let\'s fill it.' : 'Oops, one rolls off! There is no room for so many. Take some away.', ['OK ▸']);
      }
    }
  } else {
    // The wall shows what was missing; the numbers are said only afterwards.
    const pegs = stage === 'builder' ? 0 : 2, need = 3 * n + pegs;
    let have = 0;
    for (let go = 0; have < need; go++) {
      const k = await dial(m, 'tamo', go ? 'Back to the woods before it is dark. How many more?' : `Three parts to go, all like mine.${pegs ? ' And 4 pegs to pin it down against the wind: one branch gives us 2.' : ''} We go to the woods once. How many branches do we bring?`,
        { icon: '🪵', min: 1, max: need + 8, start: 1, unit: 'branches', go: 'Carry them ▸' });
      m.hide();
      await v.walkPerson('kid', [spot.x - 1, spot.z + 2], [15, 17], 1, 700, 'log');
      if (!go) ctx.noticed('number', k >= need && k <= need + 2);
      have += k;
      for (let i = 1; i <= Math.min(3 * n, have); i++) { const w = 1 + Math.floor((i - 1) / n), c = i - (w - 1) * n; if (logs[w] >= c) continue; logs[w] = c; show(); sfx.tap(); await wait(90); }
      v.setSky(Math.min(0.65, 0.45 + go * 0.1), { x: spot.x + 2, z: spot.z + 2 });
      if (have < need) await m.say('tamo', have < 3 * n ? 'That is all of them… and I can still see the sea through the wall. Brr.' : 'The walls are closed! But nothing is left for the pegs, and the wind is waking up.', ['We need more ▸']);
      else {
        const over = have - need;
        await m.say('tamo', `${go ? 'Now it is closed!' : over ? 'Closed, all the way!' : 'Closed, and not one branch left over. You planned that in your head?'} 3 parts × ${n}${pegs ? ' + 2 for the pegs' : ''} = ${need}.${over ? ` The other ${over} go on the fire.` : ''}`, ['Next ▸']);
      }
    }
  }
  show(true);
  v.setSky(0.75, { x: spot.x + 2, z: spot.z + 2 });
  await m.say('tamo', `Leaves and dry grass on top, from the bottom up, like fish scales… Just in time! The sun is gone.${easy ? '' : ' A steep roof: rain slides off before it can soak in.'}`);
  ctx.save({ ...ctx.profile(), step: 'night' });
}

/* ====================================================================== the first night: the fire and Noor's signal */
export async function nightScene(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), m = ctx.mentor, spot = shelterSpot(ctx.terrain), p = ctx.profile(), stage = ctx.stage(), easy = ctx.easy();
  const camp = { x: spot.x + 2, z: spot.z + 2 };
  v.setShelter(spot, [1, 1, 1, 1], 1, true);
  v.setPerson('kid', p.look ?? KID0, spot.x + 2, spot.z + 3, [spot.x + 2, spot.z + 2]);
  v.setPerson('tamo', TAMO, spot.x + 3, spot.z + 2, [spot.x + 2, spot.z + 2]);
  v.petTo(idx(spot.x + 1, spot.z + 3));
  v.flyTo(spot.x + 2, spot.z + 2, 7);
  v.setSky(0.92);
  if (!ctx.quest().fireLit) {
    const good: [string, string][] = [['🪵', 'dry wood'], ['✨', 'a spark'], ['💨', 'air']], bad: [string, string][] = [['🌿', 'wet leaves'], ['🪨', 'a lid of stones']];
    const mix = stage === 'helper' ? good : [good[0], bad[0], good[1], bad[1], good[2]];
    await m.say('tamo', 'Now a signal fire! If somebody is out there tonight, our light is the only one they have.', ['Let\'s light it ▸']);
    for (let k = 0; ; k++) {
      const got = await tapAll(m, 'tamo', stage === 'helper' ? 'A fire needs three friends. Tap them all!' : 'Build it from three of these. What goes in?', mix, 3);
      const wrong = got.filter((g) => bad.some((b) => b[1] === g));
      if (!k && stage !== 'helper') ctx.noticed('logic', !wrong.length);
      if (!wrong.length) break;
      await m.say('tamo', wrong[0] === 'wet leaves' ? 'Pffff. Smoke, a lot of smoke, and no flame. The heat only dries the leaves.' : 'It glows… and it is gone. Under the stones the fire cannot breathe.', ['Try again ▸']);
    }
    v.setSky(1, camp); sfx.right();
    ctx.setQuest({ ...ctx.quest(), fireLit: true });
    ctx.learn('firetri');
    await m.say('tamo', `${easy ? 'Wood, a spark and air!' : 'Something to burn, heat to start it, air to feed it. Take one away and it dies: that is also how we put it out.'} ${(p.age ?? 8) < 12 ? 'In real life, only light a fire with a grown-up.' : 'In real life, clear the ground first and keep water close.'}`);
  }
  v.setSky(1, camp);
  // Noor's signal: short and long flashes, sent back over the sea
  const it = signalItem(rng(), Math.max(1, ctx.level('memory') - (easy ? 1 : 0))), flash = h('div.sg-flash');
  await m.say('tamo', `I kept this from the wreck: a small lamp. Somebody scratched a signal on it, and a name: Noor.${easy ? ' Watch!' : ' Short and long flashes. Watch, then send it out to sea.'}`, ['Show me ▸']);
  m.say('tamo', '💡 …', [], h('div.mt-extra.col', flash), { quiet: true });
  await wait(500);
  for (const f of it.route!) { flash.textContent = f; flash.classList.add('on'); sfx.tap(); await wait(f === '●' ? 350 : 950); flash.classList.remove('on'); flash.textContent = ''; await wait(300); }
  const sent = await new Promise<string[]>((done) => {
    const out: string[] = [], tray = h('div.task-pics.route');
    m.say('tamo', 'Now you.', [], h('div.mt-extra.col', tray, h('div.task-choices', ...[['●', 'short'], ['▬', 'long']].map(([f, name]) => h('button.task-choice.big', { type: 'button', 'data-flash': name, onclick: () => {
      if (out.length >= it.route!.length) return;
      out.push(f); tray.append(h('span', f)); sfx.tap();
      if (out.length === it.route!.length) setTimeout(() => done(out), 500);
    } }, h('span', f), ' ', name)))));
  });
  ctx.noticed('memory', sent.join() === it.route!.join());
  await m.say('tamo', `${sent.join() === it.route!.join() ? 'Just like the scratches.' : 'Close! And light is light.'} Hm. Up on the hill, nobody answers. The lighthouse stays dark.`, ['Good night, Noor ▸']);
  await m.say('tamo', `You did well today, ${p.nickname}. ${p.pet?.name ?? 'Your friend'} is already asleep. Tomorrow we follow the stream to the spring.`, ['☀️ Next morning']);
  v.setSky(0);
  ctx.save({ ...ctx.profile(), step: 'tasks2' });
}

/* ====================================================================== morning: Noor's marks on the wet stones */
export async function springStones(ctx: StoryCtx): Promise<void> {
  const m = ctx.mentor, easy = ctx.easy(), R = rng(), hops = easy ? 2 : 3;
  await m.say('tamo', `The spring! And look: somebody painted marks on the stones. ${easy ? 'Follow them!' : 'Noor again. The marked ones hold. The others are slippery.'}`, ['Hop! ▸']);
  for (let k = 0; k < hops; k++) {
    const lvl = easy ? 1 : ctx.level('logic'), it = stoneItem(R, lvl);
    const i = await new Promise<number>((done) => m.say('tamo', k ? 'And the next one?' : 'Which stone comes next?', [], h('div.mt-extra.col',
      h('div.task-pics.stones', ...it.seen!.map((x) => h('span', x)), h('span.q', '👣')),
      h('div.task-choices', ...it.choices.map((c, j) => h('button.task-choice.stone', { type: 'button', 'data-choice': j, onclick: () => done(j) }, c)))), { quiet: k > 0 }));
    ctx.noticed('logic', i === it.answer);
    if (i === it.answer) { sfx.place(); ctx.view().petJoy(); } else { sfx.pour(); await m.say('tamo', `Splash! Wet feet. The mark was ${it.choices[it.answer]}.`, ['Brr! ▸']); }
  }
  await m.say('tamo', 'Clean, cold water, straight out of the hill. We fill the pot, and at the camp we boil it for one minute. Whoever painted these stones wanted others to be safe.', ['Fill the pot ▸']);
  ctx.save({ ...ctx.profile(), step: 'report' });
}
