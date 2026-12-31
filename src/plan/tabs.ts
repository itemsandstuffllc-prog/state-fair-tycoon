import { PLAN_LABELS as W } from '../labels.ts';
import { el } from '../page.ts';

/** One tab of the planning page. Without a panel it is shown, but it cannot be opened yet. */
export interface Tab { id: string; name: string; panel?: HTMLElement }

/** The tab a page's address asks for, or the first of those that can be opened. */
export function tabIn(query: string, ids: readonly string[]): string {
  const asked = new URLSearchParams(query).get('tab') ?? '';
  return ids.includes(asked) ? asked : ids[0]!;
}

/** A page's address with the open tab in it. The first tab is what an address without one opens, so it is not named. */
export function withTab(query: string, id: string, ids: readonly string[]): string {
  const q = new URLSearchParams(query);
  if (id === ids[0]) q.delete('tab'); else q.set('tab', id);
  return `?${q}`;
}

/** Fills a tab bar and wires it to its panels, with the tab `first` open. `opened` is called when the player opens another. The arrow keys, Home and End go from tab to tab, as they do in other programs. */
export function setUpTabs(bar: HTMLElement, tabs: readonly Tab[], first?: string, opened?: (id: string) => void): void {
  let now = -1;
  const buttons = tabs.map(({ id, name, panel }) => {
    const button = el('button', { type: 'button', role: 'tab', id: `tab-${id}`, ...(panel ? { 'aria-controls': panel.id } : { 'aria-disabled': 'true' }) }, name, ...(panel ? [] : [el('small', {}, W.later)]));
    panel?.setAttribute('role', 'tabpanel');
    panel?.setAttribute('aria-labelledby', button.id);
    return button;
  });
  const open = (at: number): void => {
    if (!tabs[at]!.panel) return;
    tabs.forEach(({ panel }, i) => { buttons[i]!.setAttribute('aria-selected', String(i === at)); if (panel) panel.hidden = i !== at; });
    if (now !== at && now >= 0) opened?.(tabs[at]!.id);
    now = at;
  };
  // One stop for the Tab key: the tab that was last gone to.
  const reach = (at: number): void => { buttons.forEach((b, i) => { b.tabIndex = i === at ? 0 : -1; }); };
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => { open(i); if (tabs[i]!.panel) reach(i); });
    button.addEventListener('keydown', (e) => {
      const last = buttons.length - 1, to = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
      if (to < 0) return;
      e.preventDefault();
      reach(to); buttons[to]!.focus(); open(to);
    });
  });
  bar.replaceChildren(...buttons);
  const start = Math.max(0, tabs.findIndex((t) => t.panel && (first === undefined || t.id === first)));
  open(start); reach(start);
}
