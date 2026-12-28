import { CROWD } from './settings.ts';
import type { Level } from './settings.ts';

/** How the guests are drawn: realistic people, or figures built in code. */
export type GuestSetting = 'realistic' | 'code';

/** How the page's address asks for the guests to be drawn. Realistic unless it says otherwise. */
export const guestSetting = (query: string): GuestSetting => (new URLSearchParams(query).get('guests') === 'code' ? 'code' : 'realistic');

/** The level of people a device starts with: fewer on a phone or a tablet. */
export const levelFor = (touch: boolean): Level => (touch ? CROWD.level.touch : CROWD.level.desktop) as Level;

/** What the page's address asks for: a level by name, nobody at all, or nothing, which leaves it to the device. */
export function peopleSetting(query: string): Level | 'none' | null {
  const asked = new URLSearchParams(query).get('people');
  return asked === 'none' ? 'none' : asked && Object.hasOwn(CROWD.levels, asked) ? (asked as Level) : null;
}
