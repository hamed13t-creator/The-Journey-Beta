/**
 * Gathering in the far parts of the island, and the bag where things are made from it (rules in resources.ts).
 * The child decides how much to load; the basket holds or tears, and only then somebody explains the numbers.
 */
import { h } from '../game/dom';
import type { Mentor, Who } from './mentor';
import type { Stage } from './placement';
import { FIND, type Quest, type SiteId } from './explore';
import { RES, SITE, SITES, RECIPES, bagKg, fairTake, take, missing, canMake, make, type Recipe, type Res } from './resources';
import { dial } from './act';
import { sfx } from './sfx';

export interface SiteCtx {
  root: HTMLElement;
  mentor: Mentor;
  stage: () => Stage;
  easy: () => boolean;
  day: () => number;
  quest: () => Quest;
  setQuest: (q: Quest) => void;
  learn: (id: string) => void;
  say: (text: string) => void;
  /** The house or the mill changed: draw it again. */
  refresh: () => void;
}

const WHERE: Record<SiteId, { who: Who; text: string; easy: string }> = {
  bamboo: { who: 'tamo', text: 'We cut only the old, yellow poles, and leave the young green ones to grow.', easy: 'We take the yellow ones. The green ones are babies!' },
  olives: { who: 'mira', text: 'We spread a cloth, shake the branch, and the ripe ones fall down.', easy: 'Shake, shake, shake! Olives everywhere!' },
  quarry: { who: 'tamo', text: 'Flat stones, already split by the frost. We only take loose ones from the ground, never from the wall.', easy: 'Heavy stones! Only the ones on the ground.' },
  clay: { who: 'mira', text: 'Roll a bit into a worm and bend it. No cracks? Then it is good clay.', easy: 'Squish! It feels like dough.' },
  salt: { who: 'mira', text: 'Scrape the white crust off the top, and leave the grey mud below.', easy: 'It looks like snow! Don\'t eat it all.' },
  bees: { who: 'mira', text: 'Slowly. My old veil hangs on the nail by the hives: put it on, and take only the combs from the empty side. The rest stays: bees need it for the winter.', easy: 'Shhh. Put my old veil on, and go slowly. The bees keep most of it.' },
  dates: { who: 'mira', text: 'The brown soft ones are ripe. The yellow ones wait for next time.', easy: 'Sweet brown ones for us, yellow ones for later!' },
  wreck: { who: 'tamo', text: 'Good cloth and good rope. We take what is loose, and we do not climb on the old wood.', easy: 'A ship! We take the loose cloth. No climbing!' },
};

export async function gatherAt(c: SiteCtx, s: SiteId): Promise<void> {
  const r = SITE[s], info = RES[r], m = c.mentor, easy = c.easy(), q = c.quest(), kg = bagKg(q), fair = fairTake(r, kg), w = WHERE[s], basket = q.made?.includes('basket'), who = q.donkey ? `${basket ? 'The big basket' : 'Our bag'} and Dusty carry` : `${basket ? 'The big basket' : 'Our small bag'} holds`;
  const n = await dial(m, w.who, easy ? w.easy : `${w.text} ${who} ${kg} kg. ${info.one[0].toUpperCase()}${info.one.slice(1)}: ${info.kg} kg. How much do we take?`,
    { icon: info.emoji, min: 1, max: Math.max(fair + 3, 6), start: 1, unit: info.name, pictures: easy, live: easy ? (k) => (k > fair ? '👜 😣' : k === fair ? '👜 😀' : '👜 🙂') : undefined, go: 'Take them ▸' });
  const t = take(r, n, kg), now = c.quest();
  c.setQuest({ ...now, res: { ...now.res, [r]: (now.res?.[r] ?? 0) + t.got }, gathered: { ...now.gathered, [s]: c.day() } });
  if (t.torn) { sfx.hmm(); await m.say(w.who, `Rrrip! ${easy ? 'Too heavy.' : `${n} × ${info.kg} kg = ${n * info.kg} kg, and it holds ${kg}.`} We pick up what we can carry in our arms: ${t.got}. ${basket ? '' : 'A bamboo basket would be stronger.'}`, ['Oops ▸']); }
  else {
    sfx.right();
    const room = fair - n;
    await m.say(w.who, `${easy ? '' : `${n} × ${info.kg} kg = ${n * info.kg} kg. `}${room <= 0 ? 'Full to the top, and nothing broke!' : 'Easy to carry.'}${room > 0 && !easy ? ` There was room for ${room} more.` : ''} Now we have ${c.quest().res![r]} ${info.emoji}. Tomorrow there is more.`, ['Put it in the bag 🎒']);
  }
  const ready = RECIPES.filter((x) => (x.cost[r] ?? 0) > 0 && canMake(c.quest(), x) === null);
  if (ready.length) c.say(`🎒 You can make: ${ready.map((x) => `${x.emoji} ${x.name}`).join(', ')}`);
}

/** The bag: what we have, and what we can make from it. */
export function bagPage(c: SiteCtx): void {
  const body = h('div'), page = h('div.ob-page.bag-page', h('div.ob-card',
    h('div.row.between', h('h1', '🎒 My bag'), h('button.ob-btn', { type: 'button', 'data-act': 'close-bag', onclick: () => { c.mentor.hush(); page.remove(); } }, 'Close')), body));
  const why: Record<string, string> = { mill: 'First the windmill must turn again.', hut: 'First finish your hut.' };
  const draw = () => {
    const q = c.quest(), have = (Object.keys(RES) as Res[]).filter((r) => (q.res?.[r] ?? 0) > 0), seen = SITES.filter((s) => q.finds.includes(s));
    body.replaceChildren(
      h('div.bag-res', ...(have.length ? have.map((r) => h('span.bag-r', { 'data-res': r }, h('i', RES[r].emoji), h('b', String(q.res![r])), h('small', RES[r].name))) : [h('p.muted', 'Empty! The far lands in the east and in the south are full of good things.')])),
      h('h2', 'What we can make'),
      ...RECIPES.map((r) => {
        const no = canMake(q, r), miss = missing(q, r);
        return h('div.bag-row', { 'data-recipe': r.id, 'data-made': String(no === 'made') }, h('span.bd-emoji', r.emoji), h('div', h('strong', r.name), h('p', r.what),
          h('p.small', no === 'made' ? '✓ Made' : no === 'mill' || no === 'hut' ? why[no] : (Object.entries(r.cost) as [Res, number][]).map(([k, n]) => `${RES[k].emoji} ${Math.min(n, q.res?.[k] ?? 0)}/${n}`).join('  '))),
          no === 'made' ? null : h('button.ob-btn.go', { type: 'button', 'data-make': r.id, disabled: no !== null, onclick: () => made(r) }, no === 'short' ? `${miss.reduce((a, [, n]) => a + n, 0)} more` : 'Make'));
      }),
      h('p.small.muted', seen.length ? `Places: ${seen.map((s) => `${RES[SITE[s]].emoji} ${FIND[s].name}${q.gathered?.[s] === c.day() ? ' (tomorrow)' : ''}`).join(' · ')}` : 'Walk far to find places where things grow. Each place gives something once a day.'));
  };
  const made = (r: Recipe) => {
    makeIt(c, r); draw();
    body.prepend(h('div.bag-done', { role: 'status' }, h('strong', `${r.emoji} ${r.name}!`), h('p', r.done)));
    page.scrollTop = 0; c.mentor.speak(r.done, 'tamo');
  };
  draw(); c.root.append(page);
}
export function makeIt(c: SiteCtx, r: Recipe): void {
  c.setQuest(make(c.quest(), r)); sfx.badge();
  if (r.id === 'pot') c.learn('claypot');
  if (r.id === 'store') c.learn('salting');
  c.refresh();
}
