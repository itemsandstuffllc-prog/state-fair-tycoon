import { lookOf, onSide, place, sideFacing } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { boards } from './canvas.ts';
import { letters } from './gate.ts';
import { mixColors } from './ground.ts';
import { dropOffOf, nearestWay, trolleyStop } from './layout.ts';
import type { PlacedService } from './layout.ts';
import type { Building, GroundsMap, Point } from './map.ts';
import { thin } from './model.ts';
import type { Model } from './model.ts';
import { flat, slab, starRing } from './pieces.ts';
import { drawRestroom } from './restroom.ts';
import data from './services.json';
import { boxOf, grow, turnTo } from './shapes.ts';
import { signFace } from './signs.ts';
import { STYLE, massOf } from './style.ts';

/** The measures and colours of the service huts. They live in services.json. */
export const SERVICE_HUTS = data;

const C = data.colors, WALL = '#ece4d0', DARK = C.dark, WOOD = C.wood, BLUE = STYLE.services.band;

/** A plain hut with a flat roof, by its kind in services.json. */
type HutShape = (typeof data.huts)[keyof typeof data.huts];

/** A flat piece on a wall that looks along +z: how wide and tall, the middle of its foot, and its colour. */
const plate = (m: Model, w: number, h: number, x: number, y: number, z: number, color: string): void => flat(m, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], [x, y, z], color);

/** A small house of boards on a stone foot, with a post at each corner, a band of one colour round the top with its name on it, and a flat roof with a unit and a vent. */
function hut(p: Parts, { wide: w, deep: d, high: h, band, wall }: HutShape, words: string): void {
  const { base, over, fascia, board, post, sign } = data, m = p.solid, x = w / 2 - 0.05, z = d / 2 - 0.05, other = mixColors(wall, C.shade, 0.13);
  m.box(w, base, d, 0, 0, 0, C.stone);
  m.box(w - 0.1, h - base, d - 0.1, 0, base, 0, other);
  for (let k = 0; k < 4; k++) { const [half, out] = k % 2 ? [z, x] : [x, z]; m.at(0, 0, 0, (k * Math.PI) / 2, () => boards(m, [-half, half], [base, h], out + 0.008, Math.round((half * 2) / board), true, (i) => (i % 2 ? other : wall))); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(post, h - base, post, a * (x - 0.03), base, b * (z - 0.03), band);
  // The band, a pale line under it, and the roof a little below its rim.
  m.box(w + over * 2, fascia, d + over * 2, 0, h, 0, band, mixColors(band, C.trim, 0.25));
  for (const b of [-1, 1]) m.box(w + over * 2 - 0.02, 0.08, 0.04, 0, h - 0.06, b * (d / 2 + over - 0.03), C.trim);
  m.sheet([[-x, -z], [x, -z], [x, z], [-x, z]], h + fascia + 0.01, C.roof); m.sheet([[-x + 0.25, -z + 0.25], [x - 0.25, -z + 0.25], [x - 0.25, z - 0.25], [-x + 0.25, z - 0.25]], h + fascia + 0.02, C.roofIn);
  m.box(0.8, 0.36, 0.6, w * 0.22, h + fascia, -d * 0.2, C.unit); m.round(0.1, 0.1, 0.4, -w * 0.28, h + fascia, -d * 0.24, C.vent, 6);
  for (const f of [0, Math.PI]) place(p, 0, 0, 0, f, () => signFace(p, words, { wide: w + over * 2 - 0.2, high: sign, y: h + (fascia - sign) / 2, z: d / 2 + over + 0.015, ink: C.trim, ground: band, lines: 1 }));
  p.glow.box(0.5, 0.07, 0.12, 0, h - 0.09, d / 2 + over - 0.12, C.lamp);
}

/** A window that warms at night, in a pale frame with a bar down it and a shelf under it. */
function pane(p: Parts, x: number, y: number, w: number, h: number, z: number, shelf = C.trim): void {
  const m = p.solid; plate(m, w + 0.2, h + 0.2, x, y - 0.1, z + 0.02, C.trim); plate(p.glass, w, h, x, y, z + 0.035, C.warm); plate(m, data.bar, h, x, y, z + 0.05, C.trim); m.box(w + 0.3, 0.08, 0.3, x, y - 0.14, z + 0.12, shelf);
}

/** A short striped awning over a window: strips that slope out from the wall, and the drop along their edge. */
function awning(p: Parts, x: number, y: number, w: number, z: number, color: string): void {
  const { drop, out, strip } = data.awning, n = Math.max(3, Math.round(w / strip)), u = w / n, m = p.solid;
  for (let k = 0; k < n; k++) { const a = x - w / 2 + u * k, c = thin(k % 2 ? C.trim : color); m.quad([a, y - drop, z + out], [a + u, y - drop, z + out], [a + u, y, z + 0.02], [a, y, z + 0.02], c); m.quad([a, y - drop - 0.12, z + out], [a + u, y - drop - 0.12, z + out], [a + u, y - drop, z + out], [a, y - drop, z + out], c); }
}

/** A door in a pale frame, with a small window and a handle. */
function door(p: Parts, x: number, z: number, color: string, w = 0.95, y = 0.06): void { const m = p.solid; plate(m, w + 0.2, 2.2, x, y, z + 0.06, C.trim); plate(m, w, 2.08, x, y, z + 0.072, color); plate(p.glass, w * 0.5, 0.5, x, y + 1.3, z + 0.084, C.warm); plate(m, 0.07, 0.24, x + w * 0.36, y + 0.95, z + 0.09, DARK); }

/** A box of flowers under a window. */
function blooms(p: Parts, x: number, y: number, z: number, w: number): void { const m = p.solid; m.box(w, 0.2, 0.22, x, y, z, WOOD, C.leaf); for (let k = 0; k < 5; k++) m.box(0.13, 0.12, 0.13, x + (w * (k - 2)) / 5.4, y + 0.18, z + (k % 2 ? 0.03 : -0.03), C.bloom[k % 3]!); }

/** A cross of two bars on a front wall, pale on green. */
function cross(p: Parts, y: number, z: number): void {
  p.solid.box(1.5, 1.5, 0.12, 0, y, z, '#3f8a55');
  p.solid.box(1.1, 0.36, 0.1, 0, y + 0.57, z + 0.08, '#f7f5ef');
  p.solid.box(0.36, 1.1, 0.1, 0, y + 0.2, z + 0.08, '#f7f5ef');
}

const H = data.huts;

const HUTS: Record<string, (p: Parts, words: string) => void> = {
  'first-aid': (p, words) => { hut(p, H['first-aid'], words); cross(p, 1.2, 2); pane(p, -1.65, 1.2, 1, 1, 1.96); door(p, 1.7, 1.96, '#3f8a55'); },
  // A round kiosk with a big letter on top, panels in two colours, a counter with leaflets and a ring of light under its roof.
  information: (p, words) => {
    const m = p.solid;
    m.round(1.7, 1.7, 1.1, 0, 0, 0, [BLUE, mixColors(BLUE, C.trim, 0.22)], 12); m.round(1.76, 1.76, 0.12, 0, 0, 0, C.stone, 12); m.round(1.92, 1.92, 0.1, 0, 1.1, 0, C.woodLight, 12); m.round(0.7, 0.7, 2.6, 0, 0, 0, WALL, 8); m.round(2.5, 0.5, 0.9, 0, 2.6, 0, [BLUE, '#f7f5ef'], 10);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 2 * Math.PI + 0.26; m.at(Math.sin(a) * 1.45, 1.2, Math.cos(a) * 1.45, a, () => { m.box(0.34, 0.16, 0.16, 0, 0, 0, data.goods[k % 5]!, C.trim); }); }
    for (let k = 0; k < 4; k++) { const a = (k / 4) * 2 * Math.PI + Math.PI / 4; m.bar([Math.sin(a) * 1.75, 1.15, Math.cos(a) * 1.75], [Math.sin(a) * 1.95, 2.75, Math.cos(a) * 1.95], 0.08, C.trim); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI; p.glow.box(0.12, 0.08, 0.12, Math.sin(a) * 2.15, 2.52, Math.cos(a) * 2.15, C.lamp); }
    m.box(1.5, 1.9, 0.3, 0, 3.6, 0, BLUE); m.box(1.62, 0.1, 0.42, 0, 5.4, 0, C.trim);
    for (const f of [0, Math.PI]) place(p, 0, 0, 0, f, () => { letters({ faces: p.glow, sides: p.solid }, 'i', 1.3, 3.9, 0.16, ['#f7f5ef', '#f7f5ef']); m.box(2.6, 0.42, 0.08, 0, 2.62, 2.02, C.trim); signFace(p, words, { wide: 2.5, high: 0.36, y: 2.65, z: 2.07, ink: C.trim, ground: BLUE, lines: 1 }); });
  },
  'lost-kids': (p, words) => {
    hut(p, H['lost-kids'], words); pane(p, -0.45, 1.15, 2.2, 1, 1.66, WOOD); awning(p, -0.45, 2.62, 2.5, 1.66, H['lost-kids'].band); door(p, 1.35, 1.66, '#3a72a8');
    // Hand prints in a row along the foot, and the balloons.
    for (let k = 0; k < 5; k++) plate(p.solid, 0.22, 0.22, -1.35 + k * 0.45, 0.64, 1.69, data.goods[k]!);
    for (const [x, c] of [[-1.5, '#c8402f'], [-1.2, '#3a72a8'], [-1.8, '#3f8a55']] as const) { p.solid.bar([-1.5, 3.4, 0], [x * 1.05, 5, 0], 0.04, DARK); p.solid.ball(0.36, x * 1.05, 5.2, 0, c); }
  },
  // Little wagons in a row beside the house.
  rental: (p, words) => {
    hut(p, H.rental, words); pane(p, 0, 1.15, 1.8, 1, 1.46, WOOD); awning(p, 0, 2.6, 2.1, 1.46, H.rental.band);
    for (const x of [-2.6, 2.6]) for (const z of [-0.9, 0.6]) { p.solid.box(0.8, 0.35, 1.2, x, 0.3, z, z > 0 ? '#c8402f' : '#3a72a8', '#7d2a20'); p.solid.bar([x, 0.5, z + 0.6], [x, 0.9, z + 1.2], 0.07, DARK); p.solid.wheel(0.2, 1, x, 0.2, z + 0.4, DARK, DARK, 8); }
  },
  'official-merch': (p, words) => {
    hut(p, H['official-merch'], words); pane(p, -0.55, 1.05, 3.1, 1.2, 1.66, WOOD); awning(p, -0.55, 2.8, 3.5, 1.66, H['official-merch'].band); door(p, 1.8, 1.66, H['official-merch'].band);
    // Shirts on a rail in the window, and folded ones on the shelf.
    for (let i = 0; i < 5; i++) { const x = -1.75 + i * 0.6, c = data.goods[i]!; flat(p.solid, [[-0.16, 0], [0.16, 0], [0.16, 0.34], [0.27, 0.28], [0.27, 0.46], [0.12, 0.56], [-0.12, 0.56], [-0.27, 0.46], [-0.27, 0.28], [-0.16, 0.34]], [x, 1.5, 1.72], c); p.solid.box(0.34, 0.1, 0.2, x, 0.99, 1.8, c, mixColors(c, C.trim, 0.4)); }
  },
  'changing-station': (p, words) => {
    hut(p, H['changing-station'], words); door(p, 0, 1.76, H['changing-station'].band, 1.5); for (const x of [-1.3, 1.3]) pane(p, x, 1.7, 0.5, 0.6, 1.76);
    // The ramp to the door, with a rail on both sides.
    p.solid.quad([-1, 0.02, 3.2], [1, 0.02, 3.2], [1, 0.3, 1.8], [-1, 0.3, 1.8], '#b9b4a8');
    for (const x of [-1.05, 1.05]) { p.solid.bar([x, 0.92, 3.1], [x, 1.2, 1.85], 0.06, C.vent); for (const [z, y] of [[3.1, 0], [1.9, 0.28]] as const) p.solid.box(0.06, 0.92, 0.06, x, y, z, C.vent); }
  },
  'nursing-station': (p, words) => {
    hut(p, H['nursing-station'], words); door(p, -0.95, 1.66, H['nursing-station'].band); pane(p, 0.85, 1.25, 1.3, 0.9, 1.66); awning(p, 0.85, 2.6, 1.6, 1.66, H['nursing-station'].band); blooms(p, 0.85, 0.86, 1.84, 1.4);
  },
  'wheelchair-charging': (p, words) => {
    const m = p.solid;
    for (const x of [-1.8, 1.8]) { m.box(0.2, 2.6, 0.2, x, 0, 0, DARK); m.bar([x, 2.05, 0], [x * 0.72, 2.6, 0], 0.09, DARK); }
    // Dark panels in a grid cover the roof, and the name runs along its edge.
    m.box(4.4, 0.25, 2.4, 0, 2.6, 0, '#2f7f86'); m.sheet([[-2.08, -1.08], [2.08, -1.08], [2.08, 1.08], [-2.08, 1.08]], 2.87, C.panel); for (let k = 1; k < 6; k++) { const x = -2.08 + (k * 4.16) / 6; m.sheet([[x - 0.025, -1.08], [x + 0.025, -1.08], [x + 0.025, 1.08], [x - 0.025, 1.08]], 2.88, C.panelLine); } m.sheet([[-2.08, -0.025], [2.08, -0.025], [2.08, 0.025], [-2.08, 0.025]], 2.88, C.panelLine);
    for (const f of [0, Math.PI]) place(p, 0, 0, 0, f, () => signFace(p, words, { wide: 3.4, high: 0.23, y: 2.61, z: 1.215 - 0.01, ink: C.trim, ground: '#2f7f86', lines: 1 }));
    m.box(3, 0.02, 2.2, 0, 0.03, 0.4, BLUE); for (const x of [-1.5, 0, 1.5]) m.sheet([[x - 0.04, -0.7], [x + 0.04, -0.7], [x + 0.04, 1.49], [x - 0.04, 1.49]], 0.06, C.trim);
    for (const x of [-0.9, 0.9]) { m.box(0.45, 1.3, 0.35, x, 0, -0.6, C.steel, BLUE); plate(m, 0.33, 0.44, x, 0.78, -0.42, DARK); p.glow.box(0.25, 0.25, 0.05, x, 0.9, -0.4, C.ready); m.bar([x + 0.16, 0.7, -0.4], [x + 0.2, 0.18, -0.36], 0.05, DARK); }
    p.glow.box(2.6, 0.05, 0.1, 0, 2.53, 0.5, C.lamp);
  },
  'beer-and-wine': (p, words) => {
    const m = p.solid, n = 9;
    for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) m.box(0.14, 2.6, 0.14, x, 0, z, WOOD);
    // A cloth roof in stripes, with the ends closed.
    for (let k = 0; k < n; k++) { const a = -2.8 + (5.6 * k) / n, b = a + 5.6 / n, c = k % 2 ? C.roofB : C.roofA; m.quad([a, 2.5, 2], [b, 2.5, 2], [b, 3.6, 0], [a, 3.6, 0], c); m.quad([b, 2.5, -2], [a, 2.5, -2], [a, 3.6, 0], [b, 3.6, 0], c); m.quad([a, 2.32, 2], [b, 2.32, 2], [b, 2.5, 2], [a, 2.5, 2], k % 2 ? C.roofA : C.roofB); }
    m.tri([2.8, 2.5, 2], [2.8, 2.5, -2], [2.8, 3.6, 0], C.roofB); m.tri([-2.8, 2.5, -2], [-2.8, 2.5, 2], [-2.8, 3.6, 0], C.roofB);
    m.box(4.4, 1, 0.6, 0, 0, 1.4, WOOD, C.woodLight); for (let k = 0; k < 6; k++) plate(m, 0.06, 0.9, -1.85 + k * 0.74, 0.04, 1.71, mixColors(WOOD, C.shade, 0.5)); m.box(4.6, 0.08, 0.76, 0, 1, 1.4, C.woodLight);
    signFace(p, words, { wide: 3, high: 0.5, y: 0.3, z: 1.725, ink: C.trim, ground: '#5a3326', lines: 1 });
    for (const x of [-1.5, -0.4, 0.7]) { m.round(0.4, 0.4, 1, x, 0, -0.8, [C.barrel, '#6d3f30'], 8); for (const y of [0.18, 0.74]) m.round(0.42, 0.42, 0.07, x, y, -0.8, C.hoop, 8); }
    for (let k = 0; k < 4; k++) m.round(0.06, 0.08, 0.2, -1.6 + k * 0.24, 1.08, 1.5, k % 2 ? C.roofA : C.cup, 5); m.box(0.5, 0.42, 0.4, 1.4, 1.08, 1.35, C.steel, DARK);
    p.glow.box(4.4, 0.1, 0.1, 0, 2.4, 1.6, '#ffe2a0');
  },
  'ride-credits': (p, words) => {
    hut(p, H['ride-credits'], words);
    for (const x of [-0.75, 0.75]) { pane(p, x, 1.2, 1.05, 0.95, 1.36, WOOD); awning(p, x, 2.55, 1.3, 1.36, H['ride-credits'].band); plate(p.solid, 0.5, 0.3, x, 0.7, 1.38, C.ticket); }
    // A large ticket on the roof, with a bite out of both ends and a star of the same red.
    for (const x of [-0.8, 0.8]) p.solid.bar([x, 3.4, -0.1], [x, 3.4, -0.6], 0.07, DARK);
    slab(p.solid, [[-1.2, 0], [1.2, 0], [1.2, 0.34], [1.05, 0.5], [1.2, 0.66], [1.2, 1], [-1.2, 1], [-1.2, 0.66], [-1.05, 0.5], [-1.2, 0.34]], 0.2, [0, 3.4, 0], C.ticket);
    for (const f of [0, Math.PI]) place(p, 0, 3.9, 0, f, () => { flat(p.solid, starRing(0.4), [0, 0, 0.115], H['ride-credits'].band); for (const x of [-0.7, 0.7]) plate(p.solid, 0.06, 0.8, x, -0.4, 0.112, H['ride-credits'].band); });
  },
};

/** Dresses a service building of the map's own as what it is: the restroom building fills its outline, and first aid gets a green band and a cross. */
function dress(p: Parts, b: Building, kind: string, toward: Point, words: readonly string[]): void {
  const { height } = massOf(b.kind, lookOf(b)), ring = grow(b.polygon, 0.75), box = boxOf(b.polygon), side = sideFacing(box, toward);
  if (kind === 'restroom') {
    const { margin, front, high } = STYLE.restroom.building, across = side % 2 === 0;
    // It stands back a little, so that its screen walls are inside the outline too.
    return place(p, box.x, 0, box.z, box.turn + [0, Math.PI / 2, Math.PI, -Math.PI / 2][side]!, () => place(p, 0, 0, -front / 2, 0, () => drawRestroom(p, { wide: (across ? box.length : box.width) - margin * 2, deep: (across ? box.width : box.length) - margin * 2 - front, high }, words)));
  }
  p.solid.walls(ring, height - 0.35, height + 0.7, '#3f8a55');
  p.solid.walls([...ring].reverse(), height - 0.35, height + 0.7, '#3f8a55');
  place(p, box.x, 0, box.z, box.turn, () => onSide(p, box, side, () => { cross(p, 1.4, 0.15); p.solid.box(5, 0.3, 2.4, 0, 3, 1.2, '#f7f5ef'); }));
}

/** Draws the guest services: a hut for each one outdoors, and the right dress for the service buildings. Those inside a hall have only their marker. */
export function drawServices(p: Parts, map: GroundsMap, services: readonly PlacedService[]): void {
  const dressed = new Set<string>(), words = map.signs?.restroom ?? [];
  for (const s of services) {
    const b = map.buildings.find((q) => q.id === s.building);
    if (!s.indoors) place(p, s.at[0], 0, s.at[1], s.turn, () => { if (s.kind === 'restroom') drawRestroom(p, STYLE.restroom.hut, words); else (HUTS[s.kind] ?? HUTS.information!)(p, s.name); });
    else if (b?.kind === 'service' && !dressed.has(b.id)) { dressed.add(b.id); dress(p, b, s.kind, nearestWay(s.at, map.walkways).at, words); }
  }
}

/** Draws the bus stop where the shuttle from outside comes in, and the tractor's stop by the main gate. */
export function drawStops(p: Parts, map: GroundsMap): void {
  const bus = dropOffOf(map), wagon = trolleyStop(map), gate = map.gates.find((g) => g.main)!;
  const post = (x: number, z: number, color: string): void => { p.solid.box(0.14, 3.2, 0.14, x, 0, z, DARK); p.solid.box(1, 1, 0.12, x, 2.7, z, color); p.solid.box(0.6, 0.6, 0.16, x, 2.9, z, '#f7f5ef'); };
  if (bus) {
    const way = nearestWay(bus.at, map.walkways).at;
    place(p, bus.at[0], 0, bus.at[1], turnTo([way[0] - bus.at[0], way[1] - bus.at[1]]), () => {
      p.solid.box(9, 0.2, 4.4, 0, 0, 0, '#c9c3b2');
      for (const x of [-3, 3]) for (const z of [-1.3, 0.9]) p.solid.box(0.16, 2.8, 0.16, x, 0.2, z, DARK);
      p.solid.box(7, 0.25, 3.2, 0, 3, -0.2, BLUE);
      p.glass.box(6, 1.9, 0.08, 0, 0.7, -1.3, '#cfe3ea');
      p.solid.box(4.6, 0.16, 0.6, 0, 0.75, -0.8, WOOD);
      for (const x of [-1.8, 1.8]) p.solid.box(0.16, 0.6, 0.5, x, 0.2, -0.8, DARK);
      p.glow.box(4, 0.1, 0.2, 0, 2.9, 0.6, '#ffe6b0');
      post(4, 1.4, BLUE);
    });
  }
  if (wagon) place(p, wagon[0], 0, wagon[1], turnTo([gate.at[0] - wagon[0], gate.at[1] - wagon[1]]), () => { post(4.4, 2.6, '#2f7f86'); p.solid.box(3, 0.4, 1, 1.4, 0, 3, '#d9b95f'); });
}

/** Where the names of the services and the stops pop up. */
export function serviceMarks(map: GroundsMap, services: readonly PlacedService[], roofOver: (b: Building) => number): { name: string; at: Point; y: number }[] {
  const byId = new Map(map.buildings.map((b) => [b.id, b])), bus = dropOffOf(map), wagon = trolleyStop(map), name = map.transport?.trolley?.name;
  return [...services.map((s) => ({ name: s.name, at: s.at, y: s.indoors ? roofOver(byId.get(s.building!)!) + 1 : 5.6 })), ...(bus ? [{ name: bus.name, at: bus.at, y: 4.4 }] : []), ...(wagon && name ? [{ name, at: wagon, y: 5 }] : [])];
}
