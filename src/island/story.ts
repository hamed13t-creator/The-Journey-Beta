/**
 * Onboarding: parent setup -> child profile (nickname, avatar, interests, animal friend) -> the first day (opening.ts,
 * a different one for each age and interest) -> Mira arrives, and free building opens.
 */
import { h, clear } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import type { IslandView } from './view';
import type { Mentor } from './mentor';
import { LOOKS, KID0, MIRA, normLook, snap, type Look } from './people';
import { cleanNickname, grownUpQuestion, INTERESTS, type Profile } from './profile';
import { startPoint, STAGE_NAME, type Stage, type Skill } from './placement';
import { shelterSpot, idx, type Terrain } from './world';
import { PETS, PET_NAMES, type Pet } from './animals';
import type { FindId, Quest } from './explore';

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
  /** Resolves when the explorer stands on or next to this tile (the child walks there freely). */
  arrive: (tile: number) => Promise<void>;
  openMap: () => Promise<void>;
  /** The age stage for the first day, and whether to use pictures and voice instead of digits and reading. */
  stage: () => Stage;
  easy: () => boolean;
  /** Quiet evidence for the starting level (never shown to the child), and the level to use for the next moment. */
  noticed: (skill: Skill, ok: boolean, ms?: number) => void;
  level: (skill: Skill) => number;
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
    const logo = h('div.ob-logo',
      h('img.ob-mark', { src: `${import.meta.env.BASE_URL}icons/logo-mark.svg`, alt: '' }),
      h('h1', h('img', { src: `${import.meta.env.BASE_URL}icons/logo-title.svg`, alt: 'The Journey' })));
    const gate = h('div.ob-card',
      h('p', 'A living island where children learn by building, farming and fixing things.'),
      h('h2', 'Grown-ups first'),
      h('p', `Please answer: what is ${q.text}?`),
      h('div.row', gateIn, h('button.ob-btn.go', { type: 'button', onclick: () => {
        if (Number(gateIn.value) === q.answer) { clear(page); page.append(form()); } else gateMsg.textContent = 'Not quite. This part is for a parent or guardian.';
      } }, 'Continue')), gateMsg);
    page.append(logo, gate);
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

/* ====================================================================== starting point and Mira */
export async function reportScene(ctx: StoryCtx): Promise<void> {
  const p = ctx.profile(), v = ctx.view(), spot = shelterSpot(ctx.terrain);
  const start = startPoint(p.age ?? 8, p.runs, p.grade);
  ctx.save({ ...p, start });
  ctx.setQuest({ ...ctx.quest(), at: idx(spot.x - 1, spot.z + 2) });
  v.setPerson('kid', p.look ?? KID0, spot.x - 1, spot.z + 2, [spot.x, spot.z]);
  v.petTo(idx(spot.x - 1, spot.z + 2));
  v.setSky(0);
  v.setPerson('mira', MIRA, spot.x - 2, spot.z + 1, [spot.x, spot.z]);
  v.flyTo(spot.x, spot.z + 1, 9);
  v.wave('mira');
  await ctx.mentor.say('mira', `Hello there! I'm Mira, a farmer. I was lost out there on my raft. No lighthouse, only black water. Then I saw your little fire.`);
  await ctx.mentor.say('mira', 'I lost my farm to the drought. These two goats and four hens are all I have. May we stay?', ['Welcome, Mira! ▸']);
  ctx.leantoAt(spot.x, spot.z);
  v.setShelter(null);
  ctx.setQuest({ ...ctx.quest(), shelter: 1 });
  await ctx.mentor.say('tamo', `That makes three of us, and the rainy season is coming. The lean-to is too small. You design our hut, ${p.nickname}. Not on paper: let's mark it right here on the ground!`, ['📐 Mark my hut']);
  ctx.save({ ...ctx.profile(), step: 'hut' });
}
export const STAGE_TIP: Record<Stage, string> = {
  helper: 'Start with a pen for the goats, near the shelter.',
  builder: 'Think about distance: every bucket of water must be carried from the river.',
  engineer: 'Look at the hill: water runs downhill, so where you build matters.',
  planner: 'Plan the whole farm before you build: you\'ll need water for animals and crops in the dry season too.',
};

export { STAGE_NAME, idx };
