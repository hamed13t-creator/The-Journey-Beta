/**
 * Buttons that answer the finger when it lands. A `click` comes only when the finger leaves the screen again, and that
 * tenth of a second is what makes a phone feel slow. Only buttons that lie still are pressed like this; in a list that
 * scrolls the finger may be on its way to scroll, so those keep the usual click. A second finger counts too: one thumb walks,
 * the other one acts.
 */
/** The signs and big buttons of a scene, the answers in the speech bubble, and the round buttons on the island. */
const QUICK = '.sc-act, .sc-goal, .sc-pin, .sc-put:not(.sc-hold), .sc-need, .sc-item, .mt-btns .mt-btn, .letter-btns .mt-btn, .comic-choice, .comic-go .mt-btn, .is-job, .is-home, .is-build, .cp-compass, .cp-call';

/** Listen on the whole page. Returns the way to stop. */
export function quickButtons(root: Document = document): () => void {
  // a phone allows sound and voice only after a finished tap, so the first one (also after coming back to the page) is a usual click
  let awake = false, eat: { x: number; y: number; until: number } | null = null; const now = () => performance.now();
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || !awake) return;
    const b = (e.target as Element).closest?.<HTMLButtonElement>(QUICK); if (!b || b.disabled || scrolls(b)) return;
    eat = { x: e.clientX, y: e.clientY, until: Infinity }; b.click();
  };
  const up = () => { if (eat) eat.until = now() + 500; };
  /** The click of the same finger comes later: it was answered already, and must not press what lies there now. */
  const click = (e: MouseEvent) => {
    if (!e.isTrusted) return; awake = true; const was = eat; eat = null;
    if (was && e.detail > 0 && now() < was.until && Math.hypot(e.clientX - was.x, e.clientY - was.y) < 40) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const away = () => { if (root.hidden) awake = false; };
  root.addEventListener('pointerdown', down, true); root.addEventListener('pointerup', up, true); root.addEventListener('pointercancel', up, true); root.addEventListener('click', click, true); root.addEventListener('visibilitychange', away);
  root.addEventListener('touchstart', none, { passive: true });      // without a listener for touches an iPhone never shows a button as pressed
  return () => { root.removeEventListener('pointerdown', down, true); root.removeEventListener('pointerup', up, true); root.removeEventListener('pointercancel', up, true); root.removeEventListener('click', click, true); root.removeEventListener('visibilitychange', away); root.removeEventListener('touchstart', none); };
}
/** Does the finger perhaps want to scroll here? A long speech bubble on a small phone does. */
const scrolls = (b: Element): boolean => { for (let e = b.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true; return false; };
const none = () => { /* see above */ };
