/**
 * Phase 1, M4: the Field Journal. Every rule or fact the child meets becomes a card. Older cards come back as
 * short quizzes at the start of later sessions, spaced out further each time they are remembered (Leitner boxes:
 * 1, 2, 4, 8, 16 days). Facts are real-world figures, rounded, with the source in a comment.
 */
import { h } from '../game/dom';
import type { Mentor, Who } from './mentor';
import type { Farm, Card } from './farm';

export interface CardInfo {
  id: string;
  emoji: string;
  title: string;
  text: string;
  who: Who;
  quiz: { q: string; choices: string[]; answer: number; why: string };
}

export const CARDS: CardInfo[] = [
  { id: 'downhill', emoji: '⛰️', who: 'tamo', title: 'Water flows downhill',
    text: 'Water in a pipe only reaches places lower than the water in the tank. It never climbs by itself.',
    quiz: { q: 'The water in the tank is 2 m high. Can a pipe bring it to a field 3 m high?', choices: ['Yes', 'No'], answer: 1, why: '3 m is higher than 2 m, and water only flows down.' } },
  { id: 'capacity', emoji: '🛢️', who: 'tamo', title: 'A tank holds a fixed amount',
    text: 'A 100 L tank holds 100 L. Pour in more and the rest spills over.',
    quiz: { q: 'A 100 L tank has 90 L in it. 30 L of rain fall in. How much spills?', choices: ['10 L', '20 L', '30 L'], answer: 1, why: 'Only 10 L more fit (100 − 90), so 30 − 10 = 20 L spill.' } },
  { id: 'weight', emoji: '⚖️', who: 'tamo', title: '1 litre of water weighs 1 kg',
    text: 'A full 100 L tank carries 100 kg of water, plus the tank itself. A stand must hold all of it.',
    quiz: { q: 'How much do 5 litres of water weigh?', choices: ['1 kg', '5 kg', '50 kg'], answer: 1, why: '1 L weighs 1 kg, so 5 L weigh 5 kg.' } },
  { id: 'pressure', emoji: '🗼', who: 'tamo', title: 'Higher tank, more pressure',
    text: 'Every 10 m of height gives about 1 bar of pressure. A tall stand sends water to higher ground and makes it flow faster.',
    quiz: { q: 'Which tank can send water to higher ground?', choices: ['A tank on a tall stand', 'A tank on the ground'], answer: 0, why: 'The higher the water starts, the higher it can reach.' } },
  { id: 'roofrain', emoji: '🌧️', who: 'tamo', title: '1 mm of rain on 1 m² gives 1 litre',
    text: 'Rain on a roof runs into the gutter. Litres = roof area in m² × rain in mm. Gutters lose a little, about 1 litre in 5.',
    quiz: { q: '1 mm of rain falls on 1 m² of roof. About how much water is that?', choices: ['1 litre', '10 litres', '100 litres'], answer: 0, why: '1 mm deep over 1 m² is 1 litre.' } },
  { id: 'goat', emoji: '🐐', who: 'mira', title: 'A goat drinks 4 to 11 L a day',
    text: 'More when it is hot, and more when she gives milk. Ours drink about 5 L, and 8 L in the dry season.',
    quiz: { q: 'About how much does a goat drink in a day?', choices: ['Half a litre', 'About 5 litres', 'About 50 litres'], answer: 1, why: 'A goat drinks about 4 to 11 litres a day.' } },
  { id: 'hen', emoji: '🐔', who: 'mira', title: 'A hen drinks about ¼ litre a day',
    text: 'About a glass of water, and up to half as much again when it is very hot.',
    quiz: { q: 'About how much does a hen drink in a day?', choices: ['About ¼ litre', 'About 5 litres', 'About 20 litres'], answer: 0, why: 'A laying hen drinks about 0.2 to 0.3 L a day.' } },
  { id: 'veg', emoji: '🥕', who: 'mira', title: 'Vegetables need about 4 L per m² on a hot day',
    text: 'A vegetable bed needs about 25 mm of water a week. In hot, dry weather that is about 4 litres for each square metre every day.',
    quiz: { q: 'Our carrot bed is 6 m². About how much water does it need on a hot, dry day?', choices: ['About 4 L', 'About 24 L', 'About 240 L'], answer: 1, why: '6 m² × 4 L = 24 L.' } },
  { id: 'gear', emoji: '🥽', who: 'tamo', title: 'Gear before tools',
    text: 'Gloves, goggles and closed shoes go on before any tool. Saw only on the bench with the wood clamped. Tools go back on the wall.',
    quiz: { q: 'In the workshop, what comes first?', choices: ['Pick up the saw', 'Put on gloves and goggles'], answer: 1, why: 'Gear first, always. Tools wait until you are ready.' } },
  { id: 'valve', emoji: '🚰', who: 'oki', title: 'Close the valve first',
    text: 'Before any plumbing job, stop the water: close the valve. Children always ask an adult first.',
    quiz: { q: 'A pipe is leaking. What is the first step?', choices: ['Unscrew the pipe', 'Close the valve (and tell an adult)', 'Wait and see'], answer: 1, why: 'Stopping the water makes everything else safe and dry.' } },
  { id: 'drips', emoji: '💧', who: 'oki', title: 'About 4,000 drips make 1 litre',
    text: 'One drip is about ¼ millilitre. A tap dripping once a second loses about 20 litres a day.',
    quiz: { q: 'About how many drips make 1 litre?', choices: ['40', '4,000', '4 million'], answer: 1, why: 'A drip is about ¼ mL, so 4,000 drips make 1,000 mL = 1 L.' } },
  // story beta S1 (sources: CDC water treatment; US National Park Service fire facts)
  { id: 'boil', emoji: '🫖', who: 'tamo', title: 'Boil stream water 1 minute',
    text: 'Clear water can still carry germs. A rolling boil for 1 minute makes it safe (3 minutes high up in the mountains).',
    quiz: { q: 'How long do we boil stream water to make it safe to drink?', choices: ['1 second', '1 minute (rolling boil)', '1 hour'], answer: 1, why: 'A rolling boil for 1 minute kills the germs.' } },
  { id: 'firetri', emoji: '🔥', who: 'tamo', title: 'The fire triangle',
    text: 'A fire needs fuel, heat and oxygen. Take one away and it goes out. Put a campfire out with water, stir, and water again until it is cold.',
    quiz: { q: 'A fire needs fuel, heat and…?', choices: ['Oxygen (air)', 'Sand', 'Water'], answer: 0, why: 'Fuel, heat and oxygen. Remove one and the fire goes out.' } },
  { id: 'mapscale', emoji: '🗺️', who: 'tamo', title: 'Maps have a scale and a north',
    text: 'North is at the top of a map. The scale tells how far things really are: on our map 1 square is 1 m.',
    quiz: { q: 'On a map where 1 square = 1 m, the spring is 6 squares away. How far is it really?', choices: ['1 m', '6 m', '60 m'], answer: 1, why: '6 squares × 1 m = 6 m.' } },
  { id: 'thatch', emoji: '🛖', who: 'tamo', title: 'A thatched roof: steep and thick',
    text: 'Grass thatch needs a roof slope of at least 45° so rain runs off before it soaks in, and 2 to 3 layers, 15 to 20 cm thick (FAO). Flat or thin thatch leaks.',
    quiz: { q: 'Our grass roof leaks. Which fix works?', choices: ['Make the walls taller', 'A steeper roof and more layers', 'Paint the door'], answer: 1, why: 'Steep (45° or more) and thick (2 to 3 layers) keeps the rain out.' } },
  { id: 'area', emoji: '📐', who: 'tamo', title: 'Perimeter and area',
    text: 'Perimeter = the way all round (add the 4 sides): it tells how much wall to build. Area = the squares inside (width × depth): it tells how much floor you get.',
    quiz: { q: 'A hut 3 m by 2 m. How many metres of wall go all round?', choices: ['6 m', '10 m', '5 m'], answer: 1, why: '3 + 2 + 3 + 2 = 10 m. (The floor is 3 × 2 = 6 m².)' } },
  { id: 'rope', emoji: '🪢', who: 'tamo', title: 'Twisted rope',
    text: 'Twist 3 strands of plant fibre together and the rope is nearly 3 times as strong as one strand (a bit less, because twisting bends the fibres).',
    quiz: { q: 'Why do we twist 3 strands into one rope?', choices: ['It looks nicer', 'It is much stronger', 'It is lighter'], answer: 1, why: 'The strands share the load: nearly 3 times as strong.' } },
  { id: 'axe', emoji: '🪓', who: 'tamo', title: 'An axe is a wedge and a lever',
    text: 'The thin edge is a wedge that pushes the wood apart. The handle is a lever: the head moves faster than your hands. Real axes only with a grown-up; keep everyone at least two axe lengths away.',
    quiz: { q: 'Which edge splits wood more easily?', choices: ['A thin, sharp edge', 'A thick, round edge'], answer: 0, why: 'A thin wedge needs less force to push the wood apart.' } },
  { id: 'donkey', emoji: '🫏', who: 'mira', title: 'A donkey\'s fair load',
    text: 'A fit donkey should carry no more than about 50 kg, balanced on both sides (The Donkey Sanctuary). Water, rest and a fair load keep a working animal healthy.',
    quiz: { q: 'At most how much should a donkey carry?', choices: ['About 5 kg', 'About 50 kg', 'About 500 kg'], answer: 1, why: 'About 50 kg, balanced on both sides.' } },
  { id: 'workers', emoji: '🐕', who: 'mira', title: 'Working animals',
    text: 'Dogs herd and guard flocks, cats keep mice from food stores, donkeys and oxen carry and pull. People and animals have worked together for thousands of years, and good farmers care for them in return.',
    quiz: { q: 'What does a guard dog do at night?', choices: ['Barks to keep foxes away', 'Lays eggs', 'Pulls the plough'], answer: 0, why: 'It stays with the animals and barks to scare foxes away.' } },
  { id: 'sunhat', emoji: '👒', who: 'mira', title: 'Sun hats',
    text: 'In the dry season the sun is strong. A hat with a brim of about 6 cm shades a child\'s face, ears and neck (Cancer Council). Drink water often too.',
    quiz: { q: 'Which hat protects you best from the sun?', choices: ['A cap', 'A wide-brimmed hat', 'No hat, just a fringe'], answer: 1, why: 'A wide brim (about 6 cm) shades the face, ears and neck.' } },
  { id: 'wells', emoji: '🪣', who: 'tamo', title: 'Wells and hand pumps',
    text: 'A hand pump at the top of a well lifts water only about 7 m: air pressure can\'t push it higher. Deeper wells need a pump down below, or a rope and bucket. Near the sea, wells can turn salty.',
    quiz: { q: 'The water is 9 m down. Will a hand pump at the top lift it?', choices: ['Yes', 'No, about 7 m is the limit'], answer: 1, why: 'Suction pumps lift water only about 7 m.' } },
  { id: 'dam', emoji: '🧱', who: 'tamo', title: 'Dams and water pressure',
    text: 'Water pressure grows with depth, about 1 bar more for every 10 m. So a dam wall is thickest at the bottom, and a spillway lets flood water pass safely.',
    quiz: { q: 'Where is a dam wall thickest?', choices: ['At the top', 'At the bottom'], answer: 1, why: 'The deeper the water, the harder it pushes.' } },
  { id: 'crops', emoji: '🌱', who: 'mira', title: 'Seeds and seasons',
    text: 'Each crop has its season. Broad beans and wheat grow through the cool, rainy months; tomatoes need warmth. Rows have space between them so each plant gets light and water (RHS).',
    quiz: { q: 'Which crop needs warm weather?', choices: ['Broad beans', 'Tomatoes', 'Wheat'], answer: 1, why: 'Tomatoes are planted out when the cold is over.' } },
  { id: 'tides', emoji: '🌊', who: 'tamo', title: 'Tides',
    text: 'The sea rises and falls twice a day: high tides come about 12 h 25 min apart (NOAA), so they are about 50 minutes later each day. In the Mediterranean the change is small, about 20 to 40 cm.',
    quiz: { q: 'High tide at 06:00. About when is the next one?', choices: ['12:00', '18:25', '06:00 tomorrow'], answer: 1, why: '6:00 + 12 h 25 min = 18:25.' } },
  { id: 'float', emoji: '🛶', who: 'tamo', title: 'Why wood floats',
    text: 'Wood is lighter than the same amount of water (pine about 500 kg per m³, water 1000). The water pushes up with the weight of the water moved aside (Archimedes), so logs can carry a load.',
    quiz: { q: 'Why does a log float?', choices: ['It is lighter than the same amount of water', 'It is long', 'It is brown'], answer: 0, why: 'Less dense than water: the water holds it up.' } },
  // measuring, stars and light (geometry; reflection law; Polaris stands within 1 degree of the celestial pole, NASA)
  { id: 'measure', emoji: '📏', who: 'tamo', title: 'Measure, then make',
    text: 'Furniture must fit the room and you must fit the furniture: a bed is a bit longer than its sleeper, and you need about half a metre to walk past.',
    quiz: { q: 'You are 1 m 30 tall. Which bed do we build?', choices: ['1 m long', '1 m 50 long', '4 m long'], answer: 1, why: 'A bit longer than you: room for your feet, and it still fits in the hut.' } },
  { id: 'northstar', emoji: '⭐', who: 'tamo', title: 'The star that stays',
    text: 'The Earth turns, so the stars seem to move across the sky. The North Star stands almost exactly above the North Pole, so it stays in its place and shows where north is.',
    quiz: { q: 'Why does the North Star stay in one place?', choices: ['It stands above the Earth\'s axis', 'It is the biggest star', 'It is tied to the moon'], answer: 0, why: 'Everything turns around the axis, and this star is almost on it.' } },
  { id: 'mirror', emoji: '🪞', who: 'tamo', title: 'A mirror doubles the turn',
    text: 'Light leaves a mirror at the same angle as it came in. So when you turn the mirror by 10°, the light turns by 20°.',
    quiz: { q: 'You turn the mirror by 15°. How far does the light move?', choices: ['15°', '30°', '90°'], answer: 1, why: 'Always double: 2 × 15° = 30°.' } },
  // the far island (stoneware basics; food safety: salt draws out water, FAO)
  { id: 'claypot', emoji: '🏺', who: 'mira', title: 'Why a clay pot cools water',
    text: 'A little water seeps through the clay and dries on the outside. Drying takes heat away, so the water inside stays cooler than the air.',
    quiz: { q: 'What cools the water in a clay pot?', choices: ['Water drying on the outside', 'The brown colour', 'The lid'], answer: 0, why: 'Evaporation takes heat with it, like sweat on your skin.' } },
  { id: 'salting', emoji: '🧂', who: 'mira', title: 'Salt keeps food',
    text: 'Salt pulls water out of fish and meat. The germs that spoil food need water, so salted and dried food keeps for months.',
    quiz: { q: 'How does salt keep fish from spoiling?', choices: ['It makes the fish cold', 'It takes the water away', 'It hides the smell'], answer: 1, why: 'Without water, the germs cannot grow.' } },
];
export const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c])) as Record<string, CardInfo>;
export const BOX_DAYS = [1, 2, 4, 8, 16];

/** Add a day count to a local date string (YYYY-MM-DD). */
export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** A new card goes in box 0 and comes back tomorrow. Already known: nothing changes. */
export function learn(f: Farm, id: string, today: string): { farm: Farm; isNew: boolean } {
  if (!CARD[id] || f.journal[id]) return { farm: f, isNew: false };
  return { farm: { ...f, journal: { ...f.journal, [id]: { got: today, box: 0, due: addDays(today, BOX_DAYS[0]) } } }, isNew: true };
}

/** Cards due for a quiz today, the most overdue first. */
export function dueCards(f: Farm, today: string): string[] {
  return Object.entries(f.journal).filter(([, c]) => c.due <= today).sort((a, b) => (a[1].due < b[1].due ? -1 : 1)).map(([id]) => id);
}

/** Remembered: up one box, back later. Forgotten: back to box 0, back tomorrow. */
export function review(c: Card, right: boolean, today: string): Card {
  const box = right ? Math.min(BOX_DAYS.length - 1, c.box + 1) : 0;
  return { ...c, box, due: addDays(today, BOX_DAYS[box]) };
}

/* ---------------------------------------------------------------- the quiz (start of a later session) */
export async function journalQuiz(m: Mentor, f: Farm, today: string, save: (f: Farm) => void, max = 2): Promise<Farm> {
  const ids = dueCards(f, today).slice(0, max);
  if (!ids.length || f.lastQuiz === today) return f;
  await m.say(CARD[ids[0]].who, `Welcome back! Before we start, ${ids.length === 1 ? 'one question' : 'two questions'} from your Field Journal.`, ['Ask me ▸']);
  for (const id of ids) {
    const c = CARD[id];
    const box = h('div.mt-extra.col');
    const pick = await new Promise<number>((done) => {
      const ch = h('div.task-choices.wide');
      c.quiz.choices.forEach((x, i) => ch.append(h('button.task-choice', { type: 'button', 'data-choice': i, onclick: () => done(i) }, x)));
      box.append(ch);
      m.say(c.who, `${c.emoji} ${c.quiz.q}`, [], box);
    });
    const right = pick === c.quiz.answer;
    f = { ...f, journal: { ...f.journal, [id]: review(f.journal[id], right, today) } };
    save(f);
    await m.say(c.who, right ? `Yes! ${c.quiz.why}` : `Not quite: ${c.quiz.why} This card comes back tomorrow.`, ['Next ▸']);
  }
  f = { ...f, lastQuiz: today };
  save(f);
  return f;
}

/* ---------------------------------------------------------------- the journal page */
export function journalPage(f: Farm, onClose: () => void, openLibrary: () => void): HTMLElement {
  const got = CARDS.filter((c) => f.journal[c.id]);
  const page = h('div.ob-page.jr-page', h('div.ob-card',
    h('div.row.between', h('h1', '📔 Field Journal'), h('button.ob-btn', { type: 'button', onclick: () => { page.remove(); onClose(); } }, 'Close')),
    h('p.muted', `${got.length} of ${CARDS.length} cards. New cards come from what happens on your island.`),
    h('div.jr-grid', ...[...CARDS].sort((a, b) => Number(!f.journal[a.id]) - Number(!f.journal[b.id])).map((c) => f.journal[c.id]
      ? h('div.jr-card', { 'data-card': c.id }, h('div.jr-emoji', c.emoji), h('strong', c.title), h('p', c.text))
      : h('div.jr-card.locked', h('div.jr-emoji', '❔'), h('strong', 'Not found yet')))),
    h('button.ob-btn.go', { type: 'button', onclick: () => { page.remove(); openLibrary(); } }, `📚 Library${f.trails.length ? ` (${f.trails.length} of 3 trails)` : ''}`)));
  return page;
}
