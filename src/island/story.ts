/**
 * Phase 1, milestone 2: onboarding. Parent setup -> child profile (nickname, avatar, interests) -> storm opening ->
 * shelter before dark with Tamo (he shows, you build together, then alone) -> placement tasks at dusk -> night ->
 * placement tasks in the morning -> starting point set, Mira arrives, free building opens.
 */
import { h, clear } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import type { IslandView } from './view';
import { Mentor, wait } from './mentor';
import { LOOKS, KID0, TAMO, MIRA, normLook, snap, type Look } from './people';
import { cleanNickname, grownUpQuestion, INTERESTS, type Profile } from './profile';
import { startTask, nextItem, answer, isRight, startPoint, stageForAge, STAGE_NAME, type TaskId, type Item, type Stage } from './placement';
import { shelterSpot, idx, N, type Terrain } from './world';
import { PETS, PET_NAMES, type Pet } from './animals';
import { FIND, type FindId, type Quest } from './explore';
import { sfx } from './sfx';
import type { Problem } from './problems';

export interface StoryCtx {
  root: HTMLElement;          // full-screen layer for pages (parent setup, profile)
  view: () => IslandView;
  terrain: Terrain;
  mentor: Mentor;
  profile: () => Profile;
  save: (p: Profile) => void;
  /** The night-1 lean-to stays on the island (it becomes the woodshed). */
  leantoAt: (x: number, z: number) => void;
  quest: () => Quest;
  setQuest: (q: Quest) => void;
  /** Walk the explorer (and the pet) to a tile; fog clears and finds are announced on the way. */
  walkKid: (tile: number) => Promise<void>;
  /** Resolves when all these places have been found (the child walks freely meanwhile). */
  waitFinds: (ids: FindId[]) => Promise<void>;
  /** The small goal line at the top ("Find: wood, water"), and an arrow over a place for helpers. */
  goal: (text: string | null, at?: { x: number; z: number } | null) => void;
  /** Open the map; with a question when asked. */
  openMap: (question: boolean) => Promise<void>;
  /** Ask a problem in the mentor bubble and log the answer. */
  ask: (p: Problem) => Promise<boolean>;
  /** Add a Field Journal card. */
  learn: (id: string) => void;
}

/* ====================================================================== parent setup */
export function parentSetup(ctx: StoryCtx): Promise<void> {
  return new Promise((done) => {
    const p = ctx.profile(), q = grownUpQuestion();
    const page = h('div.ob-page');
    const gateIn = h('input.ob-input', { type: 'number', inputmode: 'numeric', 'aria-label': 'Answer' }) as HTMLInputElement;
    const gateMsg = h('p.muted.small');
    const gate = h('div.ob-card',
      h('h1', 'The Journey'),
      h('p', 'A living island where children learn by building, farming and fixing things.'),
      h('h2', 'Grown-ups first'),
      h('p', `Please answer: what is ${q.text}?`),
      h('div.row', gateIn, h('button.ob-btn.go', { type: 'button', onclick: () => {
        if (Number(gateIn.value) === q.answer) { clear(page); page.append(form()); } else gateMsg.textContent = 'Not quite. This part is for a parent or guardian.';
      } }, 'Continue')), gateMsg);
    page.append(gate);
    ctx.root.append(page);

    function form(): HTMLElement {
      let age = p.age ?? 0;
      const ages = h('div.ob-chips');
      for (let a = 5; a <= 20; a++) ages.append(h('button.ob-chip', { type: 'button', 'data-age': a, 'aria-pressed': String(a === age), onclick: (e: Event) => {
        age = a; ages.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); check();
      } }, String(a)));
      const grade = h('select.ob-input', { 'aria-label': 'School year' },
        ...['', 'Not in school yet', 'Kindergarten', ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`), 'College or work'].map((g) => h('option', { value: g, selected: g === (p.grade ?? '') }, g || 'Prefer not to say'))) as HTMLSelectElement;
      const reads = h('select.ob-input', { 'aria-label': 'Reads alone' },
        h('option', { value: 'unsure' }, 'Not sure'), h('option', { value: 'yes', selected: p.readsAlone === 'yes' }, 'Yes'), h('option', { value: 'no', selected: p.readsAlone === 'no' }, 'Not yet')) as HTMLSelectElement;
      const mins = h('select.ob-input', { 'aria-label': 'Daily play time' },
        ...[10, 15, 20, 30, 45, 60, 0].map((m) => h('option', { value: m, selected: m === p.limitMin }, m ? `${m} minutes a day` : 'No limit'))) as HTMLSelectElement;
      const agree = h('input', { type: 'checkbox', id: 'ob-agree' }) as HTMLInputElement;
      const go = h('button.ob-btn.go', { type: 'button', disabled: true, onclick: () => {
        ctx.save({ ...ctx.profile(), age, grade: grade.value || undefined, readsAlone: reads.value as Profile['readsAlone'], limitMin: Number(mins.value), consentAt: new Date().toISOString(), step: 'profile' });
        page.remove(); done();
      } }, 'Next: your child makes their explorer') as HTMLButtonElement;
      const check = () => { go.disabled = !(age && agree.checked); };
      agree.addEventListener('change', check);
      return h('div.ob-card',
        h('h1', 'Set up for your child'),
        h('h2', 'Age'), h('p.muted.small', 'The island and its problems grow with the child, from 5 to 20.'), ages,
        h('label.ob-field', 'School year (optional) ', grade),
        h('label.ob-field', 'Reads on their own ', reads),
        h('label.ob-field', 'Play time ', mins),
        h('h2', 'Privacy'),
        h('ul.ob-list',
          h('li', 'Everything stays on this device. No account, no real name, no ads, no tracking.'),
          h('li', 'Your child picks a nickname. The age and notes above stay on this phone and are never sent anywhere.'),
          h('li', 'Mentors speak with the phone\'s own voice. No AI service is used in this version.'),
          h('li', 'The parent area (👪) shows progress and lets you change settings or delete everything.'),
          h('li', 'This is a test version. Please tell the team what your child liked and did not like.')),
        h('label.ob-check', agree, ' I am this child\'s parent or guardian and I agree.'),
        go);
    }
  });
}

/* ====================================================================== child profile */
const PARTS: [keyof Look & string, string][] = [['skin', 'Skin'], ['hair', 'Hair'], ['hc', 'Hair colour'], ['top', 'Top'], ['tc', 'Top colour'], ['bottom', 'Bottom'], ['bc', 'Bottom colour'], ['hat', 'Hat'], ['glasses', 'Glasses']];
const LABEL: Record<string, string> = { none: 'None', tunic: 'Explorer tunic', ranger: 'Ranger coat', buns: 'Buns', pony: 'Ponytail', tee: 'T-shirt', stripes: 'Stripes', abaya: 'Abaya', band: 'Headband', headphones: 'Headphones', sun: 'Sunglasses' };
const nice = (v: string) => LABEL[v] ?? v[0].toUpperCase() + v.slice(1);

export function profileSetup(ctx: StoryCtx): Promise<void> {
  return new Promise((done) => {
    const p = ctx.profile();
    let look: Look = normLook(p.look ?? KID0);
    const picks = new Set(p.interests);
    const page = h('div.ob-page');
    const name = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', placeholder: 'e.g. Sky, Kiki, Zed', value: p.nickname ?? '', 'aria-label': 'Nickname' }) as HTMLInputElement;
    const nameMsg = h('p.small.muted', 'A nickname, not your real name.');
    const preview = h('img.ob-avatar', { alt: 'Your explorer' }) as HTMLImageElement;
    const draw = () => { const u = snap(look, { frame: 'full', w: 150, h: 210, ry: 0.35 }); if (u) preview.src = u; };
    const tabs = h('div.ob-tabs'), opts = h('div.ob-chips.ob-opts');
    let part: keyof Look & string = 'skin';
    const showPart = () => {
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === part)));
      clear(opts);
      for (const v of LOOKS[part]) {
        const isColour = v.startsWith('#');
        opts.append(h('button.ob-chip' + (isColour ? '.sw' : ''), { type: 'button', 'aria-pressed': String(look[part] === v), 'aria-label': isColour ? `colour ${v}` : nice(v), style: isColour ? { background: v } : undefined,
          onclick: () => { look = normLook({ ...look, [part]: v }); showPart(); draw(); } }, isColour ? '' : nice(v)));
      }
    };
    for (const [k, label] of PARTS) tabs.append(h('button.ob-tab', { type: 'button', 'data-part': k, onclick: () => { part = k; showPart(); } }, label));
    const interests = h('div.ob-chips');
    for (const [id, emoji] of INTERESTS) interests.append(h('button.ob-chip.big', { type: 'button', 'data-interest': id, 'aria-pressed': String(picks.has(id)), onclick: (e: Event) => {
      const b = e.currentTarget as HTMLElement;
      if (picks.has(id)) picks.delete(id); else if (picks.size < 3) picks.add(id);
      b.setAttribute('aria-pressed', String(picks.has(id))); check();
    } }, h('span', emoji), nice(id)));
    let pet: Pet | null = p.pet?.kind ?? null;
    const petName = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', value: p.pet?.name ?? '', placeholder: 'Name your friend', 'aria-label': 'Pet name' }) as HTMLInputElement;
    const pets = h('div.ob-chips');
    for (const a of PETS) pets.append(h('button.ob-chip.big.pet', { type: 'button', 'data-pet': a.id, 'aria-pressed': String(pet === a.id), onclick: () => {
      pet = a.id; pets.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.pet === a.id)));
      if (!petName.value.trim() || Object.values(PET_NAMES).includes(petName.value.trim())) petName.value = PET_NAMES[a.id];
      petCare.textContent = a.care; check();
    } }, h('span', a.emoji), a.name));
    const petCare = h('p.small.muted', 'Your friend will be with you from the first day. Friends need care too.');
    const go = h('button.ob-btn.go', { type: 'button', disabled: true, onclick: () => {
      const nick = cleanNickname(name.value);
      if (!nick) { nameMsg.textContent = 'Use 2 to 12 letters or numbers.'; return; }
      const pn = cleanNickname(petName.value) ?? PET_NAMES[pet!];
      ctx.save({ ...ctx.profile(), nickname: nick, look, interests: [...picks], pet: { kind: pet!, name: pn }, step: 'story' });
      page.remove(); done();
    } }, 'Start the adventure ▸') as HTMLButtonElement;
    const check = () => { go.disabled = !(name.value.trim().length >= 2 && picks.size >= 1 && pet); };
    name.addEventListener('input', check);
    page.append(h('div.ob-card',
      h('h1', 'Make your explorer'),
      h('label.ob-field', 'Your nickname ', name), nameMsg,
      h('div.ob-maker', preview, h('div.ob-maker-side', tabs, opts, h('button.ob-btn', { type: 'button', onclick: () => {
        const r = new SeededRandom(randomSeed()), L: Record<string, string> = {};
        for (const k of Object.keys(LOOKS)) L[k] = LOOKS[k][r.range(0, LOOKS[k].length - 1)];
        look = normLook({ ...L, extra: 'none', hat: r.range(0, 2) ? 'none' : L.hat, glasses: r.range(0, 2) ? 'none' : L.glasses }); showPart(); draw();
      } }, '🎲 Surprise me'))),
      h('h2', 'What do you like? Pick up to 3'), interests,
      h('h2', 'Do you like animals? Which one will be your friend?'), pets, petCare, h('label.ob-field', 'Its name ', petName),
      go));
    ctx.root.append(page);
    showPart(); draw(); check();
  });
}

/* ====================================================================== storm opening */
export async function stormOpening(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), t = ctx.terrain, bx = t.boat % N, bz = (t.boat / N) | 0;
  const storm = h('div.storm', h('div.rain'), h('div.storm-text'));
  ctx.root.append(storm);
  const line = storm.querySelector('.storm-text')!;
  const skip = h('button.ob-skip', { type: 'button', onclick: () => { skipped = true; } }, 'Skip ▸▸');
  let skipped = false;
  if (ctx.profile().sessions > 1) storm.append(skip);
  v.setSky(0.55);
  v.flyTo(bx, bz + 6, 7, 0);
  for (const s of ['A storm. Wind. Waves.', 'Your little boat is thrown onto a beach…', '…of an island no one lives on.']) {
    if (skipped) break;
    line.textContent = s; ctx.mentor.speak(s); await wait(2600);
  }
  storm.classList.add('clear');
  v.setSky(0.25);
  v.flyTo(12, 12, 30, skipped ? 0 : 3200);
  await wait(skipped ? 300 : 3400);
  storm.remove();
  const p = ctx.profile(), pet = p.pet ?? { kind: 'dog' as Pet, name: PET_NAMES.dog }, kidAt = idx(bx, bz - 1);
  v.setPerson('kid', p.look ?? KID0, bx, bz - 1, [bx, bz - 4]);
  v.flyTo(bx, bz - 1, 7);
  await wait(skipped ? 200 : 1300);
  // the animal friend climbs out of the boat
  const kind = PETS.find((a) => a.id === pet.kind)!;
  v.setPet(pet.kind, t.boat);
  await ctx.mentor.say('tamo', `Something moves in the boat… It's ${pet.name}, your ${kind.name.toLowerCase()}! ${pet.name} made it through the storm too.`, ['Hug ' + pet.name + ' ▸'], undefined, { quiet: false });
  await v.petWalk([idx(bx + 1, bz), idx(bx + 1, bz - 1)]);
  v.petJoy(); sfx.right();
  await wait(600);
  v.setPerson('tamo', TAMO, bx + 2, bz - 2, [bx, bz - 1]);
  v.flyTo(bx + 1, bz - 2, 8);
  await wait(900);
  v.wave('tamo');
  await ctx.mentor.say('tamo', `Hello! Are you all right? I'm Tamo, I build things. My boat broke in the storm too. You must be ${p.nickname}, and who is this? ${pet.name}! Hello, ${pet.name}.`);
  ctx.setQuest({ ...ctx.quest(), at: kidAt });
  ctx.save({ ...ctx.profile(), step: 'explore' });
}

/* ====================================================================== day 1: explore before dark */
export async function exploreDay1(ctx: StoryCtx): Promise<void> {
  const m = ctx.mentor, stage = stageForAge(ctx.profile().age ?? 8), pet = ctx.profile().pet?.name ?? 'your friend';
  await m.say('tamo', 'Five things keep us alive on an island: shelter, water, food, fire and tools. Look at the board at the top: it shows how we are doing.', ['I see it ▸']);
  const need: FindId[] = ['woods', 'stream'];
  const missing = () => need.filter((id) => !ctx.quest().finds.includes(id));
  if (missing().length) {
    await m.say('tamo', `The sun is going down. Before dark we need wood for a shelter and fresh water. Tap the ground to walk, and ${pet} will follow. I'll wait by the beach.`, ['Let\'s explore ▸']);
    m.hide();
    const show = () => {
      const left = missing();
      const help = stage === 'helper' ? left.map((id) => FIND[id])[0] : null;
      ctx.goal(left.length ? `Find: ${left.map((id) => (id === 'woods' ? '🌳 wood' : '💧 fresh water')).join(' · ')}` : null, help ? { x: help.x, z: help.z } : null);
    };
    show();
    for (const id of need) { await ctx.waitFinds([id]); show(); }
    ctx.goal(null, null);
  }
  // the first map, drawn from what we saw
  await m.say('tamo', 'Let\'s draw what we found on a map, so we never get lost. North is always at the top.', ['🗺️ Open the map']);
  m.hide();
  await ctx.openMap(true);
  const spot = shelterSpot(ctx.terrain);
  await m.say('tamo', 'Now back to the beach: we build our shelter there, near the woods and not too far from the water.', ['Walk back ▸']);
  m.hide();
  await ctx.walkKid(idx(spot.x - 1, spot.z + 2));
  ctx.save({ ...ctx.profile(), step: 'shelter' });
}

/* ====================================================================== shelter before dark: a lean-to */
// A lean-to: a ridge pole on two forked posts, branches leaned on it steeply (bushcraft guides lean them at about
// 60 degrees; grass thatch needs at least 45, FAO), then leaves and grass on top. 4 sections of n branches.
const LOGS_PER_WALL: Record<Stage, number> = { helper: 3, builder: 5, engineer: 6, planner: 8 };

export async function shelterBuild(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), m = ctx.mentor, p = ctx.profile(), stage = stageForAge(p.age ?? 8), n = LOGS_PER_WALL[stage];
  const spot = shelterSpot(ctx.terrain), logs = [0, 0, 0, 0];
  const show = (roof = false) => v.setShelter(spot, logs, n, roof);
  v.setPerson('kid', p.look ?? KID0, spot.x - 1, spot.z + 2, [spot.x, spot.z]);
  v.setPerson('tamo', TAMO, spot.x + 2, spot.z + 2, [spot.x, spot.z]);
  v.flyTo(spot.x + 1, spot.z + 1, 8);
  v.setSky(0.3, { x: spot.x + 2, z: spot.z + 2 });
  show();

  // 1. Tamo shows
  await m.say('tamo', `It's late, so tonight we build a lean-to: quick and dry. I tied a long pole between two forked posts. Now we lean branches on it, steep like a slide, so the rain runs off. It has 4 parts, and each part needs ${n} branches. Watch me do the first part, and count with me.`);
  for (let i = 1; i <= n; i++) {
    logs[0] = i; show();
    m.say('tamo', `${i}…`, [], undefined, { quiet: true }); m.speak(String(i));
    await wait(750);
  }
  v.setSky(0.4);
  await m.say('tamo', `${n} branches. The first part is done!`);

  // 2. together
  await new Promise<void>((done) => {
    const carry = h('button.mt-btn.go.big', { type: 'button', 'data-act': 'carry', onclick: () => {
      logs[1]++; show(); m.speak(String(logs[1]));
      count.textContent = `${logs[1]} of ${n}`;
      if (logs[1] >= n) done();
    } }, '🪵 Carry a branch');
    const count = h('p.mt-count', `0 of ${n}`);
    m.say('tamo', 'Now we build the second part together. Tap to carry a branch. I will count.', [], h('div.mt-extra', count, carry));
  });
  v.setSky(0.5);
  await m.say('tamo', `That's ${n}! Part two is done. You are a real builder.`);

  // 3. alone
  if (stage === 'helper') {
    for (const w of [2, 3]) {
      await m.say('tamo', `Now you build part ${w + 1} alone. Lean ${n} branches, then press Done.`, ['OK ▸']);
      for (;;) {
        await new Promise<void>((done) => {
          const carry = h('button.mt-btn.big', { type: 'button', 'data-act': 'carry', onclick: () => { logs[w]++; show(); } }, '🪵 Carry a branch');
          const back = h('button.mt-btn', { type: 'button', 'data-act': 'back', onclick: () => { logs[w] = Math.max(0, logs[w] - 1); show(); } }, '↩ Take one off');
          const fin = h('button.mt-btn.go', { type: 'button', 'data-act': 'done', onclick: () => done() }, '✓ Done');
          m.say('tamo', `Part ${w + 1}: ${n} branches.`, [], h('div.mt-extra', back, carry, fin));
        });
        if (logs[w] === n) { await m.say('tamo', `Yes! ${n} branches, no gaps.`); break; }
        if (logs[w] < n) await m.say('tamo', `Look, there is a gap: the rain would come in there. Count the branches with me: you put ${logs[w]}. A part needs ${n}. Add more!`, ['Try again ▸']);
        else { await m.say('tamo', `Too many: they push into the next part and slide off. You put ${logs[w]}, a part needs ${n}. Take some off!`, ['Try again ▸']); }
      }
    }
  } else {
    const roofLogs = stage === 'builder' ? 0 : 2;
    const right = 2 * n + roofLogs;
    const ask = stage === 'builder'
      ? `Parts three and four still need ${n} branches each. How many branches do we carry from the woods?`
      : `Parts three and four still need ${n} branches each. We also need 4 pegs to hold the branches down in the wind, and we cut 2 pegs from one branch. How many branches do we carry?`;
    for (let tries = 0; ; tries++) {
      const rng = new SeededRandom(n * 13 + tries);
      const choices = [...new Set([right, right - n, right + 2, roofLogs ? 2 * n + 4 : 2 * n - 2, n + 2].filter((x) => x > 0))].slice(0, 4);
      for (let i = choices.length - 1; i > 0; i--) { const j = rng.range(0, i); [choices[i], choices[j]] = [choices[j], choices[i]]; }
      const pick = choices[await m.say('tamo', ask, choices.map(String))];
      if (pick === right) {
        for (let i = 1; i <= n; i++) { logs[2] = i; logs[3] = i; show(); await wait(220); }
        await m.say('tamo', `${right} branches, exactly right. ${roofLogs ? `${n} + ${n} for the two parts, and 2 branches make the 4 pegs.` : `${n} + ${n} = ${right}.`} Great planning!`);
        break;
      }
      const forWalls = Math.min(pick, 2 * n);
      logs[2] = Math.min(n, forWalls); logs[3] = Math.max(0, forWalls - n); show();
      if (pick < right) await m.say('tamo', `We carried ${pick} branches… but look, ${logs[3] < n ? 'part four stopped with a gap' : 'there is nothing left for the pegs'}. We were ${right - pick} short. ${roofLogs ? 'Count the parts and the pegs.' : `Two parts with ${n} branches each.`}`, ['Plan again ▸']);
      else await m.say('tamo', `We carried ${pick} branches: ${pick - right} too many. Our arms are tired! ${roofLogs ? `Parts: ${n} + ${n}. Pegs: 4, 2 from each branch.` : `Two parts with ${n} branches each.`}`, ['Plan again ▸']);
      if (tries >= 1) { logs[2] = n; logs[3] = n; show(); await m.say('tamo', `Let me show you: ${n} + ${n} = ${2 * n}${roofLogs ? `, plus 2 branches for 4 pegs = ${right}` : ''}. Next time you'll get it!`); break; }
    }
  }

  // 4. the roof, then dusk
  show(true);
  v.setSky(0.75, { x: spot.x + 2, z: spot.z + 2 });
  await m.say('tamo', `Now leaves and dry grass on top, from the bottom up like fish scales… Just in time! The sun is setting.${stage === 'helper' ? '' : ' Feel how steep it is: about 60°. Rain slides off a steep roof before it can soak in.'}`);
  ctx.save({ ...ctx.profile(), step: 'tasks1' });
}

/* ====================================================================== placement tasks */
const TASK_INTRO: Record<TaskId, [string, string]> = {
  labels: ['tamo', 'Some crates washed up from your boat. Help me find what is in them. Read each label.'],
  crates: ['tamo', 'Let\'s count what we saved from the storm.'],
  path: ['tamo', 'Good morning! The way up to the spring is slippery. Only some stones are safe to step on: they follow a pattern.'],
  route: ['tamo', 'Now remember the way back from the spring, so you can find water any time.'],
};

export async function placementTasks(ctx: StoryCtx, tasks: TaskId[]): Promise<void> {
  const m = ctx.mentor;
  for (const task of tasks) {
    const p = ctx.profile();
    let run = p.runs[task];
    if (run && run.asked >= 4) continue;
    run ??= startTask(task, p.age ?? 8, randomSeed());
    await m.say(TASK_INTRO[task][0] as 'tamo', TASK_INTRO[task][1]);
    for (let item = nextItem(run); item; item = nextItem(run)) {
      const t0 = performance.now();
      const ok = await askItem(m, item);
      run = answer(run, item, ok, performance.now() - t0);
      ctx.save({ ...ctx.profile(), runs: { ...ctx.profile().runs, [task]: run } });
      m.say('tamo', ok ? 'Yes! 🎉' : 'Good try. Here is another one.', [], undefined, { quiet: !ok });
      await wait(900);
    }
  }
}

function askItem(m: Mentor, item: Item): Promise<boolean> {
  if (item.task === 'route') return askRoute(m, item);
  return new Promise((done) => {
    const extra = h('div.mt-extra.col');
    if (item.show) extra.append(h('div.task-label', item.show));
    if (item.pictures) extra.append(h('div.task-pics' + (item.task === 'path' ? '.stones' : ''), ...item.pictures.map((x) => h('span', x)), item.task === 'path' ? h('span.q', '?') : null));
    const ch = h('div.task-choices');
    item.choices.forEach((c, i) => ch.append(h('button.task-choice', { type: 'button', 'data-choice': i, onclick: () => done(isRight(item, i)) }, c)));
    extra.append(ch);
    m.say('tamo', item.prompt, [], extra);
  });
}

async function askRoute(m: Mentor, item: Item): Promise<boolean> {
  const route = item.route!;
  const shown = h('div.task-pics.route');
  m.say('tamo', item.prompt, [], h('div.mt-extra.col', shown));
  await wait(600);
  for (const a of route) { clear(shown); shown.append(h('span.flash', a)); await wait(800); clear(shown); await wait(200); }
  return new Promise((done) => {
    const got: string[] = [];
    const tray = h('div.task-pics.route');
    const pads = h('div.task-choices.arrows');
    item.choices.forEach((a) => pads.append(h('button.task-choice', { type: 'button', 'data-arrow': a, onclick: () => {
      got.push(a); tray.append(h('span', a));
      if (got.length === route.length) setTimeout(() => done(isRight(item, got)), 300);
    } }, a)));
    m.say('tamo', `Your turn: tap the ${route.length} steps in the same order.`, [], h('div.mt-extra.col', tray, pads), { quiet: false });
  });
}

/* ====================================================================== night and morning */
export async function nightScene(ctx: StoryCtx): Promise<void> {
  const v = ctx.view(), m = ctx.mentor, spot = shelterSpot(ctx.terrain), p = ctx.profile(), stage = stageForAge(p.age ?? 8);
  v.setShelter(spot, [1, 1, 1, 1], 1, true);
  v.setPerson('kid', p.look ?? KID0, spot.x + 2, spot.z + 3, [spot.x + 2, spot.z + 2]);
  v.setPerson('tamo', TAMO, spot.x + 3, spot.z + 2, [spot.x + 2, spot.z + 2]);
  v.petTo(idx(spot.x + 1, spot.z + 3));
  v.flyTo(spot.x + 2, spot.z + 2, 7);
  v.setSky(0.92);
  if (!ctx.quest().fireLit) {
    await m.say('tamo', 'Now a signal fire! If a ship passes in the night, it will see our light. But first: what does a fire need?');
    let ok = true;
    if (stage === 'helper') {
      const want = [['🪵', 'wood'], ['✨', 'a spark'], ['💨', 'air']];
      await new Promise<void>((done) => {
        const got = new Set<string>();
        const row = h('div.task-choices.three');
        for (const [e, name] of want) row.append(h('button.task-choice.big', { type: 'button', 'data-fire': name, onclick: (ev: Event) => {
          got.add(name); (ev.currentTarget as HTMLButtonElement).disabled = true; sfx.tap(); m.speak(name);
          v.setSky(0.92 + got.size * 0.02, { x: spot.x + 2, z: spot.z + 2 });
          if (got.size === 3) setTimeout(done, 500);
        } }, h('span', e), ' ', name));
        m.say('tamo', 'A fire needs three friends. Tap them all: wood to burn, a spark to light it, and air to breathe.', [], h('div.mt-extra.col', row));
      });
    } else {
      const q: Problem = stage === 'builder'
        ? { family: 'fire', level: 2, input: 'choice', text: 'A fire needs fuel (wood), heat (a spark) and one more thing. What is it?', choices: ['Water', 'Air (oxygen)', 'Sand'], answer: 1, explain: 'Fire needs fuel, heat and oxygen from the air. Take one away and it goes out.', demo: 'short' }
        : stage === 'engineer'
          ? { family: 'fire', level: 3, input: 'choice', text: 'Fire needs fuel, heat and oxygen. Before we sleep we must put it out. Covering it with earth works because it takes away…', choices: ['the fuel', 'the oxygen', 'the light'], answer: 1, explain: 'Earth or sand cuts off the air, so the oxygen is gone. Water mostly takes away the heat.', demo: 'short' }
          : { family: 'fire', level: 4, input: 'choice', text: 'To put a campfire out we pour water, stir the ashes and pour again, until it is cold to the touch. Which side of the fire triangle does the water mostly remove?', choices: ['Heat', 'Fuel', 'Oxygen'], answer: 0, explain: 'Water cools the burning wood below the heat it needs to keep burning. Stirring finds the hidden hot coals.', demo: 'short' };
      ok = await ctx.ask(q);
      if (!ok) await m.say('tamo', q.explain);
    }
    v.setSky(1, { x: spot.x + 2, z: spot.z + 2 });
    sfx.right();
    ctx.setQuest({ ...ctx.quest(), fireLit: true });
    ctx.learn('firetri');
    await m.say('tamo', `${ok ? 'Right! ' : ''}Fuel, heat and air: our fire burns bright. ${(p.age ?? 8) < 12 ? 'In real life, only light a fire with a grown-up.' : 'In real life, always clear the ground and keep water close.'}`);
  }
  v.setSky(1, { x: spot.x + 2, z: spot.z + 2 });
  await m.say('tamo', `The fire is warm, and the shelter will keep the rain off. You did great today, ${p.nickname}. ${p.pet?.name ?? 'Your friend'} is already asleep. Tomorrow we look for the spring where the stream begins.`, ['☀️ Next morning']);
  v.setSky(0);
  ctx.save({ ...ctx.profile(), step: 'tasks2' });
}

/* ====================================================================== starting point and Mira */
export async function reportScene(ctx: StoryCtx): Promise<void> {
  const p = ctx.profile(), v = ctx.view(), spot = shelterSpot(ctx.terrain);
  const start = startPoint(p.age ?? 8, p.runs);
  ctx.save({ ...p, start });
  ctx.setQuest({ ...ctx.quest(), at: idx(spot.x - 1, spot.z + 2) });
  v.setPerson('kid', p.look ?? KID0, spot.x - 1, spot.z + 2, [spot.x, spot.z]);
  v.petTo(idx(spot.x - 1, spot.z + 2));
  v.setSky(0);
  v.setPerson('mira', MIRA, spot.x - 2, spot.z + 1, [spot.x, spot.z]);
  v.flyTo(spot.x, spot.z + 1, 9);
  v.wave('mira');
  await ctx.mentor.say('mira', `Hello there! I'm Mira, the farmer. I saw your signal fire last night from my raft, so I came. I brought two goats and four hens.`);
  await ctx.mentor.say('mira', 'They need a home and fresh water every day. The river is far from here, so plan well: where will the goat pen go?');
  ctx.leantoAt(spot.x, spot.z);
  v.setShelter(null);
  ctx.setQuest({ ...ctx.quest(), shelter: 1 });
  await ctx.mentor.say('tamo', `And us? Our lean-to is fine for a few nights, but the rainy season is coming. We need a real hut. You design it, ${p.nickname}: let's draw it on squared paper.`, ['✏️ Draw my hut']);
  ctx.save({ ...ctx.profile(), step: 'hut' });
}
export const STAGE_TIP: Record<Stage, string> = {
  helper: 'Start with a pen for the goats, near the shelter.',
  builder: 'Think about distance: every bucket of water must be carried from the river.',
  engineer: 'Look at the hill: water runs downhill, so where you build matters.',
  planner: 'Plan the whole farm before you build: you\'ll need water for animals and crops in the dry season too.',
};

export { STAGE_NAME, idx };
