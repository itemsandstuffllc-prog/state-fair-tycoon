import { readAddress } from '../grounds/camera.ts';
import type { AnimalSetting } from '../grounds/pens.ts';
import graphics from './graphics.json';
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

/** What the Graphics panel offers: how the animals and the guests are drawn, and how many guests at most. */
export const CHOICES = graphics.choices as { animals: readonly AnimalSetting[]; guests: readonly GuestSetting[]; crowd: readonly Level[] };

/** What the Graphics panel shows. Nobody at all can only be asked for by the address. */
export interface Graphics { animals: AnimalSetting; guests: GuestSetting; crowd: Level | 'none' }

/** What the page starts with: what its address asks for, and for the rest what suits the device. */
export const graphicsAsked = (query: string, touch: boolean): Graphics => ({ animals: readAddress(query).animals ?? 'realistic', guests: guestSetting(query), crowd: peopleSetting(query) ?? levelFor(touch) });

/** True when the Graphics panel starts open: on a screen with room for it, and not on a touch screen. */
export const panelOpen = (width: number, height: number, touch: boolean): boolean => !touch && width > graphics.open.width && height > graphics.open.height;
