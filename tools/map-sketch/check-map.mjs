#!/usr/bin/env node
// Checks assets/data/ohio/map.json, and the game's own map that is pulled closer together from it. Prints counts, then every problem found.
// Usage: node tools/map-sketch/check-map.mjs   (exit code 1 if anything fails)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const map = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/ohio/map.json'), 'utf8'));
const note = fs.readFileSync(path.join(root, 'docs/research/notes/design/ohio_map_layout.md'), 'utf8');
const game = JSON.parse(fs.readFileSync(path.join(root, 'src/grounds/map.json'), 'utf8'));
const problems = [];
let where = '';
const bad = (msg) => problems.push(where + msg);
const EDGE = 2; // meters of slack for points rounded onto a shared edge

const edges = (ring) => ring.map((p, i) => [p, ring[(i + 1) % ring.length]]);
function inside([x, y], ring) {
  let c = false;
  for (const [[ax, ay], [bx, by]] of edges(ring)) {
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
  }
  return c;
}
function segDist([x, y], [[ax, ay], [bx, by]]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}
const edgeDist = (p, ring) => Math.min(...edges(ring).map((e) => segDist(p, e)));
const within = (p, ring) => inside(p, ring) || edgeDist(p, ring) <= EDGE;
/** Points every meter or so along a line, so edges are tested and not only corners. */
function along(pts, closed) {
  const out = [];
  for (const [a, b] of closed ? edges(pts) : pts.slice(1).map((p, i) => [pts[i], p])) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    for (let i = 0; i <= n; i++) out.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  }
  return out;
}
/** Interior overlap: sample both shapes on a 2 m grid. Touching edges are fine. */
function overlapArea(a, b) {
  const xs = [...a, ...b].map((p) => p[0]), ys = [...a, ...b].map((p) => p[1]);
  let n = 0;
  for (let x = Math.min(...xs) + 0.37; x < Math.max(...xs); x += 2)
    for (let y = Math.min(...ys) + 0.41; y < Math.max(...ys); y += 2) if (inside([x, y], a) && inside([x, y], b)) n++;
  return n * 4;
}

// Required fields and unique ids on every feature, wherever it sits.
const ids = new Set(), legend = new Map();
(function walk(v) {
  if (!v || typeof v !== 'object') return;
  if (Array.isArray(v)) return v.forEach(walk);
  if (v.id) {
    if (ids.has(v.id)) bad(`duplicate id ${v.id}`);
    ids.add(v.id);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.id)) bad(`id format ${v.id}`);
    if (!v.nameKey) bad(`${v.id}: no nameKey`);
    if (!['map 2026', 'map 2022', 'designer', 'proposal'].includes(v.source)) bad(`${v.id}: source`);
    if (!['high', 'medium', 'low'].includes(v.confidence)) bad(`${v.id}: confidence`);
    for (const k of [v.legend ?? []].flat()) legend.set(k, [...(legend.get(k) ?? []), v.id]);
    for (const p of [...(v.at ? [v.at] : []), ...(v.line ?? []), ...(v.polygon ?? []), ...(v.polygons ?? []).flat()]) {
      if (p.some((n) => !Number.isFinite(n)) || p[0] < 0 || p[1] < 0 || p[0] > map.bounds.frame.width || p[1] > map.bounds.frame.height)
        bad(`${v.id}: point ${p} is off the map`);
    }
  }
  Object.values(v).forEach(walk);
})(map);

// Legend coverage, read from the tables in the layout note.
const slug = { CARDINAL: 'cardinal', MIDWAY: 'midway', LIVESTOCK: 'livestock', 'MAIN STREET': 'main-street', CAROUSEL: 'carousel', 'NATURAL RESOURCES': 'natural-resources', 'TOWN SQUARE': 'town-square', CENTRAL: 'central-park' };
const section = note.slice(note.indexOf('### Numbered legend'), note.indexOf('### Labels with no legend number'));
let district = '', entries = 0;
for (const line of section.split('\n')) {
  const h = line.match(/^\*\*(.+?) (DISTRICT|PARK)\*\*/);
  if (h) district = slug[h[1]];
  const row = line.match(/^\| (\d+)[ |]/);
  if (!row) continue;
  entries++;
  if (!legend.has(`${district}-${row[1]}`)) bad(`legend entry missing: ${district} ${row[1]}`);
}

const load = async (file) => (await runnerImport(path.join(root, file), { root, configFile: false, logLevel: 'error' })).module;
const layout = await load('src/grounds/layout.ts'), { sceneMap } = await load('src/grounds/map.ts');
const sum = (list, kind) => list.filter((f) => !kind || f.kind === kind).reduce((n, f) => n + f.count, 0);
const want = (label, got, expected) => { console.log(`${label}: ${got}`); if (got !== expected) bad(`${label}: ${got}, expected ${expected}`); };

/** What holds for both maps: nothing overlaps, everything is in its place and off the walkways, and the counts. */
function checkGround(map) {
// Buildings, zones, everything inside its zone.
const zoneById = Object.fromEntries(map.zones.map((z) => [z.id, z]));
const B = map.buildings;
for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
  const a = overlapArea(B[i].polygon, B[j].polygon);
  if (a) bad(`buildings overlap: ${B[i].id} and ${B[j].id}, about ${a} sq m`);
}
for (let i = 0; i < map.zones.length; i++) for (let j = i + 1; j < map.zones.length; j++)
  for (const p of map.zones[i].polygons) for (const q of map.zones[j].polygons) {
    const a = overlapArea(p, q);
    if (a > 100) bad(`zones overlap: ${map.zones[i].id} and ${map.zones[j].id}, about ${a} sq m`);
  }
const inZone = (f) => {
  if (f.zone == null) return;
  const z = zoneById[f.zone];
  if (!z) return bad(`${f.id}: unknown zone ${f.zone}`);
  const pts = f.polygon ? along(f.polygon, true) : f.line ? along(f.line, false) : [f.at];
  if (!z.polygons.some((ring) => pts.every((p) => within(p, ring)))) bad(`${f.id} is not inside ${f.zone}`);
};
const stations = map.landmarks.flatMap((l) => l.stations ?? []);
[...B, ...map.landmarks, ...stations, ...map.rideAreas, ...map.stages, ...map.attractions, ...map.guestServices, ...map.foodLots, ...map.merchandise, ...map.parcels.filter((p) => p.polygon), map.foodSpine, map.transport.rideShare].forEach(inZone);
for (const f of [...map.landmarks, ...map.stages, ...map.attractions, ...map.guestServices, ...map.foodLots, ...map.merchandise]) {
  if (!f.building) continue;
  const b = B.find((x) => x.id === f.building);
  if (!b) bad(`${f.id}: unknown building ${f.building}`);
  else if (!within(f.at, b.polygon)) bad(`${f.id} is not inside ${f.building}`);
}
for (const g of map.gates) {
  const d = Math.min(...map.bounds.gatedGrounds.map((r) => edgeDist(g.at, r.polygon)));
  if (d > EDGE) bad(`${g.id} is ${d.toFixed(0)} m off the boundary`);
}
for (const w of map.walkways) for (const b of B)
  if (along(w.line, false).some((p) => inside(p, b.polygon) && edgeDist(p, b.polygon) > EDGE)) bad(`walkway ${w.id} runs through ${b.id}`);
for (const s of [...map.transport.shuttles, map.transport.trolley]) {
  for (const t of s.stops) if (Math.min(...s.line.slice(1).map((p, i) => segDist(t.at, [s.line[i], p])), segDist(t.at, [s.line.at(-1), s.line[0]])) > EDGE) bad(`${t.id} is off its route`);
  for (const b of B) if (along(s.line, false).some((p) => inside(p, b.polygon) && edgeDist(p, b.polygon) > EDGE)) bad(`route ${s.id} runs through ${b.id}`);
}

// Food stands and outdoor services keep off the walkways. The rule and the spots come from the game's own layout code,
// and its sizes from src/grounds/style.json and stands.json, so this check and the page cannot drift apart.
const scene = sceneMap(map);
for (const row of scene.foodLots) {
  const spots = layout.mapSpots(row, scene), on = spots.flatMap((s, i) => (layout.standOnWay(s.at, s.turn, scene) ? [i + 1] : []));
  if (on.length) bad(`${row.id}: ${on.length} of ${spots.length} stands on or too close to a walkway, counted along the line: ${on.join(', ')}`);
}
const huts = scene.guestServices.filter((s) => !s.building);
for (const s of huts) if (layout.hutOnWay(s.at, scene)) bad(`${s.id} is on or too close to a walkway, ${layout.nearestWay(s.at, scene.walkways).distance.toFixed(1)} m from its middle line`);
console.log(`checked against the walkways: ${scene.foodLots.reduce((n, r) => n + layout.mapSpots(r, scene).length, 0)} outdoor stands, ${huts.length} outdoor services`);

// Counts.
want('zones', map.zones.length, 7);
want('gates', map.gates.length, 8);
want('food lots', sum(map.foodLots), 134);
want('  prime', sum(map.foodLots, 'prime'), 40);
want('  back row', sum(map.foodLots, 'back-row'), 80);
want('  indoor', sum(map.foodLots, 'indoor'), 14);
want('outdoor booths', sum(map.merchandise, 'outdoor'), 180);
want('indoor booths', sum(map.merchandise, 'indoor'), 220);
want('parcels', map.parcels.length, 8);
}
checkGround(map);
console.log('\nThe game\'s map, pulled closer together:');
where = 'closer map: ';
checkGround(game);
for (const list of ['buildings', 'landmarks', 'rideAreas', 'stages', 'attractions', 'guestServices', 'walkways', 'water']) want(list, game[list].length, map[list].length);
console.log('');
const ring = map.bounds.site.polygon;
const acres = Math.abs(edges(ring).reduce((s, [a, b]) => s + a[0] * b[1] - b[0] * a[1], 0)) / 2 / 4046.86;
console.log(`site outline: ${acres.toFixed(0)} acres`);
console.log(`buildings ${map.buildings.length}, landmarks ${map.landmarks.length}, ride areas ${map.rideAreas.length}, stages ${map.stages.length}, attractions ${map.attractions.length}, guest services ${map.guestServices.length}, features ${ids.size}`);
console.log(`legend entries covered: ${entries - problems.filter((p) => p.startsWith('legend')).length} of ${entries}`);
console.log(problems.length ? `\n${problems.length} problem(s):\n- ${problems.join('\n- ')}` : '\nNo problems found.');
process.exit(problems.length ? 1 : 0);
