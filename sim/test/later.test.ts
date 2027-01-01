/** Addendum 8: the next fair, projects, pledges, the parade, owned rides and buses, rentals and insurance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { BOTS, EVENT_BOTS, LATER_BOTS, THEME_BOTS, moodBot } from '../src/bots.ts';
import { TOP_FIVE } from '../src/core/balance.ts';
import { makeContext } from '../src/core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay, simulateDay } from '../src/core/day.ts';
import {
  BIG_PROJECTS, OWN_RIDES, hallDaySales, hallKitchens, hallRentals, insurancePays, laterEffects, noPurchases, pledgeLift, unlockCheck,
} from '../src/core/later.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { runFair } from '../src/core/run.ts';
import type { Bot } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { siteEffects } from '../src/core/site.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { fingerprint, sameFingerprint } from '../src/runners/fingerprint.ts';
import { notFinite } from '../src/runners/finite.ts';
import type { BigProjectId, DayResult, ExtrasPlan, FairState, Policy, Purchases, SeasonResult, Weather, Works } from '../src/core/types.ts';

const L = T.later, near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** The mature fair, owning some things already. */
const fair = (own: Partial<Purchases> = {}, seed = 1): FairState => ({ ...newFair(seed, 'today', true), cash: 20_000_000, bought: { ...noPurchases(), ...own } });
const open = (...ids: BigProjectId[]): Partial<Purchases> => ({ projects: ids.map((id) => ({ id, opensYear: 0 })) });
const plan = (extras?: ExtrasPlan, change: (p: Policy) => void = () => {}): Policy => { const p = defaultPolicy(); if (extras) p.extras = extras; change(p); return p; };
const day = (s: FairState, p: Policy, w: Weather = 'fine', d = 10): DayResult => simulateDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(s.seed, 1, d, w));
/** No concerts, so that every visitor comes for the fair and a change in demand shows in full. */
const quietBill = (p: Policy) => { p.concerts = Array(12).fill('none'); };
const order = (works: Partial<Works>): Works => ({ lots: 0, projects: [], ...works });
/** One season and one winter. */
const year = (s: FairState, p: Policy, works: Partial<Works> = {}, next = p) => { const season = simulateSeason(s, p); return { season, next: winter(s, season, next, [], order(works)).state }; };
const food = (d: DayResult) => d.food.flat().reduce((a, b) => a + b, 0);

// --- Nothing bought ---

/** Whole runs of four seasons on two seeds, taken just before Addendum 8. */
const BEFORE: Record<string, number> = {
  'BOTS baseline rundown': -1540.8925384062836,
  'BOTS baseline five': -785.1998213778778,
  'BOTS baseline today': -1317.383067564964,
  'BOTS cautious rundown': 384.29688619349855,
  'BOTS cautious five': -1948.0689677010066,
  'BOTS cautious today': -163.39244669005276,
  'BOTS balanced rundown': -2743.9991164475787,
  'BOTS balanced five': -3133.2745465747325,
  'BOTS balanced today': -258.18147997022373,
  'BOTS greedy rundown': -569.8171908337515,
  'BOTS greedy five': -316.17065433728845,
  'BOTS greedy today': -1604.112751686016,
  'BOTS no_security rundown': 199.6282816827758,
  'BOTS no_security five': -2861.7749831184633,
  'BOTS no_security today': -745.5603895315276,
  'EVENT_BOTS baseline rundown': -1540.8925384062836,
  'EVENT_BOTS baseline five': -785.1998213778778,
  'EVENT_BOTS baseline today': -1317.383067564964,
  'EVENT_BOTS cautious rundown': 384.29688619349855,
  'EVENT_BOTS cautious five': -1948.0689677010066,
  'EVENT_BOTS cautious today': -163.39244669005276,
  'EVENT_BOTS balanced rundown': -1008.4038331591245,
  'EVENT_BOTS balanced five': -1514.5164580559003,
  'EVENT_BOTS balanced today': -1464.6265015027845,
  'EVENT_BOTS greedy rundown': -1164.6922134220658,
  'EVENT_BOTS greedy five': -1075.560964678695,
  'EVENT_BOTS greedy today': -2612.6272993581674,
  'EVENT_BOTS no_security rundown': 199.6282816827758,
  'EVENT_BOTS no_security five': -2861.7749831184633,
  'EVENT_BOTS no_security today': -745.5603895315276,
  'THEME_BOTS baseline rundown': -1540.8925384062836,
  'THEME_BOTS baseline five': -785.1998213778778,
  'THEME_BOTS baseline today': -1317.383067564964,
  'THEME_BOTS cautious rundown': 433.65556814601223,
  'THEME_BOTS cautious five': -1965.111120732701,
  'THEME_BOTS cautious today': -151.79854120759975,
  'THEME_BOTS balanced rundown': -948.3904139603671,
  'THEME_BOTS balanced five': -2841.11469704207,
  'THEME_BOTS balanced today': -917.937329593983,
  'THEME_BOTS greedy rundown': -1164.6922134220658,
  'THEME_BOTS greedy five': -1075.560964678695,
  'THEME_BOTS greedy today': -2612.6272993581674,
  'THEME_BOTS no_security rundown': 199.6282816827758,
  'THEME_BOTS no_security five': -2861.7749831184633,
  'THEME_BOTS no_security today': -745.5603895315276,
  'mood yes rundown': -3139.6557686561823,
  'mood yes five': -1499.295568302367,
  'mood yes today': -136.09574810628627,
  'mood no rundown': -420.52280761432866,
  'mood no five': -769.7386212919087,
  'mood no today': 955.999162286936,
};
test('a run with nothing bought is identical to the one before Addendum 8, for every existing manager', () => {
  const sets: Record<string, Record<string, Bot>> = { BOTS, EVENT_BOTS, THEME_BOTS, mood: { yes: moodBot('a', true, 0.2, [1, 8]), no: moodBot('b', false, 0.2, [1, 8]) } };
  const starts: [string, (s: number) => FairState][] = [['rundown', (s) => newFair(s)], ['five', (s) => newFair(s, 'rundown', true, true, true, TOP_FIVE)], ['today', (s) => newFair(s, 'today')]];
  const now: Record<string, number> = {};
  for (const [set, bots] of Object.entries(sets)) for (const [name, bot] of Object.entries(bots)) for (const [start, make] of starts) {
    const runs = [1, 2].map((s) => runFair(s, bot, 4, make(s))).map((r) => [r.years.map((y) => [y.year, y.season, y.missed, y.paid, y.sold, y.cash, y.loanBalance, y.reputation, y.winter, y.next]), r.final]);
    now[`${set} ${name} ${start}`] = fingerprint(runs);
  }
  assert.deepEqual(Object.keys(now), Object.keys(BEFORE)); for (const [k, was] of Object.entries(BEFORE)) assert.ok(sameFingerprint(now[k]!, was), k);
});
test('an empty basket and an empty plan change no result', () => {
  for (const seed of seeds(3)) {
    const { extras: a, ...bare } = simulateSeason(fair({}, seed), plan({})), { extras: b, ...plain } = simulateSeason({ ...newFair(seed, 'today', true), cash: 20_000_000 }, plan());
    assert.ok(a); assert.equal(b, undefined);
    const strip = (r: Partial<SeasonResult>) => ({ ...r, revenue: { ...r.revenue, extras: 0 }, costs: { ...r.costs, extras: 0 }, days: r.days!.map((d) => ({ ...d, extras: 0 })) });
    assert.deepEqual(strip(bare), strip(plain));
  }
});

// --- 1. The next fair ---

test('the next fair needs the loan cleared, the name at 0.95 and $5.0 million, all three', () => {
  assert.equal(L.unlock.name, 0.95, 'the designer, December 28, 2026: the game must not be impossible to beat. It was 1.10');
  const s = { ...fair(), loan: { ...newFair(1).loan, balance: 0 }, reputation: 0.95, cash: 5_000_000 };
  assert.deepEqual(unlockCheck(s), { loan: true, name: true, cash: true, ready: true });
  for (const [k, bad] of [['loan', { loan: { ...s.loan, balance: 1 } }], ['name', { reputation: 0.9499 }], ['cash', { cash: 4_999_999 }]] as const) {
    const c = unlockCheck({ ...s, ...bad }); assert.equal(c[k], false); assert.equal(c.ready, false);
  }
  assert.equal(unlockCheck({ ...s, bought: { ...noPurchases(), unlocked: 3 } }).ready, false, 'only once');
  assert.equal(unlockCheck({ ...s, fired: true }).ready, false);
});
test('unlocking costs $5.0 million, notes the season and changes nothing else at Ohio', () => {
  const s: FairState = { ...fair(), loan: { ...newFair(1).loan, balance: 0 }, reputation: 1.1 }, a = year(s, plan()), b = year(s, plan(), { unlock: true });
  assert.equal(a.next.cash - b.next.cash, 5_000_000); assert.equal(b.next.bought!.unlocked, 1);
  assert.deepEqual({ ...b.next, cash: 0, bought: 0 }, { ...a.next, cash: 0, bought: 0 });
  const poor = year({ ...s, reputation: 0.94 }, plan(), { unlock: true });
  assert.equal(poor.next.bought!.unlocked, null); assert.equal(poor.next.cash, 20_000_000 );
});

// --- 2. Projects ---

test('each project costs its price, opens after its winters, and takes 2% of the crowd for each winter of building', () => {
  const price = { glasshouse: 450_000, square: 900_000, stage: 1_200_000, deck: 2_500_000, showcase: 3_500_000 };
  const base = year(fair(), plan()).next;
  for (const id of BIG_PROJECTS) {
    const s = year(fair(), plan(), { big: [id] }).next, winters = id === 'showcase' ? 2 : 1;
    assert.equal(base.cash - s.cash, price[id]); assert.equal(s.bought!.spent, price[id]); assert.equal(s.bought!.projects[0]!.opensYear, 1 + winters);
    for (const y of [2, 3, 4]) {
      const x = laterEffects({ ...s, year: y }, plan())!;
      assert.equal(x.building, id !== 'glasshouse' && y <= 1 + winters, `${id} in season ${y}`);
    }
  }
  const on = day({ ...fair({ projects: [{ id: 'showcase', opensYear: 3 }] }), year: 2 }, plan({}, quietBill), 'fine', 6), off = day({ ...fair(), year: 2 }, plan({}, quietBill), 'fine', 6);
  near(on.visitors / off.visitors, 0.98, 1e-9);
  assert.deepEqual(on.extras!.hallSales, 0, 'nothing is open yet');
  assert.equal(year({ ...fair(), cash: 400_000 }, plan(), { big: ['glasshouse'] }).next.bought!.projects.length, 0, 'no money, no building');
});
test('upkeep starts when a project opens', () => {
  const up = { glasshouse: 40_000, stage: 50_000, deck: 110_000, showcase: 180_000 };
  for (const [id, cost] of Object.entries(up)) {
    assert.equal(simulateSeason(fair(open(id as BigProjectId)), plan()).extras!.costs.projects, cost);
    assert.equal(simulateSeason(fair({ projects: [{ id: id as BigProjectId, opensYear: 2 }] }), plan()).extras!.costs.projects, 0);
  }
  assert.ok(simulateSeason(fair(open('square')), plan()).extras!.costs.projects > 35_000, 'the carousel needs a crew');
});
test('glasshouse: families stay longer, points go up, and a price halves its visits and its effects', () => {
  const none = day(fair(), plan(), 'fine', 6), free = day(fair(open('glasshouse')), plan(), 'fine', 6), paid = day(fair(open('glasshouse')), plan({ glassFee: true }), 'fine', 6);
  near(free.satisfactionLines.extras - none.satisfactionLines.extras, 0.3); near(paid.satisfactionLines.extras - none.satisfactionLines.extras, 0.15);
  assert.ok(free.guestHours > paid.guestHours && paid.guestHours > none.guestHours);
  assert.equal(free.extras!.glassSales, 0); near(paid.extras!.glassVisits, free.extras!.glassVisits / 2); near(paid.extras!.glassSales, 2 * paid.extras!.glassVisits);
  assert.ok(free.extras!.glassVisits <= 7_200);
  assert.ok(day(fair(open('glasshouse')), plan(), 'storm', 6).guestHours > day(fair(), plan(), 'storm', 6).guestHours);
});
test('Town Square cools its zone like one station for nothing, and its carousel is the fair\'s', () => {
  const s = fair(open('square')), cool = (p: Policy) => { p.cooling = [0, 0, 0, 1, 0, 0]; };
  near(day(s, plan(), 'hot', 6).heatEvents / day(s, plan(), 'hot', 6).visitors, day({ ...s, bought: noPurchases() }, plan({}, cool), 'hot', 6).heatEvents / day({ ...s, bought: noPurchases() }, plan({}, cool), 'hot', 6).visitors, 1e-6);
  assert.equal(day(s, plan(), 'hot', 6).coolingCost, 0);
  const r = simulateSeason(s, plan());
  near(r.extras!.income.rides, (78_000 * r.visitors) / T.starts.todayVisitors, 1);
});
test('the stage slows tension in its own zone only, and gives the zone more room', () => {
  const x = siteEffects(fair(open('stage')), plan()).extras!, z = L.stage.zone;
  assert.deepEqual(x.pressure, [1, 1, 1, 1, 1, 1].map((n, i) => (i === z ? 0.9 : n))); assert.ok(x.comfort[z]! > 1);
});
test('the parking deck adds 2,400 spaces, and they matter only on a day that fills', () => {
  assert.equal(parcelEffects(fair(open('deck'))).spaces, 2_400);
  assert.equal(day(fair(open('deck')), plan(), 'fine', 6).visitors, day(fair(), plan(), 'fine', 6).visitors);
  const busy = (s: FairState) => day({ ...s, novelty: 1.12, reputation: 1.1 }, plan());
  assert.ok(busy(fair()).turnedAway > 0); assert.ok(busy(fair(open('deck'))).visitors > busy(fair()).visitors);
});
test('food hall: a higher rate draws fewer of the best kitchens, and rain costs a quarter of what it costs outdoors', () => {
  assert.deepEqual(hallKitchens(0.15), { best: 6, good: 0 });
  const best = [0.15, 0.2, 0.25, 0.3, 0.4].map((r) => hallKitchens(r));
  best.forEach((k, i) => { if (i) assert.ok(k.best <= best[i - 1]!.best && k.best + k.good <= best[i - 1]!.best + best[i - 1]!.good); });
  assert.ok(best[4]!.best + best[4]!.good < 6);
  const loss = (w: Weather) => 1 - hallDaySales(1000, 85_000, w) / hallDaySales(1000, 85_000, 'fine');
  for (const w of ['hot', 'rain'] as const) near(loss(w), L.showcase.outdoorLoss[w] / 4);
  // One spot at the lowest rate sells about what a grade 4 stand on a prime lot sells on a fine day.
  const s = fair(open('showcase')), p = plan({ hallRate: 0.15 }), d = day(s, p, 'fine', 6), m = simulateSeason(s, p);
  const stands = s.vendors.map((v, i) => [v, m.settlements[i]!.gross] as const).filter(([v]) => v.tier === 'iconic');
  const perDay = stands.reduce((a, [, g]) => a + g, 0) / stands.length / 12;
  assert.ok(d.extras!.hallSales / 6 > 0.7 * perDay && d.extras!.hallSales / 6 < 1.4 * perDay, `${d.extras!.hallSales / 6} against ${perDay}`);
  assert.equal(d.extras!.air, 3_000); near(d.extras!.hallCommission, 0.15 * d.extras!.hallSales); near(d.extras!.hallTaken, d.extras!.hallSales / 2);
});
test('the Showcase cools like two stations, shelters 260 and lifts the name a little each winter', () => {
  const x = siteEffects(fair(open('showcase')), plan()).extras!;
  assert.equal(x.stations[L.showcase.zone], 2); assert.equal(x.shelter, 260);
  const a = year(fair(open('showcase')), plan()), b = winter(fair(), a.season, plan(), []);
  near(a.next.reputation - b.state.reputation, 0.005, 1e-9);
});

// --- 3. Pledges ---

const paidBy = (pledges: ExtrasPlan['pledges']) => plan({ pledges });
test('a pledge lifts in full while paid, by half the season after, then not at all', () => {
  let s = fair();
  assert.equal(pledgeLift(s, plan(), 'bonus').lift, 0); assert.equal(pledgeLift(s, paidBy({ bonus: true }), 'bonus').lift, 1);
  s = year(s, paidBy({ bonus: true }), {}, plan()).next;
  assert.deepEqual(s.bought!.pledges.bonus, { last: 1, run: 1, size: 1 });
  assert.equal(pledgeLift(s, plan(), 'bonus').lift, 0.5);
  s = year(s, plan()).next;
  assert.equal(pledgeLift(s, plan(), 'bonus').lift, 0);
});
test('each pledge costs its price', () => {
  const cost = (pledges: ExtrasPlan['pledges']) => simulateSeason(fair(), paidBy(pledges)).extras!.costs.pledges;
  for (const [k, c] of [[{ prizes: 1 }, 50_000], [{ prizes: 2 }, 150_000], [{ prizes: 3 }, 300_000], [{ scholarships: true }, 100_000], [{ bonus: true }, 80_000], [{ evening: 2 }, 60_000], [{ trees: true }, 40_000], [{ community: 7 }, 0]] as [ExtrasPlan['pledges'], number][]) assert.equal(cost(k), c);
});
test('prize money lifts barn days by its size and the barns\' own score', () => {
  const base = day(fair(), plan({}, quietBill), 'fine', 6), x = [1, 2, 3].map((n) => day(fair(), plan({ pledges: { prizes: n as 1 } }, quietBill), 'fine', 6));
  x.forEach((d, i) => { near(d.visitors / base.visitors, 1 + [0.01, 0.025, 0.04][i]!, 1e-9); assert.ok(d.satisfactionLines.halls > base.satisfactionLines.halls); });
  near(day(fair(), paidBy({ prizes: 3 }), 'fine', 9).visitors, day(fair(), plan(), 'fine', 9).visitors, 1);
});
test('scholarships: the name climbs faster, and its top goes to 1.25 after three years in a row, then back', () => {
  let s: FairState = { ...fair(), reputation: 0.9 };
  const p = paidBy({ scholarships: true }), season = { ...simulateSeason(s, p), satisfaction: 100, reputationHit: 0 };
  const step = (from: FairState, paid: boolean) => winter(from, { ...season, extras: { ...season.extras!, pledged: paid ? { scholarships: 1 } : {} } }, p, []).state;
  assert.ok(step(s, true).reputation > step(s, false).reputation);
  const tops: number[] = [];
  for (const paid of [true, true, true, false, false]) { s = step({ ...s, reputation: Math.max(s.reputation, 1.19) }, paid); tops.push(s.reputation); }
  [1.2, 1.2, 1.25, 1.225, 1.2].forEach((x, i) => near(tops[i]!, x, 1e-9));
});
test('community day: one weekday gate is given up, more people come, and next season\'s crowd is 1% larger', () => {
  const s = fair(), a = day(s, plan(), 'fine', 7), b = day(s, paidBy({ community: 7 }), 'fine', 7);
  assert.equal(b.gate, 0); assert.ok(b.extras!.forgone > a.gate); near(b.visitors - a.visitors, 10_000, 600);
  assert.equal(laterEffects(s, paidBy({ community: 10 }))!.community, null, 'a Saturday does not count');
  const next = year(s, paidBy({ community: 7 }), {}, plan()).next;
  assert.equal(laterEffects(next, plan())!.draw, 1.01); assert.equal(laterEffects({ ...next, year: 3 }, plan())!.draw, 1.005); assert.equal(laterEffects({ ...next, year: 4 }, plan())!.draw, 1);
});
test('staff bonus: faster service and half a point', () => {
  const a = day(fair(), plan()), b = day(fair(), paidBy({ bonus: true }));
  near(b.satisfactionLines.extras - a.satisfactionLines.extras, 0.5); assert.ok(b.satisfactionLines.foodQueue >= a.satisfactionLines.foodQueue); assert.ok(b.satisfactionLines.gateQueue >= a.satisfactionLines.gateQueue);
});
test('park and tree fund: a tenth more places in the park, and trees a season sooner', () => {
  const s: FairState = { ...fair(), trees: [{ zone: 1, planted: 1 }] }, a = siteEffects(s, plan()).grounds!.shade!, b = siteEffects(s, paidBy({ trees: true })).grounds!.shade!;
  near(b.places[3]! / a.places[3]!, 1.1); near(b.places[1]! - a.places[1]!, T.shade.trees.places);
});
test('evening program: supervision only. The same guests, in the same numbers, with tension building 12% more slowly in its zone', () => {
  for (const seed of seeds(6)) {
    const s = fair({}, seed), quiet = (p: Policy) => { p.security.night = [40, 40, 60, 40, 40, 40]; }, at = (p: Policy) => beginDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(seed, 1, 10, 'fine'));
    const off = at(plan({}, quiet)), on = at({ ...paidBy({ evening: 2 }), security: off.inputs.policy.security });
    assert.equal(on.inputs.unsupervised, off.inputs.unsupervised); assert.deepEqual(on.inputs.want, off.inputs.want);
    // Fully staffed, so no incident disturbs the comparison.
    let a = off, b = on;
    while (!dayOver(a)) { a = advanceHour(a); b = advanceHour(b); assert.deepEqual(b.now.crowd, a.now.crowd); b.now.tension.forEach((t, z) => (z === 2 ? assert.ok(t <= a.now.tension[z]!) : assert.equal(t, a.now.tension[z]))); }
    assert.equal(finishDay(b).eveningUnsupervised, finishDay(a).eveningUnsupervised);
  }
});

// --- 4. The parade ---

const parade = (time: 'morning' | 'afternoon' | 'dusk', floats = 0, days = [6]) => plan({ parade: { time, days, floats } });
test('the parade: points by hour, its cost, and sales on and off the route', () => {
  const s = fair(), base = day(s, parade('afternoon', 0, []), 'fine', 6);
  for (const [time, points] of [['morning', 0.5], ['afternoon', 1], ['dusk', 1]] as const) {
    const d = day(s, parade(time), 'fine', 6);
    near(d.satisfactionLines.extras - base.satisfactionLines.extras, points); assert.equal(d.extras!.paradeCost, 9_000); assert.equal(d.extras!.parade, true);
    assert.ok(d.extras!.routeFood > base.extras!.routeFood, time);
  }
  const gain = (t: 'morning' | 'afternoon' | 'dusk') => day(s, parade(t), 'fine', 6).extras!.routeFood - base.extras!.routeFood;
  assert.ok(gain('afternoon') > gain('morning'));
  // Elsewhere, 5% less in the hour it passes. Hour 5 is 14:00.
  const at = (p: Policy) => day(s, p, 'fine', 6).foodHourly.reduce((a, c) => a + c[5]!, 0);
  assert.ok(at(parade('afternoon')) < at(parade('afternoon', 0, [])));
});
test('the morning parade moves arrivals to before noon and adds nobody. The dusk one keeps families about twenty minutes longer', () => {
  const s = fair(), base = day(s, plan(), 'fine', 6), dawn = day(s, parade('morning'), 'fine', 6), dusk = day(s, parade('dusk'), 'fine', 6);
  near(dawn.visitors / base.visitors, 1, 1e-3); assert.ok(dawn.hourlyCrowd[2]! > base.hourlyCrowd[2]! * 1.02);
  let a = beginDay(s, plan({}), foodMarkets(s, plan()), parcelEffects(s), makeContext(1, 1, 6, 'fine')), b = { ...a, inputs: { ...a.inputs, site: siteEffects(s, parade('dusk')) } }, hours = 0, there = 0;
  while (!dayOver(a)) { a = advanceHour(a); b = advanceHour(b); if (a.now.hour === 8) there = a.now.crowd[0]!; hours += b.now.crowd[0]! - a.now.crowd[0]!; }
  const minutes = (60 * hours) / there;
  assert.ok(minutes > 14 && minutes < 26, `${minutes} minutes`);
  assert.ok(dusk.guestHours > base.guestHours);
});
test('a storm at its hour calls the parade off, and the crew is still paid', () => {
  const s = fair(), p = parade('afternoon'), ctx = { ...makeContext(1, 1, 6, 'storm'), stormFrom: 4, stormTo: 7, washout: false }, d = simulateDay(s, p, foodMarkets(s, p), parcelEffects(s), ctx);
  assert.equal(d.extras!.parade, false); assert.equal(d.extras!.paradeCost, 9_000);
});
test('floats: at most six, $15,000 each for a full season', () => {
  const all = seeds(12).map((d) => d - 1), pay = (n: number, days: number[]) => simulateSeason(fair(), parade('afternoon', n, days)).extras!.income.floats;
  assert.equal(pay(6, all), 90_000); assert.equal(pay(9, all), 90_000); assert.equal(pay(2, all), 30_000); assert.equal(pay(6, [6]), 7_500);
});

// --- 5. Rides and buses ---

test('owned rides: price, at most four, all of the ticket sales, and upkeep and crew to pay', () => {
  const four = year(fair(), plan(), { ownRides: OWN_RIDES }).next, none = year(fair(), plan()).next;
  assert.equal(none.cash - four.cash, 350_000 + 500_000 + 850_000 + 1_200_000); assert.equal(four.bought!.rides.length, 4);
  const r = simulateSeason(fair({ rides: ['wheel'] }), plan()), b = simulateSeason(fair(), plan()), crew = 6 * 14 * T.staff.wage * 12;
  near(r.extras!.costs.rides, 96_000 + crew); near(r.extras!.income.rides, (267_000 * r.visitors) / T.starts.todayVisitors, 1);
  assert.ok(r.visitors > b.visitors, 'a wheel is a landmark');
  const c = simulateSeason(fair({ rides: ['carousel'] }), plan());
  near(b.rideSpend - c.rideSpend, c.extras!.income.rides / 2, 1);
});
test('buses: $600,000 once, $60,000 a year, and $9,000 a lot a day in place of $20,500', () => {
  const lots = (p: Policy) => { p.parkAndRide = [0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1]; };
  assert.equal(year(fair(), plan()).next.cash - year(fair(), plan(), { buses: true }).next.cash, 600_000);
  const r = simulateSeason(fair({ buses: true }), plan({}, lots)), b = simulateSeason(fair(), plan({}, lots));
  near(b.costs.buses, 6 * 20_500, 1e-3); near(r.costs.buses, 6 * 9_000, 1e-3); assert.equal(r.extras!.costs.buses, 60_000); assert.equal(r.visitors, b.visitors);
});

// --- 6 and 7. Rentals and insurance ---

test('rentals: nothing until three halls are repaired, then rent by hall, and more with the Showcase', () => {
  const p = plan({ office: true }), books = (s: FairState) => simulateSeason(s, p).extras!;
  assert.equal(hallRentals({ ...fair(), hallStage: 2 }), 0); assert.equal(books({ ...fair(), hallStage: 2 }).costs.office, 0);
  const b = books(fair()); assert.equal(b.costs.office, 120_000); assert.equal(b.income.rentals, 330_000);
  assert.equal(books(fair(open('showcase'))).income.rentals, 580_000);
});
test('insurance pays only for storms on a Saturday or Sunday, for three days at most', () => {
  const d = (dow: number, weather: Weather) => ({ dow, weather });
  assert.equal(insurancePays([d(5, 'fine'), d(4, 'storm'), d(0, 'storm'), d(6, 'rain'), d(5, 'hot')]), 0);
  assert.equal(insurancePays([d(5, 'storm'), d(1, 'storm')]), 250_000); assert.equal(insurancePays(Array(5).fill(d(6, 'storm'))), 750_000);
  const cost = (on: boolean) => simulateSeason({ ...newFair(1, 'today', true, true, true, on ? ['stormClause'] : []), cash: 0 }, plan({ insurance: true })).extras!.costs.insurance;
  assert.equal(cost(false), 90_000); assert.equal(cost(true), 60_000);
});

// --- Everything at once ---

const everything: ExtrasPlan = { pledges: { prizes: 3, scholarships: true, community: 7, bonus: true, evening: 2, trees: true }, parade: { time: 'dusk', days: seeds(12).map((d) => d - 1), floats: 6 }, glassFee: true, office: true, insurance: true };
test('with everything on, a stepped day matches a whole one, survives JSON, stays finite and adds up', () => {
  const s = { ...fair({ ...open(...BIG_PROJECTS), rides: [...OWN_RIDES], buses: true }) }, p = plan(everything);
  for (const w of ['fine', 'normal', 'hot', 'rain', 'storm'] as Weather[]) for (const seed of seeds(4)) {
    let d = beginDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(seed, 1, 7, w));
    const whole = simulateDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(seed, 1, 7, w));
    while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d)));
    assert.deepEqual(finishDay(d), whole); assert.deepEqual(notFinite(whole), []);
    near(whole.extras!.routeFood + whole.extras!.otherFood, food(whole), 1e-3);
  }
  const r = simulateSeason(s, p), sum = (o: object) => Object.values(o).reduce((a: number, b) => a + (b as number), 0);
  near(sum(r.revenue), r.totalRevenue, 1e-3); near(r.net, r.totalRevenue - r.totalCost, 1e-3);
  near(r.revenue.extras!, sum(r.extras!.income), 1e-6); near(r.costs.extras!, sum(r.extras!.costs), 1e-6);
  near(r.revenue.midwayShare, r.rideSpend * T.midway.fairShare, 1e-6);
  near(sum(r.settlements.map((x) => x.gross)), r.foodSpend - r.revenue.ownStands, 1);
});

test('the four new managers buy what they say, and repeat exactly', () => {
  const run = (k: keyof typeof LATER_BOTS) => runFair(3, LATER_BOTS[k], 14, newFair(3, 'rundown', true, true, true, TOP_FIVE));
  const saver = run('saver'), builder = run('builder'), giver = run('giver'), showman = run('showman');
  assert.ok(saver.years.every((y) => y.next.bought === undefined || y.next.bought.spent === 0));
  assert.ok(builder.final.bought!.projects.length >= 3); assert.equal(giver.years.some((y) => y.season.extras?.pledged.bonus), true);
  for (const y of giver.years) if (y.season.extras?.pledged.bonus) assert.ok(giver.years.some((x) => x.loanBalance <= 0 && x.year < y.year));
  assert.ok(showman.years.every((y) => y.season.days.filter((d) => d.extras!.paradeCost > 0).length === 12));
  assert.deepEqual(run('giver'), giver);
});
