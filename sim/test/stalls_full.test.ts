/** Addendum 15: game stalls that get full, that differ by the foot traffic past them, and guests who try another stall. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../src/bots.ts';
import { gameStalls, mostPlays, openStalls, passing, playStalls, stallDays, stallHour, stallSeason } from '../src/core/games.ts';
import { LEVELS } from '../src/core/levels.ts';
import { newFair } from '../src/core/offseason.ts';
import { runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
// The runners import each other in a ring, which has to be entered here.
import '../src/runners/lab.ts';
import { sameFingerprint } from '../src/runners/fingerprint.ts';
import { footTraffic, readPage } from '../src/runners/foot_traffic.ts';
import { WITH_GAMES } from '../src/runners/games.ts';
import { EVENING, FIRSTS, MORNING, SATURDAYS, TUESDAY, WAS, firstsOf, fullAt, fullTwice, wanted, wentGap } from '../src/runners/stalls_full.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { FairState, GameKind, Level, SeasonResult, StallDay, StartKind, Weather } from '../src/core/types.ts';

const STARTS: StartKind[] = ['rundown', 'today'], KINDS = T.games.kinds, TRAFFIC = T.games.traffic as Record<string, number>, CENT = 0.005;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1), total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (seed: number, start: StartKind, level?: Level): FairState => newFair(seed, start, undefined, undefined, undefined, WITH_GAMES, level);
const firsts = new Map<string, SeasonResult>();
const first = (seed: number, start: StartKind): SeasonResult => { const key = `${start} ${seed}`, s = fair(seed, start); if (!firsts.has(key)) firsts.set(key, simulateSeason(s, BOTS.balanced.policy(s, null))); return firsts.get(key)!; };

/** One hour with the same number of guests of every segment in the zones named, and the day it makes. */
function hour(guests: number | readonly number[], { h = 4, rides = 55, closed = [] as number[], storm = false, weather = 'fine' as Weather } = {}): StallDay[] {
  const now = openStalls(gameStalls({ rides: Array(rides) }));
  playStalls(now, h, T.segments.names.map(() => T.zones.names.map((_, z) => (typeof guests === 'number' ? guests : guests[z]!))), T.zones.names.map((_, z) => closed.includes(z)), storm, weather, 1);
  return stallDays(now);
}
const by = (day: readonly StallDay[], id: string) => day.find((x) => x.id === id)!;

// --- Where a stall stands ---

test('every one of the thirteen stalls has a foot traffic, the same at every fair, and a usual stall is about 1', () => {
  const all = gameStalls(fair(1, 'today')); assert.deepEqual(all.map((s) => s.id).sort(), Object.keys(TRAFFIC).sort());
  for (const rides of [26, 40, 55]) for (const s of gameStalls({ rides: Array(rides) })) { assert.equal(s.traffic, TRAFFIC[s.id]); assert.equal(passing(s.id), s.traffic); assert.ok(s.traffic >= 0.5 && s.traffic <= 1.5); }
  const mean = total(all.map((s) => s.traffic)) / all.length; assert.ok(mean > 0.9 && mean < 1.1, `${mean}`);
});
test('the thirteen numbers are those that the map gives. If this fails, a stall, a path, a hut or a food stand has moved: run src/runners/foot_traffic.ts and copy its numbers', async () => {
  const page = await readPage(); assert.deepEqual(footTraffic(page).map((r) => [r.id, r.kind, r.traffic]), gameStalls(fair(1, 'today')).map((s) => [s.id, s.kind, s.traffic]));
});
test('the foot traffic is higher near the walk, near a wristband hut and beside a big ride, and lower behind a row of food stands or far from everything', () => {
  const walk = { id: 'w', line: [[0, 0], [1000, 0]] as [number, number][] }, side = { id: 's', line: [[0, 60], [1000, 60]] as [number, number][], width: 5 };
  const of = (x: number, z: number, stands: { x: number; z: number }[] = [], ride: [number, number] = [900, 500], room = 20) => footTraffic({ map: { walkways: [walk, side], foodLots: [] }, stalls: [{ id: 'a', kind: 'balloons', x, z }], stands, huts: [{ id: 'h', at: [100, 0] }], rides: [{ kind: 'big', at: ride, room }, { kind: 'wheel', at: [900, 800], room: 20 }], nearest: (at, ways) => ways.map((w) => ({ at: [at[0], w.line[0]![1]] as const, distance: Math.abs(at[1] - w.line[0]![1]) })).reduce((a, b) => (b.distance < a.distance ? b : a)) })[0]!;
  const usual = of(500, 20); assert.ok(of(500, 12).traffic > usual.traffic); assert.ok(of(500, 58).traffic < usual.traffic, 'a small path is not the main walk'); assert.ok(of(120, 20).traffic > usual.traffic);
  assert.ok(of(500, 20, [{ x: 502, z: 10 }]).behind); assert.ok(of(500, 20, [{ x: 502, z: 10 }]).traffic < usual.traffic); assert.ok(!of(500, 20, [{ x: 502, z: 30 }, { x: 540, z: 10 }]).behind, 'a stand behind the stall or off to the side hides nothing');
  assert.ok(of(500, 20, [], [530, 20]).traffic > of(500, 20, [], [530, 20], 8).traffic && of(500, 20, [], [530, 20], 8).traffic >= usual.traffic);
});
test('a stall draws players by its foot traffic: twice the traffic is twice the plays wanted, and the other stalls keep theirs', () => {
  const day = hour(100), a = by(day, 'midway-small-2'), b = by(day, 'midway-main-2'); assert.ok(day.every((x) => x.fullHours === 0)); near(a.plays / b.plays, a.traffic / b.traffic); assert.ok(a.plays > b.plays);
  const kept = TRAFFIC['midway-main-3']!;
  try { TRAFFIC['midway-main-3'] = 2 * kept; const moved = hour(100); moved.forEach((x, i) => near(x.plays, (x.id === 'midway-main-3' ? 2 : 1) * day[i]!.plays)); } finally { TRAFFIC['midway-main-3'] = kept; }
});

// --- Guests who find a stall full ---

test('nobody goes to another stall while there is room at the first', () => { for (const x of hour(300)) assert.deepEqual([x.wentOn, x.cameOver, x.lost, x.fullHours], [0, 0, 0, 0]); });
test('of those who find a stall full, the share that tries another gets to play where there is room, in the same zone only, and the rest are lost', () => {
  let seen = 0;
  for (const guests of [700, 1000, 1300, 1700, 2200, 3000]) {
    const day = hour(guests), alone = hour(1);
    for (const zone of [2, 3]) {
      const here = day.filter((x) => x.zone === zone); near(total(here.map((x) => x.wentOn)), total(here.map((x) => x.cameOver)));
      const room = here.some((x) => x.fullHours === 0);
      for (const x of here) {
        const want = guests * by(alone, x.id).plays, away = Math.max(0, want - mostPlays(x.kind)); near(wanted(x), want, 1e-6 * guests); assert.ok(x.plays <= mostPlays(x.kind) + 1e-9); assert.ok(x.lost >= -1e-9);
        // Nobody tries twice, and who came first to a full stall is not one of those who came over.
        assert.ok(x.wentOn <= T.games.tryNext * away + 1e-6); assert.ok(x.lost >= (1 - T.games.tryNext) * away - 1e-6); if (away > 0) assert.equal(x.cameOver, 0); assert.equal(x.fullHours, x.plays >= mostPlays(x.kind) - 1e-9 ? 1 : 0);
        if (away > 0 && x.wentOn > 0) seen++;
        if (away > 0 && room && here.every((y) => y.fullHours === 0 || y.cameOver === 0)) near(x.wentOn, T.games.tryNext * away, 1e-6 * guests);
      }
    }
  }
  assert.ok(seen > 5, `${seen}`);
});
test('guests who try another stall choose as everybody does, by its pull and its foot traffic', () => {
  // A crowd at which only the bottles at the children's rides are full.
  const day = hour(1100, { closed: [2] }), here = day.filter((x) => x.zone === 3), full = here.filter((x) => x.fullHours === 1); assert.deepEqual(full.map((x) => x.kind), ['bottles']);
  const others = here.filter((x) => x.kind !== 'bottles'), of = (s: number) => T.games.rate[s as 0] * KINDS.bottles.pull[s as 0] / total(here.map((x) => KINDS[x.kind].pull[s as 0])), draw = (x: StallDay, s: number) => KINDS[x.kind].pull[s as 0] * x.traffic, whole = total([0, 1, 2, 3].map(of));
  for (const x of others) near(x.cameOver / full[0]!.wentOn, total([0, 1, 2, 3].map((s) => (of(s) / whole) * draw(x, s) / total(others.map((y) => draw(y, s))))));
});
test('a stall can be filled up by guests from another one, and is then full. With every stall full, everybody else is lost', () => {
  let filled = 0; for (let g = 500; g < 4000; g += 25) for (const x of hour(g)) if (x.fullHours === 1 && x.cameOver > 0) { filled++; assert.equal(x.plays, mostPlays(x.kind)); assert.ok(wanted(x) < mostPlays(x.kind)); } assert.ok(filled > 0);
  for (const x of hour(50_000)) { assert.equal(x.plays, mostPlays(x.kind)); assert.deepEqual([x.wentOn, x.cameOver], [0, 0]); assert.ok(x.lost > 0); }
});
test('nobody goes on to a stall in a closed zone, in a storm or in another zone', () => {
  const day = hour([0, 0, 2950, 0, 0, 0]); for (const x of day) if (x.zone === 3) assert.deepEqual([x.plays, x.cameOver, x.lost], [0, 0, 0]); assert.ok(total(day.map((x) => x.cameOver)) > 0);
  for (const x of hour(5000, { closed: [2, 3] })) assert.deepEqual([x.plays, x.lost, x.wentOn, x.cameOver], [0, 0, 0, 0]);
  for (const x of hour(5000, { storm: true, weather: 'storm' })) assert.deepEqual([x.plays, x.lost, x.wentOn, x.cameOver, x.fullHours, x.byHour.state[4]], [0, 0, 0, 0, 0, 'storm']);
});

// --- The kinds ---

test('the water race and the pony dash keep the places that the page draws, and prices, prizes and crews are as they were', () => {
  assert.deepEqual([KINDS['water-race'].places, KINDS['pony-dash'].places], [10, 7]);
  const were: Record<GameKind, [number, number, number]> = { 'water-race': [5, 0.18, 2], balloons: [5, 0.2, 1], bottles: [5, 0.35, 1], 'three-games': [5, 0.22, 2], 'duck-pond': [4, 0.35, 1], 'star-toss': [2, 0.12, 1], 'pony-dash': [4, 0.18, 1], 'prize-patch': [5, 0.4, 1] };
  for (const [k, x] of Object.entries(were)) { const { price, prizes, crew } = KINDS[k as GameKind]; assert.deepEqual([price, prizes, crew], x); }
});
test('at today\'s fair the slow game with the big prize is the kind that is full the most and the quick cheap game the least', () => {
  const share = (kind: GameKind) => { const mine = seeds(60).flatMap((k) => first(k, 'today').games!.filter((x) => x.kind === kind)); return total(mine.map((x) => x.fullHours)) / total(mine.map((x) => x.openHours)); };
  for (const k of Object.keys(KINDS) as GameKind[]) { if (k !== 'bottles') assert.ok(share('bottles') > share(k), k); if (k !== 'star-toss') assert.ok(share('star-toss') < share(k), k); }
});

// --- The aims ---

test('F1 and F4. how full the stalls are, and what the fair gets', () => {
  for (const [start, lo, hi, least, most] of [['rundown', 0.08, 0.25, 25_000, 40_000], ['today', 0.15, 0.35, 90_000, 140_000]] as const) {
    const rs = seeds(100).map((k) => first(k, start)), n = rs[0]!.games!.length, each = Array.from({ length: n }, (_, i) => ({ full: total(rs.map((r) => r.games![i]!.fullHours)), open: total(rs.map((r) => r.games![i]!.openHours)), sales: total(rs.map((r) => r.games![i]!.sales)) }));
    const share = total(each.map((x) => x.full)) / total(each.map((x) => x.open)), money = total(rs.map((r) => r.revenue.games!)) / rs.length; assert.ok(share >= lo && share <= hi, `${start} ${share}`); assert.ok(money >= least && money <= most, `${start} ${money}`);
    for (const x of each) { assert.ok(x.full / x.open <= 0.6); if (start === 'today') assert.ok(x.full / x.open >= 0.03, `${x.full / x.open}`); assert.ok(x.sales <= total(each.map((y) => y.sales)) / 4); }
  }
});
test('F2. on a Saturday evening at today\'s fair at least half the stalls are full for two hours or more, and on the Tuesday morning at most one in any hour', () => {
  assert.deepEqual([EVENING.map((h) => h + T.calendar.firstHour), MORNING.map((h) => h + T.calendar.firstHour)], [[18, 19, 20, 21], [9, 10, 11]]);
  // Dry Saturdays with nothing gone wrong and the carnival open: it stays shut on the day after a ride accident.
  let dry = 0; const all: number[] = [];
  for (const k of seeds(100)) {
    const { days } = first(k, 'today'); for (const h of MORNING) assert.ok(fullAt(days[TUESDAY]!.games!, h) <= 1);
    for (const d of SATURDAYS) { const x = days[d]!, c = fullTwice(x.games!); all.push(c); if (x.weather !== 'rain' && x.weather !== 'storm' && x.incidents.length === 0 && x.rides > 0) { dry++; assert.ok(c >= 6.5, `seed ${k} day ${d}: ${c}`); } }
  }
  assert.ok(dry > 100); assert.ok(total(all) / all.length >= 6.5);
});
test('F3. two stalls of the same game in one zone never have the same books, and the one with more foot traffic sells 10% to 60% more in at least 95% of seasons', () => {
  const inside: boolean[] = [], list = gameStalls(fair(1, 'today')), pairs = list.flatMap((a, i) => list.flatMap((b, j) => (i < j && a.kind === b.kind && a.zone === b.zone ? [[i, j] as const] : []))); assert.equal(pairs.length, 1);
  for (const k of seeds(100)) for (const [i, j] of pairs) { const g = first(k, 'today').games!, [more, less] = g[i]!.traffic > g[j]!.traffic ? [g[i]!, g[j]!] : [g[j]!, g[i]!]; assert.ok(more.traffic > less.traffic); assert.notEqual(more.plays, less.plays); const x = more.sales / less.sales - 1; inside.push(x >= 0.1 && x <= 0.6); }
  assert.ok(inside.filter(Boolean).length >= 0.95 * inside.length);
});
test('F3. of any two stalls of a kind at the fair the one with more foot traffic has more plays wanted', () => {
  const rs = seeds(100).map((k) => first(k, 'today')), all = rs[0]!.games!.map((x, i) => ({ ...x, want: total(rs.map((r) => wanted(r.games![i]!))) })); let pairs = 0;
  for (const a of all) for (const b of all) if (a.kind === b.kind && a.traffic > b.traffic) { pairs++; assert.ok(a.want > b.want, `${a.id} ${b.id}`); } assert.equal(pairs, 5);
});
test('F5. every play that went on to another stall arrives, by the hour, the day and the season, for every manager on every level at both fairs over three seasons', () => {
  let went = 0;
  for (const start of STARTS) for (const level of LEVELS) for (const bot of Object.values(BOTS)) for (const y of runFair(4, bot, 3, fair(4, start, level)).years) {
    const r = y.season; assert.ok(wentGap(r) < CENT); went += total(r.games!.map((x) => x.wentOn)); assert.deepEqual(r.games, stallSeason(r.days));
    for (const d of r.days) for (const g of d.games!) { const hours = g.byHour.state.map((_, h) => stallHour(g, h)); for (const f of ['wentOn', 'cameOver', 'lost'] as const) near(total(hours.map((x) => x[f])), g[f], CENT); for (const x of hours) if (x.state !== 'full') assert.deepEqual([x.wentOn, x.lost], [0, 0]); }
  }
  assert.ok(went > 0);
});
test('F6. a first season is the one from before this addendum but for the stalls, their line and the totals that hold it, for every manager on every level at both fairs', () => {
  assert.equal(Object.keys(FIRSTS).length, 30); for (const [k, was] of Object.entries(FIRSTS)) { const [start, level, who] = k.split(' ') as [StartKind, Level, 'balanced']; assert.ok(sameFingerprint(firstsOf(start, level, who), was), k); }
});
test('what Addendum 14 measured is written down for both fairs and every stall, and adds up', () => {
  for (const [p, start] of [['rd', 'rundown'], ['td', 'today']] as const) { const list = gameStalls(fair(1, start)), each = list.map((s) => WAS[`${p} ${s.id}`]!); [0, 1, 2].forEach((c) => near(total(each.map((x) => x[c]!)), WAS[p]![c as 0], 60)); }
});
