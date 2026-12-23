/** The end of a day: the fire, what was done today, how it felt, the diary, the night, and the morning with a new plan. */
import type { Isle } from './isle';
import { feelingsCheck } from './campfire';
import { CARDS } from './journal';
import { libraryPage, nextTrail, type Book } from './library';
import { wait } from './mentor';
import { offerPage } from './mybook';
import { localDate, minutesLeft } from './profile';
import { FEEL_KEY, addFeeling, askedToday, loadFeelings, recap, sleepAfterCampfire } from './rhythm';
import { sfx } from './sfx';
import { endTheDay } from './water';

/** `asleep`: the play time is nearly over, so the day ends here. */
export async function nightfall(g: Isle, asleep: () => void): Promise<void> {
  const camp = g.jobs.camp(), nick = g.name();
  if (g.items.some((q) => q.kind === 'pen') && g.farm.doneToday) g.note('watered the animals');
  g.view?.flyTo(camp.x + 1, camp.z + 2, 8); g.view?.setSky(0.88, { x: camp.x + 1, z: camp.z + 3 }); sfx.tap();
  const did = g.quest.today?.day === g.farm.day ? g.quest.today.did : [];
  await g.mentor.say('tamo', `${recap(did, nick, g.stage() === 'helper')} Look up: the stars are out.`, ['🔥 ▸']);
  await offerPage({ root: g.pages, mentor: g.mentor, day: () => g.farm.day, easy: () => g.easy(), quest: () => g.quest, setQuest: g.setQuest, say: g.say });
  const date = localDate(), felt = loadFeelings();
  if (!askedToday(felt, date)) {
    g.mentor.hide(); const f = await feelingsCheck(g.pages, g.mentor, nick);
    if (f) try { localStorage.setItem(FEEL_KEY, JSON.stringify(addFeeling(felt, { date, day: g.farm.day, f }))); } catch { /* storage full */ }
  }
  const r = await endTheDay(g.jobs.water);
  if (sleepAfterCampfire(g.profile.limitMin, minutesLeft(g.profile))) { g.mentor.hide(); asleep(); g.view?.setSky(0); return; }
  g.view?.setSky(0.3); await wait(500); g.view?.setSky(0);
  await g.jobs.afterNight(r);
  const plan = g.jobs.plan().filter((it) => !it.done).map((it) => it.text.toLowerCase());
  await g.mentor.say('tamo', `Good morning, ${nick}! It's day ${g.farm.day}. ${plan.length ? `Today's plan: ${plan.join(', then ')}.` : 'What do you want to do today?'}`, ['Let\'s go ▸']);
  if (r.happy && !g.farm.trails.length) await didYouKnow(g);
}

/** After a success, never during a task: a "Did you know?" that opens the next Library trail. */
export async function didYouKnow(g: Isle): Promise<void> {
  const t = nextTrail(g.farm.trails); if (!t) return;
  g.setFarm({ ...g.farm, trails: [...g.farm.trails, t.id] });
  if ((await g.mentor.say('mira', `${t.emoji} ${t.teaser}`, ['Later', '📚 Open the Library'])) === 1) { g.mentor.hide(); await new Promise<void>((done) => g.pages.append(libraryPage(g.farm.trails, g.mentor, done, learned(g)))); }
}
/** Everything the player has found out so far, for the Library. */
export const learned = (g: Isle): Book => ({ learned: CARDS.filter((c) => g.farm.journal[c.id]).map((c) => ({ emoji: c.emoji, title: c.title, text: c.text })) });
