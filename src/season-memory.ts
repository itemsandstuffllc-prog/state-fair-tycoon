import { keepAddress, readDay, seasonKeeper } from './day/address.ts';
import type { Keeper } from './keeper.ts';

/** What the player can change of a season on one page that the address of another page, further back, does not know of. */
const CHOICES = ['inspection', 'plan', 'fix'];

/** A page's address with the choices of a later one (`kept`), when both are of the same season. Everything else it asks for stays. Any other address stays as it is. */
export function recalled(query: string, kept: string | null): string {
  const here = readDay(query).settings, there = readDay(kept ?? '').settings;
  if (!kept || here.seed !== there.seed || here.start !== there.start || here.level !== there.level || here.manager !== there.manager) return query;
  const mine = new URLSearchParams(query), latest = new URLSearchParams(kept);
  if (CHOICES.every((key) => mine.get(key) === latest.get(key))) return query;
  for (const key of CHOICES) { const value = latest.get(key); if (value) mine.set(key, value); else mine.delete(key); }
  return `?${mine}`;
}

/**
 * Brings a page's address up to date as the player arrives, before anything reads it. The address says what fair is played, so a link, a saved address and a
 * reload mean what they say. Only on the way back or forward through the tab's history are the latest choices of the same season put into it.
 */
export function arriveAt(keeper: Keeper = seasonKeeper): void {
  const [came] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  const now = came?.type === 'back_forward' ? recalled(location.search, keeper.read()) : location.search;
  if (now !== location.search) keepAddress(now);
  keeper.write(now);
  // A browser can bring a page back whole, without running it again.
  addEventListener('pageshow', (e) => { const latest = recalled(location.search, keeper.read()); if (e.persisted && latest !== location.search) location.replace(latest); });
}
