/**
 * Phase 1, M4: the island Library and its 3 curiosity trails. A trail opens after a success ("Did you know?"),
 * never during a task. Each holds a short story (read aloud on request), a home experiment for a grown-up,
 * a book per age band and a real-job card. Everything is bundled for offline play; there are no web links.
 * Book list: real, published titles chosen by Claude; Ak reviews them before the probe.
 */
import { h } from '../game/dom';
import type { Mentor } from './mentor';
import { loadBook, bookView } from './mybook';

export interface Trail {
  id: 'sea' | 'tower' | 'plants';
  emoji: string;
  title: string;
  teaser: string;
  story: string[];
  experiment: { title: string; steps: string[]; safety: string };
  books: { band: string; title: string; author: string }[];
  job: { title: string; text: string };
}

export const TRAILS: Trail[] = [
  {
    id: 'plants', emoji: '🌱', title: 'How plants drink',
    teaser: 'Did you know? Your carrots drink through tiny hairs on their roots, and their leaves "breathe out" water.',
    story: [
      'Plants drink through their roots. Tiny root hairs take in water from the soil.',
      'The water climbs up thin tubes inside the stem, called xylem, all the way to the leaves.',
      'Leaves have tiny holes called stomata. Water leaves through them as vapour, and that pulls more water up from below, a bit like drinking through a straw. This is called transpiration.',
      'On a hot day a big tree can move hundreds of litres of water this way. That is why your carrots need more water when the sun is strong.',
    ],
    experiment: { title: 'Celery in coloured water',
      steps: ['Put a stick of celery with its leaves in a glass of water.', 'Add a few drops of food colouring.', 'Wait a day, then look at the leaves and cut across the stem.'],
      safety: 'Food colouring stains clothes and tables: use an old cloth underneath.' },
    books: [
      { band: '5 to 9', title: 'From Seed to Plant', author: 'Gail Gibbons' },
      { band: '10 to 14', title: 'Can You Hear the Trees Talking?', author: 'Peter Wohlleben' },
      { band: '15 and up', title: 'The Hidden Life of Trees', author: 'Peter Wohlleben' },
    ],
    job: { title: 'Farmer and agronomist', text: 'Farmers grow our food. Agronomists study soil, water and plants to help farms grow more with less water. Biology and chemistry at school lead there.' },
  },
  {
    id: 'tower', emoji: '🗼', title: 'Why a water tower is tall',
    teaser: 'Did you know? A water tower is a giant rain tank on a very tall stand, and its height is what pushes water into houses.',
    story: [
      'A water tower is a big tank on a tall stand, like yours, only much higher.',
      'Pumps fill it, often at night. Then gravity does the work: every 10 m of height gives about 1 bar of pressure.',
      'So a tower 30 to 40 m tall pushes water into houses and out of every tap, even when the pumps are off.',
      'It also keeps water ready for busy mornings and for fire fighters. That is rule 4 of your island, on a big scale.',
    ],
    experiment: { title: 'Three holes in a bottle',
      steps: ['A grown-up makes three small holes, one above the other, in a plastic bottle.', 'Stand it in a sink or outside and fill it with water.', 'Watch the jets: the lowest hole has the most water above it, so its jet comes out fastest.'],
      safety: 'Only a grown-up uses the sharp tool to make the holes.' },
    books: [
      { band: '5 to 9', title: 'The Magic School Bus at the Waterworks', author: 'Joanna Cole' },
      { band: '10 to 14', title: 'The Way Things Work Now', author: 'David Macaulay' },
      { band: '15 and up', title: 'The Big Thirst', author: 'Charles Fishman' },
    ],
    job: { title: 'Civil engineer (water)', text: 'Water engineers design towers, pipes and treatment plants that bring clean water to whole towns. Maths and physics at school lead there.' },
  },
  {
    id: 'sea', emoji: '🌊', title: 'Water from the sea',
    teaser: 'Did you know? Some cities make drinking water from sea water, by pushing it through a filter so fine that salt cannot pass.',
    story: [
      'Sea water is salty: about 35 grams of salt in every litre. Drinking it makes you thirstier.',
      'Some cities in dry places by the sea make fresh water from it. The most common way is called reverse osmosis.',
      'Strong pumps push sea water against a very fine sheet, a membrane. Water passes through; the salt stays behind.',
      'It takes a lot of energy, so engineers try to power these plants with the sun and the wind. The sun also does it for free: it warms the sea, fresh water rises as vapour and leaves the salt behind, and clouds bring it back as rain.',
    ],
    experiment: { title: 'A sun still',
      steps: ['Put salty water in a big bowl and a small empty cup in the middle.', 'Cover the bowl with cling film and put a pebble on top, above the cup.', 'Leave it in the sun for a few hours. Fresh water drips into the cup; taste the salt that stays behind with a fingertip.'],
      safety: 'A grown-up checks the bowl is stable. This is for seeing how it works, not a way to make drinking water.' },
    books: [
      { band: '5 to 9', title: 'A Drop of Water', author: 'Walter Wick' },
      { band: '10 to 14', title: 'One Well: The Story of Water on Earth', author: 'Rochelle Strauss' },
      { band: '15 and up', title: 'Cadillac Desert', author: 'Marc Reisner' },
    ],
    job: { title: 'Desalination plant operator', text: 'Operators and chemical engineers run the pumps and membranes that turn sea water into drinking water. Chemistry and physics at school lead there.' },
  },
];
export const TRAIL = Object.fromEntries(TRAILS.map((t) => [t.id, t])) as Record<Trail['id'], Trail>;

/** Which trail a success unlocks next (one at a time, in this order). */
export const nextTrail = (have: string[]): Trail | null => TRAILS.find((t) => !have.includes(t.id)) ?? null;

/** The first book: Noor's journal. Its pages are found on the island; it also keeps everything the child learned. */
export interface Book { pages: { n: number; title: string; text: string; src?: string }[]; learned: { emoji: string; title: string; text: string }[] }

export function libraryPage(have: string[], m: Mentor, onClose: () => void, book?: Book): HTMLElement {
  const body = h('div'), mine = loadBook();
  const page = h('div.ob-page.lib-page', h('div.ob-card',
    h('div.row.between', h('h1', '📚 Library'), h('button.ob-btn', { type: 'button', onclick: () => { m.hush(); page.remove(); onClose(); } }, 'Close')),
    body));
  const openBook = (b: Book) => {
    body.replaceChildren(
      h('button.ob-btn', { type: 'button', onclick: () => { m.hush(); list(); } }, '◂ Library'),
      h('h2', '📖 Noor\'s journal'),
      h('p.muted', `"For whoever comes next." ${b.pages.length} of 5 pages found. The journal also keeps all you learn.`),
      ...[1, 2, 3, 4, 5].map((n) => { const pg = b.pages.find((x) => x.n === n);
        return pg ? h('div.lib-box.book-page', { 'data-page': n }, h('h3', `Page ${n}: ${pg.title}`), h('p', pg.text), pg.src ? h('p.small.muted', `Checked with: ${pg.src}`) : null,
          h('button.ob-btn', { type: 'button', onclick: () => { const v = m.voice; m.voice = true; m.speak(pg.text, 'tamo'); m.voice = v; } }, '🔊 Read it to me'))
          : h('div.lib-box.locked', h('h3', `Page ${n}`), h('p.muted', 'This page is still lost somewhere on the island.')); }),
      h('h2', 'What I have learned'),
      b.learned.length ? h('ul.book-learned', ...b.learned.map((c) => h('li', h('strong', `${c.emoji} ${c.title}. `), c.text))) : h('p.muted', 'Nothing yet: every new thing you learn is written here.'));
  };
  const list = () => {
    body.replaceChildren(
      ...(book ? [h('button.lib-trail.book', { type: 'button', 'data-book': 'journal', onclick: () => openBook(book) }, h('span.jr-emoji', '📖'), h('strong', 'Noor\'s journal'), h('small', `${book.pages.length} of 5 pages`))] : []),
      ...(mine.length ? [h('button.lib-trail.book', { type: 'button', 'data-book': 'mine', onclick: () => body.replaceChildren(h('button.ob-btn', { type: 'button', onclick: () => list() }, '◂ Library'), h('h2', '✏️ My pages'), h('p.muted', 'For whoever comes next.'), bookView(mine)) }, h('span.jr-emoji', '✏️'), h('strong', 'My pages'), h('small', `${mine.length} so far`))] : []),
      h('p.muted', 'Curiosity trails open when something goes well on your island.'),
      ...TRAILS.map((t) => have.includes(t.id)
        ? h('button.lib-trail', { type: 'button', 'data-trail': t.id, onclick: () => open(t) }, h('span.jr-emoji', t.emoji), h('strong', t.title))
        : h('div.lib-trail.locked', h('span.jr-emoji', '🔒'), h('strong', 'Still hidden'))));
  };
  const open = (t: Trail) => {
    body.replaceChildren(
      h('button.ob-btn', { type: 'button', onclick: () => { m.hush(); list(); } }, '◂ All trails'),
      h('h2', `${t.emoji} ${t.title}`),
      ...t.story.map((s) => h('p', s)),
      h('button.ob-btn', { type: 'button', onclick: () => { const v = m.voice; m.voice = true; m.speak(t.story.join(' '), 'tamo'); m.voice = v; } }, '🔊 Read it to me'),
      h('div.lib-box', h('h3', `🧪 Try at home with a grown-up: ${t.experiment.title}`), h('ol', ...t.experiment.steps.map((s) => h('li', s))), h('p.small', `⚠️ ${t.experiment.safety}`)),
      h('div.lib-box', h('h3', '📖 Books to read next'), h('ul', ...t.books.map((b) => h('li', h('strong', b.title), ` by ${b.author} (ages ${b.band})`)))),
      h('div.lib-box', h('h3', `👷 A real job: ${t.job.title}`), h('p', t.job.text)));
  };
  list();
  return page;
}
