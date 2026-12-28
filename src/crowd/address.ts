import { CROWD } from './settings.ts';
import type { Level } from './settings.ts';

/** The level of people a device starts with: fewer on a phone or a tablet. */
export const levelFor = (touch: boolean): Level => (touch ? CROWD.level.touch : CROWD.level.desktop) as Level;

/** What the page's address asks for: a level by name, nobody at all, or nothing, which leaves it to the device. */
export function peopleSetting(query: string): Level | 'none' | null {
  const asked = new URLSearchParams(query).get('people');
  return asked === 'none' ? 'none' : asked && Object.hasOwn(CROWD.levels, asked) ? (asked as Level) : null;
}
