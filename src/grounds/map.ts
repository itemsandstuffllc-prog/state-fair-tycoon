/** A place in map metres, east then north, or in scene units, x then z. One unit is one metre in both. */
export type Point = readonly [number, number];

/** What every feature has: an id and the invented name to show. */
export interface Feature { id: string; name: string; zone?: string | null; look?: string }

export interface Zone extends Feature { polygons: Point[][] }
export interface Building extends Feature { kind: string; polygon: Point[]; style?: string; public?: boolean }
export interface Gate extends Feature { at: Point; type: string; main?: boolean; style?: string }
/** A way. A path that is narrower than the fair's main ones has a width of its own, in metres. */
export interface Path extends Feature { line: Point[]; width?: number }
/** A way to the doors of a hall, from the door out. Before a front door its first piece is a court, so wide. */
export interface HallPath extends Path { width: number; court?: number }
export interface Area extends Feature { polygon: Point[] }
export interface Spot extends Feature { at: Point; building?: string; faces?: string }
export interface Landmark extends Feature { at?: Point; building?: string; faces?: string; line?: Point[]; stations?: Spot[] }
/** A row of stands or booths. Indoor rows have a building and no line. */
export interface Row extends Feature { count: number; kind: string; line?: Point[]; building?: string }
export interface Parcel extends Feature { number: number; nearZone?: string; polygon: Point[] | null }
export interface Parking extends Feature { polygons: Point[][] }

/** A way that a shuttle or the tractor drives, with its stops. */
export interface Line extends Path { loop?: boolean; stops: Spot[] }
export interface Service extends Spot { kind: string }

/** The words painted on signs, all invented or plain English. */
export interface Signs { stands: { sign: string; grade: number }[]; dropTower: string; restroom: string[]; games: { kind: string; name: string }[] }

/** The game's map, as the build step writes it. */
export interface GroundsMap {
  fair: string;
  bounds: { frame: { width: number; height: number }; site: Area; gatedGrounds: Area[]; streets: Path[]; railroad: Path };
  gates: Gate[]; zones: Zone[]; buildings: Building[]; landmarks: Landmark[]; rideAreas: Area[]; stages: Spot[]; attractions: Spot[];
  water: Area[]; foodSpine: Path & Area; walkways: Path[]; parking: Parking[]; guestServices: Service[]; foodLots: Row[]; merchandise: Row[]; parcels: Parcel[];
  /** The paved ways to the doors of the halls, which the build step lays by rule round all that the map places (tools/map/hall-paths.ts). */
  hallPaths?: HallPath[];
  signs?: Signs;
  /** The ids of the game stalls that the fair's carnival has brought. Left out, every place for one has its stall. */
  stalls?: readonly string[];
  transport?: { shuttles?: Line[]; trolley?: Line };
}

const LISTS = ['gates', 'zones', 'buildings', 'landmarks', 'rideAreas', 'stages', 'attractions', 'water', 'walkways', 'parking', 'guestServices', 'foodLots', 'merchandise', 'parcels'] as const;

const isPoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

/** Checks the map and gives it back typed. Throws an error that names the first thing that is wrong. */
export function readMap(data: unknown): GroundsMap {
  const map = data as GroundsMap;
  const need = (ok: unknown, what: string): void => { if (!ok) throw new Error(`the map is broken: ${what}`); };
  need(typeof map?.fair === 'string' && map.fair !== '', 'no fair name');
  const { width, height } = map.bounds?.frame ?? {};
  need(width > 0 && height > 0, 'no frame size');
  for (const list of LISTS) need(Array.isArray(map[list]), `no ${list}`);
  const checkPoints = (points: unknown, least: number, id: string): void => {
    need(Array.isArray(points) && points.length >= least && points.every(isPoint), `${id} has bad points`);
    // A few outlines touch the edge, so a metre of slack is allowed.
    need((points as Point[]).every(([x, y]) => x >= -1 && y >= -1 && x <= width + 1 && y <= height + 1), `${id} lies outside the frame`);
  };
  const checkFeature = (f: Partial<Landmark & Zone & Building>): void => {
    need(typeof f.id === 'string' && typeof f.name === 'string' && f.name !== '', `a feature has no id or name: ${f.id}`);
    if (f.at) checkPoints([f.at], 1, f.id!);
    if (f.line) checkPoints(f.line, 2, f.id!);
    if (f.polygon) checkPoints(f.polygon, 3, f.id!);
    for (const p of f.polygons ?? []) checkPoints(p, 3, f.id!);
    for (const s of f.stations ?? []) checkFeature(s);
  };
  for (const list of LISTS) for (const f of map[list]) checkFeature(f as Partial<Landmark & Zone & Building>);
  for (const f of [map.bounds.site, ...map.bounds.gatedGrounds, ...map.bounds.streets, map.bounds.railroad, map.foodSpine]) checkFeature(f);
  for (const w of map.walkways) need(w.width === undefined || w.width > 0, `${w.id} has a bad width`);
  for (const w of map.hallPaths ?? []) { checkFeature(w); need(w.width > 0 && (w.court ?? w.width) >= w.width, `${w.id} has a bad width`); }
  for (const b of map.buildings) need(b.polygon && b.kind, `${b.id} has no outline or kind`);
  for (const line of [...(map.transport?.shuttles ?? []), ...(map.transport?.trolley ? [map.transport.trolley] : [])]) { checkFeature(line); need(Array.isArray(line.stops), `${line.id} has no stops`); line.stops.forEach(checkFeature); }
  if (map.signs) need(map.signs.stands?.length > 0 && map.signs.stands.every((s) => typeof s.sign === 'string' && s.sign !== '' && s.grade >= 1 && s.grade <= 4) && map.signs.dropTower && map.signs.restroom?.length === 2 && map.signs.games?.length > 0, 'a sign has no words');
  need(map.gates.filter((g) => g.main).length === 1, 'there must be one main gate');
  const ids = new Set(map.buildings.map((b) => b.id));
  for (const list of ['landmarks', 'stages', 'attractions'] as const) for (const f of map[list]) need(!f.building || ids.has(f.building), `${f.id} is in an unknown building`);
  return map;
}

/** The fair's main ways: all but the small paths that have a width of their own. Buildings and landmarks look toward these. */
export const mainWays = (map: GroundsMap): Path[] => map.walkways.filter((w) => w.width === undefined);

/** The ways to the halls, and before each front door a court: a short wide piece of its way. */
export const hallWays = (map: GroundsMap): (Path & { width: number })[] => (map.hallPaths ?? []).flatMap((w) => [...(w.court ? [{ ...w, line: w.line.slice(0, 2), width: w.court }] : []), w]);

/** Turns one map point into scene units: the middle of the map is the origin, x runs east and z runs south. */
export function toScene([east, north]: Point, frame: { width: number; height: number }): Point {
  return [east - frame.width / 2, frame.height / 2 - north];
}

/** The same map with every point in scene units. */
export function sceneMap(map: GroundsMap): GroundsMap {
  const { frame } = map.bounds;
  const move = (value: unknown): unknown => {
    if (isPoint(value)) return toScene(value, frame);
    if (Array.isArray(value)) return value.map(move);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, move(v)]));
  };
  return move(map) as GroundsMap;
}
