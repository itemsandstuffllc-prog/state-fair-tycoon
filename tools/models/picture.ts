// Reads the plain pictures that come with the realistic animals. It opens no files.
import type { Picture } from './glb.ts';

/** Reads a TGA picture with 24 or 32 bits a dot, plain or run by run. The rows come out from the top. */
export function readTga(bytes: Uint8Array): Picture {
  const kind = bytes[2], width = bytes[12]! | (bytes[13]! << 8), height = bytes[14]! | (bytes[15]! << 8), each = bytes[16]! / 8, down = (bytes[17]! & 32) !== 0;
  if ((kind !== 2 && kind !== 10) || (each !== 3 && each !== 4) || !width || !height) throw new Error('this kind of TGA cannot be read');
  const dots = new Uint8Array(width * height * 3);
  let at = 18 + bytes[0]! + (bytes[1]! ? (bytes[5]! | (bytes[6]! << 8)) * Math.ceil(bytes[7]! / 8) : 0), i = 0;
  const put = (from: number): void => { const row = Math.floor(i / width), to = ((down ? row : height - 1 - row) * width + (i % width)) * 3; dots[to] = bytes[from + 2]!; dots[to + 1] = bytes[from + 1]!; dots[to + 2] = bytes[from]!; i++; };
  while (i < width * height) {
    if (at >= bytes.length) throw new Error('the TGA stops too soon');
    if (kind === 2) { put(at); at += each; continue; }
    const head = bytes[at++]!, n = (head & 127) + 1;
    for (let k = 0; k < n && i < width * height; k++) { put(at); if (head < 128) at += each; }
    if (head > 127) at += each;
  }
  return { width, height, dots };
}

/** Which dots lie outside the hide: the pure black ones that hang together with the picture's edge. */
function outside({ width, height, dots }: Picture): Uint8Array {
  const out = new Uint8Array(width * height), todo: number[] = [], see = (i: number): void => { if (!out[i] && !dots[i * 3] && !dots[i * 3 + 1] && !dots[i * 3 + 2]) { out[i] = 1; todo.push(i); } };
  for (let x = 0; x < width; x++) { see(x); see((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { see(y * width); see(y * width + width - 1); }
  while (todo.length) { const i = todo.pop()!, x = i % width; if (x > 0) see(i - 1); if (x < width - 1) see(i + 1); if (i >= width) see(i - width); if (i < width * (height - 1)) see(i + width); }
  return out;
}

/** The same picture made smaller by a whole number, each new dot the mean of those it covers. The mean is of light, not of the written numbers, so the colours stay true. The black round the hide is left out of it, and the hide's edge is spread some way over the black, so no dark line shows along a seam from far off. */
export function smaller(picture: Picture, size: number, spread = 24): Picture {
  const { width, height, dots } = picture, empty = outside(picture), by = Math.max(1, Math.round(Math.max(width, height) / size)), w = Math.floor(width / by), h = Math.floor(height / by), out = new Uint8Array(w * h * 3), light = Float64Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2);
  let bare: number[] = [];
  const filled = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sums = [0, 0, 0], to = y * w + x;
    let n = 0;
    for (let j = 0; j < by; j++) for (let i = 0; i < by; i++) { const from = (y * by + j) * width + x * by + i; if (empty[from]) continue; n++; for (let k = 0; k < 3; k++) sums[k]! += light[dots[from * 3 + k]!]!; }
    if (n === 0) { bare.push(to); continue; }
    filled[to] = 1;
    sums.forEach((s, k) => { out[to * 3 + k] = Math.round((s / n) ** (1 / 2.2) * 255); });
  }
  for (let round = 0; round < spread; round++) {
    const next = bare.flatMap((i) => { const x = i % w, near = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].filter((j) => j >= 0 && j < w * h && filled[j]); return near.length ? [[i, near] as const] : []; });
    for (const [i, near] of next) for (let k = 0; k < 3; k++) out[i * 3 + k] = Math.round(near.reduce((s, j) => s + out[j * 3 + k]!, 0) / near.length);
    for (const [i] of next) filled[i] = 1;
    bare = bare.filter((i) => !filled[i]);
  }
  return { width: w, height: h, dots: out };
}

/** A picture as a plain PPM file, which other tools can read. */
export const ppmOf = ({ width, height, dots }: Picture): Buffer => Buffer.concat([Buffer.from(`P6\n${width} ${height}\n255\n`), dots]);
