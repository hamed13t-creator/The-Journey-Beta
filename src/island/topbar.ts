/**
 * The top of the island screen: the day, how the family is doing and today's plan on the left; map, notebook and bag on
 * the right. On a phone everything else waits behind one button, so that the island can be seen.
 */
import { h } from '../game/dom';
import { boardPage } from './boardpage';
import { GOAL_INFO, seenShare } from './explore';
import { seasonOf } from './farm';
import type { Isle } from './isle';
import { notebook } from './notebook';
import { lookName } from './quality';
import { sfx } from './sfx';
import { NEED_INFO, needOf } from './tools';

/** What the buttons do that belong to other parts of the screen. */
export interface TopActs { zoom(k: number): void; whole(): void; voice(): void; map(): void; bag(): void; journal(): void; clothes(): void; album(): void; parents(): void; look(): void; hasAlbum(): boolean }
/** A phone: little room, so things are folded until they are asked for. */
export const small = matchMedia('(max-height: 500px), (max-width: 600px)');
const chip = (text: string, label: string, act: () => void) => h('button.is-chip', { type: 'button', 'aria-label': label, onclick: act }, text) as HTMLButtonElement;

export class TopBar {
  readonly el: HTMLElement;
  private sub = h('span.is-sub'); private board = h('div.is-board', { role: 'group', 'aria-label': 'Survival board' }); private plan = h('div.is-plan', { role: 'status' });
  private voice: HTMLButtonElement; private album: HTMLButtonElement; private look: HTMLButtonElement; private book: HTMLButtonElement; private menu: HTMLButtonElement; private tools: HTMLElement; private title: HTMLButtonElement;
  /** Today's plan and the board are open; on a phone only when the player wants to see them. */
  private open = !small.matches; private away: (e: Event) => void;
  constructor(private g: Isle, private acts: TopActs) {
    this.title = h('button.is-title', { type: 'button', onclick: () => { this.open = !this.open; sfx.tap(); this.refresh(); } }, h('strong', 'My island'), this.sub) as HTMLButtonElement;
    this.voice = chip('', 'Voice on or off', acts.voice); this.album = chip('📷', 'Photo album', acts.album); this.look = chip('', 'Look of the island', acts.look);
    this.book = chip('📖', 'The notebook', () => { if (!g.busy) void notebook(g); });
    this.menu = chip('☰', 'More', () => this.fold(!this.tools.classList.contains('open'))); this.menu.classList.add('is-menu');
    const more = h('div.is-more', chip('＋', 'Zoom in', () => acts.zoom(0.8)), chip('－', 'Zoom out', () => acts.zoom(1.25)), chip('⌂', 'Whole island', acts.whole), chip('📔', 'Field Journal', acts.journal), chip('👕', 'My clothes', acts.clothes), this.album, this.voice, chip('👪', 'Parents', acts.parents), this.look);
    this.tools = h('div.is-tools', g.build.undoBtn, chip('🗺️', 'Map', acts.map), this.book, chip('🎒', 'My bag', acts.bag), this.menu, more);
    more.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b && !/^Zoom/.test(b.getAttribute('aria-label')!)) this.fold(false); });
    this.away = (e) => { if (!this.tools.contains(e.target as Node)) this.fold(false); }; document.addEventListener('pointerdown', this.away); small.addEventListener('change', g.refresh);
    this.el = h('div.is-top', h('div.is-left', this.title, this.board, this.plan), this.tools); this.switched();
  }
  destroy() { document.removeEventListener('pointerdown', this.away); small.removeEventListener('change', this.g.refresh); }
  private fold(open: boolean) { this.tools.classList.toggle('open', open); this.menu.setAttribute('aria-expanded', String(open)); }
  /** Voice, look or the album changed. */
  switched() { const p = this.g.profile; this.voice.textContent = p.voice || p.sound ? '🔊' : '🔇'; this.look.textContent = `⚙ ${lookName()}`; this.album.hidden = !this.acts.hasAlbum(); }

  refresh() {
    const { g } = this, { farm, quest } = g, free = g.profile.step === 'free'; this.el.hidden = !free; if (!free) return;
    this.sub.textContent = `Day ${farm.day} · ${seasonOf(farm.day) === 'rainy' ? '🌧️ rainy' : '☀️ dry'} season${farm.drought ? ' · drought' : ''}`;
    this.title.setAttribute('aria-expanded', String(this.open)); this.title.setAttribute('aria-label', `Day ${farm.day}: ${this.open ? 'hide' : 'show'} the plan of today`); this.board.hidden = this.plan.hidden = !this.open; this.book.hidden = g.story.riddle !== 'understood';
    const goals = g.walk.board(), need = needOf(quest.fedDay ?? 0, quest.house?.day ?? 0, farm.day), info = NEED_INFO[need];
    this.board.replaceChildren(...goals.map((b) => h('button.is-goalchip', { type: 'button', 'data-goal': b.goal, 'data-state': b.state, 'aria-label': `${GOAL_INFO[b.goal].name}: ${b.next}`, onclick: () => g.pages.append(boardPage(goals, seenShare(g.terrain, quest.fog), this.acts.map)) }, h('span', GOAL_INFO[b.goal].emoji), h('i', { 'aria-hidden': 'true' }))),
      h('button.is-goalchip.need', { type: 'button', 'data-need': need, 'aria-label': info.text, onclick: () => g.say(info.text) }, h('span', info.emoji)));
    this.plan.replaceChildren(h('strong.is-plan-h', `📋 Day ${farm.day} plan`), ...g.jobs.plan().map((it) => it.run && !it.done ? h('button.is-plan-i', { type: 'button', onclick: () => { if (g.walk.free()) void g.run(it.run!); } }, '○ ', it.text) : h('div.is-plan-i' + (it.done ? '.done' : ''), it.done ? '✓ ' : '○ ', it.text)));
  }
}
