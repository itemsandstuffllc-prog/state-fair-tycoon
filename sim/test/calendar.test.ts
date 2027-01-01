/** Addendum 13: theme days that pay their way in a first season, and managers who run a calendar of their own. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BOTS, CALENDARS } from '../src/bots.ts';
import { ALL_SWITCHES, CALENDAR_RULE, GAME_RULES, RULES_BEFORE_CALENDAR, RULES_BEFORE_LEVELS, SWITCHES, someSwitches } from '../src/core/balance.ts';
import { advanceHour, dayOver } from '../src/core/day.ts';
import { LEVELS, STANDARD } from '../src/core/levels.ts';
import { newFair } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { runFair } from '../src/core/run.ts';
import type { Bot, RunResult } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { cardOf, cardRules, morningLift, shiftedVisits, themeFor, themeLift } from '../src/core/themes.ts';
import { NEAR, fingerprint } from '../src/runners/fingerprint.ts';
import { notFinite } from '../src/runners/finite.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { CardId, FairState, Level, Policy, StartKind } from '../src/core/types.ts';

const ON = [...RULES_BEFORE_CALENDAR, CALENDAR_RULE], STARTS: StartKind[] = ['rundown', 'today'], MONDAY = 5, SATURDAY = 10;
/** The cards a player can pick. */
const PICKS = (Object.keys(T.themes.cards) as CardId[]).filter((id) => id !== 'seniorMorning');
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1), total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (on: boolean, seed = 1, start: StartKind = 'rundown', level?: Level): FairState => newFair(seed, start, undefined, undefined, undefined, on ? ON : RULES_BEFORE_CALENDAR, level);
const EMPTY: Pick<Policy, 'calendar' | 'dealDays' | 'show' | 'showDays'> = { calendar: Array(12).fill(null), dealDays: [], show: 'none', showDays: [] };
const only = (...days: [number, CardId][]): Policy['calendar'] => EMPTY.calendar.map((_, d) => days.find(([at]) => at === d)?.[1] ?? null);
/** The balanced manager's plan with a calendar of cards and nothing else on it. */
const plan = (s: FairState, calendar: Policy['calendar'] = EMPTY.calendar): Policy => ({ ...BOTS.balanced.policy(s, null), ...EMPTY, calendar });
/** What a calendar of cards does to the first season's money, against none. */
const gain = (calendar: Policy['calendar'], start: StartKind, level: Level = 'standard', n = 60) => total(seeds(n).map((k) => { const s = fair(true, k, start, level); return simulateSeason(s, plan(s, calendar)).net - simulateSeason(s, plan(s)).net; })) / n;
const ruled = cardRules(fair(true)), hard = cardRules(fair(true, 1, 'rundown', 'hard'));

// --- The rule ---

test('the calendar rule is a rule of the game, is off by default in the simulation, and is in no older list', () => {
  assert.deepEqual([...GAME_RULES], [...RULES_BEFORE_CALENDAR, 'calendar', 'games', 'todaysGrounds', 'levelsAgain']); assert.deepEqual([...RULES_BEFORE_CALENDAR], [...RULES_BEFORE_LEVELS]); assert.deepEqual(ALL_SWITCHES.slice(-4), ['calendar', 'games', 'todaysGrounds', 'levelsAgain']);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_CALENDAR]) assert.ok(!(list as readonly string[]).includes('calendar'));
  assert.ok(!('calendar' in someSwitches(true)) && !('calendar' in newFair(1).balance) && !('calendar' in fair(false).balance)); assert.equal(fair(true).balance.calendar, true);
});
test('with the rule off, and on hard with it on, every card is the card it was', () => {
  for (const id of Object.keys(T.themes.cards) as CardId[]) { assert.equal(cardOf(id), T.themes.cards[id]); assert.equal(cardOf(id, cardRules(fair(false))), T.themes.cards[id]); assert.equal(cardOf(id, hard), T.themes.cards[id]); }
  const all: Policy['calendar'] = ['kids', 'sensory', 'freeMorning', 'charity', 'veterans', 'family', 'senior', 'freeMorning', 'college', 'cause', 'family', 'seniorMorning'];
  for (const start of STARTS) for (const k of seeds(4)) { const a = fair(true, k, start, 'hard'), b = fair(false, k, start, 'hard'), p = { ...plan(b, all), dealDays: [1, 8] }; assert.deepEqual(simulateSeason(a, p), simulateSeason(b, p)); }
});
test('a season with the cards of a year is the one it was before Addendum 13, with the rule off', () => {
  // Played by the code as it stood before the rule was written.
  const out = STARTS.flatMap((start) => LEVELS.flatMap((level) => seeds(3).map((k) => { const s = fair(false, k, start, level), r = simulateSeason(s, plan(s, ['kids', 'sensory', 'freeMorning', 'charity', 'veterans', 'family', 'senior', 'freeMorning', 'college', 'cause', 'family', 'cause'])); return [r.net, r.visitors, r.satisfaction, r.days.map((d) => [d.contribution, d.gate, d.lateTension])]; })));
  near(fingerprint(out), 164.87853052240706, NEAR);
});
test('a level between the two gets a part of the way in every number', () => {
  const half = { ...ruled, level: { ...STANDARD, themes: 0.5 } };
  for (const id of PICKS) {
    const [a, x, b] = [cardOf(id), cardOf(id, half), cardOf(id, ruled)];
    near(x.cost, (a.cost + b.cost) / 2); a.pays.forEach((v, s) => near(x.pays[s]!, (v + b.pays[s]!) / 2)); a.lift.forEach((v, s) => near(x.lift[s]!, (v + b.lift[s]!) / 2)); if (a.bring) near(x.bring!.per, (a.bring.per + b.bring!.per) / 2);
  }
  near(cardOf('freeMorning', half).morning!.free, (T.promotions.freeMorningEligible + T.themes.now.cards.freeMorning!.morning!.free) / 2);
});
test('every offer stays as it is told: who is let in free, who pays less, the points, and what the evening does', () => {
  for (const id of PICKS) {
    const a = cardOf(id), b = cardOf(id, ruled); assert.equal(b.name, a.name); assert.equal(b.discount, a.discount); assert.equal(b.goodwill, a.goodwill); for (const k of ['rides', 'calm', 'latePressure', 'beer', 'heatRisk', 'quietRides', 'leaveEarly'] as const) assert.deepEqual(b[k], a[k]);
    b.pays.forEach((x, s) => { assert.equal(x < 1, a.pays[s]! < 1, `${id} ${s}`); assert.ok(x >= a.pays[s]!); }); assert.ok(b.cost <= a.cost);
  }
  assert.equal(cardOf('senior', ruled).pays[2], 0, 'seniors get in free'); assert.ok(cardOf('family', ruled).pays.slice(1).every((x) => x > cardOf('family', ruled).pays[0]!), 'families get the most off');
  assert.ok(cardOf('freeMorning', ruled).morning!.free > 0.2);
});

// --- Who comes ---

test('a card brings as many guests of its own on a big day as on a weekday, and a second free morning brings fewer', () => {
  for (const [day, dow] of [[SATURDAY, 5], [9, 4], [11, 6]] as const) {
    const s = 1 / T.demand.dayOfWeek[dow]!, at = (d: number, r = ruled) => themeLift(themeFor({ ...defaultPolicy(), calendar: only([d, 'family']) }, d, r)!, 1)[0]!;
    assert.ok(s < 1); near(at(day), s * at(MONDAY)); near(at(day, hard), at(MONDAY, hard));
  }
  const p = { ...defaultPolicy(), calendar: only([MONDAY, 'freeMorning'], [6, 'freeMorning']) }, first = themeFor(p, MONDAY, ruled)!, second = themeFor(p, 6, ruled)!;
  near(morningLift(second, 1, ruled), T.themes.repeat * morningLift(first, 1, ruled)); near(morningLift(first, 0.5, ruled), morningLift(first, 1, ruled) / 2); assert.equal(morningLift(first, 0, hard), T.promotions.freeMorningNew); assert.equal(morningLift(themeFor({ ...p, calendar: only([1, 'cause']) }, 1, ruled)!, 1, ruled), 0);
});
test('three in ten of a discount card\'s guests still come from the other days', () => {
  const p = { ...defaultPolicy(), calendar: only([MONDAY, 'charity']) }, w = Array(12).fill(1), moved = shiftedVisits(p, w, 1, () => 1, ruled);
  near(total(moved), T.themes.shifted * total(themeLift(themeFor(p, MONDAY, ruled)!, 1).map((x, s) => x * T.segments.share[s]!)));
  assert.ok(shiftedVisits({ ...p, calendar: only([MONDAY, 'cause']) }, w, 1, () => 1, ruled).every((x) => x === 0));
});
test('a season moves guests from the other days by the card of its own rules: more for a Senior Day under the calendar rule, and as many as before on hard', () => {
  // Each extra senior brings more paying company under the rule, so more of that day's crowd would have come on another day.
  const calendar = only([MONDAY, 'senior']), other = MONDAY + 1, moved = (s: FairState): number => beginSeason(s, plan(s, calendar)).moved[other]!;
  const off = moved(fair(false)), on = moved(fair(true));
  assert.ok(on > off, `${on} is not over ${off}`);
  near(moved(fair(true, 1, 'rundown', 'hard')), moved(fair(false, 1, 'rundown', 'hard')));
});

// --- Part A: the money ---

test('A1. on easy and standard no card on a Monday costs its first season more than $2,000, at either fair, and none earns over $60,000', () => {
  for (const start of STARTS) for (const level of ['easy', 'standard'] as const) for (const id of PICKS) { const x = gain(only([MONDAY, id]), start, level, 100); assert.ok(x >= -2_000 && x <= 60_000, `${id} ${start} ${level} ${x}`); }
});
test('A3. a theme is a choice: a Saturday earns less than a Monday, and a second run brings fewer guests than the first', () => {
  for (const start of STARTS) for (const id of PICKS) {
    assert.ok(gain(only([SATURDAY, id]), start) < gain(only([MONDAY, id]), start), `${id} ${start}`);
    const s = seeds(20).map((k) => fair(true, k, start)), guests = (c: Policy['calendar'], day: number) => total(s.map((f) => simulateSeason(f, plan(f, c)).days[day]!.visitors));
    const first = guests(only([MONDAY, id]), MONDAY) - guests(EMPTY.calendar, MONDAY), again = guests(only([MONDAY, id], [6, id]), 6) - guests(only([MONDAY, id]), 6);
    assert.ok(first > 0 && again < 0.75 * first, `${id} ${start}: ${first} then ${again}`);
  }
});
test('past six themed days in a season each card brings fewer guests, and gives the points it gave', () => {
  const N = T.themes.now, days = (n: number): Policy => ({ ...defaultPolicy(), calendar: EMPTY.calendar.map((_, d) => (d === MONDAY ? 'family' : d < (n > MONDAY ? n : n - 1) ? 'cause' : null)) });
  for (const n of [1, 5, 6, 7, 12]) { const p = days(n), t = themeFor(p, MONDAY, ruled)!; assert.equal(p.calendar.filter((c) => c).length, n); near(t.pull, Math.min(1, N.freshDays / n) ** N.fade); assert.equal(t.pull < 1, n > 6); assert.equal(themeFor(p, MONDAY, hard)!.pull, 1); assert.equal(t.goodwill, themeFor(p, MONDAY)!.goodwill); }
});
test('A3. twelve themed days earn less in the first season than six on the days with room', () => {
  // The best six and the best twelve that experiment 99 found at each fair.
  const found: Record<StartKind, [Policy['calendar'], Policy['calendar']]> = {
    rundown: [only([1, 'charity'], [5, 'senior'], [6, 'freeMorning'], [7, 'veterans'], [8, 'family'], [9, 'cause']), ['kids', 'charity', 'cause', 'cause', 'cause', 'senior', 'freeMorning', 'veterans', 'family', 'cause', 'cause', 'cause']],
    today: [only([1, 'charity'], [2, 'kids'], [5, 'family'], [6, 'freeMorning'], [9, 'kids'], [11, 'kids']), ['college', 'charity', 'kids', 'cause', 'cause', 'family', 'freeMorning', 'cause', 'veterans', 'kids', 'cause', 'kids']],
  };
  for (const start of STARTS) { const [six, twelve] = found[start].map((c) => gain(c, start, 'standard', 100)) as [number, number]; assert.ok(twelve < six - 5_000, `${start} ${six} ${twelve}`); }
});

// --- Part B: the managers ---

const cleared = (bot: Bot): Bot => ({ ...bot, policy: (s, last) => ({ ...bot.policy(s, last), ...structuredClone(EMPTY) }) });
/** A run without the mark of the rule on its fairs. */
const plain = (s: FairState): FairState => { const balance = { ...s.balance }; delete balance.calendar; return { ...s, balance }; };
const bare = (r: RunResult) => ({ final: plain(r.final), years: r.years.map((y) => ({ ...y, next: plain(y.next) })) });

/** Whole runs are held against each other by their prints: a list of every difference between two of them does not fit in memory. */
const print = (r: RunResult): string => createHash('sha256').update(JSON.stringify(r)).digest('hex');

test('B3. a manager whose calendar is cleared plays exactly the seasons he played before he had one, on every level at both fairs', () => {
  for (const [name, bot] of Object.entries(BOTS)) for (const start of STARTS) for (const level of LEVELS) for (const k of seeds(2)) assert.equal(print(bare(runFair(k, cleared(bot), 4, fair(true, k, start, level)))), print(bare(runFair(k, bot, 4, fair(false, k, start, level)))), `${name} ${start} ${level} ${k}`);
});
test('the managers have an empty calendar without the rule and their own with it, every season and on every level, and it is all that sets the two apart', () => {
  for (const [name, bot] of Object.entries(BOTS)) for (const start of STARTS) for (const level of LEVELS) {
    const a = fair(false, 1, start, level), b = fair(true, 1, start, level), last = simulateSeason(a, bot.policy(a, null)), own = CALENDARS[(name === 'no_security' ? 'balanced' : name) as 'balanced'] ?? EMPTY;
    for (const l of [null, last]) { const off = bot.policy(a, l); assert.deepEqual({ ...off, ...EMPTY }, off); assert.deepEqual(bot.policy(b, l), { ...off, ...own }); }
  }
  const s = fair(true); BOTS.balanced.policy(s, null).dealDays.push(3); BOTS.balanced.policy(s, null).calendar[0] = 'family'; assert.deepEqual(BOTS.balanced.policy(s, null).dealDays, [1, 8]); assert.equal(BOTS.balanced.policy(s, null).calendar[0], null);
});
test('each calendar is in character: within what the stands put up with, small for the cautious manager, at the stands\' expense for the greedy one', () => {
  const { balanced, cautious, greedy } = CALENDARS, cards = (c: Policy['calendar']) => c.filter((x) => x !== null), WEEKDAYS = [0, 1, 5, 6, 7, 8];
  assert.equal(balanced.dealDays.length, T.dealDay.tolerated); assert.ok(balanced.showDays.length <= T.show.freshNights && balanced.show === 'fireworks'); assert.ok(cards(balanced.calendar).length >= 4 && new Set(cards(balanced.calendar)).size === cards(balanced.calendar).length);
  for (const c of [balanced, cautious]) c.calendar.forEach((x, d) => { if (x) assert.ok(WEEKDAYS.includes(d)); });
  assert.ok(cards(cautious.calendar).length < cards(balanced.calendar).length && cautious.dealDays.length === 1 && cautious.show === 'none');
  assert.ok(cards(greedy.calendar).length === 0 && greedy.show === 'none' && greedy.dealDays.length === 12); for (const c of Object.values(CALENDARS)) assert.equal(c.calendar.length, 12);
});
test('B1. with his calendar the balanced manager ends the first season with more money and guests no less satisfied, on easy and standard at both fairs', () => {
  for (const start of STARTS) for (const level of ['easy', 'standard'] as const) {
    const d = seeds(80).map((k) => { const s = fair(true, k, start, level), p = BOTS.balanced.policy(s, null), a = simulateSeason(s, p), b = simulateSeason(s, { ...p, ...EMPTY }); return [a.net - b.net, a.satisfaction - b.satisfaction]; });
    assert.ok(total(d.map((x) => x[0]!)) > 0 && total(d.map((x) => x[1]!)) >= 0, `${start} ${level}`);
  }
});
test('B2. over six seasons his money, the name and the guests of season six are no lower for it, and the lender ends his run no more often', () => {
  for (const start of STARTS) {
    const at = (bot: Bot) => { const rs = seeds(60).map((k) => runFair(k, bot, 6, fair(true, k, start))), six = rs.filter((r) => r.years.length === 6); return { money: total(rs.map((r) => total(r.years.map((y) => y.season.net)))), name: total(rs.map((r) => r.years.at(-1)!.reputation)), guests: total(six.map((r) => r.years[5]!.season.visitors)) / six.length, ended: rs.filter((r) => r.final.fired).length }; };
    const a = at(BOTS.balanced), b = at(cleared(BOTS.balanced)); assert.ok(a.money >= b.money && a.name >= b.name && a.guests >= b.guests && a.ended <= b.ended, `${start} ${JSON.stringify([a, b])}`);
  }
});

// --- As a game plays it ---

test('a season with every manager\'s calendar stepped by the hour gives what the whole season gives, the state survives JSON, and every number is finite', () => {
  for (const level of LEVELS) for (const start of STARTS) for (const bot of Object.values(BOTS)) {
    const s: FairState = JSON.parse(JSON.stringify(fair(true, 5, start, level))), p = bot.policy(s, null); let x = beginSeason(s, p);
    while (x.days.length < x.contexts.length) { let d = openDay(s, p, x); while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d))); x = JSON.parse(JSON.stringify(closeDay(x, d))); }
    const r = finishSeason(s, p, x); assert.deepEqual(r, simulateSeason(s, p)); assert.deepEqual(notFinite(r), []);
    near(r.costs.themes, total(p.calendar.map((c) => (c ? cardOf(c, cardRules(s)).cost : 0)))); near(r.net, total(Object.values(r.revenue)) - total(Object.values(r.costs)), 1e-6);
  }
});
