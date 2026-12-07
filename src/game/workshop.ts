/**
 * The Island Workshop screen: a creature brings an order, the child fills the crate
 * (or plants an array), presses Deliver. The rule-based tutor (core/) decides everything;
 * this file only shows what it decides.
 */
import { emptyCrate, type Crate } from '../core/checker';
import type { OrderInstance } from '../core/generator';
import { randomSeed } from '../core/rng';
import { SessionRunner, type DeliveryOutcome } from '../core/session';
import { getTemplate, HintStepIds, TemplateIds } from '../core/templates';
import { buildingSvg, creatureSvg, type Mood } from './art';
import { clear, h, svg } from './dom';
import { loadTutor, saveTutor, unlockedTemplates } from './progressState';
import { sfx } from './sound';
import { speak, stopSpeaking } from './speech';
import { load, localLogSink, minutesLeftToday, update } from './store';
import { t } from './strings';
import { voiceLine, type VoiceKind } from './voice';

const MAX_TENS = 19, MAX_ONES = 30;

export function workshopScreen(root: HTMLElement, goIsland: () => void): () => void {
  const save = load();
  const unlocked = unlockedTemplates();
  const unlockedBefore = unlocked.length;
  const { tiers, buildings } = loadTutor();
  const runner = new SessionRunner(unlocked, unlocked[unlocked.length - 1].id, randomSeed(), {
    sink: localLogSink, tiers, buildings, playerId: save.player,
  });
  update((d) => { d.sessions++; });

  // ---- per-order UI state ----
  let crate: Crate = emptyCrate();
  let tiles = new Set<string>();
  let entered = '';
  let shownAt = performance.now();
  let busy = false;
  let highlight = false;
  let ghostTens = 0, ghostOnes = 0;
  let ghostRows = 0;
  let orderText = '';
  let lastTick = performance.now();
  let timeUp = false;

  // ---- play-time tracking (only while this screen is open and visible) ----
  const tick = () => {
    const now = performance.now();
    if (document.visibilityState === 'visible') update((d) => { d.playedMsToday += now - lastTick; });
    lastTick = now;
  };
  const timer = window.setInterval(tick, 5000);

  // ---- layout ----
  clear(root);
  const dots = h('div.dots');
  const creatureBox = h('div.creature-box');
  const bubble = h('div.bubble', { 'aria-live': 'polite' });
  const say = h('div.say');
  const work = h('div.work');
  const hintBtn = h('button.btn.hint', { onclick: onHint, 'aria-label': 'Help' }, '💡 ', t('button.hint'));
  const deliverBtn = h('button.btn.deliver', { onclick: onDeliver }, t('button.deliver'), ' ✓');
  const overlay = h('div.overlay.hidden');
  const toast = h('div.toast.hidden');

  root.append(
    h('div.ws',
      h('div.ws-top',
        h('button.icon', { onclick: leave, 'aria-label': 'Back to island' }, '🏝️'),
        dots,
        h('button.icon', { onclick: () => speak(orderText, true), 'aria-label': 'Read aloud' }, '🔊'),
      ),
      h('div.ws-stage', creatureBox, h('div.speech', bubble, say)),
      work,
      h('div.ws-actions', hintBtn, deliverBtn),
    ),
    overlay, toast,
  );

  showOrder();

  // =====================================================================

  function setCreature(mood: Mood) {
    const id = runner.currentOrder?.templateId ?? TemplateIds.PV2;
    clear(creatureBox);
    creatureBox.append(svg(creatureSvg(id, mood)));
  }

  function renderDots() {
    clear(dots);
    for (let i = 1; i <= runner.totalOrders; i++) {
      dots.append(h(`span.dot${i < runner.orderNumber ? '.done' : i === runner.orderNumber ? '.now' : ''}`));
    }
  }

  async function showOrder() {
    const o = runner.currentOrder!;
    crate = emptyCrate(); tiles = new Set(); entered = '';
    highlight = false; ghostTens = 0; ghostOnes = 0; ghostRows = 0;
    busy = true;
    renderDots();
    setCreature('happy');
    creatureBox.classList.remove('walk-in'); void creatureBox.offsetWidth; creatureBox.classList.add('walk-in');
    say.textContent = '';
    clear(bubble);
    bubble.append(h('span.typing', '• • •'));
    renderWork();
    orderText = await line('order', o, t(o.promptKey, o.values));
    renderBubble();
    speak(orderText);
    shownAt = performance.now();
    busy = false;
  }

  function line(kind: VoiceKind, o: OrderInstance, fallback: string): Promise<string> {
    return voiceLine({ kind, templateId: o.templateId, values: o.values }, fallback);
  }

  /** Order text with numbers coloured when the "highlight digits" hint is on. */
  function renderBubble() {
    const o = runner.currentOrder!;
    clear(bubble);
    const parts = orderText.split(/(\d+)/);
    for (const part of parts) {
      if (!/^\d+$/.test(part)) { bubble.append(part); continue; }
      const n = Number(part);
      const key = Object.keys(o.values).find((k) => o.values[k] === n);
      if (!highlight || !key) { bubble.append(h('b', part)); continue; }
      if (o.templateId === TemplateIds.ARR) {
        bubble.append(h(`b.hl-${key}`, part));
      } else if (part.length === 2) {
        bubble.append(h('b.hl-tens', part[0]), h('b.hl-ones', part[1]));
      } else {
        bubble.append(h('b.hl-ones', part));
      }
    }
    if (highlight && o.templateId !== TemplateIds.ARR) {
      bubble.append(h('div.legend', h('span.hl-tens', 'tens'), ' ', h('span.hl-ones', 'ones')));
    }
  }

  // ---------- work area ----------

  function renderWork() {
    const o = runner.currentOrder!;
    clear(work);
    work.className = 'work work-' + o.templateId;
    if (o.templateId === TemplateIds.ARR) work.append(renderBoard(o));
    else work.append(renderCrateArea());
    if (o.templateId !== TemplateIds.PV2) work.append(renderPad());
  }

  function renderCrateArea(): HTMLElement {
    const crateEl = h('div.crate', { 'aria-label': 'Delivery crate' });
    const blocks = h('div.crate-blocks');
    for (let i = 0; i < crate.tens; i++) blocks.append(rod(() => { crate.tens--; sfx.unpop(); renderWork(); }));
    for (let i = crate.tens; i < ghostTens; i++) blocks.append(rod(null, true));
    const ones = h('div.ones-wrap');
    for (let i = 0; i < crate.ones; i++) ones.append(cube(() => { crate.ones--; sfx.unpop(); renderWork(); }));
    for (let i = crate.ones; i < ghostOnes; i++) ones.append(cube(null, true));
    blocks.append(ones);
    if (!crate.tens && !crate.ones && !ghostTens && !ghostOnes) blocks.append(h('div.crate-empty', t('hint.dragHere')));
    crateEl.append(blocks);

    const tenPile = h('button.pile.pile-ten', { 'aria-label': 'Ten rod' }, rod(null), h('span.pile-label', '10'));
    const onePile = h('button.pile.pile-one', { 'aria-label': 'One cube' }, cube(null), h('span.pile-label', '1'));
    dragSource(tenPile, crateEl, addTen);
    dragSource(onePile, crateEl, addOne);

    const bundle = h('button.btn.small', { onclick: doBundle, disabled: crate.ones < 10 || crate.tens >= MAX_TENS }, '🔗 ', t('button.bundle'));
    const unbundle = h('button.btn.small', { onclick: doUnbundle, disabled: crate.tens < 1 || crate.ones > MAX_ONES - 10 }, '✂️ ', t('button.unbundle'));

    return h('div.crate-area', crateEl, h('div.tray', tenPile, onePile, h('div.trade', bundle, unbundle)));
  }

  function rod(onClick: (() => void) | null, ghost = false): HTMLElement {
    const el = h(`div.rod${ghost ? '.ghost' : ''}`);
    for (let i = 0; i < 10; i++) el.append(h('i'));
    if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); if (!busy) onClick(); });
    return el;
  }

  function cube(onClick: (() => void) | null, ghost = false): HTMLElement {
    const el = h(`div.cube${ghost ? '.ghost' : ''}`);
    if (onClick) el.addEventListener('click', (e) => { e.stopPropagation(); if (!busy) onClick(); });
    return el;
  }

  function addTen() { if (crate.tens < MAX_TENS) { crate.tens++; sfx.pop(); renderWork(); } }
  function addOne() { if (crate.ones < MAX_ONES) { crate.ones++; sfx.pop(); renderWork(); } }
  function doBundle() { if (crate.ones >= 10) { crate.ones -= 10; crate.tens++; sfx.bundle(); renderWork(); } }
  function doUnbundle() { if (crate.tens >= 1) { crate.tens--; crate.ones += 10; sfx.bundle(); renderWork(); } }

  /** Tap to add, or drag the block onto the crate. */
  function dragSource(src: HTMLElement, target: HTMLElement, add: () => void) {
    src.addEventListener('pointerdown', (e) => {
      if (busy) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      let ghost: HTMLElement | null = null;
      const move = (ev: PointerEvent) => {
        if (!ghost && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
          ghost = src.firstElementChild!.cloneNode(true) as HTMLElement;
          ghost.classList.add('dragging');
          document.body.append(ghost);
        }
        if (ghost) {
          ghost.style.left = ev.clientX + 'px';
          ghost.style.top = ev.clientY + 'px';
          target.classList.toggle('over', isOver(target, ev));
        }
      };
      const up = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        target.classList.remove('over');
        if (!ghost) { add(); return; }
        ghost.remove();
        if (isOver(target, ev)) add();
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }

  function isOver(el: HTMLElement, ev: PointerEvent): boolean {
    const r = el.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  }

  function renderBoard(o: OrderInstance): HTMLElement {
    const size = Math.max(6, o.values.rows + 1, o.values.cols + 1);
    const n = Math.min(size, 10);
    const board = h('div.board', { style: { gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }, 'aria-label': 'Garden board' });
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const key = `${r},${c}`;
        const planted = tiles.has(key);
        const ghost = !planted && r < ghostRows && c < o.values.cols;
        const cell = h(`button.cell${planted ? '.planted' : ''}${ghost ? '.ghost' : ''}`, { 'aria-label': `row ${r + 1} column ${c + 1}` }, planted ? '🌷' : '');
        cell.addEventListener('click', () => {
          if (busy) return;
          if (planted) { tiles.delete(key); sfx.unpop(); } else { tiles.add(key); sfx.pop(); }
          renderWork();
        });
        board.append(cell);
      }
    }
    return h('div.board-wrap', board);
  }

  function renderPad(): HTMLElement {
    const display = h('div.pad-display', entered || '?');
    const pad = h('div.pad', display);
    const keys = h('div.pad-keys');
    for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0']) {
      keys.append(h('button.key', {
        onclick: () => {
          if (busy) return;
          sfx.tap();
          if (k === '⌫') entered = entered.slice(0, -1);
          else if (entered.length < 3) entered = (entered === '0' ? '' : entered) + k;
          display.textContent = entered || '?';
        },
      }, k));
    }
    pad.append(h('div.pad-label', 'Total'), keys);
    return pad;
  }

  // ---------- actions ----------

  function currentCrate(): Crate {
    const c = { ...crate, tiles: [...tiles].map((s) => { const [row, col] = s.split(',').map(Number); return { row, col }; }) };
    return c;
  }

  async function onDeliver() {
    if (busy || runner.isFinished) return;
    const o = runner.currentOrder!;
    // Not counted as a mistake: nothing to check yet (same as the Unity greybox).
    if (o.templateId === TemplateIds.PV2 && !crate.tens && !crate.ones) return sayLine(t('hint.emptyCrate'), 'think');
    if (o.templateId === TemplateIds.ARR && tiles.size === 0) return sayLine(t('hint.emptyBoard'), 'think');
    if (o.templateId !== TemplateIds.PV2 && entered === '') return sayLine(t('hint.typeTotal'), 'think');

    const out = runner.deliver(currentCrate(), entered === '' ? null : Number(entered), performance.now() - shownAt);
    saveTutor(runner.tiers, runner.buildings);
    if (out.check.correct) await onCorrect(out);
    else await onWrong(out.hintStep, out.answeredOrder, out.replacedWithEasierOrder, out.movedOnWithoutSuccess);
  }

  async function onHint() {
    if (busy || runner.isFinished) return;
    const out = runner.requestHint();
    await onWrong(out.hintStep, out.hintedOrder, out.replacedWithEasierOrder, out.movedOnWithoutSuccess, true);
  }

  async function onCorrect(out: DeliveryOutcome) {
    busy = true;
    sfx.correct();
    setCreature('cheer');
    creatureBox.classList.remove('jump'); void creatureBox.offsetWidth; creatureBox.classList.add('jump');
    update((d) => { d.deliveries[out.buildingId] = (d.deliveries[out.buildingId] ?? 0) + 1; });
    const fallback = out.check.errorType === 'ONES_ONLY' ? t('feedback.onesOnly') : t(`feedback.correct.${Math.floor(Math.random() * 3)}`);
    sayLine(await line('correct', out.answeredOrder, fallback), 'cheer');
    confetti();
    if (out.buildingGrew) {
      setTimeout(() => {
        sfx.grow();
        const name = t('building.' + out.buildingId);
        showToast(out.buildingId, out.buildingStage, out.buildingStage >= 5 ? t('built', { building: name }) : t('grew', { building: name }));
      }, 500);
    }
    await wait(out.buildingGrew ? 2600 : 1600);
    next();
  }

  async function onWrong(step: string | null, o: OrderInstance, replaced: boolean, movedOn: boolean, fromButton = false) {
    busy = true;
    if (!fromButton) sfx.hmm();
    setCreature('think');
    switch (step) {
      case HintStepIds.HighlightDigits:
        highlight = true;
        renderBubble();
        sayLine(await line('hint_check', o, t('hint.check')), 'think');
        break;
      case HintStepIds.GhostTens:
        highlight = true; renderBubble();
        ghostTens = Math.floor(o.expectedAnswer / 10);
        renderWork();
        sayLine(await line('hint_ghost', o, t('hint.ghost')), 'think');
        break;
      case HintStepIds.GhostFirstRow:
        highlight = true; renderBubble();
        ghostRows = 1;
        renderWork();
        sayLine(await line('hint_ghost', o, t('hint.ghostRow')), 'think');
        break;
      case HintStepIds.WorkedExample:
        await workedExample(o);
        if (movedOn) {
          sayLine(t('hint.movedOn'), 'happy');
          await wait(1400);
          return next();
        }
        if (replaced) return showOrder();
        break;
    }
    busy = false;
  }

  function workedExample(o: OrderInstance): Promise<void> {
    const v = o.values;
    const args: Record<string, number | string> = { ...v };
    if (o.templateId === TemplateIds.PV2) {
      Object.assign(args, { tens: Math.floor(o.expectedAnswer / 10), ones: o.expectedAnswer % 10, tensValue: Math.floor(o.expectedAnswer / 10) * 10 });
    } else if (o.templateId === TemplateIds.ADDR) {
      const onesSum = (v.a % 10) + (v.b % 10);
      Object.assign(args, {
        onesA: v.a % 10, onesB: v.b % 10, onesSum, onesLeft: onesSum - 10,
        tensA: Math.floor(v.a / 10), tensB: Math.floor(v.b / 10), tensTotal: Math.floor(o.expectedAnswer / 10), sum: o.expectedAnswer,
      });
    } else {
      Object.assign(args, { addition: Array(v.rows).fill(v.cols).join(' + '), product: o.expectedAnswer });
    }
    const text = t('worked.' + o.templateId, args);
    // Show the full answer as ghosts while the example is open.
    if (o.templateId === TemplateIds.ARR) { ghostRows = v.rows; }
    else { ghostTens = Math.floor(o.expectedAnswer / 10); ghostOnes = o.expectedAnswer % 10; }
    renderWork();
    speak(text);
    return new Promise((resolve) => {
      clear(overlay);
      overlay.classList.remove('hidden');
      overlay.append(h('div.modal.example',
        svg(creatureSvg(o.templateId, 'happy')),
        h('div.example-text', ...text.split('\n').map((l) => h('p', l))),
        h('button.btn.deliver', { onclick: () => { stopSpeaking(); overlay.classList.add('hidden'); resolve(); } }, t('button.ok')),
      ));
    });
  }

  function next() {
    if (!runner.isFinished && minutesLeftToday() <= 0) { timeUp = true; runner.stop(); }
    if (runner.isFinished) return showEnd();
    showOrder();
  }

  function showEnd() {
    tick();
    busy = true;
    const unlockedNow = unlockedTemplates();
    const newPlace = unlockedNow.length > unlockedBefore ? unlockedNow[unlockedNow.length - 1] : null;
    clear(overlay);
    overlay.classList.remove('hidden');
    const title = timeUp ? t('end.timeUp') : t('end.title');
    speak(title);
    const canPlay = minutesLeftToday() > 0;
    overlay.append(h('div.modal.end',
      h('h2', title),
      h('p.big', '⭐'.repeat(Math.min(runner.correctOrders, 8)) || '🌱'),
      h('p', t('end.correct', { n: runner.correctOrders })),
      newPlace ? h('p.unlock', '🎉 ', t('unlocked', { building: t('building.' + getTemplate(newPlace.id).buildingId) })) : null,
      h('div.row',
        canPlay ? h('button.btn.deliver', { onclick: () => { cleanup(); workshopScreen(root, goIsland); } }, t('button.playAgain')) : null,
        h('button.btn', { onclick: leave }, t('button.island')),
      ),
    ));
  }

  function sayLine(text: string, mood: Mood) {
    setCreature(mood);
    say.textContent = text;
    speak(text);
  }

  function showToast(buildingId: string, stage: number, text: string) {
    clear(toast);
    toast.append(svg(buildingSvg(buildingId, stage)), h('span', text));
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2000);
  }

  function confetti() {
    const box = h('div.confetti');
    for (let i = 0; i < 24; i++) {
      box.append(h('i', { style: { left: Math.random() * 100 + '%', background: ['#ffd54f', '#e98fb4', '#5fa8d3', '#6cc070', '#f4a259'][i % 5], animationDelay: Math.random() * 0.3 + 's' } }));
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 1800);
  }

  function leave() {
    cleanup();
    goIsland();
  }

  function cleanup() {
    tick();
    window.clearInterval(timer);
    stopSpeaking();
  }

  return cleanup;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
