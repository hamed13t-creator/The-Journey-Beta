/**
 * Story beta S3, the scenes around the camp: breakfast (gentle needs), making rope and a stone axe,
 * Dusty the donkey joining, the animal friend's farm job, and sun hats when the dry season starts.
 * Rules and real figures are in tools.ts.
 */
import { h } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import type { Mentor } from './mentor';
import { wait } from './mentor';
import type { Stage } from './placement';
import type { Problem } from './problems';
import type { Quest } from './explore';
import type { Pet } from './animals';
import { sfx } from './sfx';
import { toolQuestion, donkeyQuestion, nextTool, TOOL_INFO, PET_JOB, HAT_BRIM_CM, DONKEY_MAX_KG, type ToolId } from './tools';

export interface CampCtx {
  mentor: Mentor;
  stage: () => Stage;
  age: () => number;
  nick: () => string;
  pet: () => { kind: Pet; name: string } | undefined;
  quest: () => Quest;
  setQuest: (q: Quest) => void;
  ask: (p: Problem) => Promise<boolean>;
  level: () => number;
  learn: (id: string) => void;
  day: () => number;
  donkeyOn: () => void;
  petJoy: () => void;
  /** The pet runs round these tiles (the goat pen). */
  petRound: (tiles: number[]) => Promise<void>;
  say: (text: string) => void;
}

/** Tap the right things (helpers): each tap greys the button; done when all are tapped. */
function taps(m: Mentor, text: string, things: [string, string][]): Promise<void> {
  return new Promise((done) => {
    let left = things.length;
    const row = h('div.task-choices.three');
    for (const [e, name] of things) row.append(h('button.task-choice.big', { type: 'button', 'data-tap': name, onclick: (ev: Event) => {
      (ev.currentTarget as HTMLButtonElement).disabled = true; sfx.tap(); m.speak(name);
      if (--left === 0) setTimeout(done, 400);
    } }, h('span', e), ' ', name));
    m.say('tamo', text, [], h('div.mt-extra.col', row));
  });
}

/* ---------------------------------------------------------------- breakfast */
export async function breakfast(c: CampCtx): Promise<void> {
  const q = c.quest(), m = c.mentor, figs = q.finds.includes('figs'), water = q.finds.includes('stream') || q.finds.includes('spring');
  const first = !q.fedDay;
  c.setQuest({ ...q, fedDay: c.day(), food: figs ? Math.max(q.food, 1) : q.food, boiled: q.boiled || water });
  if (!first) { c.say(figs ? '🍇 Breakfast: figs and boiled water. Ready to work!' : '🍪 Breakfast: the last biscuits from the boat. We need to find food!'); return; }
  if (c.stage() === 'helper') {
    await taps(m, figs ? 'Good morning! First breakfast: tap the figs and the water pot. Work is easier on a full tummy.' : 'Good morning! First breakfast: tap the biscuits and the water pot.',
      [[figs ? '🍇' : '🍪', figs ? 'figs' : 'biscuits'], ['🫖', 'water']]);
    await m.say('tamo', 'Yum! We boiled the stream water, so it is safe to drink.', ['Let\'s work ▸']);
    return;
  }
  await m.say('tamo', `Good morning! Breakfast before work: ${figs ? 'ripe figs from the fig trees' : 'the last biscuits from the boat (we must find food soon)'}, and stream water boiled for 1 minute so it is safe. ${figs ? 'Only eat fruit you know: some wild plants are poisonous.' : ''}`, ['Let\'s work ▸']);
}

/* ---------------------------------------------------------------- tools */
export async function makeTool(c: CampCtx, tool: ToolId): Promise<void> {
  const m = c.mentor, stg = c.stage(), info = TOOL_INFO[tool];
  if (tool === 'rope') {
    await m.say('tamo', 'Before we go: our reed bundles keep falling apart. Let\'s make rope! We strip long fibres from palm leaves and twist them together.', ['Show me ▸']);
    if (stg === 'helper') await taps(m, 'Twist, twist, twist! Tap three times to twist the three strands.', [['🌿', 'one'], ['🌿', 'two'], ['🌿', 'three']]);
  } else {
    await m.say('tamo', 'Today we make a stone axe: a sharp stone from the rocks, a strong stick for the handle, and our rope to tie them tight.', ['Show me ▸']);
    if (stg === 'helper') await taps(m, 'Tap the stone, the stick and the rope to make the axe.', [['🪨', 'stone'], ['🪵', 'stick'], ['🪢', 'rope']]);
  }
  const p = toolQuestion(tool, stg, c.level(), new SeededRandom(randomSeed()));
  if (p) { const ok = await c.ask(p); await m.say('tamo', `${ok ? 'Yes! ' : 'Let\'s see: '}${p.explain}`, ['Next ▸']); }
  const q = c.quest();
  c.setQuest({ ...q, tools: Math.max(q.tools, tool === 'rope' ? 1 : 2) });
  c.learn(tool);
  sfx.right();
  await m.say('tamo', `${info.emoji} We made a ${info.name.toLowerCase()}! ${info.gain}.${tool === 'axe' ? (c.age() < 12 ? ' In real life, only use an axe with a grown-up.' : ' Real axes: chop away from your legs and keep everyone at least two axe lengths away.') : ''}`, ['Great ▸']);
}

/* ---------------------------------------------------------------- Dusty the donkey */
export async function meetDonkey(c: CampCtx): Promise<void> {
  const m = c.mentor, stg = c.stage();
  await m.say('tamo', 'Look who is eating grass by the woods! A donkey, all alone. She must have come from a wreck long ago. Our new rope makes a halter… gently… she follows us!', ['Hello! ▸']);
  c.donkeyOn(); c.petJoy(); sfx.right();
  c.setQuest({ ...c.quest(), donkey: true });
  await m.say('mira', `Let's call her Dusty. A donkey can carry our loads, but a fair load only: no more than about ${DONKEY_MAX_KG} kg for a fit donkey, balanced on both sides. And she needs water and rest like us.`, ['Next ▸']);
  const p = donkeyQuestion(stg, c.level(), new SeededRandom(randomSeed()));
  if (p) { const ok = await c.ask(p); await m.say('mira', `${ok ? 'Exactly. ' : ''}${p.explain}`, ['Next ▸']); }
  c.learn('donkey');
}

/**
 * What happens before the day's gathering: breakfast first, then at most one camp event, in story order:
 * rope (2nd day) and Dusty right after it (the rope becomes her halter), then the stone axe.
 */
export async function morning(c: CampCtx, worked: boolean): Promise<void> {
  if (c.quest().fedDay !== c.day()) await breakfast(c);
  if (!worked) return;                                     // the first day of work: no tools yet
  const q = c.quest(), t = nextTool(q.tools);
  if (t === 'rope') { await makeTool(c, 'rope'); if (!c.quest().donkey) await meetDonkey(c); return; }
  if (!q.donkey && q.tools >= 1) { await meetDonkey(c); return; }
  if (t === 'axe') await makeTool(c, 'axe');
}

/* ---------------------------------------------------------------- the animal friend's job */
export async function petJob(c: CampCtx, pen: number[]): Promise<void> {
  const pet = c.pet(); if (!pet) return;
  const job = PET_JOB[pet.kind];
  await c.mentor.say('mira', `Watch ${pet.name}…`, ['👀 ▸']);
  c.mentor.hide();
  await c.petRound(pen);
  c.petJoy();
  await wait(400);
  await c.mentor.say('mira', `${job.title}! ${job.say(pet.name)}`, ['Good job, ' + pet.name + ' ▸']);
  c.setQuest({ ...c.quest(), petJob: true });
  c.learn('workers');
}

/* ---------------------------------------------------------------- weather clothes */
export async function sunHat(c: CampCtx): Promise<void> {
  const m = c.mentor;
  await m.say('mira', `The sun is strong in the dry season. I wove us hats from palm leaves, with a wide brim, about ${HAT_BRIM_CM} cm all round, to shade your face, ears and neck. Drink water often too!`, ['👒 Put it on']);
  c.setQuest({ ...c.quest(), clothes: [...(c.quest().clothes ?? []), 'sunhat'] });
  c.learn('sunhat');
}
