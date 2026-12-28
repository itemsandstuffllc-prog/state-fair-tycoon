#!/usr/bin/env node
// Draws design/maps/ohio-map-sketch.svg from assets/data/ohio/map.json. No dependencies.
// Usage: node tools/map-sketch/render-map.mjs
// One meter is one SVG unit. Text sizes suit the full width of a phone held upright.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const map = JSON.parse(fs.readFileSync(path.join(root, 'assets/data/ohio/map.json'), 'utf8'));
const outFile = path.join(root, 'design/maps/ohio-map-sketch.svg');

const W = 1080, LEFT = 26, TOP = 118, H = map.bounds.frame.height, FW = map.bounds.frame.width;
const INK = '#222';
const ZONE = {
  'gate-plaza': ['#f3c4b4', '#8c2f14', 'Gate Plaza'], 'food-row': ['#ffcf8f', '#8a4a00', 'Food Row'], midway: ['#d9c8ee', '#4d2b80', 'Midway'],
  'kiddieland-and-park': ['#c4e3bd', '#255c1f', 'Kiddieland and Park'], 'town-square': ['#f4e39a', '#6b5600', 'Town Square'],
  'barns-and-exhibits': ['#bfd6f2', '#1c4680', 'Barns and Exhibits'], 'concert-hall': ['#f5bcd6', '#8a1550', 'Concert Hall'],
};
// Sketch-only label positions and nudges live in label-hints.json, in meters. Anything not listed gets a default spot.
const hints = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'label-hints.json'), 'utf8'));
const NAMES = hints.buildingNames, MARK_AT = hints.markers, BADGE_AT = hints.badges;

const X = (e) => LEFT + e, Y = (n) => TOP + H - n;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const pt = ([e, n]) => `${X(e)},${Y(n)}`;
const o = [];
const add = (s) => o.push(s);
const poly = (r, a) => add(`<polygon points="${r.map(pt).join(' ')}" ${a}/>`);
const line = (r, a, close) => add(`<${close ? 'polygon' : 'polyline'} points="${r.map(pt).join(' ')}" fill="none" ${a}/>`);
const text = (x, y, s, { size = 24, fill = INK, anchor = 'middle', bold, halo = 5, rot } = {}) =>
  add(`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}"${bold ? ' font-weight="700"' : ''}${halo ? ` stroke="#fff" stroke-width="${halo}" stroke-linejoin="round" paint-order="stroke"` : ''}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(s)}</text>`);
const unsure = (f) => f.source === 'proposal' || f.confidence === 'low';
const dash = (f, d = '7 5') => (unsure(f) ? ` stroke-dasharray="${d}"` : '');
const center = (r) => { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };

// One number sequence for everything the legend lists.
const listed = [];
const number = (f, shape) => { listed.push({ n: listed.length + 1, shape, label: f.source === 'map 2022' ? `${f.label} (2022 map)` : f.label, dashed: unsure(f) }); return listed.length; };
function shapeAt(x, y, shape, n, dashed) {
  const d = dashed ? ' stroke-dasharray="4 3"' : '';
  const fill = { landmark: '#c0261c', stage: '#7a1fa2', attraction: '#fff', building: '#333' }[shape];
  const stroke = shape === 'attraction' ? '#333' : '#fff';
  if (shape === 'landmark') add(`<path d="M${x} ${y - 21}L${x + 21} ${y}L${x} ${y + 21}L${x - 21} ${y}Z" fill="${fill}" stroke="${dashed ? INK : stroke}" stroke-width="2"${d}/>`);
  else if (shape === 'stage') add(`<path d="M${x} ${y - 21}L${x + 21} ${y + 14}L${x - 21} ${y + 14}Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
  else if (shape === 'building') add(`<rect x="${x - 15}" y="${y - 14}" width="30" height="28" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
  else add(`<circle cx="${x}" cy="${y}" r="15" fill="${fill}" stroke="${stroke}" stroke-width="2"${d}/>`);
  text(x, y + (shape === 'stage' ? 11 : 7), n, { size: shape === 'stage' ? 18 : 20, bold: true, halo: 0, fill: shape === 'attraction' ? INK : '#fff' });
}
const marker = (f, shape, [e, n]) => { const [dx, dy] = MARK_AT[f.id] ?? [0, 0]; shapeAt(X(e + dx), Y(n + dy), shape, number(f, shape), unsure(f)); };

add('<rect width="100%" height="100%" fill="#fff"/>');
text(LEFT, 44, 'Ohio fairgrounds: layout sketch', { size: 36, bold: true, anchor: 'start', halo: 0 });
text(LEFT, 78, `North is up. Not to survey. Dashed or hatched = our guess, please check.`, { size: 25, anchor: 'start', halo: 0 });
text(LEFT, 106, `Map data dated ${map.about.date}`, { size: 20, anchor: 'start', halo: 0, fill: '#555' });

// Ground
add(`<rect x="${LEFT}" y="${TOP}" width="${FW}" height="${H}" fill="#f1f1ef"/>`);
add(`<clipPath id="frame"><rect x="${LEFT}" y="${TOP}" width="${FW}" height="${H}"/></clipPath><g clip-path="url(#frame)">`);
for (const p of map.parking) for (const r of p.polygons) poly(r, 'fill="#dcdcdc" stroke="#aaa" stroke-width="1.5"');
for (const z of map.zones) for (const r of z.polygons) poly(r, `fill="${ZONE[z.id][0]}" stroke="${ZONE[z.id][1]}" stroke-width="2.5"${dash(z, '10 6')}`);
for (const s of map.bounds.streets) line(s.line, `stroke="#8d8d8d" stroke-width="${/17th-avenue|11th-avenue/.test(s.id) ? 26 : 12}"`);
const rail = map.bounds.railroad.line;
line(rail, 'stroke="#444" stroke-width="14"'); line(rail, 'stroke="#fff" stroke-width="8" stroke-dasharray="5 7"');
for (const w of map.water) poly(w.polygon, `fill="#8cc7ea" stroke="#3a7ca5" stroke-width="1.5"${dash(w)}`);
for (const r of map.rideAreas) poly(r.polygon, 'fill="url(#rides)" stroke="#6a3fa0" stroke-width="2"');
poly(map.foodSpine.polygon, 'fill="#ffab40" fill-opacity=".75" stroke="#b35c00" stroke-width="2"');
for (const w of map.walkways) line(w.line, `stroke="${unsure(w) ? '#8a6d3b' : '#fff'}" stroke-width="${unsure(w) ? 5 : 8}" stroke-opacity=".9"${dash(w)}`);
for (const p of map.parcels) if (p.polygon) poly(p.polygon, 'fill="url(#parcel)" stroke="#b0006d" stroke-width="3.5" stroke-dasharray="12 7"');
for (const b of map.buildings) poly(b.polygon, `fill="${b.public === false ? '#e4e4e4' : '#fff'}" stroke="${b.public === false ? '#888' : INK}" stroke-width="2.5"${dash(b)}`);

// Routes
for (const s of map.transport.shuttles) line(s.line, `stroke="${s.id === 'fair-shuttle' ? '#e07000' : '#16833a'}" stroke-width="6" stroke-linejoin="round"`, s.id === 'fair-shuttle');
const trolley = map.transport.trolley;
line(trolley.line, 'stroke="#7a4a12" stroke-width="7" stroke-dasharray="14 8"', true);
const lift = map.landmarks.find((l) => l.id === 'skyglider');
line(lift.line, 'stroke="#c0261c" stroke-width="4" stroke-dasharray="16 8"');

// Street names
const st = (e, n, s, rot, size = 20) => text(X(e), Y(n), s, { size, fill: '#333', rot });
for (const [e, n, s, rot, size] of hints.streets) st(e, n, s, rot, size);
for (const [id, s, e, n, size = 25] of hints.zoneLabels) text(X(e), Y(n), s, { size, bold: true, fill: ZONE[id][1], halo: 6 });

// Food and booth clusters: dots along the frontage, plus a count
for (const [list, color, code] of [[map.foodLots, '#d01f1f', 'F'], [map.merchandise, '#0a5bb5', 'B']]) for (const c of list) {
  let mid = c.at;
  if (c.line) {
    line(c.line, `stroke="${color}" stroke-width="7" stroke-dasharray="7 6"`);
    const k = c.line, i = Math.floor((k.length - 1) / 2);
    mid = [(k[i][0] + k[i + 1][0]) / 2, (k[i][1] + k[i + 1][1]) / 2];
  }
  const [dx, dy] = BADGE_AT[c.id] ?? [0, 0], x = X(mid[0] + dx), y = Y(mid[1] + dy), s = code + c.count, w = 14 + s.length * 12;
  add(`<rect x="${x - w / 2}" y="${y - 13}" width="${w}" height="26" rx="6" fill="#fff" stroke="${color}" stroke-width="2.5" stroke-dasharray="5 3"/>`);
  text(x, y + 7, s, { size: 20, bold: true, halo: 0, fill: color });
}

// Buildings
for (const b of map.buildings) {
  const name = NAMES[b.id], c = center(b.polygon);
  marker(b, 'building', c);
  if (name) name.lines.forEach((l, i) => text(X(c[0] + (name.dx ?? 0)), Y(c[1] + (name.dy ?? -30)) + i * 22, l, { size: name.size ?? 21, bold: true, halo: 4, rot: name.rot }));
}
// Landmarks, stages, attractions (a landmark that is also a building or stage is marked once)
for (const l of map.landmarks) {
  if (l.stations) for (const s of l.stations) marker(s, 'landmark', s.at);
  else marker(l, 'landmark', l.at);
}
for (const s of map.stages) if (!s.building) marker(s, 'stage', s.at);
for (const a of map.attractions) marker(a, 'attraction', a.at);

// Services, stops, gates, parcels
const CODE = { 'first-aid': '+', 'lost-kids': 'K', rental: 'S', 'official-merch': 'G', information: 'i' };
for (const s of map.guestServices) if (CODE[s.kind]) {
  const [dx, dy] = MARK_AT[s.id] ?? [0, 0], x = X(s.at[0] + dx), y = Y(s.at[1] + dy);
  add(`<rect x="${x - 12}" y="${y - 12}" width="24" height="24" rx="5" fill="#0b6e4f" stroke="#fff" stroke-width="2"/>`);
  text(x, y + 7, CODE[s.kind], { size: 20, bold: true, halo: 0, fill: '#fff' });
}
const stopDot = (t, color, s, d) => { const [dx, dy] = MARK_AT[t.id] ?? [0, 0], x = X(t.at[0] + dx), y = Y(t.at[1] + dy); add(`<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${color}" stroke-width="4"${d ? ' stroke-dasharray="4 3"' : ''}/>`); text(x, y + 7, s, { size: 19, bold: true, halo: 0, fill: color }); };
for (const s of map.transport.shuttles) for (const t of s.stops) stopDot(t, s.id === 'fair-shuttle' ? '#b85a00' : '#16833a', t.number);
for (const t of trolley.stops) stopDot(t, '#7a4a12', 'T', true);
for (const p of map.parcels) if (p.polygon) {
  const c = center(p.polygon), [dx, dy] = MARK_AT[p.id] ?? [0, 0], x = X(c[0] + dx), y = Y(c[1] + dy);
  add(`<rect x="${x - 23}" y="${y - 17}" width="46" height="34" rx="4" fill="#b0006d" stroke="#fff" stroke-width="2"/>`);
  text(x, y + 9, `P${p.number}`, { size: 25, bold: true, halo: 0, fill: '#fff' });
}
for (const [s, e, n] of hints.parking) text(X(e), Y(n), s, { size: 23, bold: true, fill: '#444' });
add('</g>');
for (const g of map.gates) {
  const h = hints.gates[g.id] ?? { dx: 0, dy: 0 }, x = X(g.at[0] + h.dx), y = Y(g.at[1] + h.dy), s = h.text ?? g.id, w = 16 + s.length * 12.6;
  if (h.dx || h.dy) add(`<line x1="${X(g.at[0])}" y1="${Y(g.at[1])}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="2.5"/>`);
  add(`<circle cx="${X(g.at[0])}" cy="${Y(g.at[1])}" r="7" fill="#ffd400" stroke="${INK}" stroke-width="2.5"/>`);
  add(`<rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="30" rx="4" fill="#ffd400" stroke="${INK}" stroke-width="2"/>`);
  text(x, y + 8, s, { size: 22, bold: true, halo: 0 });
}
add(`<rect x="${LEFT}" y="${TOP}" width="${FW}" height="${H}" fill="none" stroke="#777" stroke-width="2"/>`);

// North arrow inside the frame, scale bar just below it
{
  const [ne, nn] = hints.northArrow, x = X(ne), y = Y(nn);
  add(`<path d="M${x} ${y - 46}L${x + 20} ${y + 16}L${x} ${y + 3}L${x - 20} ${y + 16}Z" fill="${INK}"/>`);
  text(x, y + 44, 'N', { size: 30, bold: true });
  const sx = 770, sy = TOP + H + 30;
  add(`<rect x="${sx}" y="${sy}" width="100" height="10" fill="${INK}"/><rect x="${sx + 100}" y="${sy}" width="100" height="10" fill="#fff" stroke="${INK}" stroke-width="2"/>`);
  text(sx, sy - 8, '0', { size: 20 }); text(sx + 200, sy - 8, '200 m', { size: 20 }); text(sx + 100, sy + 32, 'about 650 ft, approximate', { size: 20 });
}

// Legend
let y = TOP + H + 66;
const COL = [LEFT, LEFT + 352, LEFT + 704];
const head = (s) => { text(LEFT, y, s, { size: 28, bold: true, anchor: 'start', halo: 0 }); y += 40; };
/** Fill columns top to bottom. draw(item, x, y) paints the swatch; the label sits at x + 48. */
function columns(items, draw, cols = COL, size = 24) {
  const rows = Math.ceil(items.length / cols.length);
  items.forEach((it, i) => { const x = cols[Math.floor(i / rows)], yy = y + (i % rows) * 40; draw(it, x + 20, yy - 8); text(x + 48, yy, it.label, { size, anchor: 'start', halo: 0 }); });
  y += rows * 40 + 26;
}
const TWO = [LEFT, LEFT + 520];
head('How to read it');
const sw = (attrs, h = 24) => (_, x, yy) => add(`<rect x="${x - 17}" y="${yy - h / 2}" width="34" height="${h}" ${attrs}/>`);
const ln = (attrs) => (_, x, yy) => add(`<line x1="${x - 19}" y1="${yy}" x2="${x + 19}" y2="${yy}" ${attrs}/>`);
const box = (s, color, d) => (_, x, yy) => { add(`<rect x="${x - 19}" y="${yy - 13}" width="38" height="26" rx="6" fill="#fff" stroke="${color}" stroke-width="2.5"${d ? ' stroke-dasharray="5 3"' : ''}/>`); text(x, yy + 7, s, { size: 19, bold: true, fill: color, halo: 0 }); };
const code = (s) => (_, x, yy) => { add(`<rect x="${x - 12}" y="${yy - 12}" width="24" height="24" rx="5" fill="#0b6e4f"/>`); text(x, yy + 7, s, { size: 20, bold: true, fill: '#fff', halo: 0 }); };
const key = [
  ['Solid outline: read from the map', sw(`fill="#fff" stroke="${INK}" stroke-width="2.5"`)],
  ['Dashed line: our proposal or a guess', sw(`fill="#fff" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 5"`)],
  ['Gray building: staff or not public', sw('fill="#e4e4e4" stroke="#888" stroke-width="2.5"')],
  ['Hatched purple: ride area', sw('fill="url(#rides)" stroke="#6a3fa0" stroke-width="2"')],
  ['Hatched pink: land to buy (P1 to P7)', sw('fill="url(#parcel)" stroke="#b0006d" stroke-width="3" stroke-dasharray="8 5"')],
  ['Orange strip: Food Highway', sw('fill="#ffab40" stroke="#b35c00" stroke-width="2"')],
  ['Gray block: parking', sw('fill="#dcdcdc" stroke="#aaa" stroke-width="1.5"')],
  ['Gate', (_, x, yy) => add(`<circle cx="${x}" cy="${yy}" r="9" fill="#ffd400" stroke="${INK}" stroke-width="2.5"/>`)],
  ['White path: main walkway', (_, x, yy) => add(`<rect x="${x - 19}" y="${yy - 10}" width="38" height="20" fill="#c4e3bd"/><line x1="${x - 19}" y1="${yy}" x2="${x + 19}" y2="${yy}" stroke="#fff" stroke-width="8"/>`)],
  ['Fair shuttle, 8 numbered stops', ln('stroke="#e07000" stroke-width="6"')],
  ['History Center shuttle, 2 stops', ln('stroke="#16833a" stroke-width="6"')],
  ['Hay wagon trolley (T), a guess', ln('stroke="#7a4a12" stroke-width="7" stroke-dasharray="12 6"')],
  ['Chairlift line, path approximate', ln('stroke="#c0261c" stroke-width="4" stroke-dasharray="12 6"')],
  ['Food lots and how many, a proposal', box('F20', '#d01f1f', true)],
  ['Sales booths and how many, a proposal', box('B60', '#0a5bb5', true)],
  ['First aid', code('+')], ['Lost kids and Highway Patrol post', code('K')], ['Stroller and scooter rental', code('S')], ['Official fair merch', code('G')], ['Information', code('i')],
].map(([label, draw]) => ({ label, draw }));
columns(key, (it, x, yy) => it.draw(it, x, yy), TWO);

head('Zones (7, proposed)');
columns(map.zones.map((z) => ({ label: ZONE[z.id][2], z })), ({ z }, x, yy) => add(`<rect x="${x - 17}" y="${yy - 12}" width="34" height="24" fill="${ZONE[z.id][0]}" stroke="${ZONE[z.id][1]}" stroke-width="2.5" stroke-dasharray="7 4"/>`));
for (const [title, shape] of [['Landmarks', 'landmark'], ['Stages', 'stage'], ['Buildings', 'building'], ['Attractions and food halls', 'attraction']]) {
  head(title);
  columns(listed.filter((l) => l.shape === shape), (l, x, yy) => shapeAt(x, yy, shape, l.n, l.dashed));
}
head('Land to buy (8 parcels, proposed)');
columns(map.parcels.map((p) => ({ label: p.polygon ? p.label : `${p.label}: not placed, spot unknown`, p })), ({ p }, x, yy) => {
  add(`<rect x="${x - 20}" y="${yy - 15}" width="40" height="30" rx="4" fill="${p.polygon ? '#b0006d' : '#fff'}" stroke="#b0006d" stroke-width="2"${p.polygon ? '' : ' stroke-dasharray="5 3"'}/>`);
  text(x, yy + 8, `P${p.number}`, { size: 21, bold: true, halo: 0, fill: p.polygon ? '#fff' : '#b0006d' });
}, TWO);
text(LEFT, y, 'Not drawn: restrooms, nursing rooms, beer stands and similar. They are in the data.', { size: 22, anchor: 'start', halo: 0, fill: '#444' });
const total = y + 30;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${total}" width="${W}" height="${total}" font-family="Arial, Helvetica, sans-serif">
<title>Ohio fairgrounds layout sketch</title>
<defs>
<pattern id="rides" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#e9ddf7" fill-opacity=".7"/><line x1="0" y1="0" x2="0" y2="12" stroke="#b79ad9" stroke-width="3"/></pattern>
<pattern id="parcel" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="16" height="16" fill="#fff" fill-opacity=".55"/><line x1="0" y1="0" x2="0" y2="16" stroke="#e58ac3" stroke-width="4"/></pattern>
</defs>
${o.join('\n')}
</svg>
`;
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, svg);
console.log(`Wrote ${path.relative(root, outFile)} (${W} x ${total}, ${listed.length} numbered items)`);
