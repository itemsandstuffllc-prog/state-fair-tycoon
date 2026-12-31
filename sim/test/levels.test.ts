/** Addendum 12: three difficulty levels. A level changes numbers and no rule, and standard is the game as it was. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BOTS } from '../src/bots.ts';
import { GAME_RULES, RULES_BEFORE_LEVELS, RULES_BEFORE_NIGHTS } from '../src/core/balance.ts';
import { seasonContexts } from '../src/core/context.ts';
import { advanceHour, dayOver, fairGatePrice, playThrough } from '../src/core/day.ts';
import { LEVELS, STANDARD, levelOf, loanRate } from '../src/core/levels.ts';
import { afterClosing, nightChances } from '../src/core/nights.ts';
import type { Evening } from '../src/core/nights.ts';
import { annuity, collectLoan, newFair, winter } from '../src/core/offseason.ts';
import { overCharge, staysHome } from '../src/core/overcharge.ts';
import { loanWarning } from '../src/core/readouts.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { drawFaults, secondFault } from '../src/core/shakedown.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { notFinite } from '../src/runners/finite.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { BalanceSwitch, FairState, Level, LevelNumber, LevelNumbers, Policy, SeasonResult, StartKind } from '../src/core/types.ts';

const STARTS: StartKind[] = ['rundown', 'today'], EASY: LevelNumbers = T.levels.easy, HARD: LevelNumbers = T.levels.hard;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (level?: Level, seed = 1, start: StartKind = 'rundown', rules: readonly BalanceSwitch[] = RULES_BEFORE_LEVELS): FairState => newFair(seed, start, undefined, undefined, undefined, rules, level);
/** A fair, on hard unless said, on which only some of the level's numbers act. */
const only = (keys: LevelNumber[], seed = 1, start: StartKind = 'rundown', level: Level = 'hard'): FairState => newFair(seed, start, undefined, undefined, undefined, RULES_BEFORE_LEVELS, level, keys);
const plan = (s: FairState, share = 1, change: Partial<Policy> = {}): Policy => { const p = BOTS.balanced.policy(s, null); return { ...p, security: { ...p.security, night: p.security.night.map((n) => n * share) }, ...change }; };
const season = (s: FairState, share = 1, change: Partial<Policy> = {}): SeasonResult => simulateSeason(s, plan(s, share, change));

// --- The level itself ---

test('there are three levels, and each has a number for everything a level can change', () => {
  assert.deepEqual([...LEVELS], ['easy', 'standard', 'hard']); assert.deepEqual(Object.keys(T.levels).sort(), [...LEVELS].sort());
  for (const level of LEVELS) assert.deepEqual(Object.keys(T.levels[level]), Object.keys(STANDARD));
  assert.deepEqual({ ...STANDARD }, { moreMisses: 0, interest: 0, unrest: 1, breakdowns: 1, repairHours: 1, repairBill: 1, finds: 1, room: 0, trusted: 0, stayHome: 1, themes: 1 }, 'standard adds nothing and multiplies by one');
});
test('easy is kinder in the five things the designer named and hard is harsher in the five and keeps the older theme cards, and neither touches the rest', () => {
  const differ = (level: LevelNumbers) => (Object.keys(STANDARD) as LevelNumber[]).filter((k) => level[k] !== STANDARD[k]).sort();
  assert.deepEqual(differ(EASY), ['breakdowns', 'finds', 'moreMisses', 'room', 'unrest']); assert.deepEqual(differ(HARD), ['breakdowns', 'finds', 'interest', 'repairBill', 'repairHours', 'stayHome', 'themes', 'trusted', 'unrest']);
  assert.equal(EASY.moreMisses, 1); assert.ok(EASY.room > 0); for (const k of ['breakdowns', 'finds', 'unrest'] as const) assert.ok(EASY[k] > 0 && EASY[k] < 1, k);
  for (const k of ['breakdowns', 'finds', 'repairBill', 'repairHours', 'stayHome', 'unrest'] as const) assert.ok(HARD[k] > 1, k); assert.ok(HARD.interest > 0 && HARD.trusted > 0); assert.equal(HARD.themes, 0);
});
test('a fair on standard, or with no level said, carries no mark of it and has the numbers of standard', () => {
  assert.deepEqual(fair('standard'), fair()); assert.ok(!('level' in fair()) && !('level' in openDay(fair(), plan(fair()), beginSeason(fair(), plan(fair()))).inputs));
  assert.deepEqual([...RULES_BEFORE_LEVELS], [...RULES_BEFORE_NIGHTS, 'nights']); assert.deepEqual([...GAME_RULES], [...RULES_BEFORE_LEVELS, 'calendar', 'games', 'todaysGrounds']);
  assert.equal(levelOf({}), STANDARD); assert.equal(levelOf({ level: 'standard' }), STANDARD); assert.equal(levelOf(fair('hard')), HARD); assert.equal(levelOf(fair('easy')), EASY);
  assert.deepEqual(levelOf(only(['interest'])), { ...STANDARD, interest: HARD.interest }); assert.equal(only(['interest']).loan.payment, fair('hard').loan.payment); assert.equal(only(['finds']).loan.payment, fair().loan.payment);
  for (const bad of ['Hard', 'constructor', '']) assert.throws(() => fair(bad as Level), /no level called/);
});
/** Ten managers' runs, played by the code as it stood before there were levels. */
test('standard is the game as it was, for every manager at both fairs, with the level left out or named in the state', () => {
  for (const named of [false, true]) {
    const out: unknown[] = [];
    for (const start of STARTS) for (const bot of Object.values(BOTS)) for (const seed of seeds(3)) {
      const r = runFair(seed, bot, 6, { ...fair(undefined, seed, start), ...(named ? { level: 'standard' as const } : {}) });
      out.push(r.years.map((y) => [y.season.net, y.season.visitors, y.season.satisfaction, y.cash, y.loanBalance, y.reputation, y.missed, y.season.days.map((d) => [d.contribution, d.peakTension, d.overnight!.chance])]), r.final.loan, r.final.fired);
    }
    assert.equal(createHash('sha256').update(JSON.stringify(out)).digest('hex').slice(0, 12), '2d8ff658bf2d');
  }
});
test('a level holds season after season, and does not change the weather, the summer or the luck of anything', () => {
  for (const level of ['easy', 'hard'] as const) {
    const run = runFair(2, BOTS.balanced, 4, fair(level, 2)); assert.ok(run.years.length >= 2); for (const y of run.years) assert.equal(y.next.level, level);
    const s = fair(level, 2), p = plan(s), a = simulateSeason(s, p), b = simulateSeason(fair(undefined, 2), p);
    assert.equal(a.summer, b.summer); assert.deepEqual(a.days.map((d) => d.weather), b.days.map((d) => d.weather)); assert.deepEqual(beginSeason(s, p).contexts, seasonContexts(2, 1).days);
    assert.equal(s.cash, T.loan.startCash); assert.equal(fair().cash, s.cash);
  }
});

// --- The loan ---

/** A season that ended with some amount of money. */
const ended = (s: FairState, net: number): SeasonResult => ({ ...season(s), net, prepaid: 0, days: [] });
const POOR = -10_000_000;
test('on easy one more missed payment is forgiven, and it is a restructure like the first one', () => {
  for (const [level, forgiven] of [['easy', 2], ['standard', 1], ['hard', 1]] as [Level, number][]) {
    let s = fair(level); const p = plan(s), r = ended(s, POOR);
    for (let miss = 1; miss <= forgiven + 1; miss++) {
      const before = s.loan, c = collectLoan(s, r, p); s = { ...c.state, cash: 0 }; assert.ok(c.missed);
      assert.equal(s.fired, miss > forgiven, `${level}, miss ${miss}`); assert.equal(s.loan.misses, miss);
      if (!s.fired) near(s.loan.balance, (before.balance * (1 + loanRate(s)) - POOR - (miss === 1 ? T.loan.startCash : 0)) * (1 + T.loan.restructurePenalty), 1e-3);
    }
  }
});
test('on hard the lender asks for more each year, in the first payment and in every sum after it', () => {
  const L = T.loan, s = fair('hard'), rate = L.rate + HARD.interest, p = plan(s);
  near(loanRate(s), rate); assert.equal(loanRate(fair()), L.rate); assert.equal(loanRate(fair('easy')), L.rate); assert.equal(s.loan.balance, L.principal);
  near(s.loan.payment, annuity(L.principal, rate, L.years), 1e-6); assert.ok(s.loan.payment > fair().loan.payment + 20_000);
  const paid = collectLoan(s, ended(s, 1_000_000), { ...p, prepayLoan: false }); near(paid.paid, s.loan.payment); near(paid.state.loan.balance, L.principal * (1 + rate) - s.loan.payment, 1e-3);
  const missed = collectLoan({ ...s, cash: 0 }, ended(s, 0), p).state.loan; near(missed.balance, L.principal * (1 + rate) * (1 + L.restructurePenalty), 1e-3); near(missed.payment, annuity(missed.balance, rate, missed.yearsLeft), 1e-3);
  const storms = { ...ended(s, 0), days: Array.from({ length: L.stormDays }, () => ({ weather: 'storm' })) } as SeasonResult, late = collectLoan({ ...s, cash: 0 }, storms, p);
  assert.ok(!late.missed && late.state.loan.deferred); near(late.state.loan.balance, L.principal * (1 + rate), 1e-3); near(late.state.loan.payment, annuity(L.principal * (1 + rate), rate, L.years), 1e-3);
  // The last payment is what is owed with the year's interest on it.
  const last: FairState = { ...s, loan: { ...s.loan, balance: 100_000, yearsLeft: 1 } }; near(collectLoan(last, ended(s, 1_000_000), p).paid, 100_000 * (1 + rate), 1e-3); near(loanWarning(last, p).due, 100_000 * (1 + rate), 1e-3);
});

// --- Unrest ---

for (const [level, X] of [['hard', HARD], ['easy', EASY]] as const) test(`on ${level} the same evening gets tense ${level === 'hard' ? 'faster' : 'less easily'}: what adds to it adds ${level === 'hard' ? 'more' : 'less'}, and what calms it does not change`, () => {
  // A mild day with a full day patrol starts the evening at the usual tension, and with no officers only the usual calm comes off.
  let looked = 0;
  for (const seed of seeds(6)) {
    const [a, b] = [only([], seed), only(['unrest'], seed, 'rundown', level)].map((s) => { const p = plan(s, 0); p.security.dayOfficers = 400; let d = openDay(s, p, beginSeason(s, p)); while (d.now.hour <= T.calendar.nightStart) d = advanceHour(d); return d.now; }) as [ReturnType<typeof openDay>['now'], ReturnType<typeof openDay>['now']];
    a.tension.forEach((t, z) => { const rise = t - T.tension.start + T.tension.calm; if (t <= 0 || b.tension[z]! <= 0 || b.tension[z]! >= 100 || rise < 0.5) return; near(b.tension[z]! - T.tension.start + T.tension.calm, X.unrest * rise, 1e-6); looked++; });
  }
  assert.ok(looked >= 6, String(looked));
});
test('unrest alone brings tenser evenings and more trouble in them, and no other change before 6 PM', () => {
  const at = (keys: LevelNumber[]) => seeds(20).map((k) => season(only(keys, k, 'today'), 0.5)), a = at([]), b = at(['unrest']);
  const tense = (rs: SeasonResult[]) => total(rs.map((r) => total(r.days.map((d) => Math.max(...d.peakTension))))); assert.ok(tense(b) > 1.1 * tense(a));
  assert.ok(total(b.map((r) => r.incidents.length)) > total(a.map((r) => r.incidents.length)));
  assert.deepEqual(b[0]!.days[0]!.hourlyCrowd.slice(0, 9), a[0]!.days[0]!.hourlyCrowd.slice(0, 9));
});

/** Nights of 12 on which some zone reached a tension, over some seasons. */
const reached = (rs: SeasonResult[], tension: number) => total(rs.map((r) => r.days.filter((d) => Math.max(...d.peakTension) >= tension).length));
test('on easy far fewer evenings turn restless or tense, at both fairs, with the manager\'s own officers and with half of them, and the day before 6 PM is the same', () => {
  for (const start of STARTS) for (const share of [1, 0.5]) {
    const at = (keys: LevelNumber[]) => seeds(60).map((k) => season(only(keys, k, start, 'easy'), share)), a = at([]), b = at(['unrest']);
    for (const t of [T.tension.amber, T.tension.red]) { assert.ok(reached(a, t) > 0, `${start} ${share} ${t}`); assert.ok(reached(b, t) <= 0.8 * reached(a, t), `${start} ${share} ${t}: ${reached(b, t)} of ${reached(a, t)}`); }
    assert.deepEqual(b[0]!.days[0]!.hourlyCrowd.slice(0, 9), a[0]!.days[0]!.hourlyCrowd.slice(0, 9)); assert.ok(total(b.map((r) => r.incidents.length)) <= total(a.map((r) => r.incidents.length)));
  }
});
test('on easy a fair with no officers at night is still worse off than one with the manager\'s own', () => {
  for (const start of STARTS) { const net = (share: number) => total(seeds(40).map((k) => season(fair('easy', k, start), share).net)); assert.ok(net(1) > net(0), start); }
});

test('on easy a fair with no officers and no security at night does not out-earn a well run one in the first season, and ends well under it over six', () => {
  // The well run fair on the same seeds. With evenings a fifth calmer, as they were on the morning of December 30, 2026, it came out $43,000 ahead.
  const n = 200, first = (bot: typeof BOTS.balanced) => total(seeds(n).map((k) => runFair(k, bot, 1, fair('easy', k)).years[0]!.season.net)) / n;
  const ahead = first(BOTS.no_security) - first(BOTS.balanced); assert.ok(ahead <= 25_000, String(ahead));
  const six = (bot: typeof BOTS.balanced) => total(seeds(40).map((k) => runFair(k, bot, 6, fair('easy', k)).years.reduce((x, y) => x + y.season.net, 0))) / 40;
  const behind = six(BOTS.balanced) - six(BOTS.no_security); assert.ok(behind >= 2_000_000, String(behind));
});

// --- Things that break ---

test('rides are down for a longer share of the day on hard and a shorter one on easy, by the level\'s number', () => {
  for (const start of STARTS) for (const change of [{}, { shakedown: { inspection: true } }]) {
    const down = (s: FairState) => openDay(s, plan(s, 1, change), beginSeason(s, plan(s, 1, change))).inputs.downtime; for (const [level, X] of [['hard', HARD], ['easy', EASY]] as const) near(down(only(['breakdowns'], 1, start, level)), X.breakdowns * down(fair(undefined, 1, start)));
  }
  const outages = (keys: LevelNumber[], level: Level = 'hard') => total(seeds(10).map((k) => total(season(only(keys, k, 'rundown', level)).days.map((d) => d.rideOutages)))); assert.ok(outages(['breakdowns']) > 1.1 * outages([]), 'each ride breaks once a day at most, so this moves by less'); assert.ok(outages(['breakdowns'], 'easy') < 0.9 * outages([]));
  const sales = (keys: LevelNumber[], level: Level = 'hard') => total(seeds(5).map((k) => season(only(keys, k, 'rundown', level)).rideSpend)); assert.ok(sales(['breakdowns']) < sales([]) && sales(['breakdowns'], 'easy') > sales([]));
});
test('on hard the same faults turn up in opening week and take a crew longer', () => {
  let longer = 0;
  for (const seed of seeds(30)) {
    const fresh = { rides: 30, stands: 30, buildings: 30 }, a = drawFaults({ ...fair(undefined, seed), fresh }), b = drawFaults({ ...only(['repairHours'], seed), fresh }); assert.ok(a.length >= 6);
    assert.deepEqual(b.map(({ work, ...f }) => f), a.map(({ work, ...f }) => f));
    b.forEach((f, i) => { assert.equal(f.work, Math.round(HARD.repairHours * a[i]!.work)); longer += Number(f.work > a[i]!.work); });
  }
  assert.ok(longer > 60);
  const f = { ...drawFaults(fair())[0]!, kind: 'ride' as const, shown: true }, more = (x?: LevelNumbers) => seeds(40).map((k) => secondFault(f, 1, k, 9, 1, x)).filter((g) => g !== null);
  assert.deepEqual(more(HARD).map((g) => g.work), more().map((g) => Math.round(HARD.repairHours * g.work))); assert.ok(more().length > 3);
});
/** A thin evening: half the officers, and one zone past the red level. */
const thin: Evening = { need: [6, 10, 14, 6, 5, 7], have: [3, 5, 7, 3, 2.5, 3.5], peak: [5, 30, 70, 5, 5, 45] };
const EMPTY = { lights: false, cameras: false }, pick = (keys: LevelNumber[]): LevelNumbers => levelOf(only(keys));
const fairAtNight = (seed: number) => ({ seed, year: 1, stands: [{ id: 7, hall: false }, { id: 9, hall: true }] });
test('on hard damage found in the morning costs more and keeps a ride or a restroom shut longer, and stands and messes cost the same', () => {
  let bills = 0;
  for (const seed of seeds(300)) {
    const a = afterClosing(fairAtNight(seed), 3, { ...thin, have: Array(6).fill(0) }, EMPTY), b = afterClosing(fairAtNight(seed), 3, { ...thin, have: Array(6).fill(0) }, EMPTY, pick(['repairBill']));
    assert.equal(a.length, b.length); a.forEach((f, i) => { if (f.kind === 'damage') { near(b[i]!.cost, HARD.repairBill * f.cost, 1e-6); bills++; } else assert.deepEqual(b[i], f); });
  }
  assert.ok(bills > 50);
  for (const [keys, hours] of [[[], 5], [['repairHours'], Math.round(5 * HARD.repairHours)]] as [LevelNumber[], number][]) for (const [zone, what] of [[2, 'ride'], [4, 'building']] as const) {
    const s = only(keys), p = plan(s); let x = beginSeason(s, p);
    while (x.days.length < 12) x = closeDay(x, playThrough(openDay(s, p, x)), (d) => (d === 6 ? [{ zone, kind: 'damage', cost: 1, what, where: 0.5 }] : []));
    const f = finishSeason(s, p, x).shakedown!.faults.find((g) => g.overnight)!; assert.deepEqual(f.fixed, { day: 7, hour: hours });
  }
});
test('in a whole season on hard the bills and the second faults are the level\'s own', () => {
  let bills = 0, second = 0;
  for (const seed of seeds(25)) {
    const damage = (keys: LevelNumber[]) => season(only(keys, seed), 0).nights!.finds.filter((f) => f.kind === 'damage'), a = damage([]), b = damage(['repairBill']), first = Math.min(...a.map((f) => f.day));
    for (const f of a.filter((g) => g.day === first)) { near(b.find((g) => g.day === first && g.zone === f.zone)!.cost, HARD.repairBill * f.cost, 1e-6); bills++; }
    for (const f of season(only(['repairHours'], seed), 1, { shakedown: { crews: false } }).shakedown!.faults) if (f.from !== null && T.shakedown.faults[f.kind].hours[0] === 5) { assert.equal(f.work, f.fixed!.day === 5 ? Math.round(5 * HARD.repairHours) : f.work); second++; }
  }
  assert.ok(bills > 10 && second > 5, `${bills} ${second}`);
});

// --- After closing ---

test('a find after closing is less likely on easy and likelier on hard, by the level\'s number, and nothing else of the night changes', () => {
  const rate = (x?: LevelNumbers) => nightChances(thin, EMPTY, x).map((c) => -Math.log(1 - c)), base = rate();
  assert.deepEqual(rate(STANDARD), base); for (const x of [EASY, HARD]) rate(x).forEach((r, z) => near(r, x.finds * base[z]!));
  const nights = (level: Level) => total(seeds(40).map((k) => season(fair(level, k), 0.5).nights!.nights)); assert.ok(nights('easy') < 0.75 * nights('standard') && nights('hard') > 1.1 * nights('standard'));
  // What a day says of its night is what the night was drawn from.
  for (const level of LEVELS) { const s = fair(level, 3), p = plan(s, 0.5), d = playThrough(openDay(s, p, beginSeason(s, p))), e = { ...d.now.watch!, peak: d.now.peakTension }; near(closeDay(beginSeason(s, p), d).days[0]!.overnight!.chance, 1 - nightChances(e, p, levelOf(s)).reduce((n, c) => n * (1 - c), 1)); }
});

// --- Overcharging ---

test('easy leaves more room before overcharging counts, and past it the rule is the same', () => {
  const room = T.overcharge.grace + EASY.room; assert.equal(overCharge(10 + room, 10, EASY), 0); assert.ok(overCharge(10 + room, 10) > 0); near(overCharge(12 + room, 10, EASY), 0.2);
  assert.equal(staysHome(10 + room, 10, 0.8, 1, EASY), 0); assert.ok(staysHome(12, 10, 0.8, 1, EASY) > 0 && staysHome(12, 10, 0.8, 1, EASY) < staysHome(12, 10, 0.8));
  assert.equal(overCharge(12, 10, HARD), overCharge(12, 10));
});
test('on hard overcharging keeps guests away in the first season at a fair with a good name too, and on standard it does not', () => {
  for (const name of [0.95, 1, 1.2]) { assert.equal(staysHome(13, 10, name), 0); assert.ok(staysHome(13, 10, name, 1, HARD) > 0, String(name)); }
  assert.equal(staysHome(13, 10, 0.8, 1, { ...HARD, stayHome: 1 }), staysHome(13, 10, 0.8), 'at the poorest name it is whole on both, but for how steep it is'); assert.equal(staysHome(10, 10, 1, 1, HARD), 0);
  const high = { gatePrice: 17 }, crowd = (s: FairState, change: Partial<Policy>) => season(s, 1, change).visitors, off = (s: FairState): FairState => { const balance = { ...s.balance }; delete balance.overcharge; return { ...s, balance }; };
  const s = fair(undefined, 1, 'today'), h = only(['trusted'], 1, 'today');
  assert.equal(crowd(s, high), crowd(off(s), high)); assert.ok(crowd(h, high) < 0.99 * crowd(s, high)); assert.equal(crowd(h, { gatePrice: 13 }), crowd(s, { gatePrice: 13 }));
});
test('on hard more guests stay home for each dollar over the worth, by the level\'s number, and nobody extra does within the grace', () => {
  const rate = (price: number, name: number, x: LevelNumbers) => -Math.log(1 - staysHome(price, 10, name, 1, x)), flat = { ...HARD, stayHome: 1 };
  for (const price of [11, 12.5, 15]) for (const name of [0.8, 1, 1.2]) near(rate(price, name, HARD), HARD.stayHome * rate(price, name, flat));
  for (const price of [8, 10, 10 + T.overcharge.grace]) for (const name of [0.8, 1, 1.2]) assert.equal(staysHome(price, 10, name, 1, HARD), 0);
  assert.ok(staysHome(10.01 + T.overcharge.grace, 10, 0.8, 1, HARD) < 0.002, 'no cliff at the line'); assert.equal(EASY.stayHome, 1);
  // The price itself, the points off for it and the grudge are the ones of standard. Only who comes is different.
  const s = only(['stayHome']), p = plan(s, 1, { gatePrice: 12.5 }), a = simulateSeason(s, p), b = simulateSeason(fair(), p); assert.deepEqual(a.overcharge, b.overcharge); assert.ok(a.visitors < b.visitors);
});
/** The first season's money at a price some share over what the fair is worth, in the steps of the price control, against the manager's own plan. */
const gain = (level: Level, start: StartKind, share: number, n = 60) => total(seeds(n).map((k) => { const s = fair(level, k, start), p = plan(s), high = { ...p, gatePrice: Math.round(2 * (1 + share) * fairGatePrice(s, p, foodMarkets(s, p).offer)) / 2 }; return simulateSeason(s, high).net - simulateSeason(s, p).net; })) / n;
test('on hard a price a quarter over the worth loses money in the first season at both fairs, half over loses more, and on standard and easy a quarter over still gains', () => {
  for (const start of STARTS) {
    const quarter = gain('hard', start, 0.25), half = gain('hard', start, 0.5); assert.ok(quarter < 0 && half < quarter, `${start} ${quarter} ${half}`);
    if (start === 'today') assert.ok(quarter < -50_000 && quarter > -300_000, String(quarter));
    for (const level of ['easy', 'standard'] as const) assert.ok(gain(level, start, 0.25, 10) > 0, `${start} ${level}`);
  }
});
test('on hard a price a tenth over the worth loses money in the first season at both fairs too, less than a quarter over does, and on standard and easy it gains', () => {
  for (const start of STARTS) {
    const tenth = gain('hard', start, 0.1, 300), quarter = gain('hard', start, 0.25); assert.ok(tenth <= -5_000 && quarter < tenth, `${start} ${tenth} ${quarter}`);
    assert.ok(tenth > -60_000, `${start} ${tenth}, no more than it takes`);
    for (const level of ['easy', 'standard'] as const) assert.ok(gain(level, start, 0.1, 10) > 0, `${start} ${level}`);
  }
});
test('on hard one 50 cent step over the worth costs under $40,000 in the first season', () => {
  for (const start of STARTS) assert.ok(total(seeds(40).map((k) => { const s = fair('hard', k, start), at = (gatePrice: number) => season(s, 1, { gatePrice }).net, worth = Math.round(2 * fairGatePrice(s, plan(s), foodMarkets(s, plan(s)).offer)) / 2; return at(worth) - at(worth + 0.5); })) / 40 < 40_000, start);
});
test('the steeper rule leaves every run alone whose price never passes the grace, and those are all but the greedy manager at the run-down fair', () => {
  const flat = (seed: number) => only((Object.keys(STANDARD) as LevelNumber[]).filter((k) => k !== 'stayHome'), seed), bare = (r: ReturnType<typeof runFair>) => r.years.map(({ next, ...y }) => [y, next.reputation, next.grudge]);
  for (const who of ['balanced', 'cautious', 'baseline', 'no_security'] as const) for (const k of seeds(6)) {
    const a = runFair(k, BOTS[who], 6, fair('hard', k)); assert.ok(a.years.every((y) => !y.season.overcharge), who); assert.deepEqual(bare(a), bare(runFair(k, BOTS[who], 6, flat(k))));
  }
  assert.ok(runFair(1, BOTS.greedy, 1, fair('hard')).years[0]!.season.visitors < runFair(1, BOTS.greedy, 1, flat(1)).years[0]!.season.visitors);
});
test('on easy a price within the wider room leaves no trace on the season', () => {
  const s = fair('easy'), worth = season(s, 1, { gatePrice: 15 }).overcharge!.worth, gatePrice = worth + T.overcharge.grace + EASY.room / 2, r = season(s, 1, { gatePrice });
  assert.ok(!('overcharge' in r)); const x = season(fair(), 1, { gatePrice }).overcharge!; near(x.over, overCharge(gatePrice, worth)); assert.ok(x.over > 0);
  const p = plan(s, 1, { gatePrice: worth * 1.4 }), poor = { ...simulateSeason(s, p), satisfaction: 45 }; near(winter(s, poor, p, []).state.grudge! / winter(fair(), { ...simulateSeason(fair(), p), satisfaction: 45 }, p, []).state.grudge!, 1, 0.5);
});

// --- As a game plays it ---

test('a season on any level stepped by the hour gives what the whole season gives, and the state survives JSON', () => {
  for (const level of LEVELS) for (const start of STARTS) {
    const s: FairState = JSON.parse(JSON.stringify(fair(level, 5, start))), p = plan(s, 0.4, { curfew: 12, gatePrice: 16 }); assert.deepEqual(s, fair(level, 5, start));
    let x = beginSeason(s, p);
    while (x.days.length < x.contexts.length) { let d = openDay(s, p, x); while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d))); x = JSON.parse(JSON.stringify(closeDay(x, d))); }
    assert.deepEqual(finishSeason(s, p, x), simulateSeason(s, p));
  }
});
test('easy is kinder than standard and standard than hard, in the first season and over six', () => {
  for (const start of STARTS) {
    const all = LEVELS.map((level) => seeds(40).map((k) => runFair(k, BOTS.balanced, 6, fair(level, k, start)))), first = all.map((rs) => total(rs.map((r) => r.years[0]!.season.net))), six = all.map((rs) => total(rs.map((r) => r.years.reduce((n, y) => n + y.season.net, 0))));
    for (const x of [first, six]) assert.ok(x[0]! > x[1]! && x[1]! > x[2]!, `${start} ${x.map(Math.round)}`);
  }
});
test('nothing breaks on any level with any manager', () => {
  for (const level of LEVELS) for (const start of STARTS) for (const bot of Object.values(BOTS)) for (const y of runFair(4, bot, 4, fair(level, 4, start)).years) assert.deepEqual(notFinite(y.season), []);
});
