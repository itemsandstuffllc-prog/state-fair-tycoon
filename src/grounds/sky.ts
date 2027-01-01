import type { Light } from '../day/light.ts';
import { EFFECTS } from './effects.ts';

// The sky as a picture, made from the light of an hour and its weather: its colour overhead and near the ground, the glow round the sun or the moon, and clouds.
// The camera never looks up, so nobody sees it straight on. It lights the fair, and it shows in water, in wet paving and in glass. Nothing here needs a browser.

const S = EFFECTS.sky;
type Three = [number, number, number];

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const line = ([r, g, b]: readonly number[]): Three => [linear(r!), linear(g!), linear(b!)];
const shine = ([r, g, b]: Three): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A picture with soft noise in it, four bytes a cell and as wide as it is high, that repeats without a seam. */
export interface Soft { size: number; bytes: Uint8Array }

/** The colour of the sky in a direction, one long with y up, before it is fitted to the strength of the light. */
function colorOf(x: number, y: number, z: number, l: { top: Three; low: Three; sun: Three; gray: Three; from: readonly number[]; power: number; cover: number; drift: number }, soft: Soft, out: Three): void {
  const up = Math.max(0, y) ** S.horizon, round = Math.max(0, x * l.from[0]! + y * l.from[1]! + z * l.from[2]!), C = S.clouds;
  const glow = S.glow.reduce((sum, [narrow, much]) => sum + much! * round ** narrow!, 0) * l.power * (1 - l.cover * 0.9);
  // The clouds hang at one height, so they crowd together near the ground.
  const k = (C.scale * soft.size) / (Math.max(0, y) + C.high), u = x * k + l.drift * soft.size, v = z * k, n = soft.size, at = (Math.floor(((v % n) + n) % n) * n + Math.floor(((u % n) + n) % n)) * 4, puff = (soft.bytes[at]! * 0.65 + soft.bytes[at + 1]! * 0.35) / 255;
  const over = smooth(1 - l.cover - C.edge, 1 - l.cover + C.edge, puff), lit = mix(C.dark, C.bright, 1 - puff * l.cover);
  for (let i = 0; i < 3; i++) out[i] = mix(mix(l.low[i]!, l.top[i]!, up) + l.sun[i]! * glow, l.gray[i]! * lit * 2 + l.sun[i]! * glow * 0.3, over);
}

/** The sky at one moment. */
export interface Sky {
  /** Its upper half seen from below, four bytes a cell: the middle is overhead and the rim the horizon. Each byte is the root of a share of `most`. */
  picture: Uint8Array;
  /** The light it throws on a slope, as nine colours that a shader adds up by the slope's direction. */
  dome: Three[];
}

/** Draws the sky of a light. The hour lets the clouds drift. The same light, hour and noise always give the same picture. */
export function skyOf(light: Light, hour: number, soft: Soft, size: number = S.size): Sky {
  const thick = 1 - light.shadow, sun = line(light.sun), gray = line(light.haze), look = { top: line(light.top), low: line(light.low), sun, gray, from: light.from, power: light.sunPower / 4, cover: mix(S.clouds.clear, 1, thick * (1 - 0.5 * light.night)), drift: hour * S.clouds.drift };
  const picture = new Uint8Array(size * size * 4), raw = new Float32Array(size * size * 3), sums = Array.from({ length: 9 }, (): Three => [0, 0, 0]), c: Three = [0, 0, 0], ground = line(light.ground).map((v) => v * light.skyPower) as Three, sky = line(light.sky).map((v) => v * light.skyPower) as Three;
  let all = 0;
  /** Adds the light that comes from a direction to the nine sums. */
  const add = (x: number, y: number, z: number, v: Three, share: number): void => { const by = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)]; for (let k = 0; k < 9; k++) for (let i = 0; i < 3; i++) sums[k]![i]! += v[i]! * by[k]! * share; };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const a = ((i + 0.5) / size) * 2 - 1, b = ((j + 0.5) / size) * 2 - 1, q = a * a + b * b, y = Math.max(0, (1 - q) / (1 + q)), w = q > 1 ? 1 / Math.sqrt(q) : 2 / (1 + q);
    colorOf(a * w, y, b * w, look, soft, c);
    raw.set(c, (j * size + i) * 3);
    if (q >= 1) continue;
    const share = 4 / (1 + q) ** 2; all += share;
    add(a * w, y, b * w, c, share);
  }
  // It gives as much light to level ground as the plain sky of the same hour, so that nothing gets harder to see. Only the colour and the side it comes from are its own.
  const half = (2 * Math.PI) / all, bands = [Math.PI, (2 * Math.PI) / 3, Math.PI / 4], band = (k: number): number => bands[k === 0 ? 0 : k < 4 ? 1 : 2]!;
  const upward = [0, 1, 2].map((i) => sums.reduce((sum, s, k) => sum + s[i]! * half * band(k) * [0.282095, 0.488603, 0, 0, 0, 0, -0.315392, 0, -0.546274][k]!, 0)) as Three, fit = shine(sky) / Math.max(1e-6, shine(upward));
  for (let k = 0; k < raw.length / 3; k++) { for (let i = 0; i < 3; i++) picture[k * 4 + i] = Math.round(255 * Math.sqrt(Math.min(1, (raw[k * 3 + i]! * fit) / S.most))); picture[k * 4 + 3] = 255; }
  const dome = sums.map((s, k) => s.map((v) => v * half * band(k) * fit * S.tint) as Three);
  // The rest is the plain sky and ground of the hour, which are a part that is the same all round and one that runs from up to down.
  for (let i = 0; i < 3; i++) { const plain = (sky[i]! + ground[i]!) / 2, lean = (sky[i]! - ground[i]!) / 2; dome[0]![i]! += (plain * (1 - S.tint) + (ground[i]! / 2) * S.tint) / 0.282095; dome[1]![i]! += (lean * (1 - S.tint) - (ground[i]! / 2) * S.tint) / 0.488603; }
  return { picture, dome };
}

/** The light that a dome throws on a slope, as the shaders work it out. */
export function domeLight(d: readonly Three[], [x, y, z]: Three): Three {
  const by = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
  return [0, 1, 2].map((i) => Math.max(0, d.reduce((sum, c, k) => sum + c[i]! * by[k]!, 0))) as Three;
}
