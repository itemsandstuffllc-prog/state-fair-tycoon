import { readAddress } from '../grounds/camera.ts';
import type { AnimalSetting } from '../grounds/pens.ts';
import graphics from './graphics.json';
import { CROWD } from './settings.ts';
import type { Level } from './settings.ts';

/** How the guests are drawn: realistic people, or figures built in code. */
export type GuestSetting = 'realistic' | 'code';

/** The choice of a list that a word names, or null when it names none. */
const among = <W extends string>(words: readonly W[], said: string | null | undefined): W | null => words.find((w) => w === said) ?? null;

/** How the guests are drawn: what the page's address asks for, or else what the player chose on an earlier visit (`kept`). Realistic unless one of them says otherwise. */
export const guestSetting = (query: string, kept: string | null = null): GuestSetting => among(CHOICES.guests, new URLSearchParams(query).get('guests')) ?? among(CHOICES.guests, kept) ?? 'realistic';

/** The level of people a device starts with: fewer on a phone or a tablet. */
export const levelFor = (touch: boolean): Level => (touch ? CROWD.level.touch : CROWD.level.desktop) as Level;

/** What the page's address asks for: a level by name, nobody at all, or nothing, which leaves it to the device. */
export function peopleSetting(query: string): Level | 'none' | null {
  const asked = new URLSearchParams(query).get('people');
  return asked === 'none' ? 'none' : asked && Object.hasOwn(CROWD.levels, asked) ? (asked as Level) : null;
}

/** What the Settings panel offers of the grounds: whether things move, how the animals and the guests are drawn, and how many guests at most. */
export const CHOICES = graphics.choices as { motion: readonly ('on' | 'off')[]; animals: readonly AnimalSetting[]; guests: readonly GuestSetting[]; crowd: readonly Level[] };

/** The names under which the browser keeps the player's choice of motion, animals, guests and crowd between visits. */
export const KEPT = graphics.kept;

/** What the Settings panel shows of the animals and the guests. Nobody at all can only be asked for by the address. */
export interface Graphics { animals: AnimalSetting; guests: GuestSetting; crowd: Level | 'none' }

/** What the page starts with: what its address asks for, or else what the player chose on an earlier visit (`kept`), and for the rest what suits the device. */
export const graphicsAsked = (query: string, touch: boolean, kept: { [G in keyof Graphics]?: string | null } = {}): Graphics => ({
  animals: readAddress(query).animals ?? among(CHOICES.animals, kept.animals) ?? 'realistic',
  guests: guestSetting(query, kept.guests),
  crowd: peopleSetting(query) ?? among(CHOICES.crowd, kept.crowd) ?? levelFor(touch),
});

/** True when the Settings panel starts open: on a screen with room for it, and not on a touch screen. */
export const panelOpen = (width: number, height: number, touch: boolean): boolean => !touch && width > graphics.open.width && height > graphics.open.height;
