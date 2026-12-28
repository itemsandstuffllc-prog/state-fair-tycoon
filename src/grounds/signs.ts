import { BufferAttribute, BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three';
import type { Parts } from './buildings.ts';
import type { Model, Vec } from './model.ts';
import { STYLE } from './style.ts';

/** What is painted on one sign. A sign without a ground is only its letters. The aspect is its width over its height. */
export interface SignPaint { text: string; ink: string; ground: string | null; aspect: number; lines: number; edge?: string }

/** The mark a corner of a sign carries in place of a colour: the paint, then which corner it is. */
const markOf = (paint: string, corner: number): string => `${paint}#${corner}`;

/** Lays a painted sign over four corners, counted against the clock from the bottom left. */
export function signQuad(m: Model, a: Vec, b: Vec, c: Vec, d: Vec, paint: SignPaint): void {
  if (!paint.text) return;
  const key = JSON.stringify({ ...paint, text: paint.text.toUpperCase(), aspect: Math.round(paint.aspect * 100) / 100 }), first = m.colors.length;
  m.quad(a, b, c, d, '');
  [0, 1, 2, 0, 2, 3].forEach((corner, i) => { m.colors[first + i] = markOf(key, corner); });
}

/** Where an upright sign hangs: its size, its middle, its lower edge and its depth. */
export interface SignPlace { wide: number; high: number; x?: number; y: number; z: number; ink: string; ground: string | null; edge?: string; lines: number; back?: boolean }

/** An upright sign that looks along +z, or along -z when it is a back. */
export function signFace(p: Pick<Parts, 'signs'>, text: string, { wide, high, x = 0, y, z, ink, ground, edge, lines, back }: SignPlace): void {
  const w = (wide / 2) * (back ? -1 : 1);
  signQuad(p.signs, [x - w, y, z], [x + w, y, z], [x + w, y + high, z], [x - w, y + high, z], { text, ink, ground, aspect: wide / high, lines, ...(edge ? { edge } : {}) });
}

/** The same sign on the front and the back of a board. Off is how far each stands from the middle of the board. */
export function bothSides(p: Pick<Parts, 'signs'>, text: string, { off, ...at }: SignPlace & { off: number }): void {
  signFace(p, text, { ...at, z: at.z + off });
  signFace(p, text, { ...at, z: at.z - off, back: true });
}

/** A landmark's sign: a dark face with lettering and a row of bulbs right round it, the same on both sides. The only sign with bulbs. */
export function drawMarquee(p: Parts, text: string, wide: number, high: number, y: number, z: number, sides: 1 | 2 = 2): void {
  const { face, ink, bulb, spacing, size, deep, rim } = STYLE.marquee, w = wide / 2 - spacing / 2, h = high - spacing;
  p.solid.box(wide, high, deep, 0, y, z - deep / 2, face, rim);
  for (const f of sides === 2 ? [1, -1] : [1]) {
    const at = f > 0 ? z + 0.02 : z - deep - 0.02;
    signFace(p, text, { wide: wide - spacing * 2, high: high - spacing * 2, y: y + spacing, z: at, ink, ground: face, edge: rim, lines: 2, back: f < 0 });
    const across = Math.round((w * 2) / spacing), up = Math.round(h / spacing), lamp = (x: number, v: number): void => p.glow.box(size, size, size, x, y + spacing / 2 + v - size / 2, at + f * 0.06, bulb);
    for (let i = 0; i <= across; i++) for (const v of [0, h]) lamp(-w + (2 * w * i) / across, v);
    for (let i = 1; i < up; i++) for (const x of [-w, w]) lamp(x, (h * i) / up);
  }
}

/** The best way to break words over a number of lines: the one whose longest line is shortest. */
export function linesOf(text: string, count: number): string[] {
  const words = text.split(' ');
  if (count <= 1 || words.length < 2) return [text];
  let best = [text];
  for (let i = 1; i < words.length; i++) {
    const split = [words.slice(0, i).join(' '), ...linesOf(words.slice(i).join(' '), count - 1)];
    if (Math.max(...split.map((l) => l.length)) < Math.max(...best.map((l) => l.length))) best = split;
  }
  return best;
}

/** Where each sign lies in the shared picture, in pixels. */
export interface Cell { x: number; y: number; w: number; h: number }

/** Puts every sign into rows of one picture. The picture's height is a power of two. */
export function packSigns(aspects: readonly number[], width: number, high: number, gap = 4): { cells: Cell[]; height: number } {
  let x = gap, y = gap;
  const cells = aspects.map((aspect): Cell => {
    // A sign wider than the picture is drawn narrower and stretched back on the board.
    const w = Math.min(width - gap * 2, Math.round(high * aspect));
    if (x + w + gap > width) { x = gap; y += high + gap; }
    const cell = { x, y, w, h: high };
    x += w + gap;
    return cell;
  });
  return { cells, height: 2 ** Math.ceil(Math.log2(y + high + gap)) };
}

/** Every paint used in a model of signs, each once. */
export function paintsOf(m: Model): string[] { return [...new Set(m.colors.map((c) => c.slice(0, c.lastIndexOf('#'))))]; }

/** Paints one sign into its cell, with its words as large as they fit. */
function paintSign(g: CanvasRenderingContext2D, { text, ink, ground, edge, lines }: SignPaint, { x, y, w, h }: Cell): void {
  if (ground) { g.fillStyle = ground; g.fillRect(x - 2, y - 2, w + 4, h + 4); }
  if (edge) { g.strokeStyle = edge; g.lineWidth = h * 0.035; g.strokeRect(x + h * 0.06, y + h * 0.06, w - h * 0.12, h * 0.88); }
  const pad = ground ? h * (edge ? 0.14 : 0.07) : h * 0.01, font = (size: number): string => `${size}px ${STYLE.signs.font}`;
  let best = { size: 0, list: [text] };
  for (let n = 1; n <= lines; n++) {
    const list = linesOf(text, n);
    g.font = font(100);
    const size = Math.min((100 * (w - pad * 2)) / Math.max(...list.map((l) => g.measureText(l).width)), (h - pad * 2) / (list.length * 0.88));
    if (size > best.size) best = { size, list };
  }
  // Short words on a tall board are painted taller, as a sign painter would.
  const tall = Math.max(1, Math.min(STYLE.signs.stretch, (h - pad * 2) / (best.list.length * best.size * 0.88))), step = best.size * 0.88 * tall, cap = best.size * 0.72 * tall;
  g.font = font(best.size);
  g.fillStyle = ink;
  g.textAlign = 'center';
  best.list.forEach((l, i) => { g.setTransform(1, 0, 0, tall, x + w / 2, y + h / 2 + cap / 2 + (i - (best.list.length - 1) / 2) * step); g.fillText(l, 0, 0); });
  g.resetTransform();
}

/** Draws every sign once into one picture and gives the signs' geometry with its place in that picture. */
export function signSheet(m: Model, small: boolean, sharpness: number): { geometry: BufferGeometry; texture: CanvasTexture } {
  const { width, high } = STYLE.signs, k = small ? 0.5 : 1, paints = paintsOf(m), read = paints.map((q) => JSON.parse(q) as SignPaint), { cells, height } = packSigns(read.map((q) => q.aspect), width * k, high * k);
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: width * k, height });
  const g = canvas.getContext('2d')!;
  read.forEach((paint, i) => paintSign(g, paint, cells[i]!));
  const texture = new CanvasTexture(canvas), byPaint = new Map(paints.map((q, i) => [q, cells[i]!])), uv = new Float32Array(m.colors.length * 2);
  Object.assign(texture, { colorSpace: SRGBColorSpace, anisotropy: sharpness });
  m.colors.forEach((c, i) => {
    const cut = c.lastIndexOf('#'), cell = byPaint.get(c.slice(0, cut))!, corner = Number(c.slice(cut + 1));
    uv[i * 2] = (cell.x + (corner === 1 || corner === 2 ? cell.w : 0)) / (width * k);
    uv[i * 2 + 1] = 1 - (cell.y + (corner < 2 ? cell.h : 0)) / height;
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(m.points), 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return { geometry, texture };
}
