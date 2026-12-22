/**
 * The scenes of "The Last Light": reading Noor's clues with what the child knows, the evenings by the fire, the pet that
 * remembers Noor, repairing the mill and the lamp, the night Noor comes home, and teaching the next castaway.
 * The story data and rules are in noor.ts. Every scene lets the child act first; numbers are explained afterwards.
 */
import { h } from '../game/dom';
import type { Mentor } from './mentor';
import { wait } from './mentor';
import type { Stage } from './placement';
import type { IslandView } from './view';
import type { Look } from './people';
import { NOOR, LIO, TAMO, MIRA } from './people';
import type { Quest, Find, FindId } from './explore';
import { FIND, PAGES } from './explore';
import { idx, LIGHT, N, type Terrain } from './world';
import { sfx } from './sfx';
import { dial, type DialOpts } from './act';
import { MAP_SAYS, CAVE_STEPS, caveWater, caveOpen, SAIL, OIL, BEAM_DEG, beamAfter, nextEvening, laterLine, LESSONS, PAGE_IDS, type Amount } from './noor';
import { loadBook, saveBook, writePage, bookView } from './mybook';

export interface NoorCtx {
  root: HTMLElement;
  mentor: Mentor;
  view: () => IslandView;
  terrain: Terrain;
  stage: () => Stage;
  easy: () => boolean;
  nick: () => string;
  look: () => Look;
  pet: () => string;
  day: () => number;
  quest: () => Quest;
  setQuest: (q: Quest) => void;
  walkKid: (tile: number) => Promise<void>;
  petWalk: (to: number) => Promise<void>;
  goal: (text: string | null, at?: { x: number; z: number } | null) => void;
  learn: (id: string) => void;
  say: (text: string) => void;
  home: () => { x: number; z: number };
}

/* ====================================================================== Noor's clues */
/** What the child does to get to a page. Page 1 and the well page just lie there. */
export async function readClue(c: NoorCtx, f: Find): Promise<void> {
  if (f.id === 'page3') await cave(c);
  if (f.id === 'page5') await star(c);
}
/** After reading page 2: walk Noor's little map to the cave. */
export async function afterPage(c: NoorCtx, f: Find): Promise<void> {
  const m = c.mentor, easy = c.easy(), stage = c.stage();
  if (f.id === 'page2' && !c.quest().finds.includes('page3')) {
    for (let k = 0; k < 4; k++) {
      const n = await dial(m, 'tamo', `Noor's map says: "${MAP_SAYS[easy ? 'helper' : stage]}" How far do we walk east?`, { icon: '👣', min: 1, max: 8, start: 1, unit: 'm', pictures: easy, go: 'Walk ▸' });
      m.hide();
      await c.walkKid(idx(Math.min(N - 2, FIND.page2.x + n), FIND.page2.z));
      if (n === CAVE_STEPS) break;
      await m.say('tamo', n < CAVE_STEPS ? 'Hm. Only trees here, no way down. Look at the little map again.' : 'Too far, the rocks fall straight into the sea here. Look at the little map again.', ['Go back ▸']);
      m.hide(); await c.walkKid(idx(FIND.page2.x, FIND.page2.z));
    }
    sfx.right();
    await m.say('tamo', `There! A path down to the sea, just as Noor drew it.${easy ? '' : stage === 'builder' ? ' 3 squares, 3 metres.' : ' 6 cm × 50 = 300 cm: 3 metres.'} The cave must be at the bottom.`, ['Go down ▸']);
    c.learn('mapscale');
    c.goal('🌊 Find Noor\'s cave by the sea', { x: FIND.page3.x, z: FIND.page3.z });
  }
  if (f.id === 'page3') {
    await m.say('tamo', `Look at ${c.pet()}! Nose in the scarf, tail going like mad. ${c.pet()} knows this smell. ${c.pet()} knows Noor!`, ['You knew Noor? ▸']);
    c.view().petJoy();
    await m.say('mira', 'So Noor went out to help a ship, and then the lamp burned dry. Noor is not lost. Noor is waiting for a light.', ['Then we make one ▸']);
    c.learn('tides');
  }
  if (f.id === 'page5') await m.say('tamo', 'The key to the tower, and a mill that makes lamp oil. We have everything we need, except one sail.', ['Let\'s fix it ▸']);
}

/** The cave is open only at low tide: how long do we wait? */
async function cave(c: NoorCtx): Promise<void> {
  const m = c.mentor;
  if (c.easy()) {
    for (;;) {
      const i = await m.say('tamo', 'The sea is in the cave! When can we walk in? Tap the picture.', ['🌊🌊🌊', '🌊🌊', '🐚 only sand']);
      if (i === 2) break;
      await m.say('tamo', `Splash! ${c.pet()} is wet up to the ears. The sea is still too high.`, ['Wait a bit ▸']);
    }
    await m.say('tamo', 'The sea went out, all by itself! It goes up and down two times every day.', ['Into the cave ▸']);
    return;
  }
  await m.say('tamo', 'The cave is full of water. The mark on the rock is wet: it is high tide right now. Somebody scratched "come when the sea is low".', ['How long? ▸']);
  let waited = 0;
  for (let k = 0; ; k++) {
    const n = await dial(m, 'tamo', k ? 'Still too deep. How long do we wait now?' : c.stage() === 'builder' ? 'High tide comes twice a day, about every 12 hours. How long do we rest before we try?' : 'High tide comes back every 12 h 25 min. How long do we rest before we try?', { icon: '🕐', min: 1, max: 12, start: 1, unit: 'hours', go: 'Wait ▸' });
    waited += n;
    c.view().setSky(0.35); await wait(500); c.view().setSky(0);
    const deep = caveWater(waited);
    if (caveOpen(waited)) break;
    await m.say('tamo', deep > 0.6 ? `After ${waited} hours it is up to your chest. No chance.` : `After ${waited} hours it is up to your knees. Close!`, ['OK ▸']);
    if (k >= 3) break;
  }
  await m.say('tamo', 'Dry sand all the way in! Low tide sits in the middle between two high tides: half of 12 hours and 25 minutes, so a bit more than 6 hours.', ['Into the cave ▸']);
}

/** The star that never moves: the sky turns, one star stays. */
async function star(c: NoorCtx): Promise<void> {
  const m = c.mentor, v = c.view(), easy = c.easy();
  v.setSky(1);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), sky = document.createElementNS(NS, 'g');
  svg.setAttribute('viewBox', '0 0 320 200'); svg.classList.add('st-sky'); sky.classList.add('st-turn');
  // the Big Dipper: its two outer bowl stars point to the North Star, about 5 times their distance away
  const pole = [160, 88], dip: [number, number][] = [[74, 150], [66, 135], [40, 141], [48, 160], [24, 128], [10, 118], [-6, 116]];
  const extra: [number, number][] = [[240, 40], [262, 58], [285, 44], [303, 66], [282, 78], [210, 150], [120, 30], [200, 20], [100, 60], [250, 130], [180, 165]];
  await m.say('tamo', `Night, by the mill. Noor writes: "I look for the one star that never moves." ${easy ? 'Watch the sky turn!' : 'The sky turns slowly over us, all night long.'}`, ['Look up ▸']);
  await new Promise<void>((done) => {
    const dot = (x: number, y: number, r: number, right: boolean, parent: Element) => {
      const o = document.createElementNS(NS, 'circle'); o.setAttribute('cx', String(x)); o.setAttribute('cy', String(y)); o.setAttribute('r', String(r)); o.setAttribute('fill', '#fff'); parent.append(o);
      const hit = document.createElementNS(NS, 'circle'); hit.setAttribute('cx', String(x)); hit.setAttribute('cy', String(y)); hit.setAttribute('r', '13'); hit.setAttribute('fill', 'transparent'); hit.dataset.star = right ? 'north' : 'other'; parent.append(hit);
      hit.addEventListener('click', () => { if (right) { sfx.right(); o.setAttribute('fill', '#ffe08a'); o.setAttribute('r', '7'); setTimeout(done, 700); } else { sfx.hmm(); o.setAttribute('opacity', '.35'); } });
    };
    for (const [x, y] of dip) dot(x, y, 3, false, sky);
    for (const [x, y] of extra) dot(x, y, 2.2, false, sky);
    svg.append(sky); dot(pole[0], pole[1], 3.2, true, svg);
    m.say('tamo', easy ? 'All the stars turn. One stays still. Tap it!' : 'Which one stays? Tap it.', [], h('div.mt-extra.col', svg as unknown as HTMLElement));
  });
  await m.say('tamo', `The North Star!${easy ? '' : ' The Earth turns under the sky, and this star stands right above its axis. The two outer stars of the Big Dipper\'s bowl point to it.'} From here it stands over the tower. That way is home, for Noor.`, ['Next ▸']);
  c.learn('northstar');
  v.setSky(0);
}

/* ====================================================================== the animal friend remembers */
/** The next page still out there, in story order. */
export const nextPage = (q: Quest): FindId | null => PAGE_IDS.find((id) => !q.finds.includes(id)) ?? null;
export async function petLeads(c: NoorCtx): Promise<void> {
  const id = nextPage(c.quest()); if (!id) return;
  const f = FIND[id], m = c.mentor;
  c.setQuest({ ...c.quest(), sniffDay: c.day() });
  c.view().petJoy();
  await m.say('mira', `${c.pet()} is pulling at your sleeve. Nose down, tail up. ${c.pet()} wants to show you something!`, [`Follow ${c.pet()} ▸`]);
  m.hide();
  c.goal(`🐾 Follow ${c.pet()}`, { x: f.x, z: f.z });
  await c.petWalk(idx(f.x, f.z));
  await c.walkKid(idx(f.x, f.z));
  if (c.quest().finds.includes(id)) c.goal(null, null);
}

/* ====================================================================== the evenings */
export async function evening(c: NoorCtx): Promise<void> {
  const m = c.mentor, e = nextEvening(c.quest().told); if (!e) return;
  c.setQuest({ ...c.quest(), told: [...(c.quest().told ?? []), e.id] });
  if (e.music) { await music(m, e.text); return; }
  const i = await m.say(e.who, e.text, e.options ? e.options.map((o) => o.label) : [e.button ?? 'Next ▸']);
  if (e.options) { c.setQuest({ ...c.quest(), chose: { ...c.quest().chose, [e.id]: i } }); await m.say(e.who, e.options[i].now, ['▸']); }
  else sfx.right();
}
/** The morning after: somebody remembers what the child chose. */
export async function remember(c: NoorCtx): Promise<void> {
  const l = laterLine(c.quest()); if (!l) return;
  c.setQuest({ ...c.quest(), told: [...(c.quest().told ?? []), l.id] });
  await c.mentor.say(l.who, l.text, ['😊 ▸']);
}
/** Bamboo pipes: the longer the pipe, the lower the note (a closed pipe sounds at about speed of sound ÷ (4 × length)). */
async function music(m: Mentor, text: string): Promise<void> {
  const notes: [number, number][] = [[32, 262], [28, 294], [25, 330], [21, 392], [19, 440]];
  await new Promise<void>((done) => m.say('tamo', text, [], h('div.mt-extra.col',
    h('div.mu-pipes', ...notes.map(([cm, f]) => h('button.mu-pipe', { type: 'button', 'data-note': f, 'aria-label': `Pipe of ${cm} cm`, style: { height: `${cm * 3.4}px` }, onclick: () => sfx.note(f) }))),
    h('div.mt-btns', h('button.mt-btn.go', { type: 'button', onclick: () => done() }, '🎶 Play on ▸')))));
  await m.say('tamo', 'The long one sings low, the short one sings high. More air to shake, slower shaking. Mira is dancing. The goat is dancing! Well, almost.', ['👏 ▸']);
}

/* ====================================================================== the child's own pages */
const ABOUT: [string, (q: Quest) => boolean, string][] = [
  ['hut', (q) => !!q.house?.tested, 'You built a hut that stays dry. What should the next one know about building?'],
  ['water', (q) => !!q.waterDone, 'You brought water closer. Draw how, so the next one can do it too.'],
  ['path', (q) => (q.pathStep ?? 0) >= 2, 'Food for everybody! What is your best trick?'],
  ['light', (q) => !!q.relit, 'The light is back. Tell the next one what this island means to you.'],
];
export async function offerPage(c: NoorCtx): Promise<void> {
  const q = c.quest(), next = ABOUT.find(([id, ok]) => ok(q) && !(q.told ?? []).includes(`page-${id}`)); if (!next) return;
  c.setQuest({ ...q, told: [...(q.told ?? []), `page-${next[0]}`] });
  const i = await c.mentor.say('mira', 'Noor wrote pages for whoever comes next. That was us. Who comes after us? Maybe we should write one too.', ['Not tonight', '✏️ Make a page']);
  if (i === 0) return;
  c.mentor.hide();
  const p = await writePage(c.root, c.mentor, { day: c.day(), easy: c.easy(), about: next[2] });
  if (p) { const ok = saveBook([...loadBook(), p]); c.say(ok ? '📖 Your page is in the book.' : 'This phone is full, so the page could not be kept.'); }
}

/* ====================================================================== the mill, the lamp, and Noor */
/** Pick an amount, see what it does, try again. Returns when it works. */
async function getRight(c: NoorCtx, a: Amount, o: Partial<DialOpts> & { icon: string; go: string }, low: string, high: string): Promise<void> {
  const m = c.mentor;
  for (let k = 0; ; k++) {
    const n = await dial(m, 'tamo', k ? 'What do we change?' : a.text, { min: 0, max: a.max, start: 0, unit: a.unit, pictures: c.easy(), ...o });
    if (n === a.need) { sfx.right(); return; }
    await m.say('tamo', n < a.need ? low : high, ['Try again ▸']);
    if (k >= 3) { await m.say('tamo', `Let's do it together. ${a.after}`, ['Together ▸']); return; }
  }
}
const amountKey = (c: NoorCtx): Stage => (c.easy() ? 'helper' : c.stage());

export async function fixMill(c: NoorCtx): Promise<void> {
  const m = c.mentor, w = FIND.windmill, a = SAIL[amountKey(c)];
  m.hide();
  await c.walkKid(idx(w.x - 1, w.z + 1));
  c.view().flyTo(w.x, w.z, 7);
  await getRight(c, a, { icon: '🟨', go: '🧵 Sew it on ▸' }, 'It turns… wobble… wobble… and stops with the small sail on top. That side is too light.', 'It flaps like a wet shirt and hits the wall. That side is too heavy.');
  c.setQuest({ ...c.quest(), mill: true });
  c.view().setMill(true); sfx.place();
  await m.say('tamo', `${a.after} Now it is in balance. Look at it go! The mill turns, the stone turns, and the olives become oil. Lamp oil!`, ['For the tower! ▸']);
}

export async function lightLamp(c: NoorCtx): Promise<void> {
  const m = c.mentor, v = c.view(), a = OIL[amountKey(c)], q = c.quest(), stage = c.stage();
  m.hide();
  await c.walkKid(idx(LIGHT.x, LIGHT.z + 1));
  v.setPerson('tamo', TAMO, LIGHT.x + 1, LIGHT.z + 1); v.setPerson('mira', MIRA, LIGHT.x - 1, LIGHT.z + 1);
  v.flyTo(LIGHT.x, LIGHT.z, 8);
  v.setSky(0.6);
  await m.say('tamo', `The key turns. Dust, a hundred steps, and there it is: the lamp.${q.chose?.oil === 0 ? ' And our little jug, the one you saved.' : q.chose?.oil === 2 ? ' And our half jug, from that evening.' : ''}`, ['Climb up ▸']);
  await getRight(c, a, { icon: '🫙', go: 'Fill the lamp ▸' }, 'The flame would die in the middle of the night, when they need it most.', 'It runs over and the oil drips on the floor. Oil is hard work!');
  await m.say('tamo', c.easy() ? a.after : `${a.after} That will last until morning.`, ['Next ▸']);
  if (!c.easy() && (stage === 'engineer' || stage === 'planner')) {
    for (let k = 0; ; k++) {
      const d = await dial(m, 'tamo', k ? 'Turn it again.' : `The beam shines into the hill. It has to swing ${BEAM_DEG}° to the reef. Turn the mirror.`, { icon: '🪞', min: 0, max: 90, step: 5, start: 0, unit: '°', go: 'Lock it ▸' });
      const b = beamAfter(d);
      if (b === BEAM_DEG) break;
      await m.say('tamo', `You turned the mirror ${d}°, and the light moved ${b}°. ${b > BEAM_DEG ? 'Now it shines past the reef.' : 'Not there yet.'} Interesting…`, ['Again ▸']);
    }
    await m.say('tamo', 'The mirror turns by 30°, the light turns by 60°. Always double: the light comes in at a new angle and goes out at a new angle.', ['Next ▸']);
    c.learn('mirror');
  }
  await m.say('mira', `You do it, ${c.nick()}. It should be you.`, ['🔥 Light the lamp']);
  m.hide();
  c.setQuest({ ...c.quest(), relit: true });
  v.setSky(1);
  document.body.classList.add('cine');                              // nothing but the island and the light
  v.flyTo(15, 9, 24, 2600);
  for (let k = 0; k <= 10; k++) { v.setLight(k / 10); await wait(170); }
  sfx.badge(); v.petJoy();
  await wait(2200); document.body.classList.remove('cine');
  await m.say('tamo', 'It goes round. Over the hill, over the reef, over the black water, all the way out. Now we wait.', ['Wait together ▸']);
  await noorHome(c);
}

async function noorHome(c: NoorCtx): Promise<void> {
  const m = c.mentor, v = c.view(), bx = c.terrain.boat % N, bz = (c.terrain.boat / N) | 0, sea = c.quest().chose?.sea;
  m.hide();
  v.flyTo(bx + 1, bz, 13, 1800);
  v.setPerson('kid', c.look(), bx, bz - 1, [bx + 2, bz + 3]); v.petTo(idx(bx + 1, bz - 1)); v.setPerson('mira', MIRA, bx - 1, bz - 1, [bx + 2, bz + 3]); v.setPerson('tamo', TAMO, bx + 2, bz - 2, [bx + 2, bz + 3]);
  await v.sailIn();
  await m.say('mira', 'There. Between the rocks. A sail!', ['Look! ▸']);
  v.petJoy();
  if (sea !== undefined) { v.setPerson('tamo', TAMO, bx + 3, bz, [bx + 3, bz + 3]); await m.say('tamo', ['I am in the water. I am standing in the water! You sat with me until I could.', 'My feet, my knees… one small step a day, you said! Throw me the rope!', 'I am afraid. And I am going anyway. Throw me the rope!'][sea], ['Go, Tamo! ▸']); }
  v.setPerson('noor', NOOR, bx + 2, bz - 1, [bx, bz - 1]);
  v.flyTo(bx + 1, bz - 1, 7, 1200); v.wave('noor'); v.petJoy(); sfx.right();
  await wait(900);
  await m.say('noor', `Easy, ${c.pet()}, easy! Yes, it's me. … All those people from the ship are safe. We have been on the little rock island, every night, looking for my light.`, ['Noor! ▸']);
  await m.say('noor', 'And every night a bit more of it. First a glow. Then a little more. I said to them: somebody is up there. Somebody is learning.', ['▸']);
  await m.say('noor', `So it was you, ${c.nick()}. I wrote those pages for whoever comes next. I did not know they would bring me home.`, ['Welcome home, Noor ▸']);
}

/* ====================================================================== the ending: whoever comes next */
export async function teachLio(c: NoorCtx): Promise<void> {
  const m = c.mentor, v = c.view(), bx = c.terrain.boat % N, bz = (c.terrain.boat / N) | 0;
  m.hide();
  await c.walkKid(idx(bx, bz - 2));
  v.setPerson('noor', NOOR, bx - 2, bz - 3); v.setPerson('lio', LIO, bx + 1, bz - 1, [bx, bz - 2]);
  v.flyTo(bx, bz - 2, 7);
  await m.say('noor', 'Look down at the beach. A small boat, a small person, wet and tired. They followed the light. This one is yours, I think.', ['Say hello ▸']);
  v.wave('lio');
  await m.say('lio', 'Hello? Is… is somebody here? I saw a light. I am Lio.', ['I am here ▸']);
  for (const l of LESSONS) {
    const i = await m.say('lio', l.sees, l.say);
    if (i === 1 || l.id === 'alone') await m.say('noor', l.other, ['▸']);
    await m.say('lio', l.learned, ['▸']);
  }
  const mine = loadBook();
  if (mine.length) {
    m.hide();
    await new Promise<void>((done) => {
      const page = h('div.ob-page', h('div.ob-card', h('h1', '📖 You give Lio your book'), h('p', 'Lio turns the pages, slowly, one by one.'), bookView(mine), h('button.ob-btn.go', { type: 'button', 'data-act': 'gave', onclick: () => { page.remove(); done(); } }, '"For me?" ▸')));
      c.root.append(page);
    });
  } else await m.say('lio', 'What is this? "For whoever comes next." … Is that me?', ['Yes. That is you ▸']);
  c.setQuest({ ...c.quest(), ending: true });
  v.setSky(0.9); v.setFarLight(true); v.flyTo(12, 13, 27, 2400);
  await wait(1600);
  await m.say('noor', 'You came here and somebody had left a light on for you. Now you leave one on for somebody else. That is all a keeper does.', ['▸']);
  await m.say('tamo', `Um. ${c.nick()}? There, on the horizon. That is not a star. It blinks. Short, long, short. Another island… and they are calling us!`, ['To be continued… ▸']);
  v.setSky(0);
}
export { PAGES };
