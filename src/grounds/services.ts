import { lookOf, onSide, place, sideFacing } from './buildings.ts';
import type { Parts } from './buildings.ts';
import { letters } from './gate.ts';
import { dropOffOf, nearestWay, trolleyStop } from './layout.ts';
import type { PlacedService } from './layout.ts';
import type { Building, GroundsMap, Point } from './map.ts';
import { drawRestroom } from './restroom.ts';
import { boxOf, grow, turnTo } from './shapes.ts';
import { STYLE, massOf } from './style.ts';

const WALL = '#ece4d0', DARK = '#33363d', WARM = '#ffd48a', WOOD = '#a07a52', BLUE = STYLE.services.band;

/** A small house with a flat roof and a band of one colour round the top. */
function hut(p: Parts, wide: number, deep: number, high: number, band: string, wall = WALL): void {
  p.solid.box(wide, 0.5, deep, 0, 0, 0, '#9a8f7c');
  p.solid.box(wide - 0.1, high - 0.5, deep - 0.1, 0, 0.5, 0, wall);
  p.solid.box(wide + 0.7, 0.7, deep + 0.7, 0, high, 0, band, '#cfd3d0');
}

/** A cross of two bars on a front wall, pale on green. */
function cross(p: Parts, y: number, z: number): void {
  p.solid.box(1.5, 1.5, 0.12, 0, y, z, '#3f8a55');
  p.solid.box(1.1, 0.36, 0.1, 0, y + 0.57, z + 0.08, '#f7f5ef');
  p.solid.box(0.36, 1.1, 0.1, 0, y + 0.2, z + 0.08, '#f7f5ef');
}

const HUTS: Record<string, (p: Parts) => void> = {
  'first-aid': (p) => { hut(p, 5, 4, 3, '#3f8a55'); cross(p, 1.2, 2); },
  // A round kiosk with a big letter on top.
  information: (p) => {
    p.solid.round(1.7, 1.7, 1.1, 0, 0, 0, BLUE, 10); p.solid.round(1.9, 1.9, 0.12, 0, 1.1, 0, WALL, 10); p.solid.round(0.7, 0.7, 2.6, 0, 0, 0, WALL, 8); p.solid.round(2.5, 0.5, 0.9, 0, 2.6, 0, [BLUE, '#f7f5ef'], 10);
    p.solid.box(1.5, 1.9, 0.3, 0, 3.6, 0, BLUE);
    for (const f of [0, Math.PI]) place(p, 0, 0, 0, f, () => letters({ faces: p.glow, sides: p.solid }, 'i', 1.3, 3.9, 0.16, ['#f7f5ef', '#f7f5ef']));
  },
  'lost-kids': (p) => { hut(p, 4, 3.4, 2.8, '#e0a92e'); p.glass.box(2.6, 1.1, 0.1, 0, 1.2, 1.7, WARM); p.solid.box(3, 0.12, 0.6, 0, 1.05, 1.9, WOOD); for (const [x, c] of [[-1.5, '#c8402f'], [-1.2, '#3a72a8'], [-1.8, '#3f8a55']] as const) { p.solid.bar([-1.5, 3.4, 0], [x * 1.05, 5, 0], 0.04, DARK); p.solid.ball(0.36, x * 1.05, 5.2, 0, c); } },
  // Little wagons in a row under a lean-to.
  rental: (p) => { hut(p, 3, 3, 2.7, '#c8402f'); p.glass.box(1.8, 1, 0.1, 0, 1.2, 1.5, WARM); for (const x of [-2.6, 2.6]) for (const z of [-0.9, 0.6]) { p.solid.box(0.8, 0.35, 1.2, x, 0.3, z, '#c8402f', '#7d2a20'); p.solid.bar([x, 0.5, z + 0.6], [x, 0.9, z + 1.2], 0.07, DARK); p.solid.wheel(0.2, 1, x, 0.2, z + 0.4, DARK, DARK, 8); } },
  'official-merch': (p) => { hut(p, 5, 3.4, 2.9, '#7b5aa0'); p.glass.box(3.6, 1.2, 0.1, 0, 1.1, 1.7, WARM); for (let i = 0; i < 5; i++) p.solid.box(0.55, 0.7, 0.1, -1.6 + i * 0.8, 2.1, 1.85, ['#c8402f', '#e0a92e', '#3a72a8', '#3f8a55', '#d65f8a'][i]!); },
  'changing-station': (p) => { hut(p, 3.6, 3.6, 2.8, '#2f7f86'); p.solid.box(1.8, 2.2, 0.12, 0, 0, 1.8, '#2f7f86'); p.solid.quad([-1, 0.02, 3.2], [1, 0.02, 3.2], [1, 0.3, 1.8], [-1, 0.3, 1.8], '#b9b4a8'); },
  'nursing-station': (p) => { hut(p, 4, 3.4, 2.7, '#d65f8a', '#f7f0e6'); p.solid.box(1.1, 2.1, 0.12, -0.9, 0, 1.7, '#d65f8a'); p.glass.box(1.2, 0.9, 0.1, 1, 1.2, 1.7, WARM); },
  'wheelchair-charging': (p) => { for (const x of [-1.8, 1.8]) p.solid.box(0.2, 2.6, 0.2, x, 0, 0, DARK); p.solid.box(4.4, 0.25, 2.4, 0, 2.6, 0, '#2f7f86'); p.solid.box(3, 0.02, 2.2, 0, 0.03, 0.4, BLUE); for (const x of [-0.9, 0.9]) { p.solid.box(0.45, 1.3, 0.35, x, 0, -0.6, '#d9dee1'); p.glow.box(0.25, 0.25, 0.05, x, 0.9, -0.4, '#8fe0a0'); } },
  'beer-and-wine': (p) => { for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) p.solid.box(0.14, 2.6, 0.14, x, 0, z, WOOD); p.solid.quad([-2.8, 2.5, 2], [2.8, 2.5, 2], [2.8, 3.6, 0], [-2.8, 3.6, 0], '#e0b13a'); p.solid.quad([2.8, 2.5, -2], [-2.8, 2.5, -2], [-2.8, 3.6, 0], [2.8, 3.6, 0], '#c98f2e'); p.solid.box(4.4, 1, 0.6, 0, 0, 1.4, WOOD, '#d8b888'); for (const x of [-1.5, -0.4, 0.7]) p.solid.round(0.4, 0.4, 1, x, 0, -0.8, ['#7d4a3a', '#6d3f30'], 8); p.glow.box(4.4, 0.1, 0.1, 0, 2.4, 1.6, '#ffe2a0'); },
  'ride-credits': (p) => { hut(p, 3.2, 2.8, 2.7, '#c8402f', '#f6efdd'); for (const x of [-0.75, 0.75]) p.glass.box(1.1, 1, 0.1, x, 1.2, 1.4, WARM); p.solid.box(2.4, 1, 0.2, 0, 3.4, 0, '#e0a92e'); p.solid.box(1.9, 0.55, 0.3, 0, 3.62, 0, '#c8402f'); },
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
    if (!s.indoors) place(p, s.at[0], 0, s.at[1], s.turn, () => { if (s.kind === 'restroom') drawRestroom(p, STYLE.restroom.hut, words); else (HUTS[s.kind] ?? HUTS.information!)(p); });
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
