/** Before the story: a grown-up sets up the game, then the player makes the hero and gives the dog a name. */
import { h, clear } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import { LOOKS, HERO0, loadPeople, normLook, snap, type Look } from './people';
import { cleanNickname, grownUpQuestion, INTERESTS, type Profile } from './profile';
import { PET_NAMES } from './animals';

export interface SetupCtx {
  root: HTMLElement;
  profile: () => Profile;
  save: (p: Profile) => void;
}

/* ====================================================================== parent setup */
export function parentSetup(ctx: SetupCtx): Promise<void> {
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
      } }, 'Next: your child makes the hero') as HTMLButtonElement;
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
/** What can be chosen, in natural colours: every choice is really drawn on the hero. */
const PARTS: [keyof Look & string, string, string[]][] = [
  ['body', 'You are', ['f', 'm']], ['skin', 'Skin', LOOKS.skin], ['hair', 'Hair', LOOKS.hair], ['hc', 'Hair colour', ['#2A1A14', '#4A2C20', '#7C4A21', '#A9622F', '#C9964A', '#E2C58A', '#8F8C86', '#9C4A4A']],
  ['tc', 'Coat', ['#245F6B', '#4F6B45', '#7A4A34', '#8A6A2F', '#5B4B72', '#2F3E55', '#8C4238', '#6B6257']], ['xc', 'Scarf', ['#C4553A', '#D9A441', '#5E8C6A', '#4F7FA0', '#E6DCC4', '#8A5A83']],
  ['hat', 'Hat', ['none', 'cap', 'beanie', 'hijab', 'band', 'straw']], ['hatc', 'Hat colour', ['#8C4238', '#C99A4A', '#4F6B45', '#245F6B', '#4F7FA0', '#5B4B72', '#E6DCC4', '#2F3E55']], ['glasses', 'Glasses', LOOKS.glasses]];
const LABEL: Record<string, string> = { f: '👩 A girl', m: '👨 A boy', none: 'None', buns: 'Buns', pony: 'Ponytail', band: 'Headband', straw: 'Straw hat', sun: 'Sunglasses' };
const nice = (v: string) => LABEL[v] ?? v[0].toUpperCase() + v.slice(1);

export function heroSetup(ctx: SetupCtx): Promise<void> {
  return new Promise((done) => {
    const p = ctx.profile();
    let look: Look = normLook(p.look ?? HERO0);
    const picks = new Set(p.interests);
    const page = h('div.ob-page');
    const name = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', placeholder: 'e.g. Sky, Kiki, Zed', value: p.nickname ?? '', 'aria-label': 'Nickname' }) as HTMLInputElement;
    const nameMsg = h('p.small.muted', 'A nickname, not your real name.');
    const preview = h('img.ob-avatar', { alt: 'You' }) as HTMLImageElement;
    const draw = async () => { await loadPeople(); const u = snap(look, { frame: 'full', w: 150, h: 210, ry: 0.35 }); if (u) preview.src = u; };
    const tabs = h('div.ob-tabs'), opts = h('div.ob-chips.ob-opts');
    let part: keyof Look & string = 'body';
    const showPart = () => {
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === part)));
      clear(opts);
      for (const v of PARTS.find((q) => q[0] === part)![2]) {
        const isColour = v.startsWith('#');
        opts.append(h('button.ob-chip' + (isColour ? '.sw' : ''), { type: 'button', 'aria-pressed': String(look[part] === v), 'aria-label': isColour ? `colour ${v}` : nice(v), style: isColour ? { background: v } : undefined,
          onclick: () => { look = normLook({ ...look, [part]: v }); showPart(); void draw(); } }, isColour ? '' : nice(v)));
      }
    };
    for (const [k, label] of PARTS) tabs.append(h('button.ob-tab', { type: 'button', 'data-part': k, onclick: () => { part = k; showPart(); } }, label));
    const interests = h('div.ob-chips');
    for (const [id, emoji] of INTERESTS) interests.append(h('button.ob-chip.big', { type: 'button', 'data-interest': id, 'aria-pressed': String(picks.has(id)), onclick: (e: Event) => {
      const b = e.currentTarget as HTMLElement;
      if (picks.has(id)) picks.delete(id); else if (picks.size < 3) picks.add(id);
      b.setAttribute('aria-pressed', String(picks.has(id))); check();
    } }, h('span', emoji), nice(id)));
    const dogName = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', value: p.pet?.name ?? PET_NAMES.dog, 'aria-label': 'The dog\'s name' }) as HTMLInputElement;
    const go = h('button.ob-btn.go', { type: 'button', disabled: true, onclick: () => {
      const nick = cleanNickname(name.value);
      if (!nick) { nameMsg.textContent = 'Use 2 to 12 letters or numbers.'; return; }
      ctx.save({ ...ctx.profile(), nickname: nick, look, interests: [...picks], pet: { kind: 'dog', name: cleanNickname(dogName.value) ?? PET_NAMES.dog }, step: 'favour' });
      page.remove(); done();
    } }, 'Start the journey ▸') as HTMLButtonElement;
    const check = () => { go.disabled = !(name.value.trim().length >= 2 && picks.size >= 1); };
    name.addEventListener('input', check);
    page.append(h('div.ob-card',
      h('h1', 'Who are you?'), h('p', 'You are eighteen years old, and you have just finished navigation school.'),
      h('label.ob-field', 'Your name ', name), nameMsg,
      h('div.ob-maker', preview, h('div.ob-maker-side', tabs, opts, h('button.ob-btn', { type: 'button', onclick: () => {
        const r = new SeededRandom(randomSeed()), any: Record<string, string> = {};
        for (const [k, , list] of PARTS) any[k] = list[r.range(0, list.length - 1)];
        look = normLook({ ...look, ...any, hat: r.range(0, 2) ? 'none' : any.hat, glasses: r.range(0, 2) ? 'none' : any.glasses }); showPart(); void draw();
      } }, '🎲 Surprise me'))),
      h('h2', 'What do you like? Pick up to 3'), interests,
      h('h2', '🐕 Your dog comes along. What is the dog\'s name?'), h('label.ob-field', 'Name ', dogName),
      go));
    ctx.root.append(page);
    showPart(); void draw(); check();
  });
}
