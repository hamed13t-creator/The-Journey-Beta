/** Before the story, on one page: a name, how old, a girl or a boy, the dog. Then the avatar maker. Nothing else is asked. */
import { h } from '../game/dom';
import { avatarPage } from './avatarpage';
import { PET_NAMES } from './animals';
import { HERO0, normLook } from './people';
import { BANDS } from './placement';
import { cleanNickname, type Profile } from './profile';
import { sfx } from './sfx';
import { fits } from './wear';

export interface SetupCtx { root: HTMLElement; profile: () => Profile; save: (p: Profile) => void; grownUps: () => void }

/** One choice out of a few. */
function choice(items: [string, string][], now: string, label: string, attr: string, pick: (v: string) => void): HTMLElement {
  const box = h('div.ob-pick', { role: 'group', 'aria-label': label });
  for (const [v, name] of items) box.append(h('button.ob-chip', { type: 'button', [attr]: v, 'aria-pressed': String(v === now), onclick: (e: Event) => { sfx.tap(); for (const b of box.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); box.classList.remove('miss'); pick(v); } }, name));
  return box;
}

export async function whoAreYou(ctx: SetupCtx): Promise<void> {
  for (;;) {
    await aboutYou(ctx); const p = ctx.profile();
    const look = await avatarPage(ctx.root, normLook(p.look ?? HERO0), { title: `This is ${p.nickname}`, done: 'Start the journey ▸', back: '◂ Back' });
    if (look) { ctx.save({ ...ctx.profile(), look, step: 'favour' }); return; }
  }
}

function aboutYou(ctx: SetupCtx): Promise<void> {
  return new Promise((done) => {
    const p = ctx.profile(), base = import.meta.env.BASE_URL; let band = p.band ?? '', body: string = p.look?.body ?? '';
    const name = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', placeholder: 'Your name in the game', value: p.nickname ?? '', 'aria-label': 'Nickname', oninput: () => name.classList.remove('miss') }) as HTMLInputElement;
    const dog = h('input.ob-input', { type: 'text', maxlength: 12, autocomplete: 'off', value: p.pet?.name ?? PET_NAMES.dog, 'aria-label': 'The dog\'s name' }) as HTMLInputElement;
    const ages = choice(BANDS.map((b) => [b.id, b.name]), band, 'How old are you?', 'data-band', (v) => { band = v; }), who = choice([['f', '👩 Girl'], ['m', '👨 Boy']], body, 'A girl or a boy', 'data-body', (v) => { body = v; }), msg = h('p.small.ob-msg', { role: 'status' });
    /** What is still missing shows itself; the button never stays silent. */
    const go = () => {
      const nick = cleanNickname(name.value), miss: [HTMLElement, string][] = []; if (!nick) miss.push([name, 'a name of 2 to 12 letters']); if (!band) miss.push([ages, 'how old you are']); if (!body) miss.push([who, 'a girl or a boy']);
      for (const [el] of miss) { el.classList.remove('miss'); void el.offsetWidth; el.classList.add('miss'); }
      if (miss.length) { sfx.hmm(); msg.textContent = `Still missing: ${miss.map((m) => m[1]).join(', ')}.`; miss[0][0].scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      sfx.right(); ctx.save({ ...ctx.profile(), nickname: nick!, band, age: BANDS.find((b) => b.id === band)!.age, look: fits(normLook({ ...(p.look ?? { ...HERO0, hair: body === 'f' ? 'pony' : HERO0.hair }), body })), pet: { kind: 'dog', name: cleanNickname(dog.value) ?? PET_NAMES.dog } }); page.remove(); done();
    };
    const page = h('div.ob-page.ob-start',
      h('div.ob-logo', h('img.ob-mark', { src: `${base}icons/logo-mark.svg`, alt: '' }), h('h1', h('img', { src: `${base}icons/logo-title.svg`, alt: 'The Journey' }))),
      h('div.ob-card.ob-who', h('label.ob-field', 'Your name', name), h('div.ob-field', 'How old are you?', ages), h('div.ob-field', 'You play', who), h('label.ob-field', '🐕 Your dog\'s name', dog), msg, h('button.ob-btn.go.big', { type: 'button', 'data-act': 'next', onclick: go }, 'Make your hero ▸'),
        h('p.small.muted.center', 'Everything stays on this device: no account, no ads. ', h('button.ob-link', { type: 'button', 'data-act': 'grown-ups', onclick: ctx.grownUps }, 'For parents'))));
    ctx.root.append(page);
  });
}
