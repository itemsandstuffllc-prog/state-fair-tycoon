import { boxOf, centroid, pointAlong, lengthOf } from './shapes.ts';
import { stallName } from './games.ts';
import { dropOffOf, servicesOf, stallsOf, standsOf, trolleyStop } from './layout.ts';
import type { Building, GroundsMap, Point } from './map.ts';
import { plainGrade, spokenSign, standName } from './stands.ts';
import type { Grade } from './stands.ts';

/** A named place that can be searched for. Size is how many metres of view show it well. A food stand of the fair has its number there, a game stall of the fair its id, and `also` has other words that find it. */
export interface Place { id: string; name: string; kind: string; at: Point; size: number; stand?: number; stall?: string; also?: string }

/** A stand of the fair as the search needs it: what it is called, its sign, what it sells and its lot. */
export interface NamedStand { id: number; name: string; sign: string; food: string; lot: { index: number | null; building: string | null } | null }

/** A game stall of the fair as the search needs it. */
export interface NamedStall { id: string; name: string }

const reach = (rings: readonly (readonly Point[])[]): number => { const b = boxOf(rings.flat()); return Math.max(b.length, b.width); };
const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Every place on the map that has a spot, zones first. A name that turns up twice in one zone is listed once. Guest services in a building are told apart by its name. Game stalls are those of a fair by the names it has for them, or without a fair all that are on the map by the names drawn on them. Food stands are those of a fair, each where it stands, or without a fair one on every lot, by the names drawn on them, which follow the grade that `fair` gives. */
export function placesOf(map: GroundsMap, fair: readonly NamedStand[] | ((index: number) => Grade) = plainGrade, games?: readonly NamedStall[]): Place[] {
  const buildingName = new Map(map.buildings.map((b) => [b.id, b.name])), zoneName = new Map(map.zones.map((z) => [z.id, z.name]));
  const all: (Place & { zone: string })[] = [];
  const add = (f: { id: string; name: string; zone?: string | null }, kind: string, at: Point, size: number, inside?: string, more: Pick<Place, 'stand' | 'stall' | 'also'> = {}): void => { all.push({ id: f.id, name: f.name, kind, at, size, zone: inside ?? zoneName.get(f.zone ?? '') ?? '', ...more }); };
  const middle = (line: readonly Point[]): Point => pointAlong(line, lengthOf(line) / 2).at;
  for (const f of map.zones) add(f, 'Zone', centroid(f.polygons[0]!), reach(f.polygons.slice(0, 1)) * 1.1);
  for (const f of map.gates) add(f, f.main ? 'Main gate' : 'Gate', f.at, 90);
  for (const f of map.landmarks) {
    if (f.at) add(f, 'Landmark', f.at, 70);
    f.stations?.forEach((s) => add(s, 'Chairlift station', s.at, 70));
  }
  for (const f of map.buildings) add(f, 'Building', centroid(f.polygon), reach([f.polygon]) * 1.5 + 30);
  for (const f of map.rideAreas) add(f, 'Rides', centroid(f.polygon), reach([f.polygon]));
  for (const f of map.stages) add(f, 'Stage', f.at, 70);
  for (const f of map.attractions) add(f, 'Attraction', f.at, 70);
  add(map.foodSpine, 'Food', middle(map.foodSpine.line), 160);
  for (const f of map.water) add(f, 'Pond', centroid(f.polygon), 140);
  if (typeof fair !== 'function') {
    const spots = map.foodLots.flatMap((row) => standsOf(row, map).map((s) => ({ at: [s.x, s.z] as Point, zone: row.zone ?? null })));
    for (const { id, name, sign, food, lot } of fair) {
      const hall = map.buildings.find((b) => b.id === lot?.building), spot = hall ? { at: centroid(hall.polygon), zone: null } : lot?.index != null ? spots[lot.index] : undefined;
      if (spot) add({ id: `stand-${id}`, name, zone: spot.zone }, 'Food stand', spot.at, hall ? reach([hall.polygon]) * 1.5 + 30 : 60, hall?.name, { stand: id, also: `${sign} ${food}` });
    }
  }
  const gradeOf = typeof fair === 'function' ? fair : null;
  let number = 0;
  if (gradeOf) for (const row of map.foodLots) for (const s of standsOf(row, map)) { const i = number++, sign = standName(i, gradeOf(i), map.signs?.stands ?? []); if (sign) add({ id: `${row.id}-${i + 1}`, name: spokenSign(sign), zone: row.zone ?? null }, 'Food stand', [s.x, s.z], 60); }
  stallsOf(map).forEach((s, i) => { const mine = games?.find((g) => g.id === s.id), name = games ? mine?.name : stallName(s.kind, map.signs?.games); if (name) add({ id: `stall-${i + 1}`, name, zone: map.rideAreas.find((a) => a.id === s.area)?.zone ?? null }, 'Game stand', [s.x, s.z], 60, undefined, mine ? { stall: s.id } : {}); });
  const services = servicesOf(map), told = new Set<string>();
  /** The nearest building that no other hut of that name goes by. */
  const beside = ({ at, name }: { at: Point; name: string }): string => { const near = map.buildings.map((b) => ({ name: b.name, far: Math.hypot(centroid(b.polygon)[0] - at[0], centroid(b.polygon)[1] - at[1]) })).filter((b) => !told.has(`${name}|${b.name}`)).reduce((a, b) => (b.far < a.far ? b : a)).name; told.add(`${name}|${near}`); return near; };
  // Huts that share a name and a zone are told apart by the building they are near.
  for (const f of services) add(f, 'Guest service', f.at, 60, buildingName.get(f.building ?? '') ?? (services.filter((s) => !s.indoors && s.name === f.name && s.zone === f.zone).length > 1 ? `near ${beside(f)}` : undefined));
  const stop = dropOffOf(map), trolley = map.transport?.trolley;
  if (stop) add(stop, 'Shuttle stop', stop.at, 60);
  if (trolley) add(trolley, 'Tractor ride', trolleyStop(map)!, 90);
  for (const f of map.parcels) if (f.polygon) add(f, 'Land for sale', centroid(f.polygon), reach([f.polygon]) * 1.3);
  for (const f of map.parking) add(f, 'Parking', centroid(f.polygons[0]!), 300);
  for (const f of [...map.bounds.streets, ...map.walkways]) add(f, 'Way', middle(f.line), 200);
  const seen = new Set<string>();
  return all.filter((p) => { const key = `${plain(p.name)}|${p.stand ?? ''}|${p.kind === 'Guest service' || p.kind === 'Chairlift station' || p.kind.endsWith(' stand') ? p.zone : ''}`; return seen.has(key) ? false : seen.add(key); })
    .map(({ zone, ...p }) => ({ ...p, kind: zone && zone !== p.name ? `${p.kind}, ${zone}` : p.kind }));
}

/** The places that match what was typed, best first: names that start with it, then words that do, then any part. Streets, paths and the many stands come after places. */
export function searchPlaces(places: readonly Place[], typed: string, most: number): Place[] {
  const text = plain(typed);
  if (text === '') return [];
  const rank = (p: Place): number => { const name = plain(p.name), way = /^(Way|Food stand|Game stand)/.test(p.kind) ? 1.5 : 0; return name === text ? 0 : name.startsWith(text) ? 1 + way : ` ${name}`.includes(` ${text}`) ? 2 + way : name.includes(text) ? 3 + way / 2 : ` ${plain(p.also ?? '')}`.includes(` ${text}`) ? 3.9 : 4; };
  return places.map((p) => ({ p, r: rank(p) })).filter((q) => q.r < 4).sort((a, b) => a.r - b.r).slice(0, most).map((q) => q.p);
}

/** Where names pop up when pointed at: landmarks, stages and attractions, each at the height of its marker. */
export function markersOf(map: GroundsMap, roofOver: (b: Building) => number, tall: Readonly<Record<string, number>>, low: number): { name: string; at: Point; y: number }[] {
  const byId = new Map(map.buildings.map((b) => [b.id, b])), marks: { name: string; at: Point; y: number }[] = [];
  for (const f of [...map.landmarks, ...map.stages, ...map.attractions]) {
    const spots = f.at ? [f.at] : 'stations' in f ? (f.stations ?? []).map((s) => s.at) : [];
    const building = byId.get(f.building ?? '');
    for (const at of spots) if (!marks.some((m) => m.name === f.name && Math.hypot(m.at[0] - at[0], m.at[1] - at[1]) < 40)) marks.push({ name: f.name, at, y: (building ? roofOver(building) : tall[f.look ?? ''] ?? low) + 3 });
  }
  return marks;
}
