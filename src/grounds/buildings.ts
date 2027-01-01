import { drawOpenBarn, drawPens } from './barns.ts';
import { drawDairy } from './dairy.ts';
import { mainWays } from './map.ts';
import type { Building, GroundsMap, Point } from './map.ts';
import { Model, foldedRing, heightIn } from './model.ts';
import type { Profile } from './model.ts';
import { isOpenBarn } from './pens.ts';
import { bays, dressRoof, monitors, porch } from './roof-dress.ts';
import { boxOf, grow, inside, intoBox, nearestOn, outward, random } from './shapes.ts';
import type { Box } from './shapes.ts';
import { signFace } from './signs.ts';
import { massOf } from './style.ts';
import type { Mass } from './style.ts';
import { drawPlainBrick, drawShowcase } from './showcase.ts';
import { plainBricksOf, showcasesOf } from './showcase-plan.ts';

/** What the fair is built into: plain surfaces, window glass that warms at night, lights, lettered signs (see signs.ts), and what covers an outdoor stage, which fades when the view is close (see roofs.ts). */
export interface Parts { solid: Model; glass: Model; glow: Model; signs: Model; cover: Model }

/** An empty set of parts. */
export const newParts = (): Parts => ({ solid: new Model(), glass: new Model(), glow: new Model(), signs: new Model(), cover: new Model() });

/** Draws into all the parts from one spot. */
export function place(p: Parts, x: number, y: number, z: number, turn: number, draw: () => void, scale = 1): void {
  p.solid.at(x, y, z, turn, () => p.glass.at(x, y, z, turn, () => p.glow.at(x, y, z, turn, () => p.signs.at(x, y, z, turn, () => p.cover.at(x, y, z, turn, draw, scale), scale), scale), scale), scale);
}

/** The cross section of a roof over a building this wide, from one eave to the other. */
export function roofProfile(roof: Mass['roof'], width: number, eaves: number, rise: number): Profile {
  const half = width / 2;
  if (roof === 'flat') return [[-half, eaves], [half, eaves]];
  if (roof === 'gable') return [[-half, eaves], [0, eaves + rise], [half, eaves]];
  // Two pitches: steep over the sides, then shallow up to the ridge.
  if (roof === 'gambrel') return [[-half, eaves], [-half * 0.6, eaves + rise * 0.66], [0, eaves + rise], [half * 0.6, eaves + rise * 0.66], [half, eaves]];
  // Part of a circle through both eaves and the top.
  const r = (half * half + rise * rise) / (2 * rise), steps = 10;
  return Array.from({ length: steps + 1 }, (_, i): Point => { const v = -half + (width * i) / steps; return [v, eaves + rise - r + Math.sqrt(r * r - v * v)]; });
}

/** The look a building is drawn with: its own, the style the map gives it, or the open sides of a barn in the barns' zone. */
export const lookOf = (b: Building): string | undefined => b.look ?? b.style ?? (isOpenBarn(b) ? 'open-barn' : undefined);

/** The top of a building's roof, in metres. */
export function roofTop(b: Building): number {
  const m = massOf(b.kind, lookOf(b));
  return m.height + m.rise;
}

/** Walls, roof and windows for one outline, in a box's own terms, so the ridge runs along the long side. */
export function drawMass(p: Parts, ring: readonly Point[], box: Box, m: Mass): void {
  const profile = roofProfile(m.roof, box.width, m.height, m.rise), roofAt = heightIn(profile), folded = foldedRing(outward(ring), profile);
  let from = 0;
  for (const [to, color] of m.bands ?? []) { p.solid.walls(ring, from, to, color); from = to; }
  p.solid.walls(folded, from, roofAt, m.wall);
  if (m.roof === 'flat') {
    // A low wall round the edge, with the roof a little below its top.
    const edge = grow(ring, m.over);
    p.solid.walls(edge, m.height - 0.5, m.height + 0.6, m.wall);
    p.solid.sheet(edge, m.height + 0.6, m.wall);
    p.solid.sheet(grow(ring, -0.8), m.height + 0.62, m.cap);
  } else {
    const eaves = grow(ring, m.over), fold = foldedRing(outward(eaves), profile);
    p.solid.roof(eaves, profile, m.cap);
    p.solid.walls(fold, (q) => roofAt(q) - 0.45, roofAt, m.trim ?? m.wall);
  }
  if (m.panes) panes(p.glass, ring, m.panes);
}

/** A row of windows along every wall that is long enough. */
function panes(glass: Model, ring: readonly Point[], { low, high, wide, every }: NonNullable<Mass['panes']>): void {
  const r = outward(ring);
  r.forEach(([a, b], i) => {
    const [c, d] = r[(i + 1) % r.length]!, length = Math.hypot(c - a, d - b), count = Math.floor((length - 2) / every);
    if (count < 1) return;
    const ux = (c - a) / length, uz = (d - b) / length, x = -uz * 0.06, z = ux * 0.06, warm = ['#ffd48a', '#ffc56e', '#ffe0a6'];
    for (let k = 0; k < count; k++) {
      const s = (length * (k + 0.5)) / count - wide / 2, at = (t: number, y: number) => [a + ux * t + x, y, b + uz * t + z] as const;
      glass.quad(at(s, low), at(s + wide, low), at(s + wide, high), at(s, high), warm[k % 3]!);
    }
  });
}

/** A small square turret with a peaked cap and a flagpole. */
export function cupola(p: Parts, x: number, y: number, z: number, size: number, wall: string, cap: string, flag?: string): void {
  p.solid.box(size, size * 0.9, size, x, y, z, wall);
  place(p, x, 0, z, Math.PI / 4, () => p.solid.round(size * 0.95, 0, size * 0.7, 0, y + size * 0.9, 0, cap, 4));
  if (!flag) return;
  p.solid.bar([x, y + size * 1.5, z], [x, y + size * 1.5 + 3, z], 0.12, '#4a4f55');
  p.solid.quad([x, y + size * 1.5 + 2.1, z], [x + 1.5, y + size * 1.5 + 2.1, z], [x + 1.5, y + size * 1.5 + 3, z], [x, y + size * 1.5 + 3, z], flag);
  p.solid.quad([x, y + size * 1.5 + 3, z], [x + 1.5, y + size * 1.5 + 3, z], [x + 1.5, y + size * 1.5 + 2.1, z], [x, y + size * 1.5 + 2.1, z], flag);
}

/** Runs some drawing at the middle of a box's side: its front looks out along +z. Sides count from the long one facing +z. */
export function onSide(p: Parts, box: Box, side: 0 | 1 | 2 | 3, draw: (length: number) => void): void {
  const long = side % 2 === 0, out = (long ? box.width : box.length) / 2, turn = [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!;
  place(p, Math.sin(turn) * out, 0, Math.cos(turn) * out, turn, () => draw(long ? box.length : box.width));
}

/** The side of a box that faces a point. */
export function sideFacing(box: Box, to: Point): 0 | 1 | 2 | 3 {
  const [u, v] = intoBox(to, box);
  return Math.abs(v) / box.width > Math.abs(u) / box.length ? (v > 0 ? 0 : 2) : u > 0 ? 1 : 3;
}

const EXTRAS: Record<string, (p: Parts, box: Box, m: Mass, front: 0 | 1 | 2 | 3, name: string) => void> = {
  // Three red caps along the ridge and a white canopy at the doors.
  'concert-hall': (p, box, m, front) => {
    for (const k of [-0.3, 0, 0.3]) cupola(p, box.length * k, m.height + m.rise - 0.8, 0, 4.4, '#d9dcdd', '#c2352b', '#c2352b');
    onSide(p, box, front, () => {
      p.solid.box(26, 0.6, 7, 0, 4.6, 3.5, '#f3f1ea');
      for (const x of [-11, -4, 4, 11]) p.solid.round(0.35, 0.35, 4.6, x, 0, 6, '#f3f1ea', 6);
      p.solid.box(18, 4.4, 0.6, 0, 5.2, 0.6, '#22252b');
      p.glow.box(16, 0.5, 0.2, 0, 4.7, 7.05, '#ffd27a');
      p.glass.box(20, 3.4, 0.1, 0, 0.3, 0.1, '#ffd48a');
    });
  },
  // A white band that rises and falls in shallow diagonals, a glass box over the doors and a glass end.
  'long-modern-hall': (p, box, _m, front) => {
    for (const side of [0, 2] as const) onSide(p, box, side, (l) => {
      for (let i = 0; i < 6; i++) { const x = -l / 2 + (l * i) / 6, w = l / 6, up = i % 2 ? 1.6 : 0; p.solid.quad([x, 3.2, 0.12], [x + w, 3.2, 0.12], [x + w, 5 - up + 1, 0.12], [x, 4.4 + up, 0.12], '#c9ccca'); }
    });
    onSide(p, box, front, () => { p.glass.box(12, 5, 3, 0, 4, 1.5, '#ffe0a6'); p.solid.box(20, 0.5, 6, 0, 3.6, 3, '#f7f5ef'); p.solid.box(12.6, 0.6, 3.4, 0, 9, 1.6, '#f7f5ef'); for (const x of [-9, 9]) p.solid.box(2, 5.4, 2, x, 0, 4, '#94503f'); });
    onSide(p, box, 1, (l) => { p.glass.box(l * 0.6, 6, 2, 0, 2.6, 1, '#ffd48a'); p.solid.box(l * 0.64, 0.8, 2.8, 0, 8.6, 1.2, '#f7f5ef'); });
  },
  // A tall flat canopy on four square columns, and equipment on the roof.
  'vendor-hall': (p, box, m, front) => {
    onSide(p, box, front, () => {
      p.solid.box(30, 1.2, 9, 0, 9.4, 4.5, '#d9d4c7');
      for (const x of [-13, -4.6, 4.6, 13]) p.solid.box(1.5, 9.4, 1.5, x, 0, 7.6, '#d9d4c7');
      p.glass.box(24, 7.6, 0.2, 0, 0.4, 0.2, '#ffd48a');
      p.glow.box(27, 0.35, 0.25, 0, 9.2, 9.05, '#ffe6b0');
    });
    const r = random(5);
    for (let i = 0; i < 22; i++) p.solid.box(2 + r() * 4, 1.2 + r() * 1.6, 2 + r() * 3, (r() - 0.5) * box.length * 0.86, m.height + 1.7, (r() - 0.5) * box.width * 0.86, i % 3 ? '#a8adb0' : '#8d9296');
  },
  // Two square brick piers with stepped tops either side of a tall doorway.
  'brick-arena': (p, box, m, front) => {
    onSide(p, box, front, (l) => {
      p.solid.box(Math.min(l * 0.7, 44), 9.5, 4, 0, 0, 2, '#7d3a2c', '#c9bfa8');
      for (const x of [-7, 7]) { p.solid.box(3.4, 13.4, 5.4, x, 0, 2.7, '#8a4131'); p.solid.box(2.4, 1.2, 4.2, x, 13.4, 2.7, '#cfc4ae'); }
      p.solid.box(10.6, 1.8, 0.4, 0, 9.4, 4.3, '#cfc4ae');
      p.glass.box(9.6, 4.2, 0.2, 0, 0, 4.1, '#ffd48a');
      for (const x of [-3.6, -1.2, 1.2, 3.6]) p.glass.box(1.5, 2.4, 0.2, x, 5.8, 4.1, '#ffe0a6');
    });
    for (let i = 0; i < 8; i++) p.solid.box(2.2, 1, 2.2, -box.length / 2 + (box.length * (i + 0.5)) / 8, m.height + m.rise - 0.5, 0, '#8f979c');
  },
  'cream-hall': (p, box, _m, front) => onSide(p, box, front, () => { for (const x of [-5, 5]) p.solid.box(1.8, 9.5, 1.8, x, 0, 1, '#8e4a3a'); p.solid.box(8, 0.3, 3, 0, 3.4, 1.8, '#c8a877'); p.glass.box(7, 3, 0.2, 0, 0.2, 0.2, '#ffd48a'); }),
  barn: (p, box, m) => {
    for (let x = -box.length / 2 + 9; x < box.length / 2 - 4; x += 16) cupola(p, x, m.height + m.rise - 0.7, 0, 2, m.vents ?? m.cap, '#7a8287');
    for (const side of [1, 3] as const) onSide(p, box, side, () => { p.solid.box(6, 4.6, 0.3, 0, 0, 0.1, m.doors ?? m.wall); p.solid.box(6.8, 0.4, 0.5, 0, 4.6, 0.15, m.trim ?? m.wall); });
  },
  // Open sides on posts, a row of turrets along the roof, and an entrance block with two towers.
  'historic-open-pavilion': (p, box, m, _front, name) => {
    for (let x = -box.length / 2 + 7; x < box.length / 2 - 4; x += 10.5) if (Math.abs(x) > 11) cupola(p, x, m.height + m.rise - 0.7, 0, 1.9, '#f1ede2', '#1f5a5c', '#c2352b');
    onSide(p, box, 0, () => {
      p.solid.box(18, 4.2, 8, 0, 4.2, 1, '#f1ede2');
      for (const x of [-8.4, -3, 3, 8.4]) p.solid.box(0.7, 4.2, 0.7, x, 0, 4.6, '#1f5a5c');
      p.solid.box(18.3, 0.5, 8.3, 0, 4, 1, '#1f5a5c');
      signFace(p, name, { wide: 11, high: 1.5, y: 8.75, z: 5.47, ink: '#f1ede2', ground: '#1f5a5c', edge: '#f1ede2', lines: 1 });
      for (let i = 0; i < 5; i++) { p.glass.box(1.6, 2, 0.1, -5 + i * 2.5, 5.4, 5.03, '#ffd48a'); p.solid.box(1.9, 0.25, 0.2, -5 + i * 2.5, 5.1, 5.05, '#8c2f2a'); }
      // The gable over the entrance.
      p.solid.tri([-9.6, 8.4, 5.4], [9.6, 8.4, 5.4], [0, 13, 5.4], '#8c2f2a');
      p.solid.tri([9.6, 8.4, -5], [-9.6, 8.4, -5], [0, 13, -5], '#f1ede2');
      p.solid.quad([-9.6, 8.4, 5.4], [0, 13, 5.4], [0, 13, -5], [-9.6, 8.4, -5], '#99a1a6');
      p.solid.quad([9.6, 8.4, 5.4], [9.6, 8.4, -5], [0, 13, -5], [0, 13, 5.4], '#99a1a6');
      for (const x of [-10.5, 10.5]) {
        p.solid.box(4.4, 12, 4.4, x, 0, 1, '#f1ede2');
        p.solid.box(4.7, 0.5, 4.7, x, 8.4, 1, '#1f5a5c');
        p.solid.box(3.4, 1.8, 4.5, x, 9.6, 1, '#33505f');
        cupola(p, x, 11.9, 1, 4.6, '#f1ede2', '#1f5a5c', '#c2352b');
      }
    });
  },
};

/** Draws one building. Toward is where its door should look, in scene units. */
export function drawBuilding(p: Parts, b: Building, toward: Point, worn = false): void {
  const look = lookOf(b);
  if (look === 'dairy-barn') return drawDairy(p, b, toward);
  const m = massOf(b.kind, look), box = boxOf(b.polygon), ring = b.polygon.map((q) => intoBox(q, box)), front = sideFacing(box, toward);
  place(p, box.x, 0, box.z, box.turn, () => {
    if (look === 'open-ring') return drawRing(p, ring);
    if (look === 'open-barn') { drawOpenBarn(p, b, box, m); return dress(p, ring, box, m, look, worn); }
    if (look === 'village') return drawVillage(p, ring);
    // services.ts draws this one, with its signs.
    if (look === 'restroom-block') return;
    if (b.kind === 'stage') return drawStage(p, box, front);
    if (look === 'historic-open-pavilion') { drawOpenHall(p, box, m); if (isOpenBarn(b)) drawPens(p, ring, b.id, random(b.id.length), true); } else drawMass(p, ring, box, m);
    EXTRAS[look ?? b.kind]?.(p, box, m, front, b.name);
    if (look !== 'office-block') dress(p, ring, box, m, look, worn);
    if (isOpenBarn(b) || look === 'historic-open-pavilion' || b.kind === 'service') return;
    // Doors where the crowd has them: one in front, and one on each side of a big hall. Some fronts are drawn with their own.
    for (const side of [0, 1, 2, 3] as const) if ((side === front ? !EXTRAS[look ?? b.kind] || b.kind === 'barn' : box.length > 45) && !(b.kind === 'barn' && side % 2) && !(look === 'long-modern-hall' && side === 1)) porch(p, ring, side, m.cap);
  });
}

/** Lays the seams, the vents, the lights and at a worn fair the patches over a building's roof. Big halls get more: a raised strip of windows along the ridge, or a row of bays where the roof was a flat lid. */
function dress(p: Parts, ring: readonly Point[], box: Box, m: Mass, look: string | undefined, worn: boolean): void {
  if (look === 'vendor-hall') { const roof = bays(p, ring, box.width, m.height + 0.62, m.cap, m.wall); return dressRoof(p, roof.ring, roof.profile, m.cap, worn, { every: 2 }); }
  const profile = roofProfile(m.roof, box.width, m.height + (m.roof === 'flat' ? 0.62 : 0), m.rise), eaves = m.roof === 'flat' ? grow(ring, -0.8) : grow(ring, m.over), raised = look === 'arched-shed' || look === 'long-modern-hall' || look === 'green-roof-arena';
  dressRoof(p, eaves, profile, m.cap, worn, { vents: !raised && m.roof === 'arch' && look !== 'brick-arena', lights: !raised, clear: look !== 'open-barn' });
  if (raised) monitors(p, box, profile, m.bands?.[0]?.[1] ?? m.wall, m.cap);
}

/** A roof on rows of posts, with a floor. */
function drawOpenHall(p: Parts, box: Box, m: Mass): void {
  const l = box.length / 2, w = box.width / 2, ring: Point[] = [[-l, -w], [l, -w], [l, w], [-l, w]], profile = roofProfile(m.roof, box.width, m.height, m.rise), at = heightIn(profile), eaves = grow(ring, m.over);
  p.solid.sheet(ring, 0.06, '#b7ab95');
  p.solid.roof(eaves, profile, m.cap);
  p.solid.walls(foldedRing(outward(eaves), profile), (q) => at(q) - 0.6, at, '#1f5a5c');
  p.solid.walls(foldedRing(outward(ring), profile), m.height - 0.7, at, m.wall);
  for (let x = -l + 0.6; x <= l; x += (box.length - 1.2) / Math.round(box.length / 6)) for (const z of [-w + 0.4, -w / 3, w / 3, w - 0.4]) p.solid.box(0.5, m.height, 0.5, x, 0, z, '#1f5a5c');
  for (let x = -l + 5; x < l; x += 9) p.glow.box(2, 0.2, 0.4, x, m.height - 0.6, 0, '#ffdf9e');
}

/** An open dirt ring with a white rail. */
function drawRing(p: Parts, ring: readonly Point[]): void {
  p.solid.sheet(ring, 0.06, '#a88f66');
  const r = outward(ring);
  r.forEach(([a, b], i) => {
    const [c, d] = r[(i + 1) % r.length]!, n = Math.ceil(Math.hypot(c - a, d - b) / 4);
    for (const y of [0.6, 1.1, 1.6]) p.solid.bar([a, y, b], [c, y, d], 0.14, '#f4f1e8');
    for (let k = 0; k < n; k++) p.solid.box(0.2, 1.7, 0.2, a + ((c - a) * k) / n, 0, b + ((d - b) * k) / n, '#f4f1e8');
  });
}

/** A handful of small old houses around a green. */
function drawVillage(p: Parts, ring: readonly Point[]): void {
  const r = random(11), walls = ['#e9dfc8', '#a5553f', '#d8c9a4', '#c4cfc6', '#f1ede2'], caps = ['#6c5546', '#7d5b48', '#5f6a6e'], put: Point[] = [], box = boxOf(ring);
  for (let i = 0; i < 400 && put.length < 14; i++) {
    const at: Point = [(r() - 0.5) * box.length, (r() - 0.5) * box.width];
    if (!inside(at, ring) || nearestOn(at, [...ring, ring[0]!]).distance < 7 || put.some((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) < 17)) continue;
    const l = 9 + r() * 4, w = 7, m: Mass = { ...massOf('other'), height: 4 + r() * 2, rise: 3, wall: walls[put.length % 5]!, cap: caps[put.length % 3]!, panes: { low: 1.4, high: 2.8, wide: 1.1, every: 2.6 } };
    put.push(at);
    place(p, at[0], 0, at[1], Math.round(r() * 3) * (Math.PI / 2), () => { drawMass(p, [[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]], { x: 0, z: 0, turn: 0, length: l, width: w }, m); p.solid.box(1, 3.4, 1, l / 3, m.height + 0.6, 1, '#7d4a3a'); });
  }
}

/** An outdoor stage: a deck, a dark back wall, and a slanted roof on trusses. The wall fades with the roof, or it would hide the performers from behind. */
function drawStage(p: Parts, box: Box, front: 0 | 1 | 2 | 3): void {
  onSide(p, box, front, (l) => {
    const d = front % 2 === 0 ? box.width : box.length, w = l * 0.92;
    p.solid.box(w, 1.3, d * 0.9, 0, 0, -d / 2, '#4b4640', '#8c7355');
    p.cover.box(w, 7, 0.6, 0, 1.3, -d * 0.93, '#2f3a44');
    for (const x of [-w / 2 + 0.6, w / 2 - 0.6]) for (const z of [-1.4, -d * 0.88]) p.solid.box(0.8, 8.4, 0.8, x, 0, z, '#6f767c');
    p.cover.quad([-w / 2 - 1, 9.6, 1], [w / 2 + 1, 9.6, 1], [w / 2 + 1, 8.2, -d], [-w / 2 - 1, 8.2, -d], '#c8503a');
    p.cover.box(w + 2, 1, 0.5, 0, 8.7, 0.9, '#e9b84a');
    for (let i = 0; i < 6; i++) p.glow.box(0.7, 0.7, 0.7, -w / 2 + (w * (i + 0.5)) / 6, 8.1, 0.2, ['#ff8f6b', '#ffe08a', '#8fd0ff'][i % 3]!);
  });
}

/** Draws every building. Doors look toward the nearest walkway, and rather to the food street when it is not much further. */
export function drawBuildings(p: Parts, map: GroundsMap, worn = false): void {
  const halls = showcasesOf(map), plain = plainBricksOf(map);
  for (const b of map.buildings) {
    // These two need more of the map than their own outline.
    const hall = halls.find((h) => h.id === b.id), brick = plain.find((q) => q.id === b.id);
    if (hall) drawShowcase(p, hall); else if (brick) drawPlainBrick(p, b, brick); else drawBuilding(p, b, doorSide(b, map), worn);
  }
}

/** The point on a walkway that a building's door looks at. */
export function doorSide(b: Building, map: GroundsMap): Point {
  const ways = [...mainWays(map).map((w) => ({ line: w.line, pull: 1 })), { line: map.foodSpine.line, pull: 0.5 }];
  const box = boxOf(b.polygon);
  return ways.map((w) => { const n = nearestOn([box.x, box.z], w.line); return { at: n.at, distance: n.distance * w.pull }; }).reduce((a, c) => (c.distance < a.distance ? c : a)).at;
}
