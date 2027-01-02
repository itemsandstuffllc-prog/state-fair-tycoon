import { drawPen } from './barns.ts';
import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import type { Food } from './foods.ts';
import { foodOf } from './foods.ts';
import { mixColors } from './ground.ts';
import { INSIDES, boothsIn, outOf, seatRows } from './insides-plan.ts';
import type { Booth, Kind, Room, Row } from './insides-plan.ts';
import type { Point } from './map.ts';
import { furnished } from './pens.ts';
import type { Pen } from './pens.ts';
import { closed, grow, outward, random } from './shapes.ts';
import { STANDS, STYLE } from './style.ts';
import { drawTopper } from './toppers.ts';
import { tractor } from './vehicles.ts';

// How the insides of the big buildings look. Every row is drawn in the building's own terms: along its length is x and across it is z. What goes into `fine` is
// small, and only the high settings show it.

const D = INSIDES;

/** What the day says of a building: its booths, the stands of its food court by what they sell and their grade, and how many seats its hall has. */
export interface Filled { booths?: { places: number; open: number; lets: readonly number[] }; food?: readonly { food: string; grade: number }[]; seats?: number }

interface Ink { p: Parts; fine: Parts; room: Room; row: Row; fill: Filled; worn: boolean; next: () => number }

const WOOD = '#a5774c', PALE = '#e8dcc0', IRON = '#3b3e45';

/** A colour as it is at this fair: paler when it is in poor repair. */
const faded = (ink: string, worn: boolean): string => (worn ? mixColors(ink, STANDS.faded, D.booth.faded) : ink);

/** A few things for each kind of booth, on and round its table, which stands at z and is this high. They say what sort of booth it is, without a word. */
const WARES: readonly ((p: Parts, w: number, y: number, z: number, next: () => number) => void)[] = [
  // Home improvement: two windows in their frames.
  (p, w, _y, z) => { for (const x of [-0.26, 0.26]) { p.solid.box(1.1, 1.5, 0.1, x * w, 0.5, z - 1, '#f6f3ea'); p.solid.box(0.86, 1.24, 0.03, x * w, 0.63, z - 0.94, '#9cc3d2'); } },
  // Insurance: a rack of leaflets and a desk lamp.
  (p, w, y, z) => { for (let k = 0; k < 4; k++) p.solid.box(0.3, 0.34, 0.16, (k - 1.5) * 0.42, y, z, ['#f4f0e2', '#3a72a8', '#d9dee1', '#27407a'][k]!); p.solid.box(0.5, 1.3, 0.3, w * 0.36, 0, z - 0.9, '#d9dee1'); },
  // Outreach: a row of small flags.
  (p, w, y, z) => { for (let k = 0; k < 5; k++) { const x = (k - 2) * w * 0.13; p.solid.box(0.04, 0.75, 0.04, x, y, z, IRON); p.solid.box(0.34, 0.24, 0.03, x + 0.18, y + 0.5, z, ['#7b5aa0', '#f4f0e2', '#e0a92e', '#3f8a55', '#d65f8a'][k]!); } },
  // Cookware: pots on a stove.
  (p, _w, y, z) => { p.solid.box(1.5, 0.14, 0.6, 0, y, z, IRON); for (const [x, r] of [[-0.45, 0.26], [0.08, 0.2], [0.5, 0.24]] as const) { p.solid.round(r, r, 0.24, x, y + 0.14, z, '#c9ced2', 9); p.solid.box(0.34, 0.05, 0.06, x + r + 0.12, y + 0.3, z, IRON); } },
  // Cleaning: bottles in two rows, and a mop.
  (p, w, y, z) => { for (let k = 0; k < 10; k++) p.solid.round(0.09, 0.06, 0.34, (k % 5 - 2) * 0.3, y, z + (k < 5 ? -0.14 : 0.14), ['#5fc3c9', '#f4f0e2', '#e0d24a'][k % 3]!, 6); p.solid.bar([w * 0.36, 0, z - 0.6], [w * 0.4, 1.6, z - 1], 0.05, WOOD); },
  // Gadgets: piles of boxes.
  (p, w, y, z, next) => { for (let k = 0; k < 7; k++) p.solid.box(0.34, 0.24 + next() * 0.3, 0.3, (k - 3) * 0.42, y, z, ['#d8683a', '#f6c22f', '#3a72a8', '#f4f0e2'][k % 4]!); p.solid.box(0.9, 0.7, 0.7, -w * 0.34, 0, z - 1, '#c79a63'); },
  // Candy: bins of sweets.
  (p, w, _y, z) => { const n = Math.max(3, Math.floor(w / 0.9)); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.8; p.solid.round(0.32, 0.36, 0.8, x, 0, z - 0.95, '#c79a63', 8); p.solid.round(0.33, 0.12, 0.16, x, 0.8, z - 0.95, ['#f0557a', '#3fb6c9', '#f6c22f', '#7ac74f', '#9a63d1'][k % 5]!, 8); } },
  // Crafts: quilts over a rail, and baskets.
  (p, w, y, z) => { p.solid.box(w * 0.7, 0.06, 0.06, 0, 1.75, z - 1.1, WOOD); for (let k = 0; k < 4; k++) p.solid.box(w * 0.15, 1.1, 0.08, (k - 1.5) * w * 0.17, 0.66, z - 1.1, ['#b8402f', '#dba63c', '#4b6fa8', '#7c8a4a'][k]!); for (const x of [-0.5, 0.3]) p.solid.round(0.16, 0.24, 0.24, x, y, z, '#b98a58', 7); },
  // Health: a massage chair.
  (p, w, _y, z) => { for (const x of [-0.22, 0.22]) { p.solid.box(0.8, 0.45, 0.8, x * w, 0, z - 1, '#34383f'); p.solid.box(0.8, 0.85, 0.24, x * w, 0.45, z - 1.35, '#4a505a'); } },
  // Public agencies and schools: a globe, books and a model on a stand.
  (p, w, y, z) => { p.solid.round(0.05, 0.05, 0.16, -0.5, y, z, IRON, 6); p.solid.ball(0.24, -0.5, y + 0.36, z, '#4f8fc0'); for (let k = 0; k < 5; k++) p.solid.box(0.1, 0.34, 0.26, 0.1 + k * 0.13, y, z, ['#b8402f', '#3f6a45', '#dba63c', '#24304c', '#f4f0e2'][k]!); p.solid.box(0.7, 1, 0.5, w * 0.34, 0, z - 1, PALE, '#3f8a55'); },
];

/** One booth, looking along +z from its own middle: a back and low sides of drape on poles, or two tables and a banner, in the colour of its category. One that is not let is bare floor with a chalk line round it. */
function drawBooth({ p, fine, worn, next }: Ink, b: Booth, index: number): void {
  const B = D.booth, w = b.wide - B.gap, d = b.deep, back = -d / 2, t = B.table;
  if (b.category < 0) {
    const l = B.line, y = D.floor + 0.02, a = w / 2, c = d / 2 - 0.12;
    for (const [x, z, long, deep] of [[0, -c, w, l], [0, c, w, l], [-a, 0, l, c * 2], [a, 0, l, c * 2]] as const) p.solid.sheet([[x - long / 2, z - deep / 2], [x + long / 2, z - deep / 2], [x + long / 2, z + deep / 2], [x - long / 2, z + deep / 2]], y, B.chalk);
    return;
  }
  const ink = faded(B.colors[b.category]!, worn), light = mixColors(ink, '#ffffff', 0.34), cloth = faded(B.cloth, worn), z = d / 2 - 0.75, drape = (index * 7) % 4 !== 1;
  p.solid.sheet([[-w / 2, back], [w / 2, back], [w / 2, d / 2], [-w / 2, d / 2]], D.floor + 0.02, mixColors(ink, '#8d877a', 0.55));
  if (drape) {
    p.solid.box(w, B.high, 0.08, 0, 0, back + 0.1, ink); p.solid.box(w, 0.5, 0.1, 0, B.high - 0.5, back + 0.11, light);
    for (const x of [-w / 2, w / 2]) p.solid.box(0.06, B.side, d * 0.62, x, 0, back + d * 0.31, ink);
    p.solid.box(w * t.share, t.high, t.deep, 0, 0, z, ink, cloth);
    for (const x of [-w / 2, w / 2]) fine.solid.box(0.07, B.high + 0.12, 0.07, x, 0, back + 0.1, '#c9ced2');
    for (let k = 1; k < 6; k++) fine.solid.box(0.05, B.high - 0.5, 0.05, -w / 2 + (w * k) / 6, 0, back + 0.15, mixColors(ink, '#000000', 0.16));
  } else {
    for (const s of [-1, 1]) p.solid.box(w * 0.4, t.high, t.deep, s * w * 0.24, 0, z, ink, cloth);
    p.solid.box(w * 0.86, 0.7, 0.07, 0, B.high - 0.55, back + 0.3, ink, light);
    for (const s of [-1, 1]) p.solid.box(0.09, B.high, 0.09, s * w * 0.43, 0, back + 0.3, '#c9ced2');
  }
  fine.solid.at(0, 0, 0, 0, () => WARES[b.category]!(fine, w, t.high, z, next));
}

/** A long table with a bench on both sides. */
function longTable(p: Parts, x: number, z: number, long: number, cloth: string): void {
  p.solid.box(long, 0.08, 0.85, x, 0.72, z, cloth);
  for (const s of [-1, 1]) { p.solid.box(0.1, 0.72, 0.7, x + s * (long / 2 - 0.3), 0, z, IRON); p.solid.box(long, 0.07, 0.3, x, 0.43, z + s * 0.8, WOOD); for (const q of [-1, 1]) p.solid.box(0.08, 0.43, 0.24, x + q * (long / 2 - 0.3), 0, z + s * 0.8, IRON); }
}

/** A counter of a food court, looking along +z: its back wall with what it sells on top, a hood and the counter itself, in the colours of its own. */
function foodCounter(p: Parts, fine: Parts, x: number, z: number, food: Food, grade: number, pair: readonly [string, string], worn: boolean): void {
  const F = D.food, [main, second] = [faded(pair[0], worn), faded(pair[1], worn)] as const, w = F.wide, back = -F.deep / 2;
  place(p, x, 0, z, 0, () => {
    p.solid.box(w, F.high, 0.18, 0, 0, back, main); p.solid.box(w, 0.7, 0.3, 0, F.high - 0.1, back + 0.05, second, main);
    for (const s of [-1, 1]) p.solid.box(0.18, F.high, F.deep * 0.55, s * w / 2, 0, back + F.deep * 0.27, main);
    p.solid.box(w, F.counter, 0.75, 0, 0, F.deep / 2 - 0.4, second, PALE); p.solid.box(w, 0.2, 0.8, 0, F.counter * 0.45, F.deep / 2 - 0.4, main);
    p.solid.box(w * 0.8, 0.95, 0.7, 0, 0, back + 0.5, '#b4babd');
    p.glow.box(w * 0.84, 0.5, 0.06, 0, F.high - 0.95, back + 0.14, '#ffe2a4');
  });
  place(fine, x, 0, z, 0, () => {
    for (let k = 0; k < 8; k++) fine.solid.quad([-w / 2 + (w * k) / 8, F.high - 0.55, back + 1.7], [-w / 2 + (w * (k + 1)) / 8, F.high - 0.55, back + 1.7], [-w / 2 + (w * (k + 1)) / 8, F.high - 0.05, back + 0.2], [-w / 2 + (w * k) / 8, F.high - 0.05, back + 0.2], k % 2 ? main : second);
    drawTopper(fine, food, [0, F.high + 0.6, back + 0.05], 0, F.topper * (0.8 + grade * 0.08), [main, second]);
  });
}

/** Runs some drawing for so many spots spread over each piece of a row, no closer than every. */
function along(row: Row, every: number, draw: (u: number, room: number, index: number) => void): void {
  let i = 0;
  for (const [a, b] of row.parts) { const n = Math.max(1, Math.floor((b - a) / every)); for (let k = 0; k < n; k++) draw(a + ((b - a) * (k + 0.5)) / n, (b - a) / n, i++); }
}

/** A picture on a wall that looks along +z: a frame, a mount and a few plain fields of colour. */
function picture(p: Parts, x: number, y: number, w: number, h: number, next: () => number): void {
  const inks = ['#3a72a8', '#d8a24a', '#7c8a4a', '#b8553f', '#e8dcc0', '#47626b', '#c98a9a'], ink = (): string => inks[Math.floor(next() * inks.length)]!;
  p.solid.box(w + 0.16, h + 0.16, 0.06, x, y - 0.08, 0.1, '#4b3a2c'); p.solid.box(w, h, 0.02, x, y, 0.14, ink());
  const cut = 0.3 + next() * 0.4; p.solid.box(w, h * cut, 0.02, x, y, 0.15, ink()); p.solid.box(w * 0.3, h * 0.3, 0.02, x + (next() - 0.5) * w * 0.5, y + h * cut * 0.8, 0.16, ink());
}

const DRAW: Record<Kind, (k: Ink) => void> = {
  // All booths are drawn at once with the first of their rows.
  booths: (k) => {
    const { room, fill, row } = k;
    if (!fill.booths || room.rows.find((r) => r.kind === 'booths') !== row) return;
    boothsIn(room, fill.booths.places, fill.booths.lets).forEach((b, i) => place(k.p, b.u, 0, b.v, b.face > 0 ? 0 : Math.PI, () => place(k.fine, b.u, 0, b.v, b.face > 0 ? 0 : Math.PI, () => drawBooth(k, b, i))));
  },
  // The counters stand along the outer wall and look at their tables.
  food: ({ p, fine, room, row, fill, worn }) => {
    const face = row.v > (room.v[0] + room.v[1]) / 2 ? -1 : 1, list = fill.food ?? [], from = row.parts[0]![0], to = row.parts.at(-1)![1], each = Math.min((to - from) / Math.max(1, list.length), D.food.wide * 1.7), mid = (from + to) / 2, edge = row.deep / 2, { every, size } = D.food.table;
    place(p, 0, 0, row.v, face > 0 ? 0 : Math.PI, () => place(fine, 0, 0, row.v, face > 0 ? 0 : Math.PI, () => {
      list.forEach((s, i) => foodCounter(p, fine, face * mid + (i - (list.length - 1) / 2) * each, -edge + D.food.deep / 2, foodOf(s.food), s.grade, STANDS.pairs[(i * 5 + 2) % STANDS.pairs.length] as [string, string], worn));
      for (let z = -edge + D.food.deep + 2.2; z < edge - 0.9; z += every) for (const [a, b] of row.parts) { const n = Math.floor((b - a) / every); for (let i = 0; i < n; i++) {
        const x = face * (a + ((b - a) * (i + 0.5)) / n);
        p.solid.round(0.06, 0.06, 0.72, x, 0, z, IRON, 5); p.solid.round(size / 2, size / 2, 0.07, x, 0.72, z, PALE, 10);
        for (let c = 0; c < 4; c++) { const q = (c + 0.5) * (Math.PI / 2); p.solid.box(0.36, 0.44, 0.36, x + Math.sin(q) * 1.02, 0, z + Math.cos(q) * 1.02, '#7c2236', '#a5485a'); }
      } }
    }));
  },
  tables: ({ p, row, worn }) => along(row, 4.6, (u, room) => { for (const s of [-1, 1]) longTable(p, u, row.v + s * row.deep * 0.25, room - 1, faded(PALE, worn)); }),
  panels: ({ p, fine, row, next, worn }) => along(row, 4.4, (u, room) => {
    p.solid.box(room - 0.5, 2.5, 0.16, u, 0, row.v, faded('#f4f0e6', worn)); for (const s of [-1, 1]) p.solid.box(0.12, 0.08, row.deep * 0.5, u + s * (room / 2 - 0.5), 0, row.v, IRON);
    for (const s of [0, Math.PI]) fine.solid.at(u, 0, row.v, s, () => { const two = next() < 0.5; if (two) for (const q of [-1, 1]) picture(fine, q * room * 0.2, 0.95, 1, 1.25, next); else picture(fine, 0, 0.9, 1.9, 1.35, next); });
  }),
  plinths: ({ p, fine, row, next }) => along(row, 5, (u, _room, i) => {
    p.solid.box(0.9, 0.95, 0.9, u, 0, row.v, '#f4f0e6'); p.solid.box(1.8, 0.1, 0.5, u + 2.4, 0.42, row.v, WOOD); for (const s of [-1, 1]) p.solid.box(0.1, 0.42, 0.4, u + 2.4 + s * 0.7, 0, row.v, IRON);
    const ink = ['#b5603f', '#5f8a8f', '#d8a24a', '#6a6f78'][i % 4]!;
    if (i % 3 === 0) { fine.solid.round(0.16, 0.34, 0.45, u, 0.95, row.v, ink, 10); fine.solid.round(0.34, 0.14, 0.4, u, 1.4, row.v, ink, 10); } else if (i % 3 === 1) { fine.solid.ball(0.3, u, 1.28, row.v, ink, { fine: true }); fine.solid.ball(0.2, u + 0.08, 1.75, row.v, ink, { fine: true }); } else for (let k = 0; k < 4; k++) fine.solid.at(u, 0.95 + k * 0.24, row.v, k * 0.5 + next() * 0.1, () => fine.solid.box(0.5 - k * 0.08, 0.24, 0.5 - k * 0.08, 0, 0, 0, ink));
  }),
  // Steps of crates with what the fields bring in.
  produce: ({ p, fine, row, next, worn }) => along(row, 5.2, (u, room, i) => {
    const w = room - 1.2, crops = ['#d9762b', '#c8402f', '#7aa54c', '#e6b64e', '#8a5a9a', '#b9cf6a'];
    for (const [deep, high] of [[row.deep * 0.72, 0.5], [row.deep * 0.44, 0.85], [row.deep * 0.18, 1.2]] as const) p.solid.box(w, high, deep, u, 0, row.v, WOOD, faded('#c9a877', worn));
    for (const s of [-1, 1]) for (const [z, y] of [[0.29, 0.5], [0.155, 0.85]] as const) for (let k = 0; k < 5; k++) { const x = u + (k - 2) * (w / 5), ink = crops[(i + k + (s > 0 ? 2 : 0)) % crops.length]!; fine.solid.box(w / 5 - 0.16, 0.16, row.deep * 0.1, x, y, row.v + s * row.deep * z, '#8a6a4a', ink); for (let q = 0; q < 2; q++) fine.solid.ball(0.16, x + (q - 0.5) * 0.3, y + 0.2, row.v + s * row.deep * z, mixColors(ink, '#ffffff', next() * 0.2)); }
    fine.solid.ball(0.34, u, 1.42, row.v, '#d9762b', { tall: 0.75 });
  }),
  // The pens stand on the fair's own ground, since their animals do: see pensIn.
  pens: () => {},
  tractors: ({ p, row }) => along(row, 11, (u, _room, i) => {
    const t = tractor(), turn = i % 2 ? Math.PI / 2 : -Math.PI / 2;
    for (const [from, to] of [[t.solid, p.solid], [t.glow, p.glow]] as const) to.at(u, 0, row.v, turn, () => { for (let k = 0; k < from.colors.length; k += 3) { const q = from.points, at = (n: number) => [q[(k + n) * 3]!, q[(k + n) * 3 + 1]!, q[(k + n) * 3 + 2]!] as const; to.tri(at(0), at(1), at(2), from.colors[k]!); } });
    for (const s of [-1, 1]) for (const q of [-1, 1]) p.solid.round(0.06, 0.06, 1, u + s * 3, 0, row.v + q * 1.9, '#c9a24a', 6);
    for (const q of [-1, 1]) p.solid.box(6, 0.07, 0.07, u, 0.86, row.v + q * 1.9, '#7c2236');
  }),
  cases: ({ p, fine, row, next }) => along(row, 3.6, (u, room) => {
    const w = room - 0.9; p.solid.box(w, 0.85, 1.1, u, 0, row.v, '#5b4634', '#f4f0e6'); p.solid.box(w, 0.06, 1.1, u, 1.55, row.v, '#5b4634'); for (const s of [-1, 1]) for (const q of [-1, 1]) p.solid.box(0.06, 0.7, 0.06, u + s * (w / 2 - 0.03), 0.85, row.v + q * 0.52, '#5b4634');
    for (let k = 0; k < 4; k++) fine.solid.round(0.13, 0.11, 0.3 + next() * 0.12, u + (k - 1.5) * (w / 4.4), 0.85, row.v + (k % 2 ? 0.16 : -0.16), ['#d9762b', '#b8402f', '#e6b64e', '#7aa54c'][k]!, 8);
  }),
  // Steps of benches that look at the middle of the building.
  tiers: ({ p, room, row, worn }) => {
    const T = D.tier, face = row.v > (room.v[0] + room.v[1]) / 2 ? -1 : 1, n = Math.floor(row.deep / T.deep);
    for (const [a, b] of row.parts) for (let k = 0; k < n; k++) { const z = row.v + face * (row.deep / 2 - T.deep * (k + 0.5)), high = T.rise * k + 0.1; p.solid.box(b - a, high, T.deep, (a + b) / 2, 0, z, T.step, mixColors(T.step, '#ffffff', 0.18)); p.solid.box(b - a - 1.2, 0.08, 0.32, (a + b) / 2, high + 0.36, z - face * 0.16, faded(T.ink, worn)); }
  },
  // Raked dirt inside a white rail, with a gate at one end.
  ring: ({ p, row, worn }) => {
    const R = D.ring, [a, b] = [row.parts[0]![0], row.parts.at(-1)![1]], w = row.deep / 2, c = Math.min(w, 6), outline: Point[] = [[a + c, -w], [b - c, -w], [b, -w + c], [b, w - c], [b - c, w], [a + c, w], [a, w - c], [a, -w + c]];
    p.solid.at(0, 0, row.v, 0, () => {
      p.solid.sheet(outline, D.floor + 0.05, R.dirt);
      for (let z = -w + 1.2; z < w - 0.8; z += 1.5) { const in_ = Math.max(0, Math.abs(z) - (w - c)); p.solid.sheet([[a + in_ + 0.8, z], [b - in_ - 0.8, z], [b - in_ - 0.8, z + 0.3], [a + in_ + 0.8, z + 0.3]], D.floor + 0.07, R.rake); }
      const edge = closed(outward(outline)), rail = faded(R.rail, worn);
      edge.slice(1).forEach((q, i) => { const o = edge[i]!, n = Math.max(1, Math.round(Math.hypot(q[0] - o[0], q[1] - o[1]) / 3)); for (const y of [0.45, 0.9, R.high]) p.solid.bar([o[0], y, o[1]], [q[0], y, q[1]], 0.1, rail); for (let k = 0; k < n; k++) p.solid.box(0.16, R.high + 0.1, 0.16, o[0] + ((q[0] - o[0]) * k) / n, 0, o[1] + ((q[1] - o[1]) * k) / n, rail); });
    });
  },
  // Folding seats in blocks. Who sits on them comes with the night.
  seats: ({ p, room, row, fill }) => {
    const S = D.seat, { across, lines, pitch } = seatRows(room, fill.seats ?? 1), face = room.stage!.face, [a, b] = row.parts[0]!, front = face < 0 ? b : a, w = across * S.wide;
    for (let i = 0; i < lines; i++) { const u = front + face * pitch * (i + 0.5); p.solid.box(S.deep * 0.8, 0.07, w, u, S.high - 0.07, row.v, S.ink); p.solid.box(0.06, S.back - S.high, w, u + face * S.deep * 0.45, S.high, row.v, S.ink); }
  },
};

/** The stage of the concert hall, seen from its seats: a deck, a dark drape behind it, lights on a truss, speakers and what the band plays on. */
function drawHallStage(p: Parts, fine: Parts, room: Room): void {
  const s = room.stage!, S = D.stage, u = (s.from + s.to) / 2, deep = s.to - s.from, w = s.half * 2;
  place(p, u, 0, 0, s.face * (Math.PI / 2), () => place(fine, u, 0, 0, s.face * (Math.PI / 2), () => {
    p.solid.box(w, S.high, deep, 0, 0, 0, S.case, S.deck); p.solid.box(w, 5.6, 0.3, 0, S.high, -deep / 2 + 0.2, S.drape);
    for (let k = 0; k < 16; k++) fine.solid.box(0.14, 5.6, 0.12, -w / 2 + (w * (k + 0.5)) / 16, S.high, -deep / 2 + 0.4, '#322d3d');
    // Strips of light on the drape.
    for (let k = 0; k < 9; k++) p.glow.box(0.7, 3.6, 0.08, (w * (k - 4)) / 10, S.high + 0.8, -deep / 2 + 0.5, mixColors(S.lamps[k % S.lamps.length]!, S.drape, 0.25));
    // A truss on towers, low enough to stay under the roof, with a row of lamps.
    for (const x of [-w / 2 + 0.4, w / 2 - 0.4]) p.solid.box(0.5, 7.4, 0.5, x, 0, deep / 2 - 0.6, S.truss);
    for (const y of [7.1, 7.7]) p.solid.box(w, 0.14, 0.14, 0, y, deep / 2 - 0.6, S.truss);
    for (let k = 0; k < 14; k++) { const x = -w / 2 + (w * (k + 0.5)) / 14; p.solid.box(0.4, 0.5, 0.4, x, 6.6, deep / 2 - 0.6, S.case); p.glow.box(0.34, 0.1, 0.34, x, 6.5, deep / 2 - 0.6, S.lamps[k % S.lamps.length]!); }
    for (const x of [-w / 2 + 1.3, w / 2 - 1.3]) for (let k = 0; k < 4; k++) p.solid.box(1.6, 0.95, 1.2, x, S.high + k * 1, deep / 2 - 1, S.case, '#3f434c');
    for (const x of [-4, 0, 4]) fine.solid.box(1.3, 0.5, 0.7, x, S.high, deep / 2 - 0.5, S.case, '#3f434c');
    // A drum kit on a low step, and keys.
    p.solid.box(4, 0.4, 3, 0, S.high, -deep / 2 + 2.4, '#4a4650'); const y = S.high + 0.4, z = -deep / 2 + 2.6;
    fine.solid.at(0, y, z, 0, () => { for (const [x, r, h, v] of [[-0.9, 0.32, 0.7, 0.3], [0.9, 0.36, 0.55, 0.2], [-0.35, 0.24, 0.95, 0.5], [0.35, 0.24, 0.95, 0.5]] as const) fine.solid.round(r, r, h, x, 0, v, ['#b8402f', '#e9e4d6'], 10); for (const x of [-1.3, 1.3]) { fine.solid.box(0.04, 1.3, 0.04, x, 0, 0.1, '#c9ced2'); fine.solid.round(0.42, 0.06, 0.05, x, 1.3, 0.1, '#e0b64a', 12); } });
    p.solid.box(1.9, 0.14, 0.5, -6, S.high + 0.9, -deep / 2 + 3.4, '#1b1c20', '#f4f0e6'); for (const s2 of [-0.8, 0.8]) p.solid.box(0.06, 0.9, 0.4, -6 + s2, S.high, -deep / 2 + 3.4, IRON);
  }));
}

/** The pens in the middle of a barn, back to back, on the fair's ground. */
export function pensIn(room: Room): Pen[] {
  const { wide } = STYLE.barns.pen;
  return room.rows.filter((r) => r.kind === 'pens').flatMap((row) => row.parts.flatMap(([a, b]) => { const n = Math.floor((b - a) / wide), deep = row.deep / 2 - 0.15; return [1, -1].flatMap((face) => Array.from({ length: n }, (_, i) => { const [x, z] = outOf([a + ((b - a) * (i + 0.5)) / n, row.v + (face * row.deep) / 4], room.box); return { barn: room.id, x, z, turn: room.box.turn + (face > 0 ? 0 : Math.PI), wide: (b - a) / n, deep, yard: false }; })); })).flatMap(furnished);
}

/** Draws the walls from inside, the floor and everything that stands in a building, on the fair's ground. Small things go into `fine`. */
export function drawInside(p: Parts, fine: Parts, room: Room, fill: Filled, worn: boolean): void {
  const { box, walls: ring, cut, floor } = room, W = D.wall, next = random(room.id.length * 131 + 7);
  place(p, box.x, 0, box.z, box.turn, () => place(fine, box.x, 0, box.z, box.turn, () => {
    if (floor) {
      p.solid.sheet(grow(ring, -0.05), D.floor, worn ? mixColors(floor, '#6f675a', 0.3) : floor);
      // The walls are seen from both sides now, and their tops too.
      const inner = grow(ring, -W.thick), r = outward(ring), ink = faded(W.ink, worn);
      inner.forEach((q, i) => { const a = inner[(i + 1) % inner.length]!, o = r[i]!, n = r[(i + 1) % r.length]!; p.solid.quad([a[0], 0, a[1]], [q[0], 0, q[1]], [q[0], W.high, q[1]], [a[0], W.high, a[1]], W.foot); p.solid.quad([a[0], W.high, a[1]], [q[0], W.high, q[1]], [q[0], cut, q[1]], [a[0], cut, a[1]], ink); p.solid.quad([o[0], cut, o[1]], [n[0], cut, n[1]], [a[0], cut, a[1]], [q[0], cut, q[1]], W.top); });
    }
    for (const row of room.rows) DRAW[row.kind]({ p, fine, room, row, fill, worn, next });
    if (room.stage) drawHallStage(p, fine, room);
  }));
  for (const pen of pensIn(room)) drawPen(p, pen, next, true);
}
