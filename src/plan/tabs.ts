import { PLAN_LABELS as W } from '../labels.ts';
import { el } from '../page.ts';

/** One tab of the planning page. Without a panel it is shown, but it cannot be opened yet. */
export interface Tab { id: string; name: string; panel?: HTMLElement }

/** Fills a tab bar and wires it to its panels. The arrow keys, Home and End go from tab to tab, as they do in other programs. */
export function setUpTabs(bar: HTMLElement, tabs: readonly Tab[]): void {
  const buttons = tabs.map(({ id, name, panel }) => {
    const button = el('button', { type: 'button', role: 'tab', id: `tab-${id}`, ...(panel ? { 'aria-controls': panel.id } : { 'aria-disabled': 'true' }) }, name, ...(panel ? [] : [el('small', {}, W.later)]));
    panel?.setAttribute('role', 'tabpanel');
    panel?.setAttribute('aria-labelledby', button.id);
    return button;
  });
  const open = (at: number): void => {
    if (!tabs[at]!.panel) return;
    tabs.forEach(({ panel }, i) => { buttons[i]!.setAttribute('aria-selected', String(i === at)); if (panel) panel.hidden = i !== at; });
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
  const first = Math.max(0, tabs.findIndex((t) => t.panel));
  open(first); reach(first);
}
