/** Minimal DOM helper: h('div.card', {onclick}, child, ...) */
type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(sel: K | string, props?: Props | Child, ...children: Child[]): HTMLElement {
  const [tag, ...classes] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node)) { children.unshift(props as Child); props = undefined; }
  for (const [k, v] of Object.entries((props as Props) ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

export function svg(markup: string): HTMLElement {
  const d = document.createElement('div');
  d.innerHTML = markup.trim();
  return d.firstElementChild as HTMLElement;
}

export function clear(el: Element): void { while (el.firstChild) el.removeChild(el.firstChild); }
