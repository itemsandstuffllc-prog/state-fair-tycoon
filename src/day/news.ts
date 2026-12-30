import { NEWS_LABELS } from '../labels.ts';
import { newsAsked } from './address.ts';
import type { NewsSetting } from './address.ts';
import { browserKeeper } from '../keeper.ts';
import type { Keeper } from '../keeper.ts';
import { DAY } from './settings.ts';

/** The choice of the page about the news of the night: whether the hour panel opens by itself on a morning when something was found. */
export interface News { readonly opens: boolean }

/**
 * Sets up the buttons of that choice. It starts as the page's address asks, or else as the player left it on an earlier visit. A press is remembered for
 * the next visit, and nothing else is: only the name of the choice is kept, and nothing of a day or a night.
 */
export function setUpNews(query: string, keeper: Keeper = browserKeeper(DAY.kept.news)): News {
  const choices = DAY.news as readonly NewsSetting[], button = (name: NewsSetting): HTMLElement => document.getElementById(`news-${name}`)!;
  let taken = newsAsked(query, keeper.read());
  const choose = (name: NewsSetting): void => { taken = name; for (const n of choices) button(n).setAttribute('aria-pressed', String(n === taken)); };
  document.getElementById('news-title')!.textContent = NEWS_LABELS.title;
  for (const name of choices) { button(name).textContent = NEWS_LABELS[name]; button(name).addEventListener('click', () => { choose(name); keeper.write(name); }); }
  choose(taken);
  return { get opens() { return taken === 'opens'; } };
}
