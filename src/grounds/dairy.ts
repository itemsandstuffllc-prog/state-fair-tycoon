import { place } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { DAIRY, dairyFrame, dairySpots } from './dairy-plan.ts';
import { letters } from './gate.ts';
import { clear } from './glasshouse.ts';
import { mixColors } from './ground.ts';
import type { Building, Point } from './map.ts';
import { thin } from './model.ts';
import type { Vec } from './model.ts';
import { flat, oval, rod } from './pieces.ts';
import { random } from './shapes.ts';
import { signFace } from './signs.ts';

const C = DAIRY.colors;

/** A box round its own middle, without an underside. */
const box = (p: Parts, w: number, h: number, d: number, x: number, y: number, z: number, color: string): void => p.solid.box(w, h, d, x, y - h / 2, z, color);

/** The low hipped roof, laid in courses of shingles whose gray is never quite the same. */
function hippedRoof(p: Parts, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const { rows, tile, color, spread } = DAIRY.roof, { rise } = DAIRY, half = Math.min(x1 - x0, z1 - z0) / 2, next = random(5);
  // A spot on one of the four slopes: how far in from the eave, and how far along from its left end.
  const at = (side: number, up: number, along: number): Vec => {
    const i = up * half, a = x0 + i, b = x1 - i, c = z0 + i, d = z1 - i, [p0, q0, p1, q1] = ([[a, d, b, d], [b, d, b, c], [b, c, a, c], [a, c, a, d]] as const)[side]!;
    return [p0 + (p1 - p0) * along, y + rise * up, q0 + (q1 - q0) * along];
  };
  for (let side = 0; side < 4; side++) for (let row = 0; row < rows; row++) {
    const low = row / rows, high = (row + 1) / rows, long = (side % 2 ? z1 - z0 : x1 - x0) - 2 * low * half, n = Math.max(1, Math.round(long / tile)), off = row % 2 ? 0.5 : 0;
    for (let k = 0; k < n + off * 2; k++) {
      const a = Math.max(0, (k - off) / n), b = Math.min(1, (k + 1 - off) / n);
      p.solid.quad(at(side, low, a), at(side, low, b), at(side, high, b), at(side, high, a), mixColors(color, next() > 0.5 ? '#ffffff' : '#000000', next() * spread));
    }
  }
  // Caps along the four hips and the ridge.
  const dark = mixColors(color, '#000000', 0.35), wide = x1 - x0 > z1 - z0, m = wide ? (z0 + z1) / 2 : (x0 + x1) / 2, ends: Vec[] = wide ? [[x0 + half, y + rise, m], [x1 - half, y + rise, m]] : [[m, y + rise, z0 + half], [m, y + rise, z1 - half]];
  p.solid.bar(ends[0]!, ends[1]!, 0.4, dark);
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]] as const) p.solid.bar([x, y, z], ends[(wide ? x === x0 : z === z0) ? 0 : 1]!, 0.32, dark);
}

/** Windows side by side in one dark frame, with a stone sill under them all. Drawn on a wall that looks along +z. */
function windows(p: Parts, x: number, y: number, n: number, first: number): void {
  const { wide: w, high: h } = DAIRY.windows, all = n * w;
  box(p, all + 0.5, h + 0.4, 0.06, x, y, 0.02, C.surround);
  box(p, all + 0.16, h + 0.16, 0.12, x, y, 0.05, C.dark);
  for (let k = 0; k < n; k++) p.glass.box(w - 0.2, h - 0.1, 0.05, x + (k - (n - 1) / 2) * w, y - h / 2 + 0.05, 0.1, C.panes[(first + k) % 4]!);
  box(p, all + 0.8, 0.22, 0.42, x, y - h / 2 - 0.19, 0.2, C.sill);
}

/** Groups of three windows evenly along a wall, and the lines of its brick courses. */
function wallFace(p: Parts, long: number, low: number, seed: number): void {
  const { every, y } = DAIRY.windows, n = Math.max(1, Math.round(long / every));
  for (let v = low; v < DAIRY.eave - 0.3; v += 0.62) flat(p.solid, [[-long / 2 + 0.7, 0], [long / 2 - 0.7, 0], [long / 2 - 0.7, 0.05], [-long / 2 + 0.7, 0.05]], [0, v, 0.012], C.course);
  for (let k = 0; k < n; k++) windows(p, (long * (k + 0.5)) / n - long / 2, y, 3, k + seed);
}

/** A cow in butter, looking along +x. */
function butterCow(p: Parts, x: number, z: number, turn: number, size: number): void {
  const m = p.glow, c = thin(C.butter), d = thin(C.butterDark);
  m.at(x, 0.75, z, turn, () => {
    m.ball(0.5, -0.4, 1.15, 0, c, { fine: true }); m.ball(0.48, 0.3, 1.15, 0, c, { fine: true }); m.box(1, 0.86, 0.72, -0.05, 0.75, 0, c);
    m.bar([0.55, 1.25, 0], [1.15, 1.75, 0], 0.4, c); m.box(0.62, 0.34, 0.32, 1.38, 1.62, 0, c); m.box(0.18, 0.24, 0.36, 1.7, 1.58, 0, d);
    for (const s of [-1, 1]) { m.box(0.12, 0.1, 0.3, 1.16, 1.82, s * 0.28, c); m.bar([1.22, 1.92, s * 0.1], [1.26, 2.12, s * 0.17], 0.06, d); for (const u of [-0.66, 0.5]) m.round(0.09, 0.14, 0.85, u, 0, s * 0.24, c, 6); }
    m.ball(0.22, -0.4, 0.72, 0, d); m.bar([-0.88, 1.35, 0], [-1, 0.6, 0], 0.07, c); m.ball(0.09, -1, 0.55, 0, d);
  }, size);
}

/** A cow's head painted flat on the brick, in our own drawing. Drawn on a wall that looks along +z. */
function paintedCow(p: Parts, x: number, y: number, s: number): void {
  const m = p.solid;
  let z = 0.03;
  const put = (ring: readonly Point[], color: string): void => flat(m, ring, [x, y, z += 0.004], color, s), both = (ring: readonly Point[], color: string): void => { put(ring, color); put(ring.map(([a, b]): Point => [-a, b]), color); };
  put([[-0.5, 0.35], [-0.92, -0.75], [-1.12, -1.32], [1.12, -1.32], [0.92, -0.75], [0.5, 0.35]], '#e0c88f');
  put([[-0.42, -0.5], [-0.7, -1.32], [0.7, -1.32], [0.42, -0.5]], '#cfb375');
  both([[0.46, 1.02], [0.82, 1.2], [1.24, 1.1], [1.42, 0.86], [1.1, 0.68], [0.56, 0.66]], '#ead5a0');
  both([[0.66, 0.92], [0.9, 1.04], [1.2, 0.94], [1.04, 0.78], [0.7, 0.78]], '#c9a871');
  put([[-0.5, 1.2], [-0.26, 1.36], [0.26, 1.36], [0.5, 1.2], [0.62, 0.62], [0.46, -0.2], [0.44, -0.6], [-0.44, -0.6], [-0.46, -0.2], [-0.62, 0.62]], '#f6e9c0');
  put([[0.1, 1.36], [0.26, 1.36], [0.5, 1.2], [0.62, 0.62], [0.46, -0.2], [0.44, -0.5], [0.24, -0.2], [0.2, 0.6]], '#e6d096');
  put(oval(0, 1.32, 0.3, 0.17), '#fff6d6'); put(oval(0, -0.62, 0.6, 0.43, 14), '#fbe9c4'); put(oval(0, -0.72, 0.5, 0.28, 14), '#f0cfa6');
  both(oval(0.36, 0.52, 0.1, 0.13), '#4a3524'); both(oval(0.33, 0.57, 0.03, 0.04, 6), '#fffaf0'); both(oval(0.23, -0.56, 0.08, 0.11, 8), '#8a6244');
  put([[-0.2, -0.88], [0.2, -0.88], [0.2, -0.84], [-0.2, -0.84]], '#8a6244');
}

/** A round wooden table with four benches on a black frame. */
function roundTable(p: Parts, x: number, z: number, turn: number): void {
  place(p, x, 0, z, turn, () => {
    p.solid.round(0.85, 0.85, 0.08, 0, 0.74, 0, C.wood, 12);
    for (let k = 0; k < 4; k++) place(p, 0, 0, 0, (k * Math.PI) / 2, () => { for (const a of [-0.4, 0, 0.4]) p.solid.at(Math.sin(a) * 1.42, 0, Math.cos(a) * 1.42, a, () => p.solid.box(0.6, 0.08, 0.36, 0, 0.44, 0, C.wood)); p.solid.bar([0, 0.72, 0.3], [0, 0.04, 1.4], 0.08, C.iron); p.solid.bar([0, 0.4, 0.5], [0, 0.4, 1.5], 0.08, C.iron); });
  });
}

/**
 * Draws the dairy building with its front toward a point: two stories of tan brick under a low hipped roof with wide eaves, a flat dark canopy
 * with standing letters over the doors at the right corner, a painted wall beside them, and on the left a lower wing with a glass front, where a butter cow stands.
 */
export function drawDairy(p: Parts, b: Building, toward: Point): void {
  const f = dairyFrame(b, toward), { eave: y, over: o, floor: up, wing: w, door: d, canopy, painting, letters: name } = DAIRY, x0 = -f.wide / 2 + w.wide, x1 = f.wide / 2, z1 = f.deep / 2, z0 = -z1 + DAIRY.back, m = (x0 + x1) / 2, long = x1 - x0, deep = z1 - z0, mz = (z0 + z1) / 2, dx = x1 - d.in, left = dx - d.wide / 2, right = dx + d.wide / 2;
  place(p, f.x, 0, f.z, f.turn, () => {
    hippedRoof(p, x0 - o, x1 + o, z0 - o, z1 + o, y + 0.14);
    box(p, long + 2 * o + 0.1, 0.34, deep + 2 * o + 0.1, m, y - 0.03, mz, C.dark);
    p.solid.quad([x0 - o, y - 0.2, z0 - o], [x1 + o, y - 0.2, z0 - o], [x1 + o, y - 0.2, z1 + o], [x0 - o, y - 0.2, z1 + o], C.eave);
    // Walls: the upper story in one piece, the lower one built round the doorway, a darker band along the foot, and piers at the corners.
    box(p, long, y - up, deep, m, (y + up) / 2, mz, C.brick);
    for (const [a, c, back] of [[x0, left, 0], [right, x1, 0], [left, right, d.deep]] as const) box(p, c - a, up, deep - back, (a + c) / 2, up / 2, mz - back / 2, C.brick);
    for (const [a, c] of [[x0 - 0.06, left - 1.4], [right + 1, x1 + 0.06]] as const) box(p, c - a, 0.8, 0.12, (a + c) / 2, 0.4, z1 + 0.02, C.foot);
    box(p, long + 0.12, 0.8, 0.12, m, 0.4, z0 - 0.02, C.foot);
    for (const x of [x0, x1]) { box(p, 0.12, 0.8, deep, x + (x < m ? -0.02 : 0.02), 0.4, mz, C.foot); for (const z of [z0, z1]) box(p, 0.8, y - 0.2, 0.8, x + (x < m ? 0.32 : -0.32), (y - 0.2) / 2, z + (z < mz ? 0.32 : -0.32), C.corner); }
    place(p, m, 0, z1, 0, () => wallFace(p, long, up + 0.6, 0));
    place(p, m, 0, z0, Math.PI, () => wallFace(p, long, 1.1, 1));
    place(p, x1, 0, mz, Math.PI / 2, () => { wallFace(p, deep, 1.1, 2); for (const x of [-deep / 4, deep / 4]) windows(p, x, 2.2, 2, 3); });
    place(p, x0, 0, mz, -Math.PI / 2, () => wallFace(p, deep, w.high + 0.4, 3));
    // The doorway: a lit lobby behind glass doors that stand open, with glass beside them.
    p.solid.box(d.wide, 0.06, d.deep, dx, 0, z1 - d.deep / 2, C.floor);
    p.glow.box(d.wide, up - 0.1, 0.06, dx, 0, z1 - d.deep + 0.04, C.lobby);
    for (const [x, wide] of [[left - 0.7, 1.4], [right + 0.5, 1]] as const) { box(p, wide, 3.1, 0.14, x, 1.55, z1 + 0.03, C.dark); p.glass.box(wide - 0.2, 2.3, 0.05, x, 0.2, z1 + 0.08, C.panes[1]!); p.glass.box(wide - 0.2, 0.36, 0.05, x, 2.65, z1 + 0.08, C.panes[1]!); }
    box(p, d.wide + 0.1, up - d.high, 0.22, dx, (up + d.high) / 2, z1, C.dark);
    for (const [x, s] of [[left, 1], [right, -1]] as const) { box(p, 0.1, d.high, 0.24, x, d.high / 2, z1, C.dark); for (const v of [0.12, 1.2, d.high - 0.15]) box(p, 0.08, 0.1, 1.5, x + s * 0.06, v, z1 + 0.75, C.dark); for (const v of [0.05, 1.5]) box(p, 0.08, d.high - 0.1, 0.1, x + s * 0.06, d.high / 2, z1 + v, C.dark); const g = clear(C.glass, C.seen * 1.6); p.glass.quad([x + s * 0.06, 0.1, z1], [x + s * 0.06, 0.1, z1 + 1.5], [x + s * 0.06, d.high, z1 + 1.5], [x + s * 0.06, d.high, z1], g); p.glass.quad([x + s * 0.05, 0.1, z1 + 1.5], [x + s * 0.05, 0.1, z1], [x + s * 0.05, d.high, z1], [x + s * 0.05, d.high, z1 + 1.5], g); }
    // The canopy with the letters on it.
    const cx = Math.min(dx, x1 - canopy.wide / 2 + 0.4), cz = z1 + canopy.deep / 2;
    box(p, canopy.wide, 0.4, canopy.deep, cx, up + 0.2, cz, C.canopy);
    p.glow.box(canopy.wide - 2, 0.05, 0.4, cx, up - 0.04, cz + 0.3, C.light);
    for (const s of [-1, 1]) p.solid.bar([cx + s * canopy.wide * 0.44, up + 2, z1], [cx + s * canopy.wide * 0.44, up + 0.4, z1 + canopy.deep - 0.2], 0.07, C.dark);
    place(p, cx, 0, 0, 0, () => letters({ faces: p.glow, sides: p.solid }, name.text, name.high, up + 0.42, z1 + canopy.deep - 0.6, [C.letter, C.letterSide], canopy.wide - 0.8));
    // The painted wall, lit by two lamps on arms.
    const cow = x0 + 3.4;
    place(p, 0, 0, z1, 0, () => { paintedCow(p, cow, painting.y + painting.cow * 1.36, painting.cow); signFace(p, painting.words, { wide: painting.wide, high: painting.high, x: cow + 2.2 + painting.wide / 2, y: painting.y, z: 0.05, ink: C.paint, ground: null, lines: 2 }); });
    for (const x of [cow, cow + 2.2 + painting.wide / 2]) { p.solid.bar([x, y - 0.9, z1], [x, y - 1.1, z1 + 1.35], 0.08, C.dark); box(p, 0.4, 0.26, 0.32, x, y - 1.15, z1 + 1.4, C.dark); p.glow.box(0.3, 0.05, 0.24, x, y - 1.33, z1 + 1.4, C.light); }
    drawWing(p, -f.wide / 2, x0, -z1 + w.back, z1 - w.front);
    // The loading dock at the back.
    place(p, m, 0, z0, Math.PI, () => { p.solid.box(7, 1.1, 2.4, 0, 0, 1.2, C.dock); box(p, 7.1, 0.16, 0.12, 0, 1.02, 2.4, C.gold); box(p, 3.4, 2.6, 0.14, 0, 2.4, 0.05, C.dark); for (const s of [-1, 1]) box(p, 1.5, 2.4, 0.12, s * 0.8, 2.3, 0.12, C.steel); box(p, 5.6, 0.14, 1.9, 0, 3.95, 0.95, C.canopy); for (let i = 0; i < 4; i++) p.solid.box(1.4, 1.1 - i * 0.27, 0.42, 4.3, 0, 0.6 + i * 0.42, C.gravel); p.solid.box(2.6, 1.9, 1.3, -6.4, 0, 1, C.metal); for (const u of [-0.62, 0.62]) rod(p.solid, [-6.4 + u, 1.05, 1.6], [-6.4 + u, 1.05, 1.7], 0.5, C.dark, { sides: 10 }); });
    // Out front: a drain across the concrete, tables and bins.
    p.solid.box(long + 2, 0.04, 0.24, m, 0, z1 + 1.7, '#4a4c4c');
    dairySpots(f).forEach((s, i) => { if (s.kind === 'table') roundTable(p, s.x, s.z, i * 0.5 + 0.2); else { p.solid.round(0.33, 0.36, 1.1, s.x, 0, s.z, C.bin, 9); p.solid.round(0.41, 0.41, 0.1, s.x, 1.1, s.z, C.dark, 9); } });
  });
}

/** The lower wing: brick behind, a flat roof with a skylight, and glass from the ground to the roof in front of a lit stand with the butter cow and her calf. */
function drawWing(p: Parts, x0: number, x1: number, z0: number, z1: number): void {
  const { high: h, room, panes } = DAIRY.wing, m = (x0 + x1) / 2, w = x1 - x0, g0 = z1 - room, pane = clear(C.glass, C.seen), step = w / panes;
  box(p, w, h, g0 - z0, m, h / 2, (g0 + z0) / 2, C.brick);
  box(p, w + 0.1, 0.8, g0 - z0 + 0.1, m, 0.4, (g0 + z0) / 2, C.foot);
  p.solid.box(w + 0.2, 0.4, z1 - z0 + 0.4, m - 0.05, h, (z0 + z1) / 2, C.dark, C.roofFlat);
  p.solid.box(4.4, 0.34, 1.6, m, h + 0.4, z0 + (z1 - z0) * 0.62, C.dark); p.glass.box(4, 0.06, 1.2, m, h + 0.74, z0 + (z1 - z0) * 0.62, C.panes[1]!);
  p.solid.box(1.8, 0.9, 1.4, x0 + 2.4, h + 0.4, z0 + 4, C.metal, C.steel); p.solid.box(1.4, 0.7, 1.4, x1 - 3, h + 0.4, z0 + 8, C.metal, C.steel);
  // The room behind the glass: dark, with a painted sky and the lit stand.
  p.solid.box(w - 0.2, 0.06, room, m, 0, g0 + room / 2, C.floor);
  p.solid.box(w - 0.1, h, 0.08, m, 0, g0 + 0.05, C.room);
  p.glow.box(w - 3, h - 1.2, 0.06, m, 0.6, g0 + 0.14, C.sky);
  p.glow.box(w - 0.8, 0.08, 0.2, m, h - 0.16, z1 - 0.6, C.light);
  p.solid.box(7.4, 0.6, 3, m, 0, z1 - 2.3, C.metal, C.stand);
  butterCow(p, m - 0.6, z1 - 2.5, 0, 1.45); butterCow(p, m + 1.5, z1 - 1.5, Math.PI - 0.3, 0.8);
  for (const [x, y, c] of [[m - 3.2, 3.3, '#ffd98a'], [m + 3, 3.4, '#f3a5a0']] as const) for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * Math.PI; p.glow.bar([x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, g0 + 0.22], [x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8, g0 + 0.22], 0.05, c); }
  for (let k = 0; k <= panes; k++) box(p, 0.14, h, 0.16, x0 + k * step, h / 2, z1, C.dark);
  for (const v of [0.1, 1.7, 3.3]) { box(p, w, v < 0.2 ? 0.2 : 0.1, 0.14, m, v, z1, C.dark); box(p, 0.14, v < 0.2 ? 0.2 : 0.1, room, x0, v, g0 + room / 2, C.dark); }
  p.glass.quad([x0, 0.1, z1], [x1, 0.1, z1], [x1, h, z1], [x0, h, z1], pane);
  p.glass.quad([x0, 0.1, g0], [x0, 0.1, z1], [x0, h, z1], [x0, h, g0], pane);
  // A planting bed edged with gravel along the glass.
  p.solid.box(w - 0.4, 0.16, 1.3, m, 0, z1 + 0.85, C.bed); p.solid.box(w - 0.4, 0.1, 0.5, m, 0, z1 + 1.8, C.gravel);
  const next = random(31), n = 14;
  for (let i = 0; i < n; i++) { const x = x0 + 0.7 + ((w - 1.4) * (i + 0.5)) / n, z = z1 + 0.55 + next() * 0.55, s = 0.34 + next() * 0.2; p.solid.ball(s, x, 0.34, z, C.leaves[i % 3]!, { rough: 0.15 }); if (i % 2) for (let k = 0; k < 3; k++) p.solid.ball(0.09, x + (k - 1) * 0.2, 0.34 + s, z + (k % 2) * 0.14, C.flowers[i % 3]!); }
}
