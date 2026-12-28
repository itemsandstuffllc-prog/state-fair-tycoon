/** Rules from Addendum 2: starts, grades, variety, rides, halls, own stands and sponsors. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { apportion, hallEffect, hallRent, overSaturation, winterBooths } from '../src/core/halls.ts';
import { nextItemAges, newItemBump, spreadIndex, varietyEffect } from '../src/core/items.ts';
import { collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { canRide, lineupIndex, makeLineup, matchedMix, rideMultipliers, smallChildChoice, todayLineup, winterRides } from '../src/core/rides.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { applyWorks, closedLots, lotRepairCost, siteEffects } from '../src/core/site.ts';
import { clutter, openingDeals, sponsorIncome, winterDeals } from '../src/core/sponsors.ts';
import { applicantGrades, needsHookup } from '../src/core/vendors.ts';
import { bunch, liveToday } from '../src/runners/growth.ts';
import { tweak } from '../src/runners/lab.ts';
import type { FairState, Policy } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const calm = (crowd: number, satisfaction: number) => ({ visitors: crowd * T.starts.todayVisitors, satisfaction, incidents: [] as { kind: string; zone: number }[], accident: false });

test('the game starts run-down unless told otherwise', () => {
  const s = newFair(1);
  assert.equal(s.start, 'rundown');
  assert.equal(s.reputation, T.reputation.min);
  assert.equal(closedLots(s), 67);
  assert.ok(s.vendors.filter((v) => v.tier === 'popup').length / s.vendors.length >= 0.6);
  assert.ok(s.vendors.every((v) => !needsHookup(v.tier)));
  assert.equal(sum(s.booths), T.halls.booths[0]);
  assert.equal(s.loan.balance, newFair(1, 'today').loan.balance);
});

test('today is neutral: switching the systems on changes nothing in season one', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const p = defaultPolicy();
    const off = simulateSeason(newFair(seed, 'today'), p), on = simulateSeason(newFair(seed, 'today', true, false, false), p);
    near(on.net, off.net, 1e-9); near(on.visitors, off.visitors, 1e-9); near(on.satisfaction, off.satisfaction, 1e-9); near(on.foodSpend, off.foodSpend, 1e-9);
  }
});

/** Visitors, net and cash by season for seeds 1 and 2, taken from the code as committed before Addendum 2. */
const FROZEN = { baseline: [[1088699, 1426895, 1525982], [986750, -204922, 820147], [1045382, 790591, 1109825], [689893, -3449399, 0], [1041380, 629462, 629462]], balanced: [[1045422, 1398311, 1497398], [1023813, 1237828, 943411], [1015791, 998089, 1681500], [1037865, 1509213, 1840713], [1044336, 1425284, 2365997]] };
test('today matches results frozen before Addendum 2 was built', () => {
  const run = (seed: number, bot: keyof typeof BOTS) => runFair(seed, BOTS[bot], 5, newFair(seed, 'today')).years.map((y) => [Math.round(y.season.visitors), Math.round(y.season.net), Math.round(y.cash)]);
  assert.deepEqual(run(1, 'baseline'), FROZEN.baseline);
  assert.deepEqual(run(2, 'balanced'), FROZEN.balanced);
});

const mixed: Policy[] = [
  defaultPolicy('rundown'),
  tweak((p) => { p.ownStands = 6; p.ownStandPrice = 0.3; p.boothRent = 1.4; p.sponsorAssets = T.sponsors.assets.map((a) => a.id); p.sponsorYears = 3; }),
  tweak((p) => { p.commission = 0.3; p.rideMix = [1, 0, 0]; p.boothMix = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0]; p.replacePopups = true; p.favorVariety = true; p.rvHookups = 0; }),
  tweak((p) => { p.ownStands = 3; p.ownStandPrice = 0; }),
];

test('money conserves with own stands and sponsors, in both starts', () => {
  for (const p of mixed) for (const make of [(s: number) => newFair(s), (s: number) => newFair(s, 'today', true)]) for (let seed = 1; seed <= 8; seed++) {
    let state = make(seed);
    for (let y = 0; y < 4; y++) {
      const s = simulateSeason(state, p);
      near(s.foodSpend, sum(s.settlements.map((v) => v.gross)) + s.revenue.ownStands);
      near(sum(s.settlements.map((v) => v.gross)), sum(s.settlements.map((v) => v.take + v.commission)));
      near(s.revenue.foodCommission, sum(s.days.map((d) => d.foodCommission)));
      near(s.revenue.sponsorship, sponsorIncome(state.deals));
      near(s.net, sum(Object.values(s.revenue)) - sum(Object.values(s.costs)));
      for (const x of [...Object.values(s.revenue), ...Object.values(s.costs), ...s.days.flatMap((d) => [...d.hourlyCrowd, d.visitors, d.rides, d.ownSales, d.ownCost])]) assert.ok(Number.isFinite(x) && x >= 0, String(x));
      const w = winter(state, s, p, []).state;
      assert.ok(w.vendors.length <= sum(Object.values(w.lots)) - p.ownStands, 'every stand has a lot');
      assert.ok(sum(w.booths) <= T.halls.booths[w.hallStage]!);
      state = w;
    }
  }
});

test('repairs cost exactly what they say and cash balances through a rebuild', () => {
  const s = { ...newFair(3), cash: 1_000_000 };
  const cost = lotRepairCost(s, 10) + 60_000;
  const after = applyWorks(s, { lots: 10, projects: ['dairy', 'hall2'] }); // hall2 cannot start before hall1
  near(after.cash, s.cash - cost);
  assert.equal(closedLots(after), 57);
  assert.equal(after.hallStage, 0);
  near(after.landmarks, s.landmarks + 0.2);
  for (let seed = 1; seed <= 30; seed++) {
    const state = newFair(seed);
    const p = BOTS.balanced.policy(state, null), season = simulateSeason(state, p), paid = collectLoan(state, season, p);
    if (paid.missed) continue;
    const works = BOTS.balanced.works!(paid.state, season);
    const next = winter(paid.state, season, p, [], works).state;
    near(next.cash, state.cash + season.net - paid.paid - (paid.state.cash - applyWorks(paid.state, works).cash));
  }
});

test('same seed gives the same run from the run-down start', () => {
  assert.deepEqual(runFair(11, BOTS.balanced, 6), runFair(11, BOTS.balanced, 6));
  assert.notDeepEqual(runFair(11, BOTS.balanced, 6), runFair(12, BOTS.balanced, 6));
});

test('grades: a step up takes two good seasons, one step at a time, and needs a hookup from grade 3', () => {
  const p = tweak((q) => { q.rvHookups = 0; });
  let state = newFair(5);
  const grade = { popup: 1, local: 2, established: 3, iconic: 4 };
  const start = new Map(state.vendors.map((v) => [v.id, grade[v.tier]]));
  for (let y = 1; y <= 3; y++) {
    state = winter(state, simulateSeason(state, p), p, []).state;
    for (const v of state.vendors) if (start.has(v.id)) {
      if (y === 1) assert.equal(grade[v.tier], start.get(v.id));
      assert.ok(grade[v.tier] <= 2, 'no hookups, so nobody passes grade 2');
      assert.ok(grade[v.tier] - start.get(v.id)! <= 1);
    }
  }
});

test('grades: better applicants with reputation, worse with commission', () => {
  const mean = (g: number[]) => sum(g.map((x, i) => x * (i + 1)));
  near(sum(applicantGrades(0.9, 0.15, 1)), 1);
  assert.ok(mean(applicantGrades(1, 0.15, 1)) > mean(applicantGrades(0.8, 0.15, 1)));
  assert.ok(mean(applicantGrades(0.9, 0.25, 1)) < mean(applicantGrades(0.9, 0.15, 1)));
  assert.ok(mean(applicantGrades(0.9, 0.15, 1.5)) > mean(applicantGrades(0.9, 0.15, 1)));
});

test('variety: an even spread is best, bunching costs, and new items fade', () => {
  near(spreadIndex([5, 5, 5, 5], 4), 1);
  assert.ok(spreadIndex([20, 0, 0, 0], 4) < spreadIndex([10, 10, 0, 0], 4) && spreadIndex([10, 10, 0, 0], 4) < 1);
  assert.ok(newItemBump(0) > newItemBump(1) && newItemBump(1) > newItemBump(3) && newItemBump(99) === 0 && newItemBump(-1) === 0);
  const s = liveToday(1), b = liveToday(1, bunch);
  assert.ok(varietyEffect(b).offer < varietyEffect(s).offer);
  assert.deepEqual(nextItemAges([99, -1], [{ ...s.vendors[0]!, item: 1 }]), [-1, 0]);
});

test('rides: heights decide who rides, copies and age draw less', () => {
  assert.equal(todayLineup().length, 55);
  near(lineupIndex(todayLineup()), 1);
  assert.ok(!canRide({ min: 48, max: 99 }, 40) && canRide({ min: 36, max: 54 }, 40) && !canRide({ min: 36, max: 54 }, 64));
  const base = makeLineup([24, 14, 17], 7), old = makeLineup([24, 14, 17], 17), dup = makeLineup([24, 14, 17], 7, 20), tall = makeLineup([45, 8, 2], 7);
  assert.ok(lineupIndex(old) < lineupIndex(base) && lineupIndex(dup) < lineupIndex(base));
  assert.ok(smallChildChoice(tall) < 0.9 && rideMultipliers(tall)[0]! < rideMultipliers(base)[0]! && rideMultipliers(tall)[3]! > rideMultipliers(base)[3]!);
  near(sum(matchedMix()), 1);
  const s = liveToday(1), next = winterRides(s, tweak((p) => { p.rideMix = [0.2, 0.2, 0.6]; }), 2);
  assert.equal(next.length, 55);
  assert.ok(next.filter((r) => r.cls === 2).length > 17);
});

test('halls: the saturation rule is the same for every category', () => {
  const shares = T.halls.categories.map((c) => c.saturation);
  assert.ok(shares.every((x) => x === shares[0]));
  const push = (i: number) => apportion(T.halls.categories.map((_, k) => (k === i ? 9 : 1)), 180);
  const over = T.halls.categories.map((_, i) => overSaturation(push(i)));
  for (const x of over) near(x, over[0]!);
  assert.equal(overSaturation(T.halls.todayMix), 0);
  assert.equal(hallRent(T.halls.todayMix, 1), T.money.indoorBooths * T.money.indoorRent);
  near(hallEffect({ live: true, booths: [...T.halls.todayMix] }).perIndoor, 0);
  assert.ok(sum(winterBooths(tweak((p) => { p.boothRent = 1.4; }), 3, 1, 1)) < sum(winterBooths(defaultPolicy(), 3, 1, 1)), 'high rent empties booths');
});

test('sponsors: offers follow crowd and name, trouble cuts them, running deals hold their price', () => {
  const p = defaultPolicy(), base = { seed: 4, year: 1, deals: [] as FairState['deals'] };
  const mean = (rep: number, seen: ReturnType<typeof calm>) => sum(Array.from({ length: 200 }, (_, i) => sponsorIncome(winterDeals({ ...base, seed: i + 1 }, p, rep, seen)))) / 200;
  assert.ok(mean(1, calm(1, 73)) > mean(1, calm(0.7, 73)) && mean(1, calm(1, 73)) > mean(0.85, calm(1, 73)));
  assert.ok(mean(1, { ...calm(1, 73), incidents: [{ kind: 'brawl', zone: 2 }] }) < mean(1, calm(1, 73)) * 0.9);
  near(mean(1, { ...calm(1, 73), incidents: [{ kind: 'vandalism', zone: 2 }] }), mean(1, calm(1, 73)));
  const long = openingDeals(['midway'], 1, 1, 3), one = openingDeals(['midway'], 1, 1, 1);
  assert.ok(long[0]!.amount < one[0]!.amount);
  assert.equal(winterDeals({ ...base, deals: long }, p, 0.8, calm(0.5, 50)).find((d) => d.asset === 'midway')!.amount, long[0]!.amount);
  near(sponsorIncome(openingDeals(p.sponsorAssets, 1, 1)), T.money.sponsorship);
  assert.equal(clutter(openingDeals(p.sponsorAssets, 1, 1)), 0);
  assert.ok(clutter(openingDeals(T.sponsors.assets.map((a) => a.id), 1, 1)) > 0);
});

test('own stands and an exclusive drink deal push rivals away', () => {
  const back = (p: Policy, c: number, drinks = false) => sum(Array.from({ length: 60 }, (_, i) => {
    const start = liveToday(i + 1, (s) => { if (drinks) s.deals = openingDeals(['drinks'], 1, 1); });
    return runFair(i + 1, fixedBot(p), 1, start, true).years[0]!.winter!.returnByCategory[c]!;
  })) / 60;
  assert.ok(back(tweak((p) => { p.ownStands = 4; p.ownStandPrice = 0.4; }), 1) < back(defaultPolicy(), 1) - 0.02);
  assert.ok(back(defaultPolicy(), 0, true) < back(defaultPolicy(), 0) - 0.02);
  const s = liveToday(1);
  assert.ok(siteEffects(s, tweak((p) => { p.ownStands = 4; })).ownStands > 0 && siteEffects(s, defaultPolicy()).ownStands === 0);
});

test('a hated fair loses its crowd even when its name cannot fall further', () => {
  const r = runFair(7, BOTS.greedy, 3, newFair(7), true);
  assert.equal(r.years[2]!.reputation, T.reputation.min);
  assert.ok(r.years[2]!.season.visitors < r.years[0]!.season.visitors * 0.8);
});
