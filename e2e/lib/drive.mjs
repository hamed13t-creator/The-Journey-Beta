// The robot's way through the days on the open island: talk, dials, questions and drawing, whatever is on the screen.
const DIAL = '.mt.on .dl';
/** How often "more" is pressed on a dial, by its question. */
const often = (text) => (/my part|same as mine|next part/i.test(text) ? 3 : /how often/i.test(text) ? 8 : 4);
let last = '', again = 0;

export async function dial(T, n) { for (let i = 0; i < n; i++) await T.game((q) => document.querySelector(`${q} [data-act=more]:not([disabled])`)?.click(), DIAL); await T.click(`${DIAL} [data-act=go]`); }
/** One step of the player; false when nobody asks for anything. */
export async function drive(T) {
  await T.step(250);
  for (const q of ['.fc-page .fc-btn', '[data-act=no-page]', '[data-act=gave]', '.map-page [data-act=close-map]']) if (await T.has(q)) { await T.click(q); return true; }
  if (await T.has('.lib-page')) { await T.game(() => [...document.querySelectorAll('.lib-page button')].find((b) => b.textContent.includes('Close')).click()); return true; }
  if (!(await T.game(() => !!document.querySelector('.mt.on:not(.note)')))) return false;
  const text = await T.text('.mt.on .mt-text'); T.said.push(text); (T.names ??= new Set()).add((await T.text('.mt.on .mt-name')).trim()); again = text === last ? again + 1 : 0; last = text;
  if (await T.has(DIAL)) { await dial(T, often(text) + Math.min(8, again)); return true; }
  for (const q of ['.mt.on [data-tap]:not([disabled])', '.mt.on .mt-btns .mt-btn.go', '.mt.on .task-choice:not([disabled])']) if (await T.has(q)) { await T.click(q); return true; }
  if (await T.has('.mt.on .pad-key[data-key="1"]')) { await T.click('.mt.on .pad-key[data-key="1"]'); await T.click('.mt.on .pad-key[data-key="✓"]'); return true; }
  return false;
}
/** Go on until `done`, pressing the big button when nothing else happens; `see` handles what is special and says so. */
export async function live(T, done, see = async () => false, max = 900) {
  for (let k = 0; k < max; k++) {
    if (await T.game(done)) return k;
    if (await see()) { await T.step(200); continue; }
    if (await drive(T)) continue;
    if (await T.has('.is-job') && !(await T.game(() => window.__island.busy()))) await T.click('.is-job');
  }
  throw new Error(`still waiting for ${done}; the bubble says: ${await T.text('.mt.on')}, the button: ${await T.text('.is-job')}`);
}
/** Take a picture the first time only. */
export const once = (T) => { const had = new Set(); return async (name) => { if (!had.has(name)) { had.add(name); await T.step(400); await T.shot(name); } }; };
