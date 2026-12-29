import { DataTexture } from 'three';
import { describe, expect, it } from 'vitest';
import { actOn } from '../../../src/crowd/performers.ts';
import { newParts } from '../../../src/grounds/buildings.ts';
import { headingOf } from '../../../src/grounds/camera.ts';
import { GAMES, drawStalls } from '../../../src/grounds/games.ts';
import { stallsOf } from '../../../src/grounds/layout.ts';
import { LIGHTS, StageLights, stageLight, stagePools } from '../../../src/grounds/lights.ts';
import { Model } from '../../../src/grounds/model.ts';
import type { Vec } from '../../../src/grounds/model.ts';
import { markersOf } from '../../../src/grounds/places.ts';
import { duckAt, liftAt, netAt } from '../../../src/grounds/play.ts';
import { ROOFS, markerLift, markerSpot, roofedStages } from '../../../src/grounds/roofs.ts';
import { ROW, playSpots, ponyAwning, ponyBoard, trough } from '../../../src/grounds/stalls.ts';
import { STYLE } from '../../../src/grounds/style.ts';
import { map, walks } from '../crowd/grounds.ts';

const camera = STYLE.camera, PITCH = (camera.pitch * Math.PI) / 180, SEEDS = [1, 5, 7, 13], stages = roofedStages(map);
const heading = (turn: number): number => headingOf({ x: 0, z: 0, height: 0, turn }, camera);
/** The ways the camera looks at the front of the pony stalls on the grounds, each against the way the stall looks. A front that is seen nearly edge on does not count. */
const fronts = stallsOf(map).filter((s) => s.kind === 'pony-dash').flatMap((s) => [0, 1, 2, 3].map((t) => heading(t) - s.turn)).filter((a) => Math.cos(a) > 0.4);

/** What stands between a spot and the camera, as the points where the line of sight meets a triangle. */
function hits(points: readonly number[], from: Vec, to: Vec): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i < points.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = points.slice(i, i + 9) as [number, number, number, number, number, number, number, number, number], e = [bx - ax, by - ay, bz - az] as const, f = [cx - ax, cy - ay, cz - az] as const;
    const p = [to[1] * f[2] - to[2] * f[1], to[2] * f[0] - to[0] * f[2], to[0] * f[1] - to[1] * f[0]] as const, det = e[0] * p[0] + e[1] * p[1] + e[2] * p[2];
    if (Math.abs(det) < 1e-9) continue;
    const s = [from[0] - ax, from[1] - ay, from[2] - az] as const, u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det, q = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]] as const, v = (to[0] * q[0] + to[1] * q[1] + to[2] * q[2]) / det, t = (f[0] * q[0] + f[1] * q[1] + f[2] * q[2]) / det;
    if (u >= 0 && v >= 0 && u + v <= 1 && t > 0.03) out.push([from[0] + to[0] * t, from[1] + to[1] * t, from[2] + to[2] * t]);
  }
  return out;
}

describe('the board of the pony race', () => {
  const { ponies } = playSpots('pony-dash'), { left, right, lane, at } = ponyBoard(), { edge, tip } = ponyAwning(), size = GAMES.pony.size, stall = newParts(), scale = ROW.scale;
  drawStalls(stall, [{ kind: 'pony-dash', area: '', x: 0, z: 0, turn: 0 }]);
  const still = [stall.solid, stall.glow].flatMap((m) => m.points.map((v) => v / scale));
  /** Feet, body, rump, nose and ears of a pony, from the spot it is held at. */
  const BODY = [[-0.32, -0.2], [0.3, -0.2], [0, 0.08], [-0.42, 0.1], [0.48, 0.24], [0.3, 0.44]] as const;
  it('has its front shown by at least one quarter turn at each stall', () => { expect(fronts.length).toBeGreaterThanOrEqual(3); });
  it('clears the edge of the roof and of the awning from the angle of the camera, in all seven lanes', () => {
    for (const a of fronts) for (let k = 0; k < GAMES.pony.lanes; k++) for (const v of [k, k + 0.5, k + 1]) for (const over of v === k + 0.5 ? [0, 0.21 + 0.45 * size] : [0]) {
      const [, y, z] = at(0, v * lane, 0), rise = Math.tan(PITCH) / Math.cos(a);
      for (const [ez, ey] of [edge, tip]) expect(y + over + rise * (ez - z), `lane ${k + 1}`).toBeLessThan(ey);
    }
  });
  it('shows every pony over the whole of its run, past the posts and the toys', () => {
    for (const a of fronts) {
      const to: Vec = [Math.sin(a) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(a) * Math.cos(PITCH)];
      let blocked = 0, all = 0;
      ponies.forEach(({ start, finish }, k) => { for (let i = 0; i <= 12; i++) {
        const x = start[0] + ((finish[0] - start[0]) * i) / 12, hidden = BODY.filter(([u, v]) => hits(still, [x + u * size, start[1] + 0.21 + v * size, start[2] + 0.02], to).length > 0).length;
        // A post is narrower than a pony, so it never hides more than half of one, and that only from the side.
        expect(hidden, `lane ${k + 1}, ${i} of 12, seen from ${a.toFixed(2)}`).toBeLessThanOrEqual(Math.cos(a) > 0.8 ? 1 : 3);
        blocked += hidden; all += BODY.length;
      } });
      expect(blocked / all).toBeLessThan(Math.cos(a) > 0.8 ? 0.01 : 0.05);
    }
  });
  it('has nothing hanging before the finish', () => { const x = ponies[0]!.finish[0]; for (const a of fronts.filter((q) => Math.cos(q) > 0.8)) for (const p of ponies) for (const u of [-0.5, 0, 0.55]) expect(hits(still, [x + u * size, p.finish[1] + 0.3, p.finish[2] + 0.02], [Math.sin(a) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(a) * Math.cos(PITCH)])).toEqual([]); });
  it('keeps each pony and its rest on its own lane, clear of the counter', () => {
    ponies.forEach(({ start, finish, rest }, k) => { for (const p of [start, finish, rest]) { const low = at(0, k * lane, 0), high = at(0, (k + 1) * lane, 0); expect(p[1]).toBeGreaterThan(low[1]); expect(p[1]).toBeLessThan(high[1] + 0.02); expect(p[0]).toBeGreaterThan(left); expect(p[0]).toBeLessThan(right); expect(p[2]).toBeLessThan(GAMES.pony.front - 0.4); } });
  });
  it('stays inside the ground of the stall', () => { for (let i = 0; i < still.length; i += 3) { expect(Math.abs(still[i]!) * scale).toBeLessThan(GAMES.sizes['pony-dash'].wide / 2 + 0.05); } });
});

describe('the net of the duck pond', () => {
  const L = ROW.times.ducks.lift, n = playSpots('duck-pond').ducks.length, N = GAMES.duck.net, whole = L.up * 2 + L.hold, { front } = trough();
  it('is under the duck for as long as it is lifted, and rises with it', () => {
    for (const seed of SEEDS) for (let c = 1; c < 40; c++) for (let s = 0; s <= 20; s++) {
      const t = c * L.every + (whole * s) / 20, { duck } = liftAt(t, seed), d = duckAt(t, duck, seed), net = netAt(t, seed);
      expect(Math.hypot(net.at[0] - d.at[0], net.at[2] - d.at[2])).toBeLessThan(N.r / 2); expect(net.at[1]).toBeLessThan(d.at[1]); expect(d.at[1] - net.at[1]).toBeLessThan(0.2); expect(net.busy).toBe(true);
    }
  });
  it('dips under the water before each lift and after it', () => { for (const seed of SEEDS) for (let c = 1; c < 20; c++) for (const t of [c * L.every, c * L.every + whole]) expect(netAt(t, seed).at[1]).toBeLessThan(GAMES.duck.tank[2]!); });
  it('lies at its place on the counter between lifts', () => {
    expect(whole + L.come * 2).toBeLessThan(L.every - 0.5);
    for (const seed of SEEDS) for (let c = 0; c < 20; c++) for (const t of [whole + L.come + 0.01, L.every - L.come - 0.01]) { const net = netAt(c * L.every + t, seed); expect(net.busy).toBe(false); net.at.forEach((v, i) => { expect(v).toBeCloseTo(N.rest[i]!, 6); }); }
    expect(N.rest[2]!).toBeGreaterThan(front);
  });
  it('moves without a jump, the duck too', () => {
    for (const seed of SEEDS) for (let t = L.every - 2; t < L.every * 7; t += 0.02) {
      const a = netAt(t, seed), b = netAt(t + 0.02, seed); expect(Math.hypot(...a.at.map((v, i) => v - b.at[i]!))).toBeLessThan(0.16); expect(Math.abs(a.lean - b.lean)).toBeLessThan(0.15);
      const { duck } = liftAt(t, seed), p = duckAt(t, duck, seed), q = duckAt(t + 0.02, duck, seed); expect(Math.hypot(...p.at.map((v, i) => v - q.at[i]!))).toBeLessThan(0.05); expect(Math.abs(p.tip - q.tip)).toBeLessThan(0.2);
    }
  });
  it('touches no other duck while it lifts one', () => {
    let least = Infinity;
    for (const seed of SEEDS) for (let c = 1; c < 40; c++) for (let s = 0; s <= 8; s++) { const t = c * L.every + (L.up * s) / 8, { duck } = liftAt(t, seed), net = netAt(t, seed); for (let k = 0; k < n; k++) if (k !== duck) { const o = duckAt(t, k, seed); for (const [ahead, r] of ROW.times.ducks.hull as [number, number][]) if (net.at[1] - ROW.times.ducks.lift.high * 0.7 < o.at[1]) least = Math.min(least, Math.hypot(o.at[0] + Math.sin(o.turn) * ahead - net.at[0], o.at[2] + Math.cos(o.turn) * ahead - net.at[2]) - r - N.r * net.size); } }
    expect(least).toBeGreaterThan(0);
  });
  it('tips the duck so that its underside looks at the camera for a moment, then rights it', () => {
    for (const seed of SEEDS) for (let c = 1; c < 30; c++) {
      const shown = (t: number, a: number): number => { const { duck } = liftAt(t, seed), d = duckAt(t, duck, seed), side = Math.sin(d.tip), x = side * Math.cos(d.turn), z = -side * Math.sin(d.turn); return x * Math.sin(a) * Math.cos(PITCH) + z * Math.cos(a) * Math.cos(PITCH) - Math.cos(d.tip) * Math.sin(PITCH); };
      const mid = c * L.every + L.up + L.hold / 2;
      expect(shown(mid, 0)).toBeGreaterThan(0.6);
      for (const s of stallsOf(map).filter((q) => q.kind === 'duck-pond')) for (const turn of [0, 1, 2, 3]) { const a = heading(turn) - s.turn; if (Math.cos(a) > 0.8) expect(shown(mid, a)).toBeGreaterThan(0.45); }
      for (const t of [0, L.up * 0.5, whole - L.up * 0.5, whole]) expect(shown(c * L.every + t, 0)).toBeLessThan(0);
    }
  });
  it('follows from the time and the seed alone', () => { expect(netAt(41.3, 3)).toEqual(netAt(41.3, 3)); expect(netAt(L.every * 8, 3)).not.toEqual(netAt(L.every * 8, 4)); });
});

describe('the light of the timber stage', () => {
  const timber = stages.findIndex((q) => q.look === 'timber-stage'), place = walks.places.findIndex((p) => p.id === stages[timber]!.id);
  it('is up exactly when an act is on, or about to be, by the rule of all stages', () => {
    expect(stagePools(stages[timber]!).length).toBeGreaterThan(0);
    let on = 0;
    for (let h = 0; h < 14; h += 0.01) { const act = actOn(place, h) !== null; if (act) { on++; expect(stageLight(place, h)).toBe(1); } else if (!actOn(place, h + LIGHTS.stage.lead) && !actOn(place, h - LIGHTS.stage.tail)) expect(stageLight(place, h)).toBe(0); }
    expect(on).toBeGreaterThan(50);
  });
  it('covers its whole deck', () => { const { at, turn } = stages[timber]!, pools = stagePools(stages[timber]!), s = Math.sin(turn), c = Math.cos(turn); for (const x of [-6, 0, 6]) for (const z of [-2, 1, 4]) { const u = at[0] + x * c + z * s, v = at[1] - x * s + z * c; expect(pools.reduce((sum, l) => sum + l.power * Math.max(0, 1 - Math.hypot(l.at[0] - u, l.at[1] - v) / l.reach) ** 2, 0)).toBeGreaterThan(0.35); } });
  it('changes no pool of another stage or lamp, in any order of coming and going', () => {
    const size = { width: map.bounds.frame.width, height: map.bounds.frame.height }, w = Math.ceil(size.width / 2), h = Math.ceil(size.height / 2), bytes = Uint8Array.from({ length: w * h * 4 }, (_, i) => (i * 37) % 200), picture = new DataTexture(bytes, w, h), lights = new StageLights(stages, picture, size), before = bytes.slice();
    const [x, z] = stages[timber]!.at, reach = Math.max(...stagePools(stages[timber]!).map((l) => l.reach + Math.hypot(l.at[0] - x, l.at[1] - z))) + 3;
    picture.onUpdate!(picture); lights.set(timber, 1);
    let lit = 0;
    bytes.forEach((v, i) => { if (v === before[i]) return; lit++; expect(v).toBeGreaterThan(before[i]!); const p = i >> 2, u = ((p % w) + 0.5) * (size.width / w) - size.width / 2, q = (Math.floor(p / w) + 0.5) * (size.height / h) - size.height / 2; expect(Math.hypot(u - x, q - z)).toBeLessThan(reach); });
    expect(lit).toBeGreaterThan(50);
    // Only the rows of the timber stage are sent, so nothing else on the card can turn dark.
    expect(picture.updateRanges.reduce((n, r) => n + r.count, 0)).toBeLessThan(700);
    stages.forEach((_, k) => lights.set(k, 1)); lights.set(timber, 0.3); lights.set(timber, 0); stages.forEach((_, k) => lights.set(k, 0));
    expect(bytes.every((v, i) => v === before[i])).toBe(true);
  });
});

describe('the marker of the outdoor theater', () => {
  const theater = stages.findIndex((q) => q.look === 'amphitheater'), marks = markersOf(map, () => 7, STYLE.markerHeights, STYLE.markerHeights.low), mark = marks.find((m) => Math.hypot(m.at[0] - stages[theater]!.at[0], m.at[1] - stages[theater]!.at[1]) < 1)!, up = stages.map((_, k) => (k === theater ? 1 : 0));
  const place = walks.places.find((p) => p.id === stages[theater]!.id)!;
  /** Where the marker stands and how high it is while an act is on. */
  const during = (): { at: readonly [number, number]; y: number } => ({ at: markerSpot(stages, up, mark.at), y: mark.y + markerLift(stages, up, mark.at) });
  it('covers none of the deck or its performers while an act is on, from any quarter turn', () => {
    const { x, z, turn, high } = place.deck!, shape = new Model(); shape.round(0, 1.3, 2.1, 0, 0, 0, '#ffffff', 6); shape.ball(1.35, 0, 2.5, 0, '#ffffff');
    const covers = (at: readonly [number, number], y: number): boolean => [0, 1, 2, 3].some((t) => { const a = heading(t), on = (p: Vec): [number, number] => [p[0] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.cos(PITCH) - (p[0] * Math.sin(a) + p[2] * Math.cos(a)) * Math.sin(PITCH)], pts = Array.from({ length: shape.points.length / 3 }, (_, i) => on([at[0] + shape.points[i * 3]!, y + shape.points[i * 3 + 1]!, at[1] + shape.points[i * 3 + 2]!])), box = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))] as [number, number, number, number]; for (let u = -6; u <= 6; u++) for (const v of [-3, 0, 3]) for (const h of [0, 1, 2]) { const [q, r] = on([x + u * Math.cos(turn) + v * Math.sin(turn), high + h, z - u * Math.sin(turn) + v * Math.cos(turn)]); if (q > box[0] && q < box[1] && r > box[2] && r < box[3]) return true; } return false; });
    const now = during();
    expect(covers(mark.at, mark.y)).toBe(true);
    expect(covers(now.at, now.y)).toBe(false);
  });
  it('is seen over the benches while an act is on, from every quarter turn, and not over the grass beside them', () => {
    // The ground that shows right behind the marker's foot, and how far that is from the nearest seat. Two metres is a bench and the step behind it.
    const NEAR = 2, behind = (at: readonly [number, number], y: number, t: number): [number, number] => { const a = heading(t), far = y / Math.tan(PITCH); return [at[0] - Math.sin(a) * far, at[1] - Math.cos(a) * far]; };
    const off = (p: readonly [number, number]): number => Math.min(...place.slots.map((s) => Math.hypot(s.x - p[0], s.z - p[1]))), now = during();
    for (const t of [0, 1, 2, 3]) expect(off(behind(now.at, now.y, t))).toBeLessThan(NEAR);
    // Before, it was lifted nine metres above the roof where it stood, and floated over the grass from every turn.
    const BEFORE = 9; for (const t of [0, 1, 2, 3]) expect(off(behind(mark.at, mark.y + BEFORE, t))).toBeGreaterThan(NEAR);
  });
  it('is where it always was between acts, and moves with the lights, smoothly', () => {
    const none = stages.map(() => 0), part = (i: number): number[] => up.map((v) => (v * i) / 100), away = (i: number): number => { const [x, z] = markerSpot(stages, part(i), mark.at); return Math.hypot(x - mark.at[0], z - mark.at[1]); };
    expect(markerLift(stages, none, mark.at)).toBe(0); expect(markerSpot(stages, none, mark.at)).toEqual(mark.at);
    const way = Math.sign(ROOFS.lift.amphitheater); let last = 0, gone = 0;
    for (let i = 0; i <= 100; i++) { const y = markerLift(stages, part(i), mark.at), d = away(i); expect((y - last) * way).toBeGreaterThanOrEqual(0); expect(Math.abs(y - last)).toBeLessThan(0.3); expect(d).toBeGreaterThanOrEqual(gone); expect(d - gone).toBeLessThan(0.3); last = y; gone = d; }
    expect(last).toBe(ROOFS.lift.amphitheater); expect(gone).toBeCloseTo(ROOFS.ahead.amphitheater, 6);
  });
  it('is the only one that moves', () => { const all = stages.map(() => 1); for (const m of marks) if (m !== mark) { expect(markerLift(stages, all, m.at)).toBe(0); expect(markerSpot(stages, all, m.at)).toEqual(m.at); } });
});
