import { FIRST_HOUR } from './clock.ts';
import { DAY } from './settings.ts';
import { stormNear } from './weather.ts';
import type { SkyDay } from './weather.ts';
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
  /** How dark the shadows of the sun are, from 0 for none under a thick sky to 1, and how wide their soft edge is, 1 on a clear day. */
  shadow: number; soft: number;
  /** The colour of the sky overhead and near the horizon, for the strip above the clock. */
  top: Rgb; low: Rgb;
}

export type { SkyDay };

type Look = typeof data.still.day;
type Air = typeof data.weather.fine;
const COLORS = ['sun', 'sky', 'ground', 'fill', 'haze', 'top', 'low'] as const, POWERS = ['sunPower', 'skyPower', 'fillPower', 'night'] as const;

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb;
const mix = (a: number, b: number, t: number): number => (t <= 0 ? a : t >= 1 ? b : a + (b - a) * t);
const blend = (a: readonly number[], b: readonly number[], t: number): Vector => a.map((x, i) => mix(x, b[i]!, t)) as Vector;
const clamp = (x: number): number => Math.min(1, Math.max(0, x));

const lightOf = (look: Look): Light => ({
  from: data.still.from as Vector, away: data.still.away as Vector, hazy: 1, shadow: 1, soft: 1,
  ...Object.fromEntries(COLORS.map((k) => [k, rgb(look[k])])), ...Object.fromEntries(POWERS.map((k) => [k, look[k]])),
}) as Light;
const DAYLIGHT = lightOf(data.still.day), NIGHTLIGHT = lightOf(data.still.night), HOURS = data.hours.map((h) => ({ at: h.at, light: lightOf(h) }));

/** Two lights mixed. The sun's place is taken from the second as soon as any of it shows, since shadows cannot be mixed. */
export function mixLight(a: Light, b: Light, t: number): Light {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    from: b.from, away: b.away, hazy: mix(a.hazy, b.hazy, t), shadow: mix(a.shadow, b.shadow, t), soft: mix(a.soft, b.soft, t),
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

type Weathered = Omit<Air, 'tint' | 'night'> & { rgb: Rgb; nightSun: number; nightSky: number };
const AIR = ['sun', 'sky', 'share', 'haze', 'shadow', 'soft', 'early'] as const;
const mixAir = (a: Air, b: Air, t: number): Weathered => ({ ...Object.fromEntries(AIR.map((k) => [k, mix(a[k], b[k], t)])), rgb: blend(rgb(a.tint), rgb(b.tint), t), nightSun: mix(a.night.sun, b.night.sun, t), nightSky: mix(a.night.sky, b.night.sky, t) }) as Weathered;

/** What the weather does to the light at an hour of the fair. A storm darkens the sky for its own hours only. */
function airAt(hour: number, day: SkyDay): Weathered {
  if (day.weather !== 'storm') { const air = data.weather[day.weather]; return mixAir(air, air, 0); }
  return mixAir(data.weather[data.stormSky as 'normal'], data.weather.storm, stormNear(hour, day, data.stormEase));
}

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: Rgb): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** How bright the sun, the sky and the soft light are together, without any lamp. A clear noon is a little over 4, and the night under 0.4. */
export const brightness = ({ sun, sunPower, sky, skyPower, fill, fillPower }: Omit<Light, 'night'>): number => sunPower * luminance(sun) + skyPower * luminance(sky) + fillPower * luminance(fill);

/** How far the lamps are up for a brightness, whatever the hour: not at all from `on` upward, and `most` of their light at `full` and below. The rest comes with the night. */
export const lampsFor = (bright: number): number => data.lamps.most * clamp((data.lamps.on - bright) / (data.lamps.on - data.lamps.full));

/** A light under some weather. Weather colours the day. The night keeps most of its own light, so the lamps read the same, and no weather makes it brighter. */
function underAir(base: Light, air: Weathered): Light {
  const dark = base.night, share = air.share * (1 - dark), tinted = (c: Rgb, part = 1): Rgb => blend(c, air.rgb.map((x) => x * (1 - 0.8 * dark)), share * part);
  const light: Light = {
    ...base,
    sun: tinted(base.sun, 0.7), sky: tinted(base.sky, 0.7), fill: tinted(base.fill, 0.7), haze: tinted(base.haze), top: tinted(base.top), low: tinted(base.low),
    sunPower: base.sunPower * mix(air.sun, air.nightSun, dark), skyPower: base.skyPower * mix(air.sky, air.nightSky, dark),
    hazy: mix(air.haze, 1, dark), shadow: base.shadow * mix(air.shadow, Math.max(air.shadow, 0.6), dark), soft: base.soft * air.soft,
  };
  return { ...light, night: Math.max(base.night, lampsFor(brightness(light))) };
}

/** The light of a clock time on a plain day. */
function plainLight(clock: number): Light {
  const next = HOURS.findIndex((h) => h.at >= clock), last = HOURS.at(-1)!, b = next < 0 ? last : HOURS[next]!, a = next <= 0 ? b : HOURS[next - 1]!;
  return mixLight(a.light, b.light, a === b ? 1 : (clock - a.at) / (b.at - a.at));
}

/** The light at an hour of the fair, counted from opening, under a day's weather. Under thick clouds dusk comes early, though the sun stands where it always does. It gets no later than the darkest minute, when the sun is gone and the moon is not up. */
export function clockLight(hour: number, day: SkyDay): Light {
  const clock = FIRST_HOUR + hour, air = airAt(hour, day);
  return underAir({ ...plainLight(Math.max(clock, Math.min(clock + air.early, data.sun.moonFrom))), ...sunAt(clock) }, air);
}

/** The looks of the page's two buttons, from 0 for day to 1 for night, under some weather. */
export const stillUnder = (night: number, weather: SkyDay['weather']): Light => { const air = data.weather[weather]; return underAir(stillLight(night), mixAir(air, air, 0)); };
