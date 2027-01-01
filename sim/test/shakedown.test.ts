/** Addendum 9: the opening Wednesday as a shakedown day, the Tuesday walk-through and the ride safety inspection. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHAKEDOWN_BOTS, THEME_BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAME_RULES, SWITCHES, TOP_FIVE, someSwitches } from '../src/core/balance.ts';
import { advanceHour, dayOver } from '../src/core/day.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import {
  atNight, atOpening, crewsFrom, drawFaults, faultBoard, faultCount, faultRange, freshThings, inspectionPrice, isOpenFault, openShakedown, openingOffers, orderFaults, openingCrowd, playFaults, secondFault,
} from '../src/core/shakedown.ts';
import type { SeasonState } from '../src/core/season.ts';
import { openShare } from '../src/core/site.ts';
import { seasonContexts } from '../src/core/context.ts';
// The runners import each other in a ring, which has to be entered here.
import '../src/runners/lab.ts';
import { withNumbers } from '../src/runners/shakedown.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { DayState, HourChange } from '../src/core/day.ts';
import type { FaultOrders, BalanceSwitch, Fault, FaultKind, FairState, Policy, Shakedown, ShakedownPlan } from '../src/core/types.ts';

const S = T.shakedown, ON: BalanceSwitch[] = ['shakedown'], KINDS = Object.keys(S.faults) as FaultKind[];
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const near = (a: number, b: number, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (change: Partial<FairState> = {}, seed = 1): FairState => ({ ...newFair(seed, 'rundown', true, true, true, ON), ...change });
const plan = (shakedown?: ShakedownPlan, change: (p: Policy) => void = () => {}): Policy => { const p = defaultPolicy('rundown'); if (shakedown) p.shakedown = shakedown; change(p); return p; };
const fault = (kind: FaultKind, id = 0, change: Partial<Fault> = {}): Fault => ({ id, kind, where: 0.5, dept: 'gate', day: 0, hour: S.faults[kind].shows, work: S.faults[kind].hours[0], shown: false, known: false, started: false, fixed: null, from: null, cost: 0, lately: 0, ...change });
const shake = (faults: Fault[], change: Partial<Shakedown> = {}): Shakedown => ({ ...openShakedown(fair(), plan()), faults, ...change });
/** Plays hours of a day with one maintenance crew and the default plan. */
const hours = (s: Shakedown, from: number, to: number, day = 0, people = 63): Shakedown => { const x = structuredClone(s); for (let h = from; h < to; h++) playFaults(x, day, h, people); return x; };
const finite = [...KINDS].filter((k) => S.faults[k].trade !== null);
/** A season whose Shakedown is swapped for one made by hand. */
const played = (state: FairState, p: Policy, start?: Shakedown) => {
  let season = beginSeason(state, p);
  if (start) season = { ...season, shake: start };
  while (season.days.length < season.contexts.length) {
    let d = openDay(state, p, season);
    while (!dayOver(d)) d = advanceHour(d);
    season = closeDay(season, d);
  }
  return finishSeason(state, p, season);
};

// --- The switch ---

test('the shakedown is off by default and leaves no trace while it is off', () => {
  assert.deepEqual([...T.balance.on], []);
  const s = newFair(3), p = defaultPolicy('rundown'), r = simulateSeason(s, p);
  assert.ok(!('shakedown' in s.balance)); assert.ok(!('shakedown' in r)); assert.ok(!('shakedown' in r.costs)); assert.ok(!('shakedown' in r.days[0]!)); assert.ok(!('faults' in r.days[3]!.satisfactionLines));
  assert.ok(!('fresh' in winter(s, r, p, []).state));
  assert.ok(!SWITCHES.includes('shakedown')); assert.deepEqual([...ALL_SWITCHES], [...SWITCHES, 'shakedown', 'overcharge', 'nights', 'calendar', 'games', 'todaysGrounds', 'levelsAgain']);
  assert.ok(!('shakedown' in someSwitches(true)), 'true means the nine switches of Addendum 7');
});
test('with the switch off a shakedown plan changes nothing and costs nothing', () => {
  const full: ShakedownPlan = { crews: false, overtime: true, callIn: true, walk: true, inspection: true };
  for (const seed of [1, 2]) assert.deepEqual(simulateSeason(newFair(seed), plan(full)), simulateSeason(newFair(seed), plan()));
});
test('every hour stepped by hand gives what the whole season gives, and the state survives JSON', () => {
  const s = fair({ year: 2, fresh: { rides: 3, stands: 10, buildings: 1 } }), p = plan({ overtime: true, callIn: true, walk: true });
  let season = beginSeason(s, p);
  while (season.days.length < season.contexts.length) {
    let d = openDay(s, p, season);
    while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d)));
    season = JSON.parse(JSON.stringify(closeDay(season, d)));
  }
  assert.deepEqual(finishSeason(s, p, season), simulateSeason(s, p));
});

test('the game plays by the five balance fixes, the shakedown day, the overcharging rule, the night rules and the calendar rule and nothing else, and its rules are no default of the simulation', () => {
  assert.deepEqual([...GAME_RULES], ['costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'shakedown', 'overcharge', 'nights', 'calendar', 'games', 'todaysGrounds', 'levelsAgain']);
  assert.deepEqual([...GAME_RULES], [...TOP_FIVE, 'shakedown', 'overcharge', 'nights', 'calendar', 'games', 'todaysGrounds', 'levelsAgain']);
  const on = newFair(1, 'rundown', true, true, true, GAME_RULES).balance;
  assert.equal(on.shakedown, true); assert.deepEqual(Object.keys(on).filter((k) => on[k as BalanceSwitch]), [...GAME_RULES]);
  assert.ok(Object.values(newFair(1).balance).every((x) => x === false), 'a fair that names no switch still has none');
});
test('the numbers the designer decided on December 28, 2026', () => {
  assert.equal(S.crowd.back, 1); assert.equal(S.newChance, 0.05);
  assert.deepEqual(Object.fromEntries(finite.map((k) => [k, [...S.faults[k].hours]])), { ride: [5, 5], check: [3, 3], water: [5, 5], readers: [3, 3], generator: [3, 6] });
  assert.equal(S.inspection.perRide, 150); assert.equal(S.inspection.fewer, 0.25);
});

// --- The crowd ---

test('the opening crowd is 70% at a name of 0.80 and rises in a straight line to 90% at 1.20', () => {
  near(openingCrowd(0.8), 0.7); near(openingCrowd(1.2), 0.9); near(openingCrowd(1), 0.8);
  near(openingCrowd(0.75), 0.7); near(openingCrowd(1.25), 0.9);
});
test('opening Wednesday has that share of an ordinary Wednesday, and no other day changes when nobody comes back', () => withNumbers((s) => { s.crowd.back = 0; }, () => {
  const quiet = plan({}, (p) => { p.concerts = Array(12).fill('none'); }), off = simulateSeason({ ...fair(), balance: someSwitches(false) }, quiet);
  const on = played(fair(), quiet, shake([]));
  // An empty list, so the crowd is the only thing left. The old opening day drew 10% more than an ordinary Wednesday.
  near(on.days[0]!.visitors / (off.days[0]!.visitors / T.demand.openingDay), 0.7, 1e-6);
  for (let d = 1; d < 12; d++) near(on.days[d]!.visitors, off.days[d]!.visitors, 1e-6);
}));

/** Who sets out for the fair on each day of a season with the same weather and luck every day, before parking turns anybody away. Concertgoers count. */
const settingOut = (state: FairState, concerts: boolean): number[] => {
  const p = plan({}, (x) => { if (!concerts) x.concerts = Array(12).fill('none'); }), days = seasonContexts(1, 1).days.map((c) => ({ ...c, weather: 'normal' as const, washout: false, demandNoise: 1, concertNoise: 1 }));
  const season = beginSeason(state, p, days);
  return days.map((_, d) => { const { want, concertOnly } = openDay(state, p, { ...season, days: Array(d).fill(null) }).inputs; return want.reduce((a, b) => a + b, concertOnly); });
};
test('every visit that opening day loses under the shakedown comes on a later day of the same season, and none is counted twice', () => {
  const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  for (const concerts of [false, true]) for (const reputation of [0.8, 1, 1.2]) {
    const state = fair({ reputation }), off = settingOut({ ...state, balance: someSwitches(false) }, concerts), on = settingOut(state, concerts);
    const lost = off[0]! - on[0]!, back = on.slice(1).map((x, i) => x - off[i + 1]!);
    assert.ok(lost > 0); near(total(back), lost, 1e-6); near(total(on), total(off), 1e-6);
    assert.ok(back.every((x) => x > 0));
    if (concerts) continue;
    // All of today's busy opening day is counted, not only the part up to an ordinary Wednesday. A busy day gets more of them than a quiet one.
    near(on[0]!, (openingCrowd(reputation) * off[0]!) / T.demand.openingDay, 1e-6);
    for (const [i, x] of back.entries()) near(x / off[i + 1]!, lost / total(off.slice(1)), 1e-9);
  }
});
test('with the number at 0 nobody comes back, and at a half, half of them', () => {
  const state = fair(), moved = (back: number) => withNumbers((s) => { s.crowd.back = back; }, () => beginSeason(state, plan()).moved);
  assert.deepEqual(moved(0), Array(12).fill(0));
  const all = moved(1), half = moved(0.5); assert.equal(all[0], 0);
  all.forEach((x, d) => near(half[d]!, x / 2));
});

// --- How many ---

test('a run-down fair has 6 to 8 faults and a fair in good order 2 or 3', () => {
  near(S.rundownOpen, openShare(newFair(1)), 0.005);
  assert.deepEqual(faultRange(S.rundownOpen), [6, 8]); assert.deepEqual(faultRange(1), [2, 3]);
  const at = (open: number) => [...new Set(Array.from({ length: 100 }, (_, i) => faultCount(open, i / 100)))].sort();
  assert.deepEqual(at(S.rundownOpen), [6, 7, 8]); assert.deepEqual(at(1), [2, 3]);
  const half = at((1 + S.rundownOpen) / 2); assert.ok(half[0]! >= 3 && half.at(-1)! <= 6);
  for (const s of seeds(60)) { const n = drawFaults(fair({}, s)).length; assert.ok(n >= 6 && n <= 8, `${n}`); }
});
test('a new thing brings a fault 5% of the time', () => {
  let n = 0;
  for (const k of seeds(1000)) n += drawFaults(fair({ fresh: { rides: 10, stands: 20, buildings: 10 } }, k)).length - drawFaults(fair({}, k)).length;
  // 40,000 draws. Three standard errors are a third of a point.
  near(n / 40_000, 0.05, 0.0035);
});
test('each new ride, stand and building adds one more fault at the listed chance, of its own kind', () => {
  const more = seeds(400).map((s) => drawFaults(fair({ fresh: { rides: 10, stands: 0, buildings: 0 } }, s)).length - drawFaults(fair({}, s)).length);
  near(more.reduce((a, b) => a + b, 0) / 400, 10 * S.newChance, 0.25);
  assert.ok(more.every((n) => n >= 0 && n <= 10));
  const kinds = (fresh: FairState['fresh']) => new Set(seeds(40).flatMap((s) => drawFaults(fair({ fresh }, s)).slice(drawFaults(fair({}, s)).length).map((f) => f.kind)));
  assert.deepEqual([...kinds({ rides: 20, stands: 0, buildings: 0 })], ['ride']);
  assert.deepEqual([...kinds({ rides: 0, stands: 20, buildings: 0 })].sort(), ['check', 'late']);
  assert.deepEqual([...kinds({ rides: 0, stands: 0, buildings: 20 })], ['water']);
});
test('winter counts what is new for the coming season', () => {
  const s = fair({ cash: 5_000_000 }), p = plan(), r = simulateSeason(s, p), works = { lots: 5, projects: ['hall1' as const], reopenRestrooms: [1, 0, 0, 0, 0, 0] };
  const next = winter(s, r, p, [], works).state;
  assert.deepEqual(next.fresh, freshThings(s, next));
  assert.equal(next.fresh!.rides, next.rides.filter((x) => x.since === 0).length);
  assert.equal(next.fresh!.stands, next.vendors.filter((v) => v.id >= s.nextVendorId).length);
  assert.equal(next.fresh!.buildings, 2);
});

// --- When they show ---

test('every kind of fault has an hour at which it shows itself, and nothing is known before', () => {
  assert.deepEqual(Object.fromEntries(KINDS.map((k) => [k, S.faults[k].shows])), { ride: 2, late: 1, check: 2, noshow: 0, water: 1, readers: 0, generator: 11 });
  for (const kind of KINDS) {
    const before = hours(shake([fault(kind)]), 0, S.faults[kind].shows), f = before.faults[0]!;
    assert.equal(f.shown, false, kind); assert.equal(f.known, false, kind); assert.equal(f.fixed, null, kind);
    assert.equal(hours(before, S.faults[kind].shows, S.faults[kind].shows + 1).faults[0]!.shown, true, kind);
  }
});
test('no crew can start on a fault before it has shown itself, and it costs nothing until then', () => {
  for (const kind of finite) {
    const at = S.faults[kind].shows, x = shake([fault(kind)]);
    const early = hours(x, 0, at); assert.equal(early.faults[0]!.work, x.faults[0]!.work, kind); assert.equal(early.faults[0]!.started, false);
    const y = structuredClone(x); for (let h = 0; h < at; h++) assert.equal(playFaults(y, 0, h, 63).active.length, 0, kind);
    assert.equal(playFaults(y, 0, at, 63).active.length, 1, kind);
    assert.equal(y.faults[0]!.work, x.faults[0]!.work - 1, kind);
  }
});
test('a fault stops costing the hour after its repair is done', () => {
  const x = shake([fault('water', 0, { work: 2 })]), at = S.faults.water.shows;
  assert.deepEqual([at, at + 1, at + 2].map((h) => playFaults(x, 0, h, 63).water.length), [1, 1, 0]);
  assert.deepEqual(x.faults[0]!.fixed, { day: 0, hour: at + 2 });
});
test('one crew that starts at once takes the decided hours over each repair', () => {
  const [least, most] = S.faults.generator.hours;
  for (const [kind, work] of [['ride', 5], ['check', 3], ['water', 5], ['readers', 3], ['generator', 3], ['generator', 6]] as const) {
    const x = shake([fault(kind, 0, { hour: 0, work })]); let h = 0;
    while (isOpenFault(x.faults[0]!)) playFaults(x, 0, h++, 63);
    assert.equal(h, work, kind);
  }
  const drawn = seeds(300).flatMap((k) => drawFaults(fair({}, k)));
  for (const kind of finite) assert.deepEqual([...new Set(drawn.filter((f) => f.kind === kind).map((f) => f.work))].sort(), kind === 'generator' ? [3, 4, 5, 6] : [S.faults[kind].hours[0]], kind);
  assert.deepEqual([least, most], [3, 6]);
});
test('a late stand opens at 1 p.m. on its own', () => {
  const x = shake([fault('late')], { plan: { crews: false } });
  const stands = Array.from({ length: 14 }, (_, h) => playFaults(x, 0, h, 63).stands);
  assert.deepEqual(stands.map((n) => n > 0), Array.from({ length: 14 }, (_, h) => h >= 1 && h < 4));
  assert.ok(!isOpenFault(x.faults[0]!));
});
test('a no-show leaves one department 15% short until night, or until the call-in bonus is paid', () => {
  const x = shake([fault('noshow', 0, { dept: 'sanitation' })]), all = Array.from({ length: 14 }, (_, h) => playFaults(x, 0, h, 63).short);
  assert.ok(all.every((s) => Math.abs(s.sanitation - 0.85) < 1e-9 && s.gate === 1 && s.maintenance === 1));
  assert.ok(!isOpenFault(atNight(x, 0, 63).faults[0]!), 'gone by the next morning');
  const paid = shake([fault('noshow')], { plan: { callIn: true } });
  near(playFaults(paid, 0, 0, 63).short.gate, 0.85); near(playFaults(paid, 0, 1, 63).short.gate, 1);
  assert.equal(paid.spent.callIn, S.callIn);
});

// --- Crews ---

test('a run-down fair starts with one crew, and more maintenance staff make more', () => {
  const people = (s: FairState, level: number) => T.staff.maintenance * level * (T.site.staffFloor + (1 - T.site.staffFloor) * s.crowdIndex);
  assert.equal(crewsFrom(people(fair(), 1)), 1); assert.equal(crewsFrom(90), 2); assert.equal(crewsFrom(135), 3); assert.equal(crewsFrom(20), 1); assert.equal(crewsFrom(0), 0);
});
test('one crew works on one fault at a time', () => {
  const x = shake([fault('water', 0, { hour: 0, work: 2 }), fault('water', 1, { hour: 0, work: 2 }), fault('readers', 2, { hour: 0, work: 1 })]);
  const works = [0, 1, 2, 3, 4].map((h) => { playFaults(x, 0, h, 63); return x.faults.map((f) => f.work); });
  assert.deepEqual(works, [[1, 2, 1], [0, 2, 1], [0, 1, 1], [0, 0, 1], [0, 0, 0]]);
  const two = shake([fault('water', 0, { hour: 0, work: 2 }), fault('water', 1, { hour: 0, work: 2 })]); playFaults(two, 0, 0, 90);
  assert.deepEqual(two.faults.map((f) => f.work), [1, 1], 'two crews, two faults');
  const one = shake([fault('water', 0, { hour: 0, work: 2 })]); playFaults(one, 0, 0, 180);
  assert.equal(one.faults[0]!.work, 1, 'a second crew does not speed up one fault');
});
test('each trade does its own work: an inspector for rides, cleaners for a failed check', () => {
  const x = shake([fault('ride', 0, { work: 2 }), fault('check', 1, { work: 1 }), fault('water', 2, { work: 2 })]), at = 2;
  playFaults(x, 0, 1, 63); playFaults(x, 0, at, 63);
  assert.deepEqual(x.faults.map((f) => f.work), [1, 0, 0]);
});
test('the player can put a fault first, and change it while the day runs', () => {
  const s = fair(), p = plan({});
  let d = openDay(s, p, { ...beginSeason(s, p), shake: shake([fault('water', 0, { hour: 0, work: 3 }), fault('readers', 1, { work: 1 })]) });
  d = advanceHour(d); assert.equal(d.now.shake!.faults[0]!.work, 2);
  d = advanceHour(d, { faults: { first: [1] } }); assert.deepEqual(d.now.shake!.faults.map((f) => f.work), [2, 0]);
  d = advanceHour(d); assert.equal(d.now.shake!.faults[0]!.work, 1);
});
test('a manager who ignores the list fixes nothing', () => {
  const x = shake(finite.map((k, i) => fault(k, i)), { plan: { crews: false } });
  assert.ok(hours(x, 0, 14).faults.every((f) => f.fixed === null));
});
test('overtime on Wednesday night gives each crew four more hours for $4,000, and only when something is left', () => {
  const x = shake([fault('water', 0, { shown: true, work: 3 }), fault('water', 1, { shown: true, work: 3 }), fault('ride', 2, { shown: true, work: 2 })], { overtime: true });
  const after = atNight(x, 0, 63);
  assert.deepEqual(after.faults.slice(0, 3).map((f) => f.work), [0, 2, 0]); assert.equal(after.spent.overtime, 4000);
  assert.equal(atNight({ ...x, overtime: false }, 0, 63).faults[0]!.work, 3);
  assert.equal(atNight(x, 1, 63).spent.overtime, 0, 'Wednesday only');
  assert.equal(atNight({ ...x, faults: [] }, 0, 63).spent.overtime, 0);
  assert.equal(atNight({ ...x, faults: [fault('water')] }, 0, 63).spent.overtime, 0, 'nobody pays for a fault that has not shown itself');
});

// --- A second fault, and Friday ---

test('an open fault sets off a second of its kind on 30% of nights, once at most, and a fixed one never does', () => {
  let n = 0;
  for (const s of seeds(2000)) { const f = secondFault(fault('water', 3), 0, s, 9); if (f) { n++; assert.equal(f.kind, 'water'); assert.equal(f.day, 1); assert.equal(f.from, 3); assert.equal(f.shown, false); } }
  near(n / 2000, 0.3, 0.03);
  const hit = seeds(50).find((s) => secondFault(fault('water', 0), 0, s, 1))!;
  const x = atNight(shake([fault('water', 0, { shown: true })], { seed: hit }), 0, 63);
  assert.equal(x.faults.length, 2);
  assert.equal(atNight(x, 1, 63).faults.filter((f) => f.from === 0).length, 1);
  assert.equal(atNight(shake([fault('water', 0, { shown: true, fixed: { day: 0, hour: 4 } })], { seed: hit }), 0, 63).faults.length, 1);
});
test('a fault open at 9:00 on Friday stays the weekend at double the cost, and no crew works on it', () => {
  const x = atOpening(shake([fault('ride', 0, { shown: true }), fault('check', 1, { shown: true })]), 2);
  assert.equal(x.clean, false); assert.equal(x.openFriday, 2);
  const wed = playFaults(shake([fault('ride', 0, { shown: true }), fault('check', 1, { shown: true })]), 0, 5, 63), fri = playFaults(x, 2, 5, 63);
  near(fri.rides, 2 * wed.rides); near(fri.stands, 2 * wed.stands);
  assert.ok(hours(x, 0, 14, 3).faults.every((f) => f.fixed === null));
  assert.equal(atOpening(x, 5).faults.filter(isOpenFault).length, 0, 'gone on Monday');
});
test('each open fault takes half a point off Saturday and Sunday, and a clean list adds one', () => {
  const s = fair(), p = plan({ crews: false }), dirty = played(s, p, shake([fault('ride', 0), fault('check', 1)], { plan: { crews: false }, seed: 0 })), clean = played(s, p, shake([]));
  const line = (r: typeof dirty) => r.days.map((d) => d.satisfactionLines.faults ?? 0);
  assert.deepEqual(line(clean), [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0]);
  const open = dirty.days.map((d) => d.shakedown!.open);
  assert.ok(open[3]! >= 2); assert.deepEqual(line(dirty).slice(2, 6), [0, -0.5 * open[3]!, -0.5 * open[4]!, 0]);
  assert.equal(dirty.shakedown!.clean, false); assert.equal(clean.shakedown!.clean, true);
});
test('a clean weekend adds 0.005 to the name at the end of the season', () => {
  const s = fair({ reputation: 1 }), p = plan(), r = simulateSeason(s, p), name = (clean: boolean) => winter(s, { ...r, shakedown: { ...r.shakedown!, clean } }, p, []).state.reputation;
  near(name(true) - name(false), 0.005);
});

// --- The walk-through ---

test('the walk-through is for the second season on, costs its price and finds about its share of what can be found', () => {
  const p = plan({ walk: true }), first = openShakedown(fair(), p);
  assert.equal(first.spent.walk, 0); assert.ok(first.faults.every((f) => !f.known));
  let found = 0, could = 0;
  for (const s of seeds(300)) {
    const x = openShakedown(fair({ year: 2 }, s), p); assert.equal(x.spent.walk, S.walk.price);
    for (const f of x.faults) { if (S.faults[f.kind].early) { could++; if (f.known) found++; } else assert.equal(f.known, false, `${f.kind} cannot be found on Tuesday`); }
  }
  near(found / could, S.walk.share, 0.03);
});
test('what the walk-through finds can be worked on before 9:00, and a fault fixed by then never meets a guest', () => {
  const p = plan({ walk: true }), s = fair({ year: 2 }), before = drawFaults(s), x = openShakedown(s, p);
  const used = x.faults.reduce((a, f, i) => a + (S.faults[f.kind].trade === 'maintenance' ? before[i]!.work - f.work : 0), 0);
  assert.ok(used <= S.walk.hours * crewsFrom(63));
  assert.ok(x.faults.every((f) => f.known || f.work === before.find((b) => b.id === f.id)!.work));
  const some = seeds(60).map((k) => openShakedown(fair({ year: 2 }, k), p)).flatMap((y) => hours(y, 0, 14).faults).filter((f) => f.fixed?.day === -1);
  assert.ok(some.length > 10); assert.ok(some.every((f) => !f.shown));
  const known = shake([fault('generator', 0, { known: true, work: 2 })]); playFaults(known, 0, 0, 63);
  assert.equal(known.faults[0]!.work, 1, 'a known fault can be worked on before its hour');
});

// --- The inspection ---

test('a ride inspection is open to any season, is paid by the ride, and leaves no ride waiting for a sign-off', () => {
  const p = plan({ inspection: true });
  for (const year of [1, 2]) for (const k of seeds(40)) {
    const s = fair({ year }, k), x = openShakedown(s, p);
    assert.equal(x.spent.inspection, inspectionPrice(s)); assert.equal(inspectionPrice(s), S.inspection.perRide * s.rides.length);
    assert.ok(x.faults.filter((f) => f.kind === 'ride').every((f) => f.fixed?.day === -1));
    assert.deepEqual(x.faults.filter((f) => f.kind !== 'ride'), openShakedown(s, plan()).faults.filter((f) => f.kind !== 'ride'));
  }
});
test('an inspected ride breaks down less often through the first weekend and as usual after it', () => {
  const s = fair(), run = (inspection: boolean) => { const p = plan({ inspection }), season = beginSeason(s, p); return [0, 4, 5].map((d) => openDay(s, p, { ...season, days: Array(d).fill(null) }).inputs.downtime); };
  const [a, b] = [run(true), run(false)];
  near(a[0]! / b[0]!, 1 - S.inspection.fewer); near(a[1]! / b[1]!, 1 - S.inspection.fewer); near(a[2]!, b[2]!);
});

// --- Money and guests ---

test('every dollar paid is on the shakedown cost line, and the books add up', () => {
  for (const seed of seeds(6)) {
    const s = fair({ year: 2, fresh: { rides: 2, stands: 8, buildings: 0 } }, seed), r = simulateSeason(s, plan({ overtime: true, callIn: true, walk: true, inspection: true })), c = r.shakedown!.spent;
    near(r.costs.shakedown!, c.overtime + c.callIn + c.walk + c.inspection + c.cover + c.portables, 1e-6);
    near(r.days.reduce((a, d) => a + d.shakedown!.cost, 0), r.costs.shakedown! - c.walk - c.inspection, 1e-6);
    near(r.net, r.totalRevenue - r.totalCost, 1e-6); near(r.totalCost, Object.values(r.costs).reduce((a, b) => a + b!, 0), 1e-6);
    assert.ok(r.days.every((d) => Number.isFinite(d.visitors) && Number.isFinite(d.satisfaction) && Number.isFinite(d.contribution)));
  }
});
test('faults never read or change who the guests are', () => {
  // Arrivals by group on opening day, with and without a full list. The first hour is before anyone could leave over a fault.
  const s = fair(), p = plan({ crews: false }), a = played(s, p, shake(KINDS.map((k, i) => fault(k, i)), { plan: { crews: false } })), b = played(s, p, shake([]));
  a.days[0]!.bySegment.forEach((n, i) => near(n, b.days[0]!.bySegment[i]!, 1e-6));
});
test('faults take something: a day with every fault earns less than the same day with none', () => {
  const s = fair(), p = plan({ crews: false });
  const a = played(s, p, shake(KINDS.map((k, i) => fault(k, i)), { plan: { crews: false } })), b = played(s, p, shake([]));
  for (const d of [0, 1, 2, 3, 4]) assert.ok(a.days[d]!.contribution < b.days[d]!.contribution, `day ${d}`);
});

// --- Three faults with a cost of their own ---

test('dead card readers let some guests in unpaid, a dry restroom needs portable units, and agency workers fill in for a no-show', () => {
  const hour = (kind: FaultKind, day = 0) => { const x = shake([fault(kind, 0, { shown: true, work: 9 })], { plan: { crews: false } }); return { out: playFaults(x, day, 3, 63), x }; };
  assert.equal(hour('water').x.spent.portables, S.portables); assert.equal(hour('water', 3).x.spent.portables, 2 * S.portables, 'double on the weekend');
  near(hour('noshow').x.spent.cover, S.cover); near(hour('noshow').x.faults[0]!.lately, S.cover);
  assert.equal(hour('readers').out.readers, 1);
  const s = fair(), p = plan({ crews: false }), gate = (faults: Fault[]) => played(s, p, shake(faults, { plan: { crews: false } })).days[0]!, a = gate([fault('readers')]), b = gate([]);
  near(a.visitors, b.visitors, 1e-6); assert.ok(a.gate < b.gate);
  near(b.gate - a.gate, a.shakedown!.faults[0]!.cost, 0.03 * (b.gate - a.gate));
});
test('each of the three costs $1,500 to $5,000 on opening Wednesday when nobody does anything, and what is left costs more over the weekend', () => {
  for (const kind of ['readers', 'water', 'noshow'] as const) {
    let wed = 0, weekend = 0;
    for (const k of seeds(12)) {
      const s = fair({}, k), p = plan({ crews: false }), run = (f: Fault[]) => played(s, p, shake(f, { plan: { crews: false } })).days.map((d) => d.contribution), a = run([]), b = run([fault(kind, 0, { from: 0 })]);
      wed += (a[0]! - b[0]!) / 12; weekend += [2, 3, 4].reduce((n, d) => n + a[d]! - b[d]!, 0) / 12;
    }
    assert.ok(wed >= 1500 && wed <= 5000, `${kind} ${wed}`);
    if (kind !== 'noshow') assert.ok(weekend > wed, `${kind} ${weekend}`);
  }
});
test('staff moved into a short department take the place of agency workers, and a department the player thinned out himself brings none', () => {
  const cost = (gate: number, dept: 'gate' | 'sanitation' = 'gate') => { const x = shake([fault('noshow', 0, { dept })]); playFaults(x, 0, 0, 63, { gate, sanitation: 1, maintenance: 1 }); return x.spent.cover; };
  near(cost(1), S.cover); near(cost(1 / (1 - S.short)), 0); assert.ok(cost(1.05) > 0 && cost(1.05) < S.cover); near(cost(0.5, 'sanitation'), S.cover);
  const s = fair(), p = plan(), day = openDay(s, p, { ...beginSeason(s, p), shake: shake([fault('noshow')]) });
  const helped = advanceHour(day, { moveStaff: [{ from: 'sanitation', to: 'gate', people: 60 }] }); assert.equal(helped.now.shake!.spent.cover, 0);
});

// --- What a list of faults may show, and what it can order ---

/** A day of season one that opens with these faults. */
const dayWith = (faults: Fault[], p = plan({}), s = fair(), more: Partial<Shakedown> = {}): DayState => openDay(s, p, { ...beginSeason(s, p), shake: shake(faults, more) });
const step = (d: DayState, n: number, change?: HourChange): DayState => { for (let i = 0; i < n; i++) d = advanceHour(d, i === 0 ? change : undefined); return d; };

test('there is no board while the shakedown is off, and reading one changes nothing', () => {
  const s = newFair(1), p = defaultPolicy('rundown'); assert.equal(faultBoard(openDay(s, p, beginSeason(s, p))), null);
  const d = step(openDay(fair(), plan(), beginSeason(fair(), plan())), 4), before = structuredClone(d);
  faultBoard(d, { overtime: true, first: [0], send: [1] }); assert.deepEqual(d, before); assert.deepEqual(faultBoard(d), faultBoard(JSON.parse(JSON.stringify(d))));
});
test('a board shows a fault once it has turned up and never says a word about the rest', () => {
  for (const k of seeds(20)) {
    const s = fair({}, k); let d = openDay(s, plan(), beginSeason(s, plan()));
    assert.deepEqual(faultBoard(d)!.faults, []);
    while (!dayOver(d)) {
      d = advanceHour(d);
      const b = faultBoard(d)!, up = d.now.shake!.faults.filter((f) => f.shown);
      assert.deepEqual(b.faults.map((f) => f.id).sort(), up.map((f) => f.id).sort());
      // Without the hidden ones the board reads the same.
      assert.deepEqual(faultBoard({ ...d, now: { ...d.now, shake: { ...d.now.shake!, faults: up } } }), b);
      for (const f of b.faults) { assert.ok(f.done.day >= -1 && f.done.day <= 5); assert.ok(f.zone === null || (f.zone >= 0 && f.zone < 6)); assert.equal(f.zone === null, f.kind === 'noshow'); }
    }
  }
});
test('the board says which crew is on which fault, and when each fault will be done, and it comes true', () => {
  const list = [fault('water', 0, { hour: 0, work: 3 }), fault('readers', 1, { work: 2 }), fault('ride', 2, { hour: 0, work: 5 }), fault('late', 3, { hour: 0 }), fault('noshow', 4), fault('generator', 5, { hour: 0, work: 6 }), fault('water', 6, { hour: 0, work: 9 })];
  let d = step(dayWith(list), 1); const b = faultBoard(d)!;
  assert.deepEqual(b.crews.map((c) => [c.trade, c.fault]), [['maintenance', 0], ['cleaning', null], ['inspector', 2]]);
  assert.deepEqual(Object.fromEntries(b.faults.map((f) => [f.id, f.state])), { 0: 'working', 1: 'waiting', 2: 'working', 3: 'alone', 4: 'alone', 5: 'waiting', 6: 'waiting' });
  assert.deepEqual(b.faults.find((f) => f.id === 3)!.done, { day: 0, hour: S.lateOpens }); assert.deepEqual(b.faults.find((f) => f.id === 4)!.done, { day: 0, hour: 14 });
  // Seeded so that no second fault turns up in the two nights.
  const s = fair(), p = plan({}); let season: SeasonState = { ...beginSeason(s, p), shake: d.now.shake! };
  const quiet = seeds(500).find((k) => [0, 1].every((n) => list.every((f) => secondFault(f, n, k, 9) === null)))!;
  season.shake = { ...season.shake!, seed: quiet }; d = { ...d, now: { ...d.now, shake: season.shake } };
  while (!dayOver(d)) { const c = faultBoard(d)!; d = advanceHour(d); for (const w of c.crews) if (w.fault !== null) assert.ok(d.now.shake!.faults[w.fault]!.started); }
  season = closeDay(season, d); while (season.days.length < 5) { let e = openDay(s, p, season); while (!dayOver(e)) e = advanceHour(e); season = closeDay(season, e); }
  assert.deepEqual(b.faults.map((f) => [f.id, f.done]).sort(), season.shake!.faults.map((f) => [f.id, f.fixed]).sort());
});
test('crews on the board follow the staff, and rest over the weekend', () => {
  const s = fair(), p = plan({}), d = step(dayWith([fault('water', 0, { hour: 0 }), fault('water', 1, { hour: 0 })]), 1);
  const more = advanceHour(d, { moveStaff: [{ from: 'sanitation', to: 'maintenance', people: 60 }] });
  assert.deepEqual(faultBoard(more)!.crews.filter((c) => c.trade === 'maintenance').map((c) => c.fault), [0, 1]);
  let season: SeasonState = { ...beginSeason(s, p), shake: shake([fault('water', 0, { hour: 0, work: 99 })]) };
  while (season.days.length < 2) { let e = openDay(s, p, season); while (!dayOver(e)) e = advanceHour(e); season = closeDay(season, e); }
  const b = faultBoard(openDay(s, p, season))!; assert.equal(b.weekend, true); assert.equal(b.clean, false); assert.ok(b.crews.every((c) => c.fault === null)); assert.deepEqual(b.faults[0]!.done, { day: 5, hour: 0 });
});
test('an order takes hold in the next hour, costs what it should and lands on the shakedown line', () => {
  const at = step(dayWith([fault('water', 0, { hour: 0, work: 5 }), fault('readers', 1, { work: 3 }), fault('noshow', 2)]), 1);
  assert.deepEqual(faultBoard(at)!.callIn, { price: S.callIn, can: [2] });
  assert.equal(faultBoard(at, { send: [1] })!.crews[0]!.fault, 1, 'a look before the order');
  const sent = advanceHour(at, { faults: { send: [1], callIn: [2], overtime: true } }), b = faultBoard(sent)!;
  assert.deepEqual(sent.now.shake!.faults.map((f) => f.work), [4, 2, 0]); assert.equal(sent.now.shake!.spent.callIn, S.callIn); assert.deepEqual(b.callIn.can, []); assert.equal(b.overtime.booked, true); assert.equal(b.overtime.can, true);
  near(sent.now.shake!.spent.cover, 2 * S.cover, 1e-9); near(advanceHour(sent).now.shake!.spent.cover, 2 * S.cover, 1e-9);
  const over = step(sent, 12); assert.equal(faultBoard(over)!.overtime.can, false); assert.equal(over.now.shake!.spent.overtime, 0, 'paid at night');
  const called = faultBoard(at, { callIn: [2] })!.faults.find((f) => f.id === 2)!; assert.equal(called.state, 'called'); assert.deepEqual(called.done, { day: 0, hour: 2 });
});
test('an order for a fault that has not turned up does nothing, and the bonus is for no-shows only', () => {
  const x = shake([fault('water', 0, { shown: true }), fault('noshow', 1)]); orderFaults(x, { first: [1, 0, 7], send: [1], callIn: [0, 1, 7] });
  assert.deepEqual(x.first, [0]); assert.deepEqual(x.called, []);
});
test('a season played by hand is the season played headless with the same orders written down, hour for hour', () => {
  for (const k of seeds(6)) {
    const s = fair({ year: 2, fresh: { rides: 4, stands: 30, buildings: 2 } }, k), base: ShakedownPlan = { walk: true, inspection: true }, orders: ({ day: number; hour: number } & FaultOrders)[] = [], hourly: DayState[] = [];
    let season = beginSeason(s, plan(base));
    while (season.days.length < 12) {
      let d = openDay(s, plan(base), season);
      while (!dayOver(d)) {
        // A player who takes the newest fault first, pays every bonus and books overtime at three o'clock.
        const b = faultBoard(d)!, open = b.faults.filter((f) => f.state !== 'done').map((f) => f.id), o: FaultOrders = { ...(open.length > 0 ? { first: open.reverse() } : {}), ...(b.callIn.can.length > 0 ? { callIn: b.callIn.can } : {}), ...(b.overtime.can && b.hour === 6 ? { overtime: true } : {}) };
        const some = Object.keys(o).length > 0; if (some) orders.push({ day: b.day, hour: b.hour, ...o });
        d = advanceHour(d, some ? { faults: o } : undefined); hourly.push(d);
      }
      season = closeDay(season, d);
    }
    assert.ok(orders.some((o) => o.overtime));
    const written = plan({ ...base, orders }), clean = (x: DayState) => { const now = structuredClone(x.now); delete now.shake!.plan.orders; return now; };
    let again = beginSeason(s, written), i = 0;
    while (again.days.length < 12) { let d = openDay(s, written, again); while (!dayOver(d)) { d = advanceHour(d); assert.deepEqual(clean(d), clean(hourly[i++]!)); } again = closeDay(again, d); }
    assert.deepEqual(simulateSeason(s, written), finishSeason(s, plan(base), season));
  }
});
test('what the list says a fault costs is close to what the fair is missing', () => {
  for (const [kind, slack] of [['ride', 0.35], ['check', 0.35], ['generator', 0.35], ['water', 0.05]] as const) {
    let told = 0, real = 0;
    for (const k of seeds(12)) {
      const s = fair({}, k), p = plan({ crews: false }), run = (f: Fault[]) => played(s, p, shake(f, { plan: { crews: false } })).days[0]!, a = run([]), b = run([fault(kind, 0, { hour: 0 })]);
      told += b.shakedown!.faults[0]!.cost; real += a.contribution - b.contribution;
    }
    assert.ok(Math.abs(told / real - 1) < slack, `${kind}: ${told / 12} against ${real / 12}`);
  }
});
test('what can be booked before the season follows the rules', () => {
  const at = (year: number, p?: ShakedownPlan, state = fair({ year })) => openingOffers(state, p);
  assert.deepEqual(at(1, { walk: true, inspection: true }), { walk: { price: S.walk.price, from: 2, can: false, booked: false }, inspection: { price: inspectionPrice(fair()), can: true, booked: true } });
  assert.equal(at(2, { walk: true }).walk.booked, true); assert.equal(at(2).walk.can, true); assert.equal(at(2, {}, newFair(1)).inspection.can, false);
  const s = fair({ year: 2 }), p = plan({ walk: true }), b = faultBoard(openDay(s, p, beginSeason(s, p)))!;
  assert.equal(b.walk.booked, true); assert.equal(b.walk.can, false); assert.equal(b.inspection.booked, false); assert.ok(b.faults.every((f) => f.early && f.showed === null));
});

// --- Managers ---

test('the managers start from the balanced one and add one thing each', () => {
  assert.deepEqual(Object.keys(SHAKEDOWN_BOTS), ['nothing', 'ignorer', 'overtime', 'walker', 'inspector', 'all']);
  const s = fair({ year: 2 }), base = THEME_BOTS.balanced.policy(s, null);
  for (const b of Object.values(SHAKEDOWN_BOTS)) { const { shakedown, ...rest } = b.policy(s, null); assert.deepEqual(rest, base); assert.ok(shakedown); }
  assert.deepEqual(SHAKEDOWN_BOTS.all.policy(s, null).shakedown, { overtime: true, callIn: true, walk: true, inspection: true });
  assert.equal(runFair(1, SHAKEDOWN_BOTS.all, 2, fair()).years[0]!.season.shakedown!.spent.walk, 0);
});
