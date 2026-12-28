// Makes the small colour picture of one person out of the big colour maps, and a second one that marks the clothes. Reads no files.

/** A picture of 8 bit numbers, row by row from the top, with this many numbers for each dot. */
export interface Picture { width: number; height: number; each: number; dots: Uint8Array }

/** Reads a plain TGA colour map with 24 or 32 bits a dot, as the library's are. Gives red, green, blue, and how solid it is where the file says. */
export function readTga(bytes: Uint8Array): Picture {
  const kind = bytes[2], width = bytes[12]! + bytes[13]! * 256, height = bytes[14]! + bytes[15]! * 256, each = bytes[16]! / 8, down = (bytes[17]! & 32) !== 0, from = 18 + bytes[0]!;
  if (kind !== 2 || (each !== 3 && each !== 4) || bytes.length < from + width * height * each) throw new Error('this kind of TGA cannot be read');
  const dots = new Uint8Array(width * height * each);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const a = from + ((down ? y : height - 1 - y) * width + x) * each, b = (y * width + x) * each;
    dots[b] = bytes[a + 2]!; dots[b + 1] = bytes[a + 1]!; dots[b + 2] = bytes[a]!;
    if (each === 4) dots[b + 3] = bytes[a + 3]!;
  }
  return { width, height, each, dots };
}

/** A box: left, top, wide and high. */
export type Box = readonly [number, number, number, number];
/** The part of a person's picture that each of the library's maps gets, in dots. */
export type Sheet = { size: number; maps: Record<string, Box> };

/** The place on a person's picture for a place on one of the library's maps. Both run from 0 to 1, the picture's from the top left. */
export function onSheet(sheet: Sheet, map: string, u: number, v: number): [number, number] {
  const box = sheet.maps[map];
  if (!box) throw new Error(`the sheet has no room for the map ${map}`);
  const c = (n: number): number => Math.min(1, Math.max(0, n));
  return [(box[0] + c(u) * box[2]) / sheet.size, (box[1] + (1 - c(v)) * box[3]) / sheet.size];
}

/** One triangle on a person's picture, with the kind of cloth it is taken for: 0 none, 1 top, 2 bottom. */
export interface Patch { at: readonly (readonly [number, number])[]; kind: number }

/** Which dots the triangles cover, and what they are taken for: 255 where there is nothing, else the kind. A dot counts when a triangle touches it. */
export function covered(patches: readonly Patch[], size: number): Uint8Array {
  const out = new Uint8Array(size * size).fill(255);
  for (const { at, kind } of patches) {
    const [a, b, c] = at.map(([u, v]) => [u * size, v * size]) as [number, number][] as [[number, number], [number, number], [number, number]], area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]], side = (p: [number, number], q: [number, number], x: number, y: number): number => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.sign(area);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(size - 1, Math.floor(Math.max(...ys))); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(size - 1, Math.floor(Math.max(...xs))); x++) if (side(a, b, x + 0.5, y + 0.5) > -0.75 && side(b, c, x + 0.5, y + 0.5) > -0.75 && side(c, a, x + 0.5, y + 0.5) > -0.75) out[y * size + x] = kind;
  }
  return out;
}

/** Fills the dots that nothing covers with the colours round them, so that a small copy of the picture does not take up the black between the pieces. */
export function filled(dots: Float32Array, each: number, known: Float32Array, size: number): Float32Array {
  if (size === 1) return dots;
  const half = size / 2, small = new Float32Array(half * half * each), seen = new Float32Array(half * half), out = dots.slice();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x, j = (y >> 1) * half + (x >> 1), w = known[i]!; seen[j]! += w; for (let k = 0; k < each; k++) small[j * each + k]! += dots[i * each + k]! * w; }
  for (let j = 0; j < half * half; j++) { const w = seen[j]!; if (w > 0) for (let k = 0; k < each; k++) small[j * each + k]! /= w; seen[j] = Math.min(1, w); }
  const under = filled(small, each, seen, half);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x; if (known[i]! < 1) for (let k = 0; k < each; k++) { const w = known[i]!; out[i * each + k] = dots[i * each + k]! * w + under[((y >> 1) * half + (x >> 1)) * each + k]! * (1 - w); } }
  return out;
}

/** What a person's clothes are made of, and what must be painted over. Boxes are on the library's own maps, from 0 to 1 from the top left: [map, left, top, wide, high]. */
export interface Cloth {
  /** Boxes to take for a kind of cloth, whatever the bones say. */
  force?: { map: string; box: Box; kind: number }[];
  /** Small boxes, such as a label, to paint over with what is round them. */
  wipe?: { map: string; box: Box }[];
  /** Kinds this person has no such cloth for, such as trousers under a dress. */
  without?: number[];
  /** Colours that keep their own look, such as a shirt under a jacket. */
  apart?: string[];
  /** How unlike the skin a dot must be to be cloth, from 0 to 1. */
  skin?: number;
}

const linear = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const back = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
/** How bright a colour is, from its light in red, green and blue. */
const bright = (r: number, g: number, b: number): number => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Paints over a box of a map, sweeping the colours of its left and right edges across it. */
export function wiped(p: Picture, [left, top, wide, high]: Box): void {
  const x0 = Math.max(1, Math.floor(left * p.width)), x1 = Math.min(p.width - 2, Math.ceil((left + wide) * p.width)), y0 = Math.floor(top * p.height), y1 = Math.min(p.height - 1, Math.ceil((top + high) * p.height));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let k = 0; k < p.each; k++) { const a = p.dots[(y * p.width + x0 - 1) * p.each + k]!, b = p.dots[(y * p.width + x1 + 1) * p.each + k]!; p.dots[(y * p.width + x) * p.each + k] = Math.round(a + ((b - a) * (x - x0 + 1)) / (x1 - x0 + 2)); }
}

/** A person's two pictures: the colours, three numbers a dot; and the marks, half as wide: how far each dot is a top, how far it is a bottom, and how solid it is. Mean is how bright each cloth is on the whole. */
export interface Painted { colors: Picture; marks: Picture; mean: [number, number]; share: [number, number] }

/** Draws both pictures. The skin is what the hands show. */
export function paintPerson(sheet: Sheet, maps: Readonly<Record<string, Picture>>, patches: readonly Patch[], hands: readonly Patch[], cloth: Cloth): Painted {
  const { size } = sheet, over = covered(patches, size), sum = new Float32Array(size * size * 3), solid = new Float32Array(size * size).fill(1), known = new Float32Array(size * size);
  for (const { map, box } of cloth.wipe ?? []) wiped(maps[map]!, box);
  for (const [name, [left, top, wide, high]] of Object.entries(sheet.maps)) {
    const from = maps[name];
    if (!from) continue;
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
      const i = (top + y) * size + left + x, x0 = Math.floor((x * from.width) / wide), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * from.width) / wide)), y0 = Math.floor((y * from.height) / high), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * from.height) / high));
      let n = 0, a = 0, heavy = 0;
      for (let q = y0; q < y1; q++) for (let p = x0; p < x1; p++) {
        const j = (q * from.width + p) * from.each, alpha = from.each === 4 ? from.dots[j + 3]! / 255 : 1, w = from.each === 4 ? alpha + 0.001 : 1;
        for (let k = 0; k < 3; k++) sum[i * 3 + k]! += linear[from.dots[j + k]!]! * w;
        heavy += w; a += alpha; n++;
      }
      for (let k = 0; k < 3; k++) sum[i * 3 + k]! /= heavy;
      solid[i] = a / n;
      known[i] = over[i] === 255 ? 0 : from.each === 4 ? Math.min(1, solid[i]! * 4) : 1;
    }
  }
  // The skin: the middle of what the hands show, in colour and not in brightness.
  const tone = (i: number): [number, number, number] => { const r = Math.sqrt(sum[i * 3]!), g = Math.sqrt(sum[i * 3 + 1]!), b = Math.sqrt(sum[i * 3 + 2]!), s = r + g + b + 1e-4; return [r / s, g / s, s / 3]; }, hand = covered(hands, size), tones: [number, number, number][] = [];
  hand.forEach((h, i) => { if (h !== 255) tones.push(tone(i)); });
  const middle = (k: number): number => { const v = tones.map((t) => t[k]!).sort((a, b) => a - b); return v[v.length >> 1] ?? 0; }, skin = [middle(0), middle(1), middle(2)], limit = cloth.skin ?? 0.035;
  const others = (cloth.apart ?? []).map((hex) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number], s = r + g + b + 1e-4; return [r / s, g / s] as const; }), kinds = new Uint8Array(size * size);
  over.forEach((kind, i) => {
    if (kind === 255 || cloth.without?.includes(kind)) return;
    const [r, g, light] = tone(i), off = Math.hypot(r - skin[0]!, g - skin[1]!, Math.max(0, Math.abs(light - skin[2]!) - 0.16) * 0.35);
    if (off > limit && !others.some(([p, q]) => Math.hypot(r - p, g - q) < 0.045)) kinds[i] = kind;
  });
  for (const { map, box: [left, top, wide, high], kind } of cloth.force ?? []) {
    const [bx, by, bw, bh] = sheet.maps[map]!;
    for (let y = Math.floor(by + top * bh); y < Math.min(by + bh, by + (top + high) * bh); y++) for (let x = Math.floor(bx + left * bw); x < Math.min(bx + bw, bx + (left + wide) * bw); x++) if (over[y * size + x] !== 255) kinds[y * size + x] = kind;
  }
  // Single dots that differ from those round them are noise.
  const calm = kinds.slice(), r = 2;
  for (let y = r; y < size - r; y++) for (let x = r; x < size - r; x++) { const i = y * size + x; if (over[i] === 255) continue; const votes = [0, 0, 0]; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const j = i + dy * size + dx; if (over[j] !== 255) votes[kinds[j]!]!++; } calm[i] = votes.indexOf(Math.max(...votes)); }
  const mean: [number, number] = [0, 0], many: [number, number] = [0, 0];
  let all = 0;
  calm.forEach((kind, i) => { if (over[i] === 255) return; all++; if (!kind) return; mean[kind - 1]! += bright(sum[i * 3]!, sum[i * 3 + 1]!, sum[i * 3 + 2]!); many[kind - 1]!++; });
  const full = filled(sum, 3, known, size), colors: Picture = { width: size, height: size, each: 3, dots: Uint8Array.from(full, back) };
  const mark = new Float32Array(size * size * 3);
  calm.forEach((kind, i) => { mark[i * 3] = kind === 1 ? 1 : 0; mark[i * 3 + 1] = kind === 2 ? 1 : 0; mark[i * 3 + 2] = solid[i]!; });
  // Only the cloth marks are carried past the edges. How solid a dot is must stay as it is.
  const spread = filled(mark, 3, Float32Array.from(over, (v) => (v === 255 ? 0 : 1)), size), half = size / 2, small = new Uint8Array(half * half * 3);
  for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) for (let k = 0; k < 3; k++) { let s = 0; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const i = ((y * 2 + dy) * size + x * 2 + dx) * 3 + k; s += k === 2 ? mark[i]! : spread[i]!; } small[(y * half + x) * 3 + k] = Math.round((s / 4) * 255); }
  return { colors, marks: { width: half, height: half, each: 3, dots: small }, mean: mean.map((m, k) => +(m / Math.max(1, many[k]!)).toFixed(4)) as [number, number], share: many.map((m) => +(m / Math.max(1, all)).toFixed(3)) as [number, number] };
}
