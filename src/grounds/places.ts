import { boxOf, centroid, pointAlong, lengthOf } from './shapes.ts';
import { dropOffOf, servicesOf, trolleyStop } from './layout.ts';
import type { Building, GroundsMap, Point } from './map.ts';

/** A named place that can be searched for. Size is how many metres of view show it well. */
export interface Place { id: string; name: string; kind: string; at: Point; size: number }

const reach = (rings: readonly (readonly Point[])[]): number => { const b = boxOf(rings.flat()); return Math.max(b.length, b.width); };
const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Every place on the map that has a spot, zones first. A name that turns up twice in one zone is listed once. Guest services in a building are told apart by its name. */
export function placesOf(map: GroundsMap): Place[] {
  const buildingName = new Map(map.buildings.map((b) => [b.id, b.name])), zoneName = new Map(map.zones.map((z) => [z.id, z.name]));
  const all: (Place & { zone: string })[] = [];
  const add = (f: { id: string; name: string; zone?: string | null }, kind: string, at: Point, size: number, inside?: string): void => { all.push({ id: f.id, name: f.name, kind, at, size, zone: inside ?? zoneName.get(f.zone ?? '') ?? '' }); };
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
  const services = servicesOf(map), beside = (at: Point): string => map.buildings.map((b) => ({ name: b.name, far: Math.hypot(centroid(b.polygon)[0] - at[0], centroid(b.polygon)[1] - at[1]) })).reduce((a, b) => (b.far < a.far ? b : a)).name;
  // Huts that share a name and a zone are told apart by the building they are near.
  for (const f of services) add(f, 'Guest service', f.at, 60, buildingName.get(f.building ?? '') ?? (services.filter((s) => !s.indoors && s.name === f.name && s.zone === f.zone).length > 1 ? `near ${beside(f.at)}` : undefined));
  const stop = dropOffOf(map), trolley = map.transport?.trolley;
  if (stop) add(stop, 'Shuttle stop', stop.at, 60);
  if (trolley) add(trolley, 'Tractor ride', trolleyStop(map)!, 90);
  for (const f of map.parcels) if (f.polygon) add(f, 'Land for sale', centroid(f.polygon), reach([f.polygon]) * 1.3);
  for (const f of map.parking) add(f, 'Parking', centroid(f.polygons[0]!), 300);
  for (const f of [...map.bounds.streets, ...map.walkways]) add(f, 'Way', middle(f.line), 200);
  const seen = new Set<string>();
  return all.filter((p) => { const key = `${plain(p.name)}|${p.kind === 'Guest service' || p.kind === 'Chairlift station' ? p.zone : ''}`; return seen.has(key) ? false : seen.add(key); })
    .map(({ zone, ...p }) => ({ ...p, kind: zone && zone !== p.name ? `${p.kind}, ${zone}` : p.kind }));
}

/** The places that match what was typed, best first: names that start with it, then words that do, then any part. Streets and paths come after places. */
export function searchPlaces(places: readonly Place[], typed: string, most: number): Place[] {
  const text = plain(typed);
  if (text === '') return [];
  const rank = (p: Place): number => { const name = plain(p.name), way = p.kind.startsWith('Way') ? 1.5 : 0; return name === text ? 0 : name.startsWith(text) ? 1 + way : ` ${name}`.includes(` ${text}`) ? 2 + way : name.includes(text) ? 3 + way / 2 : 4; };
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
