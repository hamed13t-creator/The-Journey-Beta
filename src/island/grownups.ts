/** The grown-ups' side: the question at the door, today's play time, what the child practised, the switches, and deleting everything. */
import { h } from '../game/dom';
import { albumPage } from './campfire';
import { CALL_ORDER } from './fixits';
import { seenShare, type Quest } from './explore';
import type { Farm } from './farm';
import { CARDS } from './journal';
import { readLog, summary } from './log';
import { BANDS, SKILL_NAME, STAGE_NAME, type Skill } from './placement';
import { FAMILY_NAME, type Family } from './problems';
import { grownUpQuestion, KEYS_TO_DELETE, localDate, minutesLeft, type Profile } from './profile';
import { FEELS, loadFeelings, type Photo } from './rhythm';
import type { Terrain } from './world';

export interface GrownupsCtx {
  pages: HTMLElement; terrain: Terrain;
  profile: () => Profile; save: (p: Profile) => void;
  quest: () => Quest; farm: () => Farm; album: () => Photo[];
  /** The voice or the sound was switched here. */
  switched: () => void;
}

/** A times question in words, before anything that is for grown-ups only. */
export function gate(pages: HTMLElement, ok: () => void): void {
  const q = grownUpQuestion(), msg = h('p.small.muted');
  const input = h('input.ob-input', { type: 'number', inputmode: 'numeric', 'aria-label': 'Answer' }) as HTMLInputElement;
  const page = h('div.ob-page.ob-gate', h('div.ob-card.center',
    h('h2', 'For grown-ups'), h('p', `What is ${q.text}?`), input, msg,
    h('div.row', h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Back'),
      h('button.ob-btn.go', { type: 'button', onclick: () => { if (Number(input.value) === q.answer) { page.remove(); ok(); } else msg.textContent = 'Not quite.'; } }, 'Open'))));
  pages.append(page); input.focus();
}

/** Today's play time is over. Only a grown-up can give ten minutes more; then `more` is called. */
export function restPage(c: GrownupsCtx, afterFire: boolean, more: () => void): void {
  if (c.pages.querySelector('.ob-rest')) return;
  const name = c.profile().nickname ?? 'explorer';
  const page = h('div.ob-page.ob-rest', h('div.ob-card.center',
    h('h1', 'The island sleeps 🌙'),
    h('p', afterFire ? `Great work today, ${name}. The fire is low. Come back tomorrow: the story goes on.` : `That was a long day, ${name}. Your island will wait for you, exactly as it is now.`),
    h('p.muted.small', 'Your grown-up chose today\'s play time.'),
    h('button.ob-btn', { type: 'button', onclick: () => gate(c.pages, () => { const p = c.profile(); c.save({ ...p, today: { ...p.today, extraMin: p.today.extraMin + 10 } }); page.remove(); more(); }) }, 'Grown-up: 10 more minutes')));
  c.pages.append(page);
}

export function parentArea(c: GrownupsCtx): void {
  gate(c.pages, () => {
    const p = c.profile(), farm = c.farm(), quest = c.quest(), album = c.album(), st = p.start, left = Math.max(0, Math.round(minutesLeft(p)));
    const mins = h('select.ob-input', { 'aria-label': 'Daily play time' }, ...[10, 15, 20, 30, 45, 60, 0].map((m) => h('option', { value: m, selected: m === p.limitMin }, m ? `${m} minutes a day` : 'No limit'))) as HTMLSelectElement;
    mins.addEventListener('change', () => c.save({ ...c.profile(), limitMin: Number(mins.value) }));
    const reads = h('select.ob-input', { 'aria-label': 'Reads alone' }, ...([['unsure', 'Not sure'], ['yes', 'Yes'], ['no', 'Not yet: short words and pictures']] as const).map(([v, t]) => h('option', { value: v, selected: v === (p.readsAlone ?? 'unsure') }, t))) as HTMLSelectElement;
    reads.addEventListener('change', () => c.save({ ...c.profile(), readsAlone: reads.value as Profile['readsAlone'] }));
    const page = h('div.ob-page', h('div.ob-card',
      h('div.row.between', h('h1', 'Parent area'), h('button.ob-btn', { type: 'button', onclick: () => page.remove() }, 'Close')),
      h('p', `${p.nickname ?? 'Your child'}, age ${BANDS.find((b) => b.id === p.band)?.name ?? p.age ?? '?'}. Played today: ${Math.round(p.today.ms / 60000)} min${p.limitMin ? `, ${left} min left` : ''}.`),
      st ? h('div.ob-report',
        h('h2', `Starting level: ${STAGE_NAME[st.stage]}`),
        h('p', `Strengths: ${st.strengths.map((k) => SKILL_NAME[k]).join(' and ')}. Area to grow: ${SKILL_NAME[st.grow]}.`),
        h('table.ob-table', h('tbody', ...(Object.keys(st.levels) as Skill[]).map((k) => h('tr', h('td', SKILL_NAME[k]), h('td', `${st.levels[k]} of 5`))))),
        h('p.small.muted', 'Noticed quietly from what your child does in the story (planning a course, steering, choosing pots for the rain). There is no test. Levels run from 1 to 5, and your child never sees them.'))
        : h('p.muted', 'The starting level appears after the first night in the old house (about 15 minutes of play).'),
      h('h2', 'Exploring'),
      h('p', `Island explored: ${Math.round(seenShare(c.terrain, quest.fog) * 100)}%. Places found: ${quest.finds.length}.${p.pet ? ` The dog is called ${p.pet.name}.` : ''}`),
      h('h2', 'Farm'),
      h('p', `Day ${farm.day}. Days the animals had enough water: ${farm.happyDays}. Master planner stamps: ${farm.stamps}. Eggs ${farm.eggs}, milk ${farm.milk} L.`),
      Object.keys(farm.tiers).length ? h('table.ob-table', h('tbody', ...Object.entries(farm.tiers).map(([k, v]) => h('tr', h('td', FAMILY_NAME[k as Family] ?? k), h('td', `level ${v} of 5`))))) : null,
      h('p', `Safety badge: ${farm.safety ? 'earned 🦺' : 'not yet'}. Oki's fix-it calls: ${farm.calls.length} of ${CALL_ORDER.length}. Field Journal: ${Object.keys(farm.journal).length} of ${CARDS.length} cards. Library trails: ${farm.trails.length} of 3.`),
      h('p.small.muted', 'Repairs teach the safety order (close the valve first, power off first). Children under 12 are always told that this is work for adults in real life.'),
      ...practice(), ...feelings(),
      album.length ? h('button.ob-btn', { type: 'button', onclick: () => albumPage(c.pages, album, () => {}) }, `📷 Island album (${album.length} photos)`) : null,
      h('label.ob-field', 'Play time ', mins), h('label.ob-field', 'Reads on their own ', reads),
      h('label.ob-check', toggle(p.voice, (v) => { c.save({ ...c.profile(), voice: v }); c.switched(); }), ' People speak aloud (the phone\'s own voice)'),
      h('label.ob-check', toggle(p.sound, (v) => { c.save({ ...c.profile(), sound: v }); c.switched(); }), ' Sound effects'),
      h('h2', 'Privacy'),
      h('ul.ob-list', h('li', 'Everything stays on this device. No account, no real name, no ads, no tracking.'), h('li', 'The name and the age group are never sent anywhere.'), h('li', 'People speak with the phone\'s own voice. No AI service is used in this version.'), h('li', 'This is a test version. Please tell the team what your child liked and did not like.')),
      h('button.ob-btn', { type: 'button', onclick: downloadLog }, '⬇ Download the answers and feelings (JSON)'),
      h('p', h('a', { href: './classic.html' }, 'Open the first beta (Island Workshop)')),
      deleteButton()));
    c.pages.append(page);
  });
}

function toggle(on: boolean, set: (v: boolean) => void): HTMLInputElement {
  const box = h('input', { type: 'checkbox', checked: on }) as HTMLInputElement;
  box.addEventListener('change', () => set(box.checked));
  return box;
}
/** Two taps: the first one only asks. */
function deleteButton(): HTMLElement {
  let sure = false;
  const del = h('button.ob-btn.danger', { type: 'button', onclick: () => {
    if (!sure) { sure = true; del.textContent = 'Tap again to delete everything'; return; }
    const wipe = () => { for (const k of KEYS_TO_DELETE) try { localStorage.removeItem(k); } catch { /* storage blocked: nothing was saved */ } };
    wipe(); window.addEventListener('pagehide', wipe); location.reload();          // once more as the page goes: the game may still save until then
  } }, 'Delete all data on this phone');
  return del;
}
/** What the child practised in the last 7 days, by kind of problem. */
function practice(): HTMLElement[] {
  const rows = Object.entries(summary(readLog(), 7)).sort((a, b) => b[1].n - a[1].n);
  if (!rows.length) return [h('h2', 'This week'), h('p.muted', 'No problems solved yet this week.')];
  return [h('h2', 'This week'), h('table.ob-table', h('tbody',
    h('tr', h('th', 'Practised'), h('th', 'Problems'), h('th', 'Right')),
    ...rows.map(([k, v]) => h('tr', h('td', FAMILY_NAME[k as Family] ?? k), h('td', String(v.n)), h('td', `${Math.round((100 * v.right) / v.n)}%`))))),
    h('p.small.muted', 'Mistakes are part of learning here: each one shows a consequence and a Why?, then the child tries the fix.')];
}
/** The child's own "how did today feel" answers (on this phone only). */
function feelings(): HTMLElement[] {
  const fl = loadFeelings().slice(-7); if (!fl.length) return [];
  return [h('h2', 'How it felt'), h('p', fl.map((x) => `${x.date.slice(5)} ${FEELS.find((f) => f.id === x.f)?.emoji ?? '·'}`).join('   ')),
    h('p.small.muted', 'Your child answers once a day at the campfire, or skips. It stays on this phone and is in the download below.')];
}
function downloadLog(): void {
  const blob = new Blob([JSON.stringify({ app: 'The Journey', exported: new Date().toISOString(), note: 'Answers and daily feelings only: no name, age or device id.', answers: readLog(), feelings: loadFeelings().map(({ day, f }) => ({ day, f })) }, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `journey-answers-${localDate()}.json` }) as HTMLAnchorElement;
  document.body.append(a); a.click(); a.remove();
}
