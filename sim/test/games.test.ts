/** Addendum 14: the game stalls of the midway, their books, and closing shows called off when the grounds close early. How full they get and where they stand is Addendum 15, see stalls_full.test.ts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAMES_RULE, GAME_RULES, RULES_BEFORE_CALENDAR, RULES_BEFORE_GAMES, SWITCHES, someSwitches } from '../src/core/balance.ts';
import { makeContext, seasonContexts } from '../src/core/context.ts';
import { advanceHour, dayOver, finishDay, playThrough } from '../src/core/day.ts';
import { showCost } from '../src/core/events.ts';
import { GAME_KINDS, gameStalls, gamesShare, mostPlays, openStalls, playStalls, stallHour, stallSeason, stallsSoFar } from '../src/core/games.ts';
import { LEVELS } from '../src/core/levels.ts';
import { newFair } from '../src/core/offseason.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { sameFingerprint } from '../src/runners/fingerprint.ts';
import { notFinite } from '../src/runners/finite.ts';
// The runners import each other in a ring, which has to be entered here.
import '../src/runners/lab.ts';
import { BEFORE, WITH_GAMES, difference, gap, printOf } from '../src/runners/games.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { DayState } from '../src/core/day.ts';
import type { DayContext, FairState, Level, Policy, RideAreaId, SeasonResult, StallHourState, StartKind, Weather } from '../src/core/types.ts';

const STARTS: StartKind[] = ['rundown', 'today'], KINDS = T.games.kinds, HOURS = T.calendar.hours, SHOW = T.show.hour, CENT = 0.005;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1), total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (on = true, seed = 1, start: StartKind = 'rundown', level?: Level): FairState => newFair(seed, start, undefined, undefined, undefined, on ? WITH_GAMES : RULES_BEFORE_GAMES, level);
const own = (s: FairState): Policy => BOTS.balanced.policy(s, null);
const first = (seed: number, start: StartKind): SeasonResult => { const s = fair(true, seed, start); return simulateSeason(s, own(s)); };
/** The first season's days with one kind of weather on all of them. */
const weather = (s: FairState, w: Weather): DayContext[] => seasonContexts(s.seed, 1).days.map((d) => makeContext(s.seed, 1, d.day, w));

// --- The rule ---

test('the game stalls are a rule of the game, are off by default in the simulation, and are in no older list', () => {
  assert.deepEqual([...GAME_RULES], [...RULES_BEFORE_GAMES, 'games', 'todaysGrounds', 'levelsAgain']); assert.deepEqual([...RULES_BEFORE_GAMES], [...RULES_BEFORE_CALENDAR, 'calendar']); assert.equal(ALL_SWITCHES.at(-3), GAMES_RULE);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_GAMES]) assert.ok(!(list as readonly string[]).includes('games'));
  assert.ok(!('games' in someSwitches(true)) && !('games' in newFair(1).balance) && !('games' in fair(false).balance)); assert.equal(fair().balance.games, true);
});
test('G4. with the rule off there is no stall, no line and no book, and three seasons of every manager on every level at both fairs are the ones from before it was written', () => {
  const s = fair(false), r = simulateSeason(s, own(s)); assert.ok(!('games' in r) && !('games' in r.revenue) && r.days.every((d) => !('games' in d)));
  const d = openDay(s, own(s), beginSeason(s, own(s))); assert.ok(!('games' in d.now)); assert.deepEqual(stallsSoFar(d), []);
  assert.equal(Object.keys(BEFORE).length, 30); for (const [k, was] of Object.entries(BEFORE)) { const [start, level, who] = k.split(' ') as [StartKind, Level, 'balanced']; assert.ok(sameFingerprint(printOf(start, level, who), was), k); }
});

// --- The stalls ---

test('today\'s fair has the stalls the page draws, in its order, and a smaller carnival the first of each ride area', () => {
  const drawn: Record<RideAreaId, string[]> = { 'midway-main': ['water-race', 'balloons', 'bottles', 'three-games', 'duck-pond', 'star-toss'], 'midway-small': ['pony-dash', 'balloons', 'prize-patch'], 'little-acorn-land': ['duck-pond', 'star-toss', 'bottles', 'pony-dash'] };
  const all = gameStalls(fair(true, 1, 'today')); assert.equal(all.length, 13);
  for (const [area, kinds] of Object.entries(drawn)) assert.deepEqual(all.filter((x) => x.area === area).map((x) => [x.id, x.number, x.kind, x.zone]), kinds.map((k, i) => [`${area}-${i + 1}`, i + 1, k, area === 'little-acorn-land' ? 3 : 2]));
  const of = (rides: number) => gameStalls({ rides: Array(rides) }), count = (rides: number) => Object.keys(drawn).map((a) => of(rides).filter((x) => x.area === a).length);
  assert.deepEqual(gameStalls(fair()), of(26)); assert.deepEqual([26, 40, 55].map(count), [[3, 1, 2], [4, 2, 3], [6, 3, 4]]); assert.deepEqual(count(1), [1, 1, 1]); assert.deepEqual(count(80), [6, 3, 4]);
  for (const n of [26, 40]) for (const x of of(n)) assert.deepEqual(x, all.find((y) => y.id === x.id));
});
test('the kinds differ as told: a quick cheap game, a slow one with a big prize, and one for small children with a prize every time', () => {
  const rest = (k: string) => GAME_KINDS.filter((x) => x !== k);
  for (const k of rest('star-toss')) assert.ok(KINDS['star-toss'].price < KINDS[k].price && mostPlays('star-toss') > mostPlays(k));
  for (const k of rest('bottles')) assert.ok(mostPlays('bottles') < mostPlays(k)); assert.ok(KINDS.bottles.prizes > KINDS.balloons.prizes);
  for (const k of rest('duck-pond')) assert.ok(KINDS['duck-pond'].pull[0] > KINDS[k].pull[0]); assert.ok(KINDS['duck-pond'].prizes > KINDS['pony-dash'].prizes);
  for (const k of GAME_KINDS) assert.ok(KINDS[k].prizes + T.midway.fairShare < 1 && KINDS[k].crew >= 1);
});

// --- An hour ---

/** Few enough guests that every stall has room, unless a test asks for more. */
const hour = (h: number, w: Weather = 'fine', { rides = 55, guests = 200, closed = [] as number[], storm = false } = {}) => {
  const now = openStalls(gameStalls({ rides: Array(rides) }));
  playStalls(now, h, T.segments.names.map(() => T.zones.names.map(() => guests)), T.zones.names.map((_, z) => closed.includes(z)), storm, w, 1);
  return { plays: now.plays.map((r) => r[h]!), lost: now.lost.map((r) => r[h]!), state: now.state.map((r) => r[h]!), stalls: now.stalls };
};
test('what the guests of a zone want is split over its stalls by their pull and the foot traffic past them, and adds up to the rates times the traffic at today\'s fair', () => {
  const x = hour(3);
  for (const zone of [2, 3]) {
    // By segment, the mean traffic past the stalls of the zone, weighted by their pull.
    const here = x.stalls.filter((s) => s.zone === zone), passed = T.games.rate.map((_, s) => total(here.map((g) => KINDS[g.kind].pull[s as 0] * g.traffic)) / total(here.map((g) => KINDS[g.kind].pull[s as 0])));
    near(total(x.plays.filter((_, i) => x.stalls[i]!.zone === zone)), 200 * T.games.byHour[3] * total(T.games.rate.map((r, s) => r * passed[s]!)));
  }
  // The same stall takes the same at a smaller carnival from the same guests, and guests there play less in all.
  const small = hour(3, 'fine', { rides: 26 }); small.stalls.forEach((s, i) => near(small.plays[i]!, x.plays[x.stalls.findIndex((y) => y.id === s.id)]!)); assert.ok(total(small.plays) < total(x.plays));
});
test('guests play more in the evening and less in the rain, and not at all in a storm, in a closed zone or with nobody there', () => {
  assert.ok(T.games.byHour.slice(9).every((x) => x > Math.max(...T.games.byHour.slice(0, 9)))); assert.ok(total(hour(10).plays) > total(hour(4).plays));
  assert.ok(hour(4).state.every((x) => x === 'open')); near(total(hour(4, 'rain').plays), T.games.byWeather.rain * total(hour(4).plays)); assert.ok(T.games.byWeather.rain < 1);
  const storm = hour(4, 'storm', { storm: true }), shut = hour(4, 'fine', { closed: [2] });
  assert.ok(storm.plays.every((x) => x === 0) && storm.state.every((x) => x === 'storm'));
  shut.stalls.forEach((s, i) => { assert.equal(shut.state[i], s.zone === 2 ? 'shut' : 'open'); assert.equal(shut.plays[i]! > 0, s.zone === 3); });
  assert.ok(hour(4, 'fine', { guests: 0 }).plays.every((x) => x === 0));
});
test('a stall takes no more than its most plays an hour, and the rest are lost', () => {
  const x = hour(10, 'fine', { guests: 100_000 }), y = hour(10, 'fine', { guests: 1 });
  x.stalls.forEach((s, i) => { near(x.plays[i]!, mostPlays(s.kind)); assert.equal(x.state[i], 'full'); assert.equal(y.lost[i], 0); near(x.plays[i]! + x.lost[i]!, 100_000 * y.plays[i]!, 1e-4); });
  assert.equal(mostPlays('bottles'), 40);
});

// --- The books ---

test('G2. the books of every stall add up by the hour, the day and the season, and to the fair\'s line to the cent, for every manager on every level at both fairs over three seasons', () => {
  for (const start of STARTS) for (const level of LEVELS) for (const bot of Object.values(BOTS)) for (const y of runFair(3, bot, 3, fair(true, 3, start, level)).years) {
    const r = y.season; assert.ok(gap(r) < CENT, `${start} ${level} ${gap(r)}`); near(r.revenue.games!, T.midway.fairShare * total(r.games!.map((x) => x.sales)), CENT); near(r.net, total(Object.values(r.revenue)) - total(Object.values(r.costs)), CENT);
    assert.deepEqual(r.games, stallSeason(r.days)); assert.deepEqual(notFinite(r), []);
    for (const d of r.days) for (const g of d.games!) {
      const hours = Array.from({ length: HOURS }, (_, h) => stallHour(g, h));
      for (const f of ['plays', 'sales', 'prizes', 'crew', 'fairShare', 'keeps', 'lost'] as const) near(total(hours.map((x) => x[f])), g[f], CENT);
      assert.equal(hours.filter((x) => x.state === 'full').length, g.fullHours); assert.equal(hours.filter((x) => x.state === 'open' || x.state === 'full').length, g.openHours);
      near(g.crew, KINDS[g.kind].crew * T.staff.wage * hours.filter((x) => x.state !== 'shut').length); near(g.sales, g.plays * KINDS[g.kind].price); near(g.prizes, g.sales * KINDS[g.kind].prizes);
    }
  }
});
test('the stalls follow the carnival from season to season, in the same order every day', () => {
  let grew = 0;
  for (const k of seeds(4)) for (const [i, y] of runFair(k, BOTS.balanced, 6, fair(true, k)).years.entries()) {
    const list = gameStalls({ rides: Array(T.rides.contracts[i === 0 ? 0 : Math.min(2, Math.max(0, T.rides.contracts.findIndex((c) => gameStalls({ rides: Array(c.rides) }).length === y.season.games!.length)))]!.rides) });
    for (const d of y.season.days) assert.deepEqual(d.games!.map((g) => g.id), list.map((g) => g.id)); if (list.length > 6) grew++;
  }
  assert.ok(grew > 0);
});
test('a stall is staffed through a storm and takes nothing, and nothing after the grounds have closed', () => {
  const s = fair(true, 1, 'today'), p = { ...own(s), closeHour: 12 }, r = simulateSeason(s, p, weather(s, 'storm')), seen = new Set<StallHourState>();
  for (const [i, d] of r.days.entries()) for (const g of d.games!) g.byHour.state.forEach((x, h) => {
    const c = makeContext(s.seed, 1, i, 'storm'), b = stallHour(g, h); seen.add(x); if (x === 'storm') assert.ok(h >= c.stormFrom && h < c.stormTo && b.plays === 0 && b.crew > 0); if (h >= 12) assert.equal(x, 'shut'); if (x === 'shut') assert.deepEqual([b.plays, b.sales, b.crew], [0, 0, 0]); if (h >= c.stormFrom && h < c.stormTo) assert.notEqual(x, 'open');
  });
  for (const x of ['open', 'storm', 'shut'] as const) assert.ok(seen.has(x));
  const fine = simulateSeason(s, p, weather(s, 'fine')), rain = simulateSeason(s, p, weather(s, 'rain')); assert.ok(rain.revenue.games! < 0.6 * fine.revenue.games!);
});
test('the carnival\'s stalls stay shut on the day its rides do after a ride accident', () => {
  const k = seeds(3000).find((x) => { const s = fair(true, x), b = beginSeason(s, own(s)); return b.accident && b.accidentDay < 11; })!, r = first(k, 'rundown'), s = fair(true, k), at = beginSeason(s, own(s)).accidentDay + 1;
  assert.equal(r.days[at]!.rides, 0); assert.ok(r.days[at]!.games!.every((g) => g.sales === 0 && g.crew === 0 && g.openHours === 0) && r.days[at]!.games!.length === 6); assert.ok(gamesShare(r.days[at - 1]!.games!) > 0); assert.ok(gap(r) < CENT);
  const before = fair(false, k); assert.notEqual(difference(r, simulateSeason(before, own(before))), 'other');
});

// --- The sizes ---

test('G1, with the sizes that Addendum 15 asks for: the fair\'s share is $25,000 to $40,000 at the run-down fair and $90,000 to $140,000 at today\'s, no stall takes over a quarter of the sales, and none is full over 60% of its hours', () => {
  for (const [start, lo, hi] of [['rundown', 25_000, 40_000], ['today', 90_000, 140_000]] as const) {
    const rs = seeds(100).map((k) => first(k, start)), share = total(rs.map((r) => r.revenue.games!)) / rs.length; assert.ok(share >= lo && share <= hi, `${start} ${share}`);
    const each = rs[0]!.games!.map((_, i) => ({ sales: total(rs.map((r) => r.games![i]!.sales)), full: total(rs.map((r) => r.games![i]!.fullHours)) / total(rs.map((r) => r.games![i]!.openHours)) })), all = total(each.map((x) => x.sales));
    for (const x of each) assert.ok(x.sales <= all / 4 && x.full <= 0.6);
  }
});

// --- Nothing else moves ---

test('G3. in a first season the rule adds the stalls and their line and changes no other figure, but for a show called off because the crowd was sent home', () => {
  const count = { none: 0, show: 0, other: 0 };
  for (const start of STARTS) for (const level of LEVELS) for (const bot of Object.values(BOTS)) for (const k of seeds(12)) { const a = fair(true, k, start, level), b = fair(false, k, start, level); count[difference(simulateSeason(a, bot.policy(a, null)), simulateSeason(b, bot.policy(b, null)))]++; }
  assert.equal(count.other, 0); assert.ok(count.none > 300 && count.show > 0, JSON.stringify(count));
});

// --- As a game plays it ---

test('a season stepped by the hour through JSON gives what the whole season gives, and the books can be read at any hour', () => {
  for (const start of STARTS) {
    const s: FairState = JSON.parse(JSON.stringify(fair(true, 5, start))), p = own(s); let x = beginSeason(s, p);
    while (x.days.length < x.contexts.length) {
      let d = openDay(s, p, x), sales = 0; assert.ok(stallsSoFar(d).length > 0 && stallsSoFar(d).every((g) => g.sales === 0 && g.crew === 0));
      while (!dayOver(d)) { const h = d.now.hour; d = JSON.parse(JSON.stringify(advanceHour(d))); const now = stallsSoFar(d), sum = total(now.map((g) => g.sales)); near(sum - sales, total(now.map((g) => stallHour(g, h).sales))); sales = sum; }
      x = JSON.parse(JSON.stringify(closeDay(x, d))); if (!x.accident) assert.deepEqual(x.days.at(-1)!.games, JSON.parse(JSON.stringify(stallsSoFar(d))));
    }
    assert.deepEqual(finishSeason(s, p, x), simulateSeason(s, p));
  }
});
test('a zone the player closes takes its stalls with it, and its guests play at the stalls that are left', () => {
  const s = fair(true, 1, 'today'), p = own(s); let d = openDay(s, p, beginSeason(s, p, weather(s, 'fine'))); while (d.now.hour < 5) d = advanceHour(d);
  const a = stallsSoFar(playThrough(d)), b = stallsSoFar(playThrough(advanceHour(d, { closeZones: [2] })));
  b.forEach((g, i) => { if (g.zone === 2) { assert.ok(g.byHour.state.slice(5).every((x) => x === 'shut')); assert.equal(g.openHours, 5); } else assert.ok(g.plays > a[i]!.plays); });
});

// --- A closing show after the grounds have closed ---

/** A day with fireworks booked, played up to an hour, and with an evening whose crowd has to be sent home at the hour named, if any. */
function showDay(on: boolean, panicAt: number | null = null): { s: FairState; p: Policy; d: DayState } {
  const s = fair(on, 2, 'today'), p: Policy = { ...own(s), show: 'fireworks', showDays: [0], security: { ...own(s).security, night: [0, 0, 0, 0, 0, 0] } };
  // The first six rolls say whether something happens in a zone, and the next six what it is: 0 is the kind that sends everybody home.
  const days = weather(s, 'fine').map((c) => ({ ...c, rolls: c.rolls.map((r, i) => r.map((_, j) => (j < 6 ? (i + T.calendar.nightStart === panicAt ? 0 : 1) : 0))) }));
  return { s, p, d: openDay(s, p, beginSeason(s, p, days)) };
}
/** Tension so high that the roll decides. */
const tense = (d: DayState, h: number): DayState => { while (d.now.hour < h) d = advanceHour(d); return { ...d, now: { ...d.now, tension: d.now.tension.map(() => 100) } }; };
test('a show is called off, at the price of one, when the crowd is sent home before its hour, and has gone up when that comes later', () => {
  for (const at of [10, 11, 12]) {
    const { p, d } = showDay(true, at), r = finishDay(playThrough(tense(d, at))); assert.ok(r.incidents.some((i) => i.kind === 'panic' && i.hour === at)); assert.equal(r.hourlyCrowd[SHOW], 0);
    assert.equal(r.show, 'cancelled', `sent home at ${at}`); near(r.showCost, showCost(p, 'cancelled')); assert.ok(r.showCost < showCost(p, 'on')); assert.equal(r.satisfactionLines.show, 0);
    const old = showDay(false, at), was = finishDay(playThrough(tense(old.d, at))); assert.equal(was.show, 'on', 'without the rule it stays as older tables have it'); near(r.contribution - was.contribution, showCost(p, 'on') - showCost(p, 'cancelled') + gamesShare(r.games!), CENT); assert.ok(r.complaints < was.complaints);
  }
  const { p, d } = showDay(true, SHOW), late = finishDay(playThrough(tense(d, SHOW))); assert.ok(late.incidents.some((i) => i.kind === 'panic' && i.hour === SHOW)); assert.equal(late.show, 'on'); near(late.showCost, showCost(p, 'on'));
});
test('a show is called off when the player closes every zone or the grounds before its hour, at once or one by one, and not when a zone stays open', () => {
  const play = (h: number, change: Parameters<typeof advanceHour>[1], on = true) => { let { d } = showDay(on); while (d.now.hour < h) d = advanceHour(d); return finishDay(playThrough(advanceHour(d, change))); }, all = [0, 1, 2, 3, 4, 5];
  for (const h of [4, 12, SHOW]) assert.equal(play(h, { closeZones: all }).show, 'cancelled', `every zone at ${h}`);
  for (const h of [4, SHOW]) assert.equal(play(h, { closeHour: h }).show, 'cancelled'); assert.equal(play(4, { closeHour: SHOW }).show, 'cancelled');
  assert.equal(play(4, { closeZones: all.slice(1) }).show, 'on'); assert.equal(play(4, {}).show, 'on'); assert.equal(play(4, { closeZones: all }, false).show, 'on', 'without the rule'); assert.equal(play(4, { closeHour: 6 }, false).show, 'cancelled', 'this way always did');
  let { d } = showDay(true); for (const z of all) d = advanceHour(d, { closeZones: [z] }); assert.equal(finishDay(playThrough(d)).show, 'cancelled');
});
test('a show is called off as well when fights have closed the zones that the player had not', () => {
  const { d } = showDay(true), at = (h: number, x: DayState) => { while (x.now.hour < h) x = advanceHour(x); return x; }, fought = (x: DayState, zones: number[]): DayState => ({ ...x, now: { ...x.now, closed: x.now.closed.map((c, z) => c || zones.includes(z)) } });
  const now = fought(at(11, d), [2]); assert.equal(finishDay(playThrough(advanceHour(now, { closeZones: [0, 1, 3, 4] }))).show, 'on'); assert.equal(finishDay(playThrough(advanceHour(now, { closeZones: [0, 1, 3, 4, 5] }))).show, 'cancelled');
  // A fight in the last zone that is open, two hours before the show. The seventh to twelfth rolls say what it is.
  const last = fought(at(11, d), [0, 1, 3, 4, 5]), rolls = last.inputs.ctx.rolls.map((r, i) => (i === 2 ? r.map((_, j) => (j < 6 ? 0 : T.incidents.mix.panic + 0.01)) : r));
  const r = finishDay(playThrough({ inputs: { ...last.inputs, ctx: { ...last.inputs.ctx, rolls } }, now: { ...last.now, tension: last.now.tension.map(() => 100) } })); assert.deepEqual(r.incidents.map((i) => [i.kind, i.zone, i.hour]), [['brawl', 2, 11]]); assert.equal(r.show, 'cancelled');
});
test('while a show is on people play as much less as they ride less, and those who went to watch it do not play where they were', () => {
  let { d } = showDay(true); while (d.now.hour < SHOW) d = advanceHour(d);
  const [on, off] = (['on', 'cancelled'] as const).map((show) => stallsSoFar(advanceHour({ ...d, now: { ...d.now, show } }))) as [ReturnType<typeof stallsSoFar>, ReturnType<typeof stallsSoFar>]; assert.equal(d.now.show, 'on');
  // What the guests want to play, whether or not a stall has room for all of it.
  const want = (g: (typeof on)[number]) => { const x = stallHour(g, SHOW); return x.plays + x.lost + x.wentOn - x.cameOver; };
  on.forEach((g, i) => { if (g.zone === 2) { assert.ok(want(g) > 0); near(want(g), T.show.showSpend * (1 - T.show.gather) * want(off[i]!)); } });
});
test('a policy that closes the grounds by the show\'s hour has no show and pays nothing for one, and whenever a show has gone up somebody was there', () => {
  const { s, p } = showDay(true); for (const closeHour of [SHOW, 10]) { const r = simulateSeason(s, { ...p, closeHour }); assert.ok(r.days.every((d) => d.show === 'none' && d.showCost === 0)); }
  for (const start of STARTS) for (const k of seeds(40)) { const x = fair(true, k, start), q = { ...BOTS.no_security.policy(x, null) }; for (const d of simulateSeason(x, q).days) if (d.show === 'on') assert.ok(d.hourlyCrowd[SHOW]! > 0); }
});
