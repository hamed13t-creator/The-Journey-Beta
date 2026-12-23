/**
 * Story beta S4, the screens: choose how to bring water (channel, well, raised tank, dam for 11+), then the needs
 * director offers the Land path (clear the land, pick seeds, oxen plough) or the Sea path (tides, fishing, a raft).
 * Rules and real figures are in paths.ts.
 */
import { h } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import type { Mentor } from './mentor';
import type { Stage } from './placement';
import type { Problem } from './problems';
import type { Quest } from './explore';
import { sfx } from './sfx';
import {
  plansFor, wellDepth, pumpWorks, wellQuestion, channelQuestion, damQuestions, suggestPath, CROPS, cropFits, rowQuestion,
  tideQuestion, raftQuestion, SUCTION_MAX_M, type WaterPlan, type Path, type CropId,
} from './paths';
import type { Terrain } from './world';

export interface PathCtx {
  mentor: Mentor;
  root: HTMLElement;
  terrain: Terrain;
  stage: () => Stage;
  age: () => number;
  nick: () => string;
  interests: () => string[];
  season: () => 'rainy' | 'dry';
  quest: () => Quest;
  setQuest: (q: Quest) => void;
  ask: (p: Problem) => Promise<boolean>;
  level: (f: Problem['family']) => number;
  learn: (id: string) => void;
  say: (text: string) => void;
  /** Start placing a thing with the ghost (well, tank, field). */
  place: (kind: 'well' | 'tank' | 'field') => void;
  /** Enter channel mode (tap tiles from the stream toward the farm). */
  channelMode: () => void;
  setDam: () => void;
  /** Oxen plough the field; resolves when done. */
  plough: () => Promise<void>;
  setCrop: (c: CropId) => void;
  /** Walk the explorer to the fishing rocks. */
  toFishing: () => Promise<void>;
  /** Put the raft on the beach. */
  raftOn: () => void;
}

const sayExplain = async (m: Mentor, who: 'tamo' | 'mira', ok: boolean, p: Problem) => { await m.say(who, `${ok ? 'Yes! ' : 'Let\'s see: '}${p.explain}`, ['Next ▸']); };

/* ====================================================================== the water choice */
export function choicePage<T extends string>(root: HTMLElement, title: string, intro: string, cards: { id: T; emoji: string; name: string; lines: string[]; tag?: string }[], attr: string, read?: (t: string) => void): Promise<T> {
  return new Promise((done) => {
    // S5: ages 5-7 may not read yet, so the page is read aloud (and again with 🔊)
    const words = `${title.replace(/^\S+\s/, '')}. ${intro} ${cards.map((c) => c.name).join(', or ')}?`;
    if (read) read(words);
    const list = h('div.wp-cards');
    for (const c of cards) list.append(h('button.wp-card', { type: 'button', [attr]: c.id, onclick: () => { page.remove(); sfx.tap(); done(c.id); } },
      h('span.wp-emoji', c.emoji), h('strong', c.name), c.tag ? h('em.wp-tag', c.tag) : null, ...c.lines.map((l) => h('small', l))));
    const page = h('div.ob-page.wp-page', h('div.ob-card', h('div.row.between', h('h1', title), read ? h('button.ob-btn.wp-hear', { type: 'button', 'aria-label': 'Hear again', onclick: () => read(words) }, '🔊') : null), h('p.muted', intro), list));
    root.append(page);
  });
}

/** Read choice pages aloud for helpers (ages 5-7). */
const readFor = (c: PathCtx) => (c.stage() === 'helper' ? (t: string) => c.mentor.speak(t, 'mira') : undefined);

export async function waterIntro(c: PathCtx): Promise<void> {
  const m = c.mentor;
  await m.say('mira', `A roof over your head and a warm stove, ${c.nick()}! But carrying every bucket from the stream is hard work. Let's choose how to bring water closer for good.`, ['Show me ▸']);
  const plan = await choicePage<WaterPlan>(c.root, '💧 How do we bring water?', 'Each way is real, and each has a catch. Pick one: you can add others later.',
    plansFor(c.age()).map((p) => ({ id: p.id, emoji: p.emoji, name: p.name, lines: [`👍 ${p.good}`, `⚠️ ${p.hard}`] })), 'data-plan', readFor(c));
  c.setQuest({ ...c.quest(), water: plan });
  if (plan === 'well') {
    await m.say('tamo', 'A well! Choose a spot: tap 🪣 Well and put it where you think the water is. Not too close to the sea…', ['Choose a spot ▸']);
    c.place('well');
  } else if (plan === 'tank') {
    await m.say('tamo', 'A rain tank: rain from a roof runs into it. Put it right next to the old house or the hut, then we build its stand.', ['Place the tank ▸']);
    c.place('tank');
  } else if (plan === 'channel') {
    const p = channelQuestion(c.stage(), c.level('flow'), new SeededRandom(randomSeed()));
    if (p) await sayExplain(m, 'tamo', await c.ask(p), p);
    await m.say('tamo', 'Tap the ground right next to the stream to start digging, then tap tile by tile toward the farm. 💧 shows where water flows; ⬆️ means uphill, so it stops there.', ['Start digging ▸']);
    c.channelMode();
  } else await damScene(c);
}

/** After the well is placed: how deep is the water, and will the pump lift it? */
export async function wellDig(c: PathCtx, x: number, z: number): Promise<'moved' | 'pump' | 'bucket'> {
  const m = c.mentor, d = wellDepth(c.terrain, x, z);
  await m.say('tamo', 'We dig with the sides held up by stones and planks, so they can\'t fall in. (Real wells are dug by grown-ups only: it is dangerous work.)', ['Dig ▸']);
  if (d.salty) {
    await m.say('tamo', `Only ${d.m} m down there is water… taste it: salty! So close to the sea, sea water seeps into the ground. Let's dig further inland.`, ['Move it inland ▸']);
    c.learn('wells');
    return 'moved';
  }
  const p = wellQuestion(c.stage(), c.level('flow'), d.m, new SeededRandom(randomSeed()));
  if (p) await sayExplain(m, 'tamo', await c.ask(p), p);
  c.learn('wells');
  if (!pumpWorks(d.m)) {
    await m.say('tamo', `Water at ${d.m} m: deeper than ${SUCTION_MAX_M} m, so our hand pump can't lift it. A rope and bucket works at any depth: slower, but it works. Next time, a lower spot means a shallower well!`, ['Rope and bucket ▸']);
    c.setQuest({ ...c.quest(), waterDone: true });
    return 'bucket';
  }
  sfx.right();
  await m.say('tamo', `Clear, fresh water ${d.m} m down, and our hand pump lifts it easily. The cleanest water on the island, even in a drought!`, ['Pump! ▸']);
  c.setQuest({ ...c.quest(), waterDone: true });
  return 'pump';
}

export async function damScene(c: PathCtx): Promise<void> {
  const m = c.mentor;
  await m.say('tamo', 'A dam: a wall across the stream, so a pond fills behind it. Before we build, the physics.', ['OK ▸']);
  for (const p of damQuestions(c.stage(), c.level('flow'), new SeededRandom(randomSeed()))) await sayExplain(m, 'tamo', await c.ask(p), p);
  c.setDam(); sfx.place();
  c.setQuest({ ...c.quest(), waterDone: true });
  c.learn('dam');
  await m.say('tamo', 'Thick at the bottom, a spillway on top: our pond will hold water for the dry season. We still boil it before drinking.', ['Great ▸']);
}

/* ====================================================================== the needs director: Land or Sea */
export async function pathChoice(c: PathCtx): Promise<Path> {
  const m = c.mentor, tip = suggestPath(c.interests());
  await m.say('mira', 'Water is sorted. Now food: figs alone won\'t feed us all year. There are two ways, and you choose.', ['Show me ▸']);
  const path = await choicePage<Path>(c.root, '🧭 What next?', 'Both are good. The island grows the way you choose.', [
    { id: 'land', emoji: '🌱', name: 'The Land', lines: ['Clear a field, pick seeds, plough with oxen.', 'Plants, soil and seasons.'], tag: tip === 'land' ? 'You might like this' : undefined },
    { id: 'sea', emoji: '🌊', name: 'The Sea', lines: ['Read the tides, fish from the rocks, build a raft.', 'Tides, floating and boats.'], tag: tip === 'sea' ? 'You might like this' : undefined },
  ], 'data-path', readFor(c));
  c.setQuest({ ...c.quest(), path, pathStep: 0 });
  if (path === 'land') { await m.say('mira', 'The land! First, put a field somewhere flat and near water: tap 🥕 Field.', ['Place a field ▸']); c.place('field'); }
  return path;
}

/** Land: clear the stones, pick a crop that fits the season, rows by age, the oxen plough, then sow. */
export async function landStep(c: PathCtx): Promise<void> {
  const m = c.mentor, stg = c.stage(), season = c.season();
  if (stg === 'helper') {
    await new Promise<void>((done) => {
      let left = 4;
      const row = h('div.task-choices.three');
      for (let i = 0; i < 4; i++) row.append(h('button.task-choice.big', { type: 'button', 'data-stone': i, onclick: (e: Event) => { (e.currentTarget as HTMLButtonElement).disabled = true; sfx.tap(); if (--left === 0) setTimeout(done, 300); } }, '🪨'));
      m.say('mira', 'First we clear the stones so the roots can grow. Tap each stone to carry it away.', [], h('div.mt-extra.col', row));
    });
  } else await m.say('mira', 'First we clear the stones and pull the weeds, so the roots have room and the crop gets all the water.', ['Next ▸']);
  let crop: CropId;
  for (;;) {
    crop = await choicePage<CropId>(c.root, '🌱 Seed cards', `It is the ${season} season now. Read each card: which seed fits?`,
      (Object.keys(CROPS) as CropId[]).map((id) => ({ id, emoji: CROPS[id].emoji, name: CROPS[id].name, lines: [CROPS[id].card], tag: `Best in the ${CROPS[id].when === 'rainy' ? 'cool, rainy' : 'warm, dry'} season` })), 'data-crop', readFor(c));
    if (cropFits(crop, season)) break;
    await m.say('mira', `${CROPS[crop].name} would wait in the ground: ${CROPS[crop].when === 'dry' ? 'they need warmth, and now it is cool and rainy' : 'they want the cool, rainy months to grow'}. Let's pick a seed for this season, and plant that one later.`, ['Choose again ▸']);
  }
  const p = rowQuestion(stg, c.level('crop'));
  if (p) await sayExplain(m, 'mira', await c.ask(p), p);
  await m.say('mira', 'Now the heavy work: Oki lends us his two oxen. A wooden yoke joins them so they pull together, slow and strong. They plough the soil soft for the seeds.', ['Plough! ▸']);
  m.hide();
  await c.plough();
  c.setCrop(crop);
  c.setQuest({ ...c.quest(), pathStep: 2, food: Math.max(c.quest().food, 2) });
  c.learn('crops'); c.learn('workers');
  sfx.right();
  await m.say('mira', `${CROPS[crop].emoji} Sown! ${CROPS[crop].name} will grow with the water you bring. Thank the oxen: they get water, hay and a rest.`, ['Thank you, oxen ▸']);
}

/** Sea: tide times, fishing from the rocks (take only what we need), then a raft that floats. */
export async function seaStep(c: PathCtx): Promise<void> {
  const m = c.mentor, stg = c.stage(), q0 = c.quest();
  if ((q0.pathStep ?? 0) < 1) {
    await m.say('tamo', 'Fish bite best when the tide turns. The sea here rises and falls only a little, about 20 to 40 cm, twice a day.', ['Next ▸']);
    const p = tideQuestion(stg, c.level('tide'), new SeededRandom(randomSeed()));
    if (p) await sayExplain(m, 'tamo', await c.ask(p), p);
    m.hide();
    await c.toFishing();
    sfx.right();
    await m.say('tamo', 'A bite! 🐟 One fish for dinner. We keep only what we need, and put the small ones back so they can grow. (Fish from the rocks only with a grown-up, away from big waves.)', ['🐟 Into the basket']);
    c.setQuest({ ...c.quest(), pathStep: 1, food: Math.max(c.quest().food, 2) });
    c.learn('tides');
    return;
  }
  await m.say('tamo', 'Now a raft, to fish further out and one day visit other islands. Why does wood float?', ['Why? ▸']);
  const p = raftQuestion(stg, c.level('tide'));
  if (p) await sayExplain(m, 'tamo', await c.ask(p), p);
  else await m.say('tamo', 'Wood is lighter than water, so it floats. Lots of logs together can carry us!', ['Build it ▸']);
  c.raftOn(); sfx.place();
  c.setQuest({ ...c.quest(), pathStep: 2 });
  c.learn('float');
  await m.say('tamo', 'Five logs tied with our rope, a mast and a paddle: our raft! We always wear something that floats and stay close to the shore.', ['Hooray ▸']);
}
