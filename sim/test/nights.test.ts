/** Addendum 11: theft and damage after closing, an hour for the chaperone rule, and a teen curfew. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BOTS, THEME_BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAME_RULES, RULES_BEFORE_NIGHTS, SWITCHES, someSwitches } from '../src/core/balance.ts';
import { advanceHour, dayOver, playThrough } from '../src/core/day.ts';
import { vendorMoods } from '../src/core/mood.ts';
import { NIGHT_KINDS, afterClosing, curfewQuiet, nightChances, shortZones, teenHours } from '../src/core/nights.ts';
import type { Evening } from '../src/core/nights.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { atOpening, faultBoard, openShakedown } from '../src/core/shakedown.ts';
import { grievances, quitOdds, settle } from '../src/core/vendors.ts';
import { notFinite } from '../src/runners/finite.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { DayResult, FairState, NightFind, NightKind, Policy, SeasonResult, StartKind } from '../src/core/types.ts';

const N = T.nights, ON = [...RULES_BEFORE_NIGHTS, 'nights'] as const, STARTS: StartKind[] = ['rundown', 'today'], [SIX, EIGHT, NINE] = N.hours;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (on: boolean, seed = 1, start: StartKind = 'rundown'): FairState => newFair(seed, start, undefined, undefined, undefined, on ? ON : RULES_BEFORE_NIGHTS);
/** The balanced manager's own settings with some share of his night officers and anything else changed. */
const plan = (s: FairState, share = 1, change: Partial<Policy> = {}): Policy => {
  const p = BOTS.balanced.policy(s, null);
  return { ...p, security: { ...p.security, night: p.security.night.map((n) => n * share) }, ...change };
};
const season = (seed: number, share = 1, change: Partial<Policy> = {}, on = true, start: StartKind = 'rundown'): SeasonResult => { const s = fair(on, seed, start); return simulateSeason(s, plan(s, share, change)); };
const evening = (change: Partial<Evening> = {}): Evening => ({ need: [6, 10, 14, 6, 5, 7], have: [6, 10, 14, 6, 5, 7], peak: [5, 5, 5, 5, 5, 5], ...change });
const EMPTY = { lights: false, cameras: false };
const finds = (r: SeasonResult): ({ day: number } & NightFind)[] => r.nights!.finds;
const mean = (n: number, f: (seed: number) => number): number => total(seeds(n).map(f)) / n;

// --- The switch ---

test('the switch is a rule of the game, is off by default in the simulation, and leaves no trace while it is off', () => {
  assert.deepEqual([...ALL_SWITCHES], [...SWITCHES, 'shakedown', 'overcharge', 'nights', 'calendar', 'games', 'todaysGrounds']);
  assert.deepEqual([...GAME_RULES], [...ON, 'calendar', 'games', 'todaysGrounds']);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_NIGHTS]) assert.ok(!(list as readonly string[]).includes('nights'));
  assert.deepEqual([...RULES_BEFORE_NIGHTS], ['costCurve', 'signatureLimit', 'stormClause', 'chaperoneNeedsOfficers', 'rentVacancy', 'shakedown', 'overcharge']);
  assert.ok(!('nights' in someSwitches(true)) && !('nights' in newFair(1).balance)); assert.equal(fair(true).balance.nights, true);
  const s = fair(false), p = plan(s, 0), d = openDay(s, p, beginSeason(s, p)), r = simulateSeason(s, p);
  assert.ok(!('nights' in beginSeason(s, p)) && !('watch' in d.now) && !('mess' in d.now) && !('teens' in d.inputs));
  assert.ok(!('nights' in r) && !('overnight' in r.days[0]!) && r.settlements.every((x) => !('broken' in x)));
  assert.ok(!('brokenLeft' in winter(s, r, p, []).report));
});
test('with the switch off an hour for the chaperone rule and a curfew change nothing', () => {
  for (const start of STARTS) for (const chaperone of [false, true])
    assert.deepEqual(season(2, 0.5, { chaperone, chaperoneHour: NINE, curfew: EIGHT }, false, start), season(2, 0.5, { chaperone }, false, start));
});

// --- The chance ---

test('the chance grows with every officer that is missing, with no cliff, and least at first', () => {
  const at = (cover: number) => total(nightChances(evening({ have: evening().need.map((n) => n * cover) }), EMPTY));
  const steps = Array.from({ length: 21 }, (_, i) => at(1 - i / 20));
  steps.slice(1).forEach((x, i) => { assert.ok(x > steps[i]!); assert.ok(x - steps[i]! < 0.12 * steps.at(-1)!, 'no step takes more than its part'); });
  assert.ok(steps[10]! < 0.5 * steps[20]!, 'half the officers is less than half the trouble of none');
  assert.equal(at(1.5), at(1), 'more than full cover adds nothing');
});
test('a tense evening, and a bigger crowd, make it likelier', () => {
  const thin = { have: evening().need.map((n) => n / 2) }, of = (e: Partial<Evening>) => total(nightChances(evening({ ...thin, ...e }), EMPTY));
  const at = (t: number) => of({ peak: Array(6).fill(t) });
  assert.equal(at(0), at(N.calm)); assert.ok(at(45) > at(N.calm) && at(70) > at(45)); assert.equal(at(70), at(100));
  assert.ok(of({ need: evening().need.map((n) => 2 * n), have: evening().need.map((n) => n) }) > at(5));
});
test('lights and cameras each take a clear share off, and with full cover as well almost nothing is left', () => {
  // Small chances, where a share of the rate is a share of the chance.
  const e = evening({ have: evening().need.map((n) => 0.98 * n) }), at = (lights: boolean, cameras: boolean, x = e) => total(nightChances(x, { lights, cameras }));
  near(at(true, false) / at(false, false), 1 - N.lights, 0.01); near(at(false, true) / at(false, false), 1 - N.cameras, 0.01); near(at(true, true) / at(false, false), (1 - N.lights) * (1 - N.cameras), 0.01);
  assert.ok(at(false, false, evening()) < 0.03); assert.ok(at(true, true, evening()) < 0.01);
});
test('an evening with nobody on duty and no crowd still has a small chance and no broken number', () => {
  const x = nightChances({ need: Array(6).fill(0), have: Array(6).fill(0), peak: Array(6).fill(0) }, EMPTY);
  assert.deepEqual(notFinite(x), []); assert.ok(x.every((c) => c > 0 && c < 0.2));
});

// --- What is found ---

const STANDS = [{ id: 7, hall: false }, { id: 8, hall: false }, { id: 9, hall: true }];
const fairAtNight = (seed: number) => ({ seed, year: 1, stands: STANDS, restrooms: [2, 0, 0, 2, 10, 1], list: true, mess: 0 });
const bad = evening({ have: Array(6).fill(0), peak: Array(6).fill(70) });
test('the same seed, evening and rules always find the same, and fewer officers never find less', () => {
  let more = 0;
  for (const seed of seeds(60)) for (const day of [0, 6, 11]) {
    const all = afterClosing(fairAtNight(seed), day, bad, EMPTY);
    assert.deepEqual(afterClosing(fairAtNight(seed), day, bad, EMPTY), all);
    const half = afterClosing(fairAtNight(seed), day, evening({ have: evening().need.map((n) => n / 2) }), EMPTY);
    assert.ok(half.length <= all.length && all.length <= N.most);
    for (const f of half) { const g = all.find((x) => x.zone === f.zone); if (g) assert.deepEqual(g, f); else assert.equal(all.length, N.most); }
    more += all.length - half.length;
  }
  assert.ok(more > 30);
  assert.ok(seeds(60).some((s) => afterClosing(fairAtNight(s), 0, bad, EMPTY).length === N.most));
});
test('all three kinds turn up, with a place, a price in range and nothing about anybody', () => {
  const all = seeds(300).flatMap((s) => afterClosing(fairAtNight(s), 3, bad, EMPTY));
  for (const kind of NIGHT_KINDS) assert.ok(all.filter((f) => f.kind === kind).length > 60, kind);
  for (const f of all) {
    assert.deepEqual(Object.keys(f).filter((k) => !['zone', 'kind', 'cost', 'stand', 'what', 'where'].includes(k)), []);
    const [lo, hi] = f.kind === 'stand' ? N.stand.loss.map((x) => x * N.stand.share) : f.kind === 'damage' ? N.damage.bill : [N.mess.cost, N.mess.cost];
    assert.ok(f.cost >= lo! && f.cost <= hi!, `${f.kind} ${f.cost}`);
    if (f.kind === 'stand') assert.equal(STANDS.find((v) => v.id === f.stand)!.hall, f.zone >= 4);
    if (f.kind === 'damage') assert.equal(f.what, f.zone === 2 ? 'ride' : 'building');
  }
});
test('a zone with no stand in it has none broken into', () => {
  for (const s of seeds(50)) for (const f of afterClosing({ ...fairAtNight(s), stands: [] }, 3, bad, EMPTY)) assert.notEqual(f.kind, 'stand');
});

// --- What each kind costs ---

const of = (kind: NightKind, r: SeasonResult) => finds(r).filter((f) => f.kind === kind);
test('what was found is on the books once, on the day whose night it was and on the season', () => {
  for (const seed of seeds(8)) {
    const s = fair(true, seed), p = plan(s, 0.3), on = simulateSeason(s, p), all = on.days.flatMap((d) => d.overnight!.finds);
    assert.deepEqual(finds(on).map(({ day, ...f }) => (assert.ok(on.days[day]!.overnight!.finds.some((g) => g.zone === f.zone)), f)), all);
    near(on.nights!.cost, total(all.map((f) => f.cost)), 1e-6);
    near(on.costs.incidents, total(on.days.map((d) => d.incidentCost + d.heatCost)) + on.nights!.cost + (on.accident ? T.midway.accidentCost : 0), 1e-6);
    near(on.net, on.totalRevenue - on.totalCost, 1e-6);
    assert.equal(on.nights!.nights, on.days.filter((d) => d.overnight!.finds.length > 0).length);
  }
});
test('nothing changes before the first night on which something is found, and nobody else has other luck', () => {
  let looked = 0;
  for (const seed of seeds(12)) for (const start of STARTS) {
    const on = season(seed, 1, {}, true, start), off = season(seed, 1, {}, false, start), first = finds(on)[0]?.day ?? 99;
    on.days.forEach((d, i) => {
      const { overnight, ...rest } = d, cost = total(overnight!.finds.map((f) => f.cost));
      if (d.day < first) { assert.deepEqual(rest, off.days[i]); looked++; }
      if (d.day === first) near(rest.contribution + cost, off.days[i]!.contribution, 1e-6);
      assert.equal(d.weather, off.days[i]!.weather);
    });
    assert.deepEqual(on.shakedown!.faults.filter((f) => !f.overnight).map((f) => [f.kind, f.where, f.day]), off.shakedown!.faults.map((f) => [f.kind, f.where, f.day]));
  }
  assert.ok(looked > 60);
});
test('a stand broken into is less happy the same morning and likelier to leave in the winter', () => {
  const r = seeds(40).map((k) => ({ k, r: season(k, 0) })).find((x) => of('stand', x.r).some((f) => f.day < 6))!, s = fair(true, r.k), p = plan(s, 0), f = finds(r.r).find((x) => x.kind === 'stand')!;
  const books = r.r.settlements.find((x) => x.id === f.stand)!; assert.ok(books.broken! >= 1);
  assert.equal(settle(s, p, r.r.days).reduce((n, x) => n + (x.broken ?? 0), 0), of('stand', r.r).length);
  const v = s.vendors.find((x) => x.id === f.stand)!, g = grievances(s, p), odds = (broken: number) => quitOdds(v, p, 0, g, broken).chance;
  near(odds(1) - odds(0), N.stand.leave, 1e-9); assert.equal(odds(0), quitOdds(v, p, 0, g).chance);
  const plain = r.r.days.slice(0, f.day + 1).map((d): DayResult => ({ ...d, overnight: { ...d.overnight!, finds: [] } })), mood = (days: DayResult[]) => vendorMoods(s, p, days).find((m) => m.id === f.stand)!;
  const hurt = mood(r.r.days.slice(0, f.day + 1)), calm = mood(plain);
  assert.ok(hurt.mood <= calm.mood - 100 * N.stand.leave + 1e-6); near(hurt.broken!, calm.mood - hurt.mood, 1e-6); assert.ok(!('broken' in calm));
});
test('the winter report says how many stands left that would have stayed, and nobody else decides otherwise', () => {
  let left = 0, hit = 0;
  for (const seed of seeds(60)) {
    const s = fair(true, seed), p = plan(s, 0), r = simulateSeason(s, p), w = winter(s, r, p, []);
    const calm = winter(s, { ...r, settlements: r.settlements.map(({ broken, ...x }) => x) }, p, []);
    assert.equal(w.report.left - calm.report.left, w.report.brokenLeft!); left += w.report.brokenLeft!; hit += of('stand', r).length;
  }
  assert.ok(left > 0 && left < 0.5 * hit, `${left} of ${hit}`);
});
/** A season with one thing found after a given night. Everything else is as it was. */
const withFind = (seed: number, day: number, find: NightFind, share = 1): { r: SeasonResult; before: SeasonResult } => {
  const s = fair(true, seed), p = plan(s, share), play = (extra: NightFind[]) => {
    let x = beginSeason(s, p);
    while (x.days.length < 12) x = closeDay(x, playThrough(openDay(s, p, x)), (d) => (d === day ? extra : []));
    return finishSeason(s, p, x);
  };
  return { r: play([find]), before: play([]) };
};
test('a damaged ride is on the list in the morning and holds rides up until a crew is done, also after opening week', () => {
  for (const day of [6, 9]) {
    const { r, before } = withFind(1, day, { zone: 2, kind: 'damage', cost: 20_000, what: 'ride', where: 0.5 }), f = r.shakedown!.faults.find((x) => x.overnight)!;
    assert.deepEqual([f.kind, f.day, f.hour, f.shown], ['ride', day + 1, 0, true]); assert.deepEqual(f.fixed, { day: day + 1, hour: T.shakedown.faults.ride.hours[0] });
    assert.ok(f.cost > 0 && r.days[day + 1]!.rides < before.days[day + 1]!.rides); near(r.days[day]!.contribution, before.days[day]!.contribution - 20_000, 1e-6);
  }
});
test('a damaged restroom has no water until it is mended, in the zone where it was found', () => {
  const s = fair(true), open = s.restrooms.open;
  for (const zone of [0, 3, 4, 5]) {
    const { r, before } = withFind(1, 6, { zone, kind: 'damage', cost: 15_000, what: 'building', where: 0.5 }), f = r.shakedown!.faults.find((x) => x.overnight)!;
    assert.equal(f.kind, 'water'); assert.ok(open[zone]! > 0); near(r.costs.shakedown! - before.costs.shakedown!, T.shakedown.portables * T.shakedown.faults.water.hours[0], 1e-6);
    let x = beginSeason(s, plan(s)); while (x.days.length < 7) x = closeDay(x, playThrough(openDay(s, plan(s), x)), (d) => (d === 6 ? [{ zone, kind: 'damage', cost: 1, what: 'building', where: 0.5 }] : []));
    const seen = faultBoard(advanceHour(openDay(s, plan(s), x)))!.faults.at(-1)!; assert.equal(seen.zone, zone); assert.equal(seen.overnight, true);
  }
  // Food Row has no restroom, so there is a bill and nothing on the list.
  assert.ok(!withFind(1, 6, { zone: 1, kind: 'damage', cost: 1, what: 'building', where: 0.5 }).r.shakedown!.faults.some((x) => x.overnight));
});
test('the list a player sees says who is on the damage and when it will be done, on any day and also when nobody can do it', () => {
  const ride: NightFind = { zone: 2, kind: 'damage', cost: 1, what: 'ride', where: 0.5 }, pipe: NightFind = { ...ride, zone: 4, what: 'building' };
  const morning = (night: number, find: NightFind, change: Partial<Policy> = {}) => {
    const s = fair(true), p = plan(s, 1, change); let x = beginSeason(s, p);
    while (x.days.length <= night) x = closeDay(x, playThrough(openDay(s, p, x)), (d) => (d === night ? [find] : []));
    const board = faultBoard(advanceHour(openDay(s, p, x)))!; return { board, seen: board.faults.find((f) => f.overnight)!, staff: p.staff };
  };
  for (const night of [4, 6, 9, 10]) for (const find of [ride, pipe]) {
    const { board, seen } = morning(night, find);
    assert.deepEqual(seen.done, { day: night + 1, hour: 5 }); assert.equal(seen.state, 'working'); assert.ok(board.crews.some((c) => c.fault === seen.id));
  }
  assert.deepEqual(morning(1, ride).seen.done, { day: 5, hour: 0 });
  assert.deepEqual(morning(6, ride, { shakedown: { crews: false } }).seen.done, { day: 12, hour: 0 }, 'nobody works on it, so not while the fair is on');
});
test('damage found over the first weekend waits for Monday, but does not take a clean list away', () => {
  const ride: NightFind = { zone: 2, kind: 'damage', cost: 20_000, what: 'ride', where: 0.5 };
  const thursday = withFind(1, 1, ride), sunday = withFind(1, 4, ride);
  assert.equal(thursday.r.shakedown!.clean, thursday.before.shakedown!.clean); assert.equal(thursday.r.shakedown!.openFriday, thursday.before.shakedown!.openFriday);
  assert.deepEqual(thursday.r.shakedown!.faults.find((f) => f.overnight)!.fixed, { day: 5, hour: 0 });
  assert.deepEqual(sunday.r.shakedown!.faults.find((f) => f.overnight)!.fixed, { day: 5, hour: 5 }, 'found on Monday, mended on Monday by a crew');
  const s = fair(true), x = openShakedown(s, plan(s)); assert.equal(atOpening(x, 3), x);
});
test('a mess takes points and cleaners until it is cleared, and a crew with nobody in it never clears it', () => {
  const mess: NightFind = { zone: 1, kind: 'mess', cost: N.mess.cost }, { r, before } = withFind(1, 6, mess);
  const lost = before.days[7]!.satisfactionLines.litter - r.days[7]!.satisfactionLines.litter; assert.ok(lost > 0.05 && lost < N.mess.points, String(lost));
  near(r.days[8]!.satisfaction, before.days[8]!.satisfaction, 0.01);
  const s = fair(true), p = plan(s); p.staff = { ...p.staff, sanitation: 0 };
  let x = beginSeason(s, p); for (let d = 0; d < 9; d++) x = closeDay(x, playThrough(openDay(s, p, x)), (k) => (k === 6 ? [mess] : []));
  assert.equal(x.nights!.mess, N.mess.hours);
});
test('without the list of opening week the bill is still paid', () => {
  for (const seed of seeds(6)) { const s = newFair(seed, 'rundown', undefined, undefined, undefined, ['nights']), r = simulateSeason(s, plan(s, 0)); assert.ok(r.nights!.cost > 0 && !('shakedown' in r)); }
});
test('thinner cover, no lights and no cameras cost more over a season', () => {
  const cost = (share: number, change: Partial<Policy> = {}) => mean(60, (k) => season(k, share, change).nights!.cost);
  const [own, half, none] = [cost(1), cost(0.5), cost(0)]; assert.ok(own < half && half < none, `${own} ${half} ${none}`);
  const lights = cost(0.5, { lights: true }), cameras = cost(0.5, { cameras: true }), both = cost(0.5, { lights: true, cameras: true }); assert.ok(lights < half && cameras < lights && both < cameras);
});

// --- An hour for the chaperone rule ---

test('the two rules at one hour, or the curfew first, leave the curfew alone standing', () => {
  assert.deepEqual(teenHours({ chaperone: true }), { chaperone: SIX, curfew: null }); assert.deepEqual(teenHours({ chaperone: false, chaperoneHour: NINE }), { chaperone: null, curfew: null });
  assert.deepEqual(teenHours({ chaperone: true, chaperoneHour: EIGHT, curfew: NINE }), { chaperone: EIGHT, curfew: NINE });
  for (const h of N.hours) assert.deepEqual(teenHours({ chaperone: true, chaperoneHour: h, curfew: h }), { chaperone: null, curfew: h });
  assert.deepEqual(teenHours({ chaperone: true, chaperoneHour: NINE, curfew: SIX }), { chaperone: null, curfew: SIX });
  assert.throws(() => teenHours({ chaperone: true, chaperoneHour: 10 })); assert.throws(() => teenHours({ chaperone: false, curfew: 13 }));
});
test('the chaperone rule at 6 PM is the rule as it always was, said or left out', () => {
  for (const start of STARTS) for (const seed of seeds(3)) {
    const old = season(seed, 0.5, { chaperone: true }, false, start), now = season(seed, 0.5, { chaperone: true }, true, start), first = finds(now)[0]?.day ?? 99;
    assert.deepEqual(season(seed, 0.5, { chaperone: true, chaperoneHour: SIX }, true, start), now);
    now.days.filter((d) => d.day < first).forEach((d) => { const { overnight, ...rest } = d; assert.deepEqual(rest, old.days[d.day]); }); assert.equal(now.costs.policies, old.costs.policies);
  }
});
/** Averages over seasons with half the officers. */
const facts = (change: Partial<Policy>, n = 40) => {
  const rs = seeds(n).map((k) => season(k, 0.5, change)), avg = (f: (r: SeasonResult) => number) => total(rs.map(f)) / n, days = (f: (d: DayResult) => number) => avg((r) => total(r.days.map(f)));
  return { visitors: days((d) => d.visitors), evening: days((d) => d.eveningCrowd), peak: days((d) => Math.max(...d.peakTension)), late: days((d) => d.lateTension), complaints: days((d) => d.complaints), policies: avg((r) => r.costs.policies), food: avg((r) => r.foodSpend), gate: avg((r) => r.revenue.gate), tickets: avg((r) => r.revenue.concerts), hit: avg((r) => r.reputationHit - total(r.days.map((d) => d.incidentReputation)) - (r.accident ? T.midway.accidentReputation : 0)) };
};
test('a later chaperone hour calms less, sends fewer guests away, brings fewer complaints and costs less, in order', () => {
  const [off, nine, eight, six] = [{}, { chaperone: true, chaperoneHour: NINE }, { chaperone: true, chaperoneHour: EIGHT }, { chaperone: true }].map((c) => facts(c)) as [ReturnType<typeof facts>, ReturnType<typeof facts>, ReturnType<typeof facts>, ReturnType<typeof facts>];
  for (const k of ['peak', 'late', 'visitors', 'evening'] as const) assert.ok(off[k] > nine[k] && nine[k] > eight[k] && eight[k] > six[k], `${k} ${off[k]} ${nine[k]} ${eight[k]} ${six[k]}`);
  for (const k of ['complaints', 'policies'] as const) assert.ok(off[k] < nine[k] && nine[k] < eight[k] && eight[k] < six[k], k);
});

// --- The curfew ---

test('a curfew is calmer than the chaperone rule at the same hour, and takes more in every other way', () => {
  for (const hour of [SIX, NINE]) {
    const c = facts({ chaperone: true, chaperoneHour: hour }), k = facts({ curfew: hour }), off = facts({});
    assert.ok(k.late < c.late && k.peak <= c.peak); for (const x of ['visitors', 'evening', 'food', 'gate', 'tickets'] as const) assert.ok(k[x] < c[x] && k[x] < off[x], `${x} at ${hour}`);
    assert.ok(k.complaints > c.complaints && k.policies > c.policies); near(k.hit, N.curfew.name); near(c.hit, 0);
  }
  assert.ok(N.curfew.complaints > Math.max(...Object.values(T.policies.complaints)));
});
/** The hours of one evening, as they go by. */
const hours = (change: Partial<Policy>, share = 1) => {
  const s = fair(true, 1), p = plan(s, share, change); let d = openDay(s, p, beginSeason(s, p)); const teens: number[] = [];
  while (!dayOver(d)) { d = advanceHour(d); teens.push(d.now.crowd[3]!); }
  return teens;
};
test('with enough officers at the gates no teen is on the grounds from the hour on, and with none nothing happens', () => {
  const at = hours({ curfew: NINE }, 5), none = hours({}, 5);
  assert.deepEqual(at.slice(NINE), [0, 0]); assert.ok(at[NINE - 1]! > 0 && at[NINE - 1]! < none[NINE - 1]!); assert.deepEqual(at.slice(0, 7), none.slice(0, 7), 'concert guests come from 4 PM');
  assert.deepEqual(hours({ curfew: NINE }, 0), hours({}, 0));
  const few = hours({ curfew: NINE }, 0.3); assert.ok(few[NINE]! > 0 && few[NINE]! < hours({}, 0.3)[NINE]!);
});
test('an adult from 6 PM and nobody after 9 PM: each rule does its own part of the evening', () => {
  const both = facts({ chaperone: true, chaperoneHour: SIX, curfew: NINE }), first = facts({ chaperone: true }), last = facts({ curfew: NINE });
  assert.ok(both.late < Math.min(first.late, last.late)); assert.ok(both.visitors < Math.min(first.visitors, last.visitors));
  assert.ok(both.complaints > first.complaints && both.policies > first.policies && both.policies < first.policies + last.policies);
  assert.deepEqual(hours({ chaperone: true, chaperoneHour: SIX, curfew: NINE }, 5).slice(NINE), [0, 0]);
  assert.deepEqual(season(3, 0.5, { chaperone: true, chaperoneHour: NINE, curfew: NINE }), season(3, 0.5, { curfew: NINE }));
});
test('the teen evening event does nothing after the curfew hour, and is still paid for', () => {
  const at = (change: Partial<Policy>) => season(3, 1.5, change), a = at({ curfew: SIX, lateActivity: true }), b = at({ curfew: SIX });
  a.days.forEach((d, i) => assert.deepEqual(d.peakTension, b.days[i]!.peakTension)); near(a.costs.policies - b.costs.policies, 12 * T.policies.activityCostPerNight);
  assert.ok(facts({ curfew: NINE, lateActivity: true }).late < facts({ curfew: NINE }).late, 'before the hour it still helps');
});

// --- The night after a curfew ---

test('a curfew takes a share off the chance of a find: all of its hour\'s share when it is enforced in full, and more from an earlier hour', () => {
  const quiet = (curfew: number, enforced = 1, closed: number = T.calendar.hours) => curfewQuiet({ curfew, enforced }, closed);
  N.hours.forEach((h, i) => { assert.equal(quiet(h), N.curfew.quiet[i]); near(quiet(h, 0.5), N.curfew.quiet[i]! / 2); assert.equal(quiet(h, 0), 0); });
  assert.ok(quiet(SIX) > quiet(EIGHT) && quiet(EIGHT) > quiet(NINE) && quiet(NINE) > 0 && quiet(SIX) < 1);
  assert.equal(curfewQuiet(undefined, 14), 0); assert.equal(quiet(99), 0, 'a chaperone rule of its own hour is no curfew');
  for (const h of N.hours) { assert.equal(quiet(h, 1, h), 0, 'the grounds closed before the curfew began'); assert.equal(quiet(h, 1, h + 1), quiet(h)); }
});
test('that share comes off every zone alike, beside lights and cameras, and brings no other find', () => {
  const thin = evening({ have: evening().need.map((n) => 0.5 * n), peak: [5, 30, 70, 5, 5, 45] }), rate = (e: Evening, kit = EMPTY) => nightChances(e, kit).map((c) => -Math.log(1 - c));
  for (const kit of [EMPTY, { lights: true, cameras: true }]) rate({ ...thin, quiet: 0.6 }, kit).forEach((x, z) => near(x, 0.4 * rate(thin, kit)[z]!));
  assert.deepEqual(rate({ ...thin, quiet: 0 }), rate(thin));
  let fewer = 0;
  for (const seed of seeds(80)) { const all = afterClosing(fairAtNight(seed), 3, thin, EMPTY), left = afterClosing(fairAtNight(seed), 3, { ...thin, quiet: 0.6 }, EMPTY); for (const f of left) assert.ok(all.some((g) => g.zone === f.zone) || all.length === N.most); assert.ok(left.length <= all.length); fewer += all.length - left.length; }
  assert.ok(fewer > 10);
});
test('the night after each evening of a season with a curfew is as quiet as the officers at the gates made it', () => {
  for (const start of STARTS) for (const share of [0.25, 1]) for (const curfew of N.hours) for (const closeHour of [14, 12]) {
    const s = fair(true, 3, start), p = plan(s, share, { curfew, closeHour }); let x = beginSeason(s, p);
    while (x.days.length < 12) {
      const d = playThrough(openDay(s, p, x)), e = { ...d.now.watch!, peak: d.now.peakTension }, any = (quiet: number) => 1 - nightChances({ ...e, quiet }, p).reduce((none, c) => none * (1 - c), 1);
      x = closeDay(x, d); const got = x.days.at(-1)!.overnight!, enforced = d.inputs.teens!.enforced;
      const by = d.now.closeHour > curfew ? N.curfew.quiet[N.hours.indexOf(curfew)]! * enforced : 0;
      near(got.chance, any(by)); if (by > 0) assert.ok(got.chance < any(0)); if (share < 1) assert.ok(enforced < 1);
    }
  }
});
test('with no officers a curfew changes no night and costs its price', () => {
  for (const start of STARTS) for (const seed of seeds(4)) for (const curfew of N.hours) {
    const none = season(seed, 0, {}, true, start), on = season(seed, 0, { curfew }, true, start), part = (14 - curfew) / 5;
    assert.deepEqual(on.days.map((d) => d.overnight), none.days.map((d) => d.overnight)); assert.equal(on.visitors, none.visitors);
    near(none.net - on.net, N.curfew.gateCost * part, 1e-6);
  }
});
test('over a season an earlier curfew leaves fewer finds, and a chaperone rule takes nothing off by itself', () => {
  const found = (change: Partial<Policy>) => mean(80, (k) => season(k, 0.5, change).nights!.nights), [off, nine, eight, six] = [found({}), found({ curfew: NINE }), found({ curfew: EIGHT }), found({ curfew: SIX })] as [number, number, number, number];
  assert.ok(nine < 0.5 * off && eight < nine && six < eight, `${off} ${nine} ${eight} ${six}`);
  assert.ok(found({ chaperone: true, chaperoneHour: NINE }) > 0.8 * off);
});
/** Seasons with no curfew, played by the code as it stood before the curfew reached the night. */
test('a season with no curfew is what it was before a curfew could make a night quieter', () => {
  const out: unknown[] = [];
  for (const start of STARTS) for (const seed of seeds(4)) for (const [share, change] of [[1, {}], [0.5, {}], [0, {}], [0.5, { chaperone: true }], [0.5, { chaperone: true, chaperoneHour: NINE }], [0.5, { lights: true, cameras: true }], [0.5, { curfew: null }]] as [number, Partial<Policy>][]) {
    const r = season(seed, share, change, true, start);
    out.push(r.net, r.satisfaction, r.nights!.cost, r.days.map((d) => [d.contribution, d.overnight!.chance, d.overnight!.cover, d.overnight!.finds]));
  }
  assert.equal(createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 12), '6f27daf73ee1');
});

// --- Which zones were short of officers ---

test('a zone is short by the share of its needed officers who were not there, and a zone with full cover or no crowd is not on the list', () => {
  assert.deepEqual(shortZones(evening()), []);
  assert.deepEqual(shortZones(evening({ need: [6, 10, 0, 6, 5, 8], have: [6, 5, 0, 0, 5, 6] })), [{ zone: 1, share: 0.5 }, { zone: 3, share: 1 }, { zone: 5, share: 0.25 }]);
});
test('a day tells which zones were short that evening, whether or not anything was found', () => {
  let quiet = 0;
  for (const start of STARTS) for (const seed of seeds(3)) {
    // Far more than enough in five zones, and a few on the Midway.
    const s = fair(true, seed, start), p = plan(s); p.security = { ...p.security, night: [500, 500, 3, 500, 500, 500] };
    for (const { overnight: o } of simulateSeason(s, p).days) { assert.deepEqual(o!.short.map((z) => z.zone), [2]); assert.ok(o!.short[0]!.share > 0.3 && o!.short[0]!.share < 1); if (o!.finds.length === 0) quiet++; }
    for (const d of simulateSeason(s, plan(s, 100)).days) assert.deepEqual(d.overnight!.short, []);
    for (const d of simulateSeason(s, plan(s, 0)).days) assert.deepEqual(d.overnight!.short, seeds(6).map((z) => ({ zone: z - 1, share: 1 })));
  }
  assert.ok(quiet > 10);
});
test('the shares add up to the cover of the whole evening, and follow officers who are moved during it', () => {
  const s = fair(true, 2), p = plan(s, 0.6), x = beginSeason(s, p); let a = openDay(s, p, x), b = a;
  while (!dayOver(a)) { a = advanceHour(a); b = advanceHour(b, b.now.hour === 11 ? { officers: [200, 200, 0, 200, 200, 200] } : undefined); }
  for (const d of [a, b]) {
    const { short, cover } = closeDay(x, d).days[0]!.overnight!, { need, have } = d.now.watch!;
    for (const { zone, share } of short) near(share, 1 - have[zone]! / need[zone]!);
    near(total(short.map((z) => z.share * need[z.zone]!)) / total(need), 1 - cover);
  }
  const at = (d: typeof a, zone: number) => closeDay(x, d).days[0]!.overnight!.short.find((z) => z.zone === zone)?.share ?? 0;
  assert.ok(at(b, 2) > at(a, 2) && at(b, 1) < at(a, 1));
});

// --- The season as a game plays it ---

test('a season stepped by the hour gives what the whole season gives, and the state survives JSON', () => {
  for (const start of STARTS) {
    const s = fair(true, 5, start), p = plan(s, 0.4, { chaperone: true, chaperoneHour: EIGHT, curfew: NINE });
    let x = beginSeason(s, p);
    while (x.days.length < x.contexts.length) {
      let d = openDay(s, p, x);
      while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d)));
      x = JSON.parse(JSON.stringify(closeDay(x, d)));
    }
    assert.deepEqual(finishSeason(s, p, x), simulateSeason(s, p));
  }
});
test('officers the player moves in the evening count for the night that follows', () => {
  const s = fair(true, 2), p = plan(s, 0), x = beginSeason(s, p); let a = openDay(s, p, x), b = a;
  while (!dayOver(a)) { a = advanceHour(a); b = advanceHour(b, b.now.hour === 9 ? { officers: [30, 30, 30, 30, 30, 30] } : undefined); }
  assert.ok(closeDay(x, b).days[0]!.overnight!.chance < 0.2 * closeDay(x, a).days[0]!.overnight!.chance);
});
test('nothing breaks with any rule, any officers and any closing hour, at either fair', () => {
  for (const start of STARTS) for (const share of [0, 1]) for (const change of [{ closeHour: 9 }, { closeHour: 9, curfew: EIGHT }, { closeHour: 13, curfew: NINE }, { chaperone: true, chaperoneHour: NINE, curfew: null }, { curfew: SIX, lateActivity: true, bagChecks: true }] as Partial<Policy>[])
    assert.deepEqual(notFinite(season(2, share, change, true, start)), []);
  for (const bot of [BOTS.greedy, THEME_BOTS.balanced]) for (const y of runFair(2, bot, 4, fair(true, 2)).years) assert.deepEqual(notFinite(y.season), []);
  assert.ok(defaultPolicy().curfew === undefined && defaultPolicy().chaperoneHour === undefined);
});
