import type { DayContext } from '@sim/core/types.ts';
import { FIRST_HOUR } from './clock.ts';
import { DAY } from './settings.ts';
import data from './sky.json';

/** A colour as red, green and blue from 0 to 1, as written in a #rrggbb code. */
export type Rgb = [number, number, number];
type Vector = [number, number, number];

/** Where the light comes from. */
interface Placed {
  /** The direction the sun or moon stands in, one long: east, up, south. */
  from: Vector;
  /** The side the soft light comes from. */
  away: Vector;
}

/** All the light on the grounds at one moment. Night runs from 0 to 1 and turns the lamps on. */
export interface Light extends Placed {
  sun: Rgb; sunPower: number; sky: Rgb; ground: Rgb; skyPower: number; fill: Rgb; fillPower: number;
  haze: Rgb; /** How thick the haze is against a clear day. */ hazy: number; night: number;
  /** The colour of the sky overhead and near the horizon, for the strip above the clock. */
  top: Rgb; low: Rgb;
}

/** What the sky needs to know about a day. */
export type SkyDay = Pick<DayContext, 'weather' | 'stormFrom' | 'stormTo'>;

type Look = typeof data.still.day;
type Air = typeof data.weather.fine;
const COLORS = ['sun', 'sky', 'ground', 'fill', 'haze', 'top', 'low'] as const, POWERS = ['sunPower', 'skyPower', 'fillPower', 'night'] as const;

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const mix = (a: number, b: number, t: number): number => (t <= 0 ? a : t >= 1 ? b : a + (b - a) * t);
const blend = (a: readonly number[], b: readonly number[], t: number): Vector => a.map((x, i) => mix(x, b[i]!, t)) as Vector;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));

const lightOf = (look: Look): Light => ({
  from: data.still.from as Vector, away: data.still.away as Vector, hazy: 1,
  ...Object.fromEntries(COLORS.map((k) => [k, rgb(look[k])])), ...Object.fromEntries(POWERS.map((k) => [k, look[k]])),
}) as Light;
const DAYLIGHT = lightOf(data.still.day), NIGHTLIGHT = lightOf(data.still.night), HOURS = data.hours.map((h) => ({ at: h.at, light: lightOf(h) }));

/** Two lights mixed. The sun's place is taken from the second as soon as any of it shows, since shadows cannot be mixed. */
export function mixLight(a: Light, b: Light, t: number): Light {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    from: b.from, away: b.away, hazy: mix(a.hazy, b.hazy, t),
    ...Object.fromEntries(COLORS.map((k) => [k, blend(a[k], b[k], t)])), ...Object.fromEntries(POWERS.map((k) => [k, mix(a[k], b[k], t)])),
  } as Light;
}

/** The plain day and night looks of the page's two buttons, from 0 for day to 1 for night. */
export const stillLight = (night: number): Light => mixLight(DAYLIGHT, NIGHTLIGHT, night);

/** How high the sun stands at a clock time, in degrees. Below zero it is down. */
export function sunHeight(clock: number): number {
  const { rise, set, highest } = data.sun;
  return highest * Math.sin((Math.PI * (clock - rise)) / (set - rise));
}

/** Where the light comes from at a clock time: the sun from east by south to west, then the moon. It moves in steps, one for each drawing of the shadows. */
function sunAt(clock: number): Placed {
  const { rise, set, lowest, moonFrom } = data.sun, { still } = data;
  if (clock >= moonFrom) return { from: still.from as Vector, away: still.away as Vector };
  const step = DAY.sunStep / 60, t = Math.floor(clock / step + 1e-6) * step, across = (Math.PI * (t - rise)) / (set - rise);
  // Never lower than a set height, so shadows stay short enough to draw.
  const up = (Math.max(lowest, sunHeight(t)) * Math.PI) / 180, east = Math.cos(across), south = Math.sin(across), out = Math.hypot(still.away[0]!, still.away[2]!);
  return { from: [east * Math.cos(up), Math.sin(up), south * Math.cos(up)], away: [-east * out, still.away[1]!, -south * out] };
}

const mixAir = (a: Air, b: Air, t: number): Air & { rgb: Rgb } => ({ sun: mix(a.sun, b.sun, t), sky: mix(a.sky, b.sky, t), tint: '', rgb: blend(rgb(a.tint), rgb(b.tint), t), share: mix(a.share, b.share, t), haze: mix(a.haze, b.haze, t), lamps: mix(a.lamps, b.lamps, t) });

/** What the weather does to the light at an hour of the fair. A storm darkens the sky for its own hours only. */
function airAt(hour: number, day: SkyDay): Air & { rgb: Rgb } {
  if (day.weather !== 'storm') { const air = data.weather[day.weather]; return mixAir(air, air, 0); }
  const near = Math.min(hour - day.stormFrom, day.stormTo - hour) / data.stormEase + 1;
  return mixAir(data.weather[data.stormSky as 'normal'], data.weather.storm, clamp(near));
}

/** The light at an hour of the fair, counted from opening, under a day's weather. */
export function clockLight(hour: number, day: SkyDay): Light {
  const clock = FIRST_HOUR + hour, next = HOURS.findIndex((h) => h.at >= clock), last = HOURS.at(-1)!;
  const b = next < 0 ? last : HOURS[next]!, a = next <= 0 ? b : HOURS[next - 1]!;
  const base = mixLight(a.light, b.light, a === b ? 1 : (clock - a.at) / (b.at - a.at)), air = airAt(hour, day);
  // Weather colours the day. The night keeps most of its own light, so the lamps read the same.
  const dark = base.night, share = air.share * (1 - dark), tinted = (c: Rgb, part = 1): Rgb => blend(c, air.rgb.map((x) => x * (1 - 0.8 * dark)), share * part);
  return {
    ...base, ...sunAt(clock),
    sun: tinted(base.sun, 0.7), sky: tinted(base.sky, 0.7), fill: tinted(base.fill, 0.7), haze: tinted(base.haze), top: tinted(base.top), low: tinted(base.low),
    sunPower: base.sunPower * mix(air.sun, 1, dark * 0.6), skyPower: base.skyPower * mix(air.sky, 1, dark * 0.6),
    hazy: mix(air.haze, 1, dark), night: Math.max(base.night, air.lamps),
  };
}
