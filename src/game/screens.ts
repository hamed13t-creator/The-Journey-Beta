/** Island map, parent consent, parent gate and parent area. */
import { AllTemplates } from '../core/templates';
import { buildingSvg, creatureSvg, starRow } from './art';
import { clear, h, svg } from './dom';
import { starsFor, unlockedTemplates, UNLOCK_AT_STAGE } from './progressState';
import { load, minutesLeftToday, readLog, readLogLines, resetProgress, update, wipeAll } from './store';
import { t } from './strings';
import { aiAvailable } from './voice';

export interface Nav {
  island(): void;
  play(): void;
  parents(): void;
  consent(): void;
}

// ====================================================================== island

export function islandScreen(root: HTMLElement, nav: Nav): void {
  clear(root);
  const d = load();
  const unlocked = new Set(unlockedTemplates().map((x) => x.id));
  const allDone = AllTemplates.every((tp) => (d.stages[tp.buildingId] ?? 0) >= 5);
  const left = minutesLeftToday();

  const places = h('div.places');
  AllTemplates.forEach((tp, i) => {
    const stage = d.stages[tp.buildingId] ?? 0;
    const locked = !unlocked.has(tp.id);
    const stars = starsFor(tp.buildingId);
    places.append(h(`div.place.place-${i}${locked ? '.is-locked' : ''}`,
      svg(buildingSvg(tp.buildingId, stage, locked)),
      h('div.place-name', t('building.' + tp.buildingId)),
      h('div.place-meter', ...Array.from({ length: 5 }, (_, k) => h(`i${k < stage ? '.on' : ''}`))),
      stars ? h('div.stars', starRow(stars)) : null,
      locked ? h('div.place-lock', `Grow the ${t('building.' + AllTemplates[i - 1].buildingId)} to ${UNLOCK_AT_STAGE}`) : null,
    ));
  });

  const playBtn = left > 0
    ? h('button.btn.play', { onclick: nav.play }, '▶ ', t('button.play'))
    : h('div.note', t('island.timeUp'));

  root.append(h('div.island-screen',
    h('div.island-top',
      h('h1', h('img.top-title', { src: `${import.meta.env.BASE_URL}icons/logo-title.svg`, alt: 'The Journey' })),
      h('button.icon.parent-btn', { onclick: nav.parents, 'aria-label': 'For parents' }, '👪'),
    ),
    h('div.island', h('div.sea'), h('div.land'), places, h('div.island-creature', svg(creatureSvg('PV2', 'happy')))),
    h('div.island-actions', allDone ? h('div.note', t('island.complete')) : null, playBtn),
    h('div.beta-tag', 'Beta'),
  ));
}

// ====================================================================== consent

export function consentScreen(root: HTMLElement, nav: Nav): void {
  clear(root);
  const agree = h('input', { type: 'checkbox', id: 'agree' }) as HTMLInputElement;
  const minutes = minutesSelect(load().settings.dailyMinutes);
  const go = h('button.btn.deliver', { disabled: true }, 'Start') as HTMLButtonElement;
  agree.addEventListener('change', () => (go.disabled = !agree.checked));
  go.addEventListener('click', () => {
    update((d) => { d.consentAt = new Date().toISOString(); d.settings.dailyMinutes = Number(minutes.value); });
    nav.island();
  });

  root.append(h('div.page.parent-page',
    h('h1', 'Welcome to The Journey (beta)'),
    h('p', 'A small island where your child (ages 6 to 10) helps friendly creatures by solving maths orders: place value, adding with carrying, and multiplication. Correct deliveries grow the island.'),
    h('h2', 'For the parent or guardian'),
    h('ul',
      h('li', 'Everything stays on this device. No account, no name, no ads, no tracking.'),
      h('li', 'The game keeps an anonymous answer log (which sums, right or wrong, how long, which hints). You can view, download or delete it any time in the parent area (👪).'),
      h('li', 'It works offline. You can install it to your home screen.'),
      aiAvailable() ? h('li', 'Optional "creature voice" (off by default): when on and online, only the numbers of the current sum are sent to make the creature\'s lines more varied. Never names, answers or anything your child types.') : null,
      h('li', 'This is a test version. Please tell the team what your child liked and did not like.'),
    ),
    h('label.field', 'Daily play time ', minutes),
    h('label.check', agree, ' I am this child\'s parent or guardian and I agree to the above.'),
    go,
  ));
}

function minutesSelect(current: number): HTMLSelectElement {
  const s = h('select') as HTMLSelectElement;
  for (const m of [10, 15, 20, 30, 45, 60, 0]) {
    const o = h('option', { value: m }, m ? `${m} minutes` : 'No limit') as HTMLOptionElement;
    if (m === current) o.selected = true;
    s.append(o);
  }
  return s;
}

// ====================================================================== parent gate

/** A question young children are unlikely to answer, before the parent area. */
export function parentGate(root: HTMLElement, onPass: () => void, onCancel: () => void): void {
  const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const input = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Answer' }) as HTMLInputElement;
  const msg = h('p.err');
  const check = () => {
    if (Number(input.value) === a * b) onPass();
    else { msg.textContent = 'Not quite. Ask a grown-up!'; input.value = ''; }
  };
  clear(root);
  root.append(h('div.page.parent-page.gate',
    h('h1', 'For grown-ups'),
    h('p', `To continue, type the answer to: ${words[a]} times ${b}`),
    input, msg,
    h('div.row', h('button.btn.deliver', { onclick: check }, 'Continue'), h('button.btn', { onclick: onCancel }, 'Back')),
  ));
  input.focus();
}

// ====================================================================== parent area

const ERROR_WORDS: Record<string, string> = {
  SWAP_TENS_ONES: 'mixes up tens and ones (43 for 34)',
  OFF_BY_ONE: 'counts one too many or too few',
  ONES_ONLY: 'builds numbers from single cubes instead of tens',
  NO_REGROUP: 'writes the ones sum in place instead of carrying (312 for 27+15)',
  FORGOT_CARRY: 'forgets to carry the ten (32 for 27+15)',
  ADDED_NOT_MULTIPLIED: 'adds rows and columns instead of multiplying',
  WRONG_SHAPE: 'plants the wrong shape (rows and columns swapped or gaps)',
  OTHER: 'other mistakes',
};

const SKILL_NAMES: Record<string, string> = {
  PV2: 'Place value (tens and ones)',
  ADDR: 'Adding with carrying',
  ARR: 'Multiplication as arrays',
};

export function parentArea(root: HTMLElement, nav: Nav): void {
  clear(root);
  const d = load();
  const log = readLog();

  const skills = h('div.skills');
  for (const tp of AllTemplates) {
    const rows = log.filter((r) => r.templateId === tp.id);
    const recent = rows.slice(-20);
    const correct = recent.filter((r) => r.correct).length;
    const errs: Record<string, number> = {};
    rows.filter((r) => r.errorType).forEach((r) => (errs[r.errorType as string] = (errs[r.errorType as string] ?? 0) + 1));
    const top = Object.entries(errs).sort((x, y) => y[1] - x[1])[0];
    skills.append(h('div.skill',
      h('h3', SKILL_NAMES[tp.id]),
      rows.length
        ? h('p', `Level ${d.tiers[tp.id] ?? 1} of 3 · ${correct} of last ${recent.length} answers right`)
        : h('p.muted', 'Not played yet'),
      top ? h('p.muted', `Most common: ${ERROR_WORDS[top[0]] ?? top[0]} (${top[1]}×)`) : null,
    ));
  }

  const minutes = minutesSelect(d.settings.dailyMinutes);
  minutes.addEventListener('change', () => update((s) => (s.settings.dailyMinutes = Number(minutes.value))));
  const toggle = (label: string, key: 'readAloud' | 'sound' | 'aiVoice') => {
    const box = h('input', { type: 'checkbox' }) as HTMLInputElement;
    box.checked = d.settings[key];
    box.addEventListener('change', () => update((s) => (s.settings[key] = box.checked)));
    return h('label.check', box, ' ', label);
  };

  const played = Math.round(d.playedMsToday / 60000);
  const status = h('p.muted');

  const confirmBtn = (label: string, confirmLabel: string, action: () => void) => {
    const b = h('button.btn.danger', label) as HTMLButtonElement;
    let armed = false;
    b.addEventListener('click', () => {
      if (!armed) { armed = true; b.textContent = confirmLabel; setTimeout(() => { armed = false; b.textContent = label; }, 4000); return; }
      action();
    });
    return b;
  };

  root.append(h('div.page.parent-page',
    h('div.row.between', h('h1', 'Parent area'), h('button.btn', { onclick: nav.island }, 'Back to island')),
    h('p.muted', `Today: ${played} min played · ${d.sessions} sessions so far · ${log.length} answers logged`),
    h('h2', 'Progress'), skills,
    h('h2', 'Settings'),
    h('label.field', 'Daily play time ', minutes),
    toggle('Read orders aloud', 'readAloud'),
    toggle('Sounds', 'sound'),
    aiAvailable() ? toggle('Creature voice (online, sends only the numbers of the sum)', 'aiVoice') : null,
    h('h2', 'Answer log'),
    h('p.muted', 'Anonymous: no name, age or device id. Share it with the beta team if you agreed to.'),
    h('div.row',
      h('button.btn', { onclick: () => downloadLog(status) }, '⬇ Download log'),
      'share' in navigator ? h('button.btn', { onclick: () => shareLog(status) }, '📤 Share log') : null,
    ),
    status,
    h('h2', 'Reset'),
    h('div.row',
      confirmBtn('Reset island progress', 'Tap again to reset', () => { resetProgress(); nav.island(); }),
      confirmBtn('Delete all data', 'Tap again to delete', () => { wipeAll(); nav.consent(); }),
    ),
    h('p.muted.small', `Player code: ${d.player} · consent given ${d.consentAt ? new Date(d.consentAt).toLocaleDateString() : '-'}`),
  ));
}

function logFile(): File {
  const name = `journey-log-${load().player}-${new Date().toISOString().slice(0, 10)}.jsonl`;
  return new File([readLogLines().join('\n') + '\n'], name, { type: 'application/json' });
}

function downloadLog(status: HTMLElement) {
  const f = logFile();
  const url = URL.createObjectURL(f);
  const a = h('a', { href: url, download: f.name }) as HTMLAnchorElement;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = `Saved ${f.name}`;
}

async function shareLog(status: HTMLElement) {
  const f = logFile();
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: 'The Journey log' });
    else await navigator.share({ title: 'The Journey log', text: await f.text() });
    status.textContent = 'Shared.';
  } catch {
    status.textContent = 'Sharing was cancelled.';
  }
}
