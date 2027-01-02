import { browserKeeper } from '../keeper.ts';
import type { Keeper } from '../keeper.ts';
import type { Light } from '../day/light.ts';
import type { EFFECT_LABELS } from '../labels.ts';
import data from './effects.json';

// What the drawing of the grounds adds to the plain look, by the level of detail and by the player's own switches. Nothing here needs a browser but the keeper of
// those switches. The level Low adds nothing at all, so it looks and costs as it always did.

/** The numbers of the light and the surfaces: which level has what, the strength of the lamps, the grain, the sky, the soft edge of shadows, the shade under things and the colour tone. They live in effects.json. */
export const EFFECTS = data;

/** The name of a switch in Settings. */
export type Switch = keyof typeof data.medium;
/** The switches of what only the level Ultra draws. */
export const DEEP = ['reflections', 'corners', 'rays', 'blur'] as const satisfies readonly Switch[];
/** Every switch, in the order Settings has them. */
export const SWITCHES = data.switches as readonly Switch[];
/** Which switches are on. */
export type Switches = Readonly<Record<Switch, boolean>>;
/** One thing that the shaders add: faded paint, trees in two greens, warm lamps, grain, its finer part, light from the sky's picture, the sky in shiny things, soft shadows, shade under things, light through thin things, the colour tone, and the fair itself seen in water. */
export type Effect = 'PAINT' | 'GREENS' | 'LAMPS' | 'GRAIN' | 'FINE' | 'SKY' | 'MIRROR' | 'SOFT' | 'CONTACT' | 'THIN' | 'GRADE' | 'REFLECT';

/** What the shaders add at a level of detail, 0 to 2, with these switches, and with what only Ultra has. What belongs to the fair itself, its paint, its trees and its lamps, has no switch. */
export function effectsOf(detail: 0 | 1 | 2, on: Switches, ultra = false): Effect[] {
  if (detail === 0) return [];
  const level = detail === 1 ? 'medium' : 'high';
  return [...data.always[level], ...SWITCHES.flatMap((s) => (on[s] ? data[level][s] : [])), ...(ultra && on.reflections ? data.ultra.reflections : [])] as Effect[];
}

/** What is drawn on top of the fair: how much of the smoke and dust, the glow of the lights and the beams, from 0 to 1, and each of the four that only Ultra has. */
export interface Extras { particles: number; glow: number; beams: number; reflections: boolean; corners: boolean; rays: boolean; blur: boolean }

/** What is drawn on top of the fair at a level of detail, 0 to 2, with these switches, and with what only Ultra has. */
export function extrasOf(detail: 0 | 1 | 2, on: Switches, ultra = false): Extras {
  const much = (s: keyof typeof data.extras): number => (on[s] ? data.extras[s][detail]! : 0), deep = (s: (typeof DEEP)[number]): boolean => ultra && detail === 2 && on[s];
  return { particles: much('particles'), glow: much('glow'), beams: much('beams'), reflections: deep('reflections'), corners: deep('corners'), rays: deep('rays'), blur: deep('blur') };
}

/** Whether the picture may be smeared by the camera's own move: only while things move, and never on a device that asks for less motion, whatever the switch of Motion says. */
export const mayBlur = (on: boolean, moving: boolean, calm: boolean): boolean => on && moving && !calm;

/** A place for each switch to be kept between visits. */
export type SwitchKeepers = Readonly<Record<Switch, Keeper>>;
const each = <V>(make: (s: Switch) => V): Record<Switch, V> => Object.fromEntries(SWITCHES.map((s) => [s, make(s)])) as Record<Switch, V>;

/**
 * The switches as the page starts, and the way to turn one. Each is as the page's address asks (`sky=off`), or else as the player left it on an earlier visit, or else on.
 * A press is remembered for the next visit by its word alone.
 */
export function openSwitches(query: string, keepers: SwitchKeepers = each((s) => browserKeeper(data.kept[s]))): { start: Switches; turn(s: Switch, on: boolean): void } {
  const asked = new URLSearchParams(query), word = (w: string | null): boolean | null => (w === 'on' ? true : w === 'off' ? false : null);
  return { start: each((s) => word(asked.get(s)) ?? word(keepers[s].read()) ?? true), turn: (s, on) => keepers[s].write(on ? 'on' : 'off') };
}

/** Puts the switches into the panel of the page's choices, in the words given, and passes on every press. What the page starts with comes back. The words are handed in because the map check loads this file without the simulation that labels.ts needs. */
export function setUpSwitches(query: string, press: (s: Switch, on: boolean) => void, L: typeof EFFECT_LABELS, keepers?: SwitchKeepers): Switches {
  const host = document.getElementById('effects')!, make = (tag: string, text: string): HTMLElement => { const e = document.createElement(tag); e.textContent = text; return e; }, { start, turn } = openSwitches(query, keepers);
  const rows = SWITCHES.map((s) => {
    const row = make('div', ''), name = make('span', L[s].name), words = ['on', 'off'] as const, buttons = words.map((w) => make('button', L[w]));
    const mark = (on: boolean): void => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(on === (i === 0))));
    name.setAttribute('id', `${s}-title`);
    for (const [key, value] of [['role', 'group'], ['aria-labelledby', `${s}-title`], ['title', L[s].tells]] as const) row.setAttribute(key, value);
    buttons.forEach((b, i) => { b.setAttribute('type', 'button'); b.setAttribute('id', `${s}-${words[i]}`); b.addEventListener('click', () => { mark(i === 0); turn(s, i === 0); press(s, i === 0); }); });
    mark(start[s]);
    row.append(name, ...buttons);
    return row;
  });
  host.append(make('summary', L.title), make('p', L.low), ...rows.slice(0, -DEEP.length), make('p', L.ultra), ...rows.slice(-DEEP.length));
  return start;
}

type Three = [number, number, number];
/** A colour tone: what each of the three colours is multiplied by, and how full they are, 1 for as they come. */
export interface Tone { tint: Three; color: number }

/** The colour tone for the light of an hour and its weather, at a fair in poor repair or a tidy one. Warmer and fuller when the sun is low, greyer under a thick sky, and a little greyer all day at a worn fair. */
export function toneOf({ night, from, shadow }: Light, worn: boolean): Tone {
  const g = data.grade, day = 1 - night, low = day * Math.min(1, Math.max(0, (0.5 - from[1]) / 0.28)) * shadow, tone: Tone = { tint: [1, 1, 1], color: 1 };
  for (const [part, by] of [[worn ? g.worn : g.tidy, 1], [g.low, low], [g.thick, (1 - shadow) * day], [g.night, night]] as const) { tone.color *= 1 + (part.color - 1) * by; part.tint.forEach((v, i) => { tone.tint[i]! *= 1 + (v - 1) * by; }); }
  return tone;
}
