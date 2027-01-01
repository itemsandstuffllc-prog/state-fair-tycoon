/** Addendum 16: restrooms and shade that count at today's fair, and what the managers do about them there. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAME_RULES, RULES_BEFORE_GAMES, RULES_BEFORE_TODAYS_GROUNDS, SWITCHES, TODAYS_GROUNDS_RULE, someSwitches } from '../src/core/balance.ts';
import { dayOfWeek, makeContext, seasonContexts } from '../src/core/context.ts';
import { advanceHour, dayOver } from '../src/core/day.ts';
import { PARTS, todaysGrounds } from '../src/core/grounds.ts';
import { LEVELS } from '../src/core/levels.ts';
import { newFair } from '../src/core/offseason.ts';
import { closedRestrooms, portableRent, restroomPlan } from '../src/core/restrooms.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { shadePlan } from '../src/core/shade.ts';
import { RESTROOM_BUILDINGS } from '../src/data/ohio_restrooms.ts';
import { sameFingerprint } from '../src/runners/fingerprint.ts';
import { notFinite } from '../src/runners/finite.ts';
// The runners import each other in a ring, which has to be entered here.
import '../src/runners/lab.ts';
import { BEFORE, WITH_TODAYS_GROUNDS, figuresOf, printOf } from '../src/runners/todays_grounds.ts';
import { AGAIN_MARK } from '../src/runners/calendar.ts';
import { checkCalendarTargets, checkLevelTargets } from '../src/runners/targets.ts';
import { bothFairs, speaksOfToday } from '../src/runners/goals_today.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { FairState, Level, Policy, SeasonResult, StartKind, Weather } from '../src/core/types.ts';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1), total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]) => total(xs) / xs.length;
const near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (on = true, seed = 1, start: StartKind = 'today', level?: Level): FairState => newFair(seed, start, undefined, undefined, undefined, on ? WITH_TODAYS_GROUNDS : RULES_BEFORE_TODAYS_GROUNDS, level);
type Who = keyof typeof BOTS;
const own = (s: FairState, who: Who = 'balanced'): Policy => BOTS[who].policy(s, null), G = T.todaysGrounds, DAYS = T.calendar.seasonDays;
const season = (seed: number, who: Who = 'balanced', on = true, change: (p: Policy) => void = () => {}): SeasonResult => { const s = fair(on, seed), p = own(s, who); change(p); return simulateSeason(s, p); };
const home = (r: SeasonResult) => total(r.days.map((d) => d.grounds!.restrooms!.leftEarly)), nobody = (p: Policy) => { p.portables = [0, 0, 0, 0, 0, 0]; p.attendants = Array(DAYS).fill(0); };
const people = (s: FairState, p: Policy) => p.attendants.map((x) => x * restroomPlan(s, p).complement);

// --- The rule ---

test("today's grounds are a rule of the game, are off by default in the simulation, and are in no older list", () => {
  assert.equal(TODAYS_GROUNDS_RULE, 'todaysGrounds'); assert.equal(GAME_RULES.at(-2), TODAYS_GROUNDS_RULE); assert.equal(ALL_SWITCHES.at(-2), TODAYS_GROUNDS_RULE); assert.deepEqual([...RULES_BEFORE_TODAYS_GROUNDS], [...RULES_BEFORE_GAMES, 'games']);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_TODAYS_GROUNDS]) assert.ok(!(list as readonly string[]).includes('todaysGrounds'));
  assert.ok(!('todaysGrounds' in someSwitches(true)) && !('todaysGrounds' in newFair(1).balance) && !('todaysGrounds' in fair(false).balance)); assert.equal(fair().balance.todaysGrounds, true);
});
test("T6. with the rule off nobody waits for a restroom at today's fair, and three seasons of every manager on every level at both fairs are the ones from before it was written", () => {
  const s = fair(false), p = own(s); assert.ok(!todaysGrounds(s) && PARTS.every((k) => !s.parts[k])); assert.deepEqual([p.portables, p.attendants], [Array(6).fill(0), Array(DAYS).fill(1)]);
  const r = simulateSeason(s, p); assert.ok(r.days.every((d) => !('grounds' in d) && !('restroomLines' in d.satisfactionLines)) && r.costs.restrooms === 0);
  assert.equal(Object.keys(BEFORE).length, 30); for (const [k, was] of Object.entries(BEFORE)) { const [start, level, who] = k.split(' ') as [StartKind, Level, Who]; assert.ok(sameFingerprint(printOf(start, level, who), was), k); }
});
test('T6. under the rule every season of the run-down fair is what it was, for every manager on every level', () => {
  for (const level of LEVELS) for (const [who, bot] of Object.entries(BOTS)) for (const k of seeds(3)) {
    const a = fair(true, k, 'rundown', level), b = fair(false, k, 'rundown', level); assert.ok(!todaysGrounds(a)); assert.deepEqual(own(a, who as Who), own(b, who as Who));
    assert.equal(figuresOf(runFair(k, bot, 6, a)), figuresOf(runFair(k, bot, 6, b)), `${level} ${who} ${k}`);
  }
});

// --- What today's fair has ---

test("today's fair has every restroom building open, its shade and a park in good order, and nothing else of Addendum 6", () => {
  const s = fair(), old = fair(false); assert.deepEqual(PARTS.filter((k) => s.parts[k]), ['restrooms', 'shade']); assert.deepEqual([...G.parts], ['restrooms', 'shade']);
  assert.deepEqual(s.restrooms, { open: [...RESTROOM_BUILDINGS], built: [0, 0, 0, 0, 0, 0] }); assert.deepEqual(closedRestrooms(s), [0, 0, 0, 0, 0, 0]); assert.equal(total(s.restrooms.open), 23); assert.equal(restroomPlan(s, own(s)).complement, 46);
  assert.deepEqual(shadePlan(s), { value: [...T.shade.value], places: [...T.shade.places] }); assert.ok(shadePlan(fair(true, 1, 'rundown')).places[3]! < shadePlan(s).places[3]!);
  // Nothing else of the fair is another.
  const { parts: _, balance: __, ...a } = s, { parts: ___, balance: ____, ...b } = old; assert.deepEqual(a, b);
  assert.deepEqual(newFair(1, 'today', undefined, undefined, ['dairy'], WITH_TODAYS_GROUNDS).parts, { restrooms: true, chairlift: false, butter: false, dairy: true, shade: true });
});
test('buildings named as shut in the numbers are shut and can be opened again', () => {
  const shut = G.shut as unknown as number[], was = [...shut]; shut[4] = 2;
  try { const s = fair(); assert.deepEqual(s.restrooms.open, [3, 0, 0, 3, 13, 2]); assert.deepEqual(closedRestrooms(s), [0, 0, 0, 0, 2, 0]); } finally { shut.splice(0, 6, ...was); }
  assert.deepEqual(fair().restrooms.open, [...RESTROOM_BUILDINGS]);
});

// --- The managers ---

test('each manager has a restroom plan in character, in the steps the page has, and the default settings do no more than they did', () => {
  const s = fair(), at = (who: Who) => { const p = own(s, who); return { units: total(p.portables), rent: portableRent(p), crew: people(s, p), p }; }, [b, c, g, n, d] = (['balanced', 'cautious', 'greedy', 'no_security', 'baseline'] as const).map(at) as [ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>, ReturnType<typeof at>];
  assert.ok(b.units > c.units && c.units > 0 && g.units === 0); assert.ok(total(b.crew) > total(c.crew) && total(c.crew) > 0 && total(g.crew) === 0);
  assert.deepEqual([n.p.portables, n.p.attendants], [b.p.portables, b.p.attendants]); assert.deepEqual(d.p, own(fair(false), 'baseline')); for (const x of c.crew) near(x, 46);
  for (const x of [b, c, g]) assert.ok(x.p.portables.every((u) => u % 5 === 0 && u <= 60)); b.crew.forEach((x, day) => near(x, G.plans.balanced.attendants[dayOfWeek(day) >= 5 ? 'weekend' : 'week']));
  // Restrooms are all that the plan touches.
  for (const who of Object.keys(BOTS) as Who[]) { const { portables: _, attendants: __, ...a } = own(s, who), { portables: ___, attendants: ____, ...o } = own(fair(false), who); assert.deepEqual(a, o, who); }
});
test('the balanced manager plants a zone each winter he can pay for it, in his order, and the others none', () => {
  let grown = 0; const order: readonly number[] = G.plans.balanced.trees;
  for (const k of seeds(6)) {
    const ys = runFair(k, BOTS.balanced, 5, fair(true, k)).years;
    for (const [i, y] of ys.entries()) { const t = y.next.trees, had = i === 0 ? 0 : ys[i - 1]!.next.trees.length; assert.ok(t.length - had <= 1 && t.length <= order.length); assert.deepEqual(t.map((x) => x.zone), order.slice(0, t.length)); if (t.length > had) { assert.equal(t.at(-1)!.planted, y.year + 1); grown++; } }
    for (const who of ['cautious', 'greedy', 'baseline'] as const) assert.ok(runFair(k, BOTS[who], 3, fair(true, k)).years.every((y) => y.next.trees.length === 0));
  }
  assert.ok(grown >= 6, `${grown} zones planted`); assert.ok(runFair(1, BOTS.balanced, 5, fair(false)).years.every((y) => y.next.trees.length === 0));
  const poor = { ...fair(), cash: G.plans.balanced.reserve }; assert.equal(BOTS.balanced.works!(poor, season(1)).plantTrees, undefined); assert.equal(BOTS.balanced.works!({ ...poor, cash: 2 * poor.cash }, season(1)).plantTrees, order[0]);
});

// --- What it does ---

test('T1. with his plan the visitors stay as they were, and the rule costs what the units, the attendants and the shade cost', () => {
  const on = seeds(60).map((k) => season(k)), off = seeds(60).map((k) => season(k, 'balanced', false)), v = mean(on.map((r) => r.visitors)) / mean(off.map((r) => r.visitors)) - 1, money = mean(on.map((r, i) => r.net - off[i]!.net));
  assert.ok(Math.abs(v) <= 0.02, `${v}`); const s = fair(), p = own(s), pay = portableRent(p) + total(people(s, p)) * T.staff.wage * T.staff.hoursPerDay;
  for (const r of on) near(r.costs.restrooms, pay, 1e-3); const had = G.onPayroll * T.staff.wage * T.staff.hoursPerDay * DAYS; assert.ok(money < had - pay && money > had - pay - 40_000, `${money} against ${had - pay}`);
});
test("what today's fair had before its restrooms counted is not paid for twice: its usual attendants come out of its payroll, and its score starts as much higher as the new lines take off", () => {
  const had = G.onPayroll * T.staff.wage * T.staff.hoursPerDay * DAYS, s = fair(); near(G.onPayroll, restroomPlan(s, own(s, 'baseline')).complement);
  for (const who of Object.keys(BOTS) as Who[]) near(season(1, who).costs.wages, season(1, who, false).costs.wages - had, 1e-3);
  // So the crew that it always had costs it nothing more.
  const a = season(1, 'baseline'), b = season(1, 'baseline', false); near(a.costs.wages + a.costs.restrooms, b.costs.wages, 1e-3);
  const points = seeds(40).map((k) => season(k).satisfaction - season(k, 'balanced', false).satisfaction); assert.ok(Math.abs(mean(points)) < 0.1, `${mean(points)} points`);
  for (const d of season(1).days) near(d.satisfactionLines.start, T.satisfaction.start + G.startsAt); for (const d of season(1, 'balanced', false).days) assert.equal(d.satisfactionLines.start, T.satisfaction.start);
  const r = fair(true, 1, 'rundown'), old = fair(false, 1, 'rundown'); assert.deepEqual(simulateSeason(r, own(r)).costs, simulateSeason(old, own(old)).costs);
});
test('T2. with his plan fewer than 1 guest in 200 goes home over restroom lines, and with no units more do', () => {
  const at = (change?: (p: Policy) => void) => { const rs = seeds(80).map((k) => season(k, 'balanced', true, change)); return mean(rs.map(home)) / mean(rs.map((r) => r.visitors)); };
  const his = at(); assert.ok(his < 1 / 200 && his > 0, `1 in ${1 / his}`); assert.ok(at((p) => { p.portables = [0, 0, 0, 0, 0, 0]; }) > 1 / 200);
});
test('T3. on the two Saturdays, with no units and no attendants, guests wait, more go home and they are less satisfied', () => {
  let more = 0, points = 0, wait = 0; const n = 30;
  for (const k of seeds(n)) { const a = season(k), b = season(k, 'balanced', true, nobody); for (const d of [3, 10]) { more += b.days[d]!.grounds!.restrooms!.leftEarly - a.days[d]!.grounds!.restrooms!.leftEarly; points += (a.days[d]!.satisfaction - b.days[d]!.satisfaction) / (2 * n); wait += Math.max(...b.days[d]!.grounds!.restrooms!.waits.flat()) / (2 * n); } }
  assert.ok(more > 0 && points >= 1 && wait >= 8, `${more} ${points} ${wait}`);
});
test('T3. on a hot day guests rest in the shade of today\'s fair, and it takes off some of the heat', () => {
  const hot = (s: FairState, p: Policy) => { const days = seasonContexts(s.seed, 1).days.map((d) => makeContext(s.seed, 1, d.day, 'hot' as Weather)); let x = beginSeason(s, p, days), d = openDay(s, p, x); while (!dayOver(d)) d = advanceHour(d); x = closeDay(x, d); return x.days[0]!; };
  for (const k of seeds(5)) { const s = fair(true, k), p = { ...own(s), cooling: [0, 0, 0, 0, 0, 0] }, a = hot(s, p), b = hot({ ...s, parts: { ...s.parts, shade: false } }, p); assert.ok(a.grounds!.shade!.restHours > 10_000 && b.grounds!.shade === null); assert.ok(a.satisfactionLines.heat > b.satisfactionLines.heat && a.grounds!.heatExits < b.grounds!.heatExits); }
});
test('T4. the cautious and the greedy manager come out in character: each spends less than the balanced one and has dirtier restrooms', () => {
  const at = (who: Who) => { const rs = seeds(30).map((k) => season(k, who)); return { cost: mean(rs.map((r) => r.costs.restrooms)), clean: mean(rs.flatMap((r) => r.days.map((d) => d.grounds!.restrooms!.condition))) }; }, [b, c, g] = [at('balanced'), at('cautious'), at('greedy')];
  assert.ok(b.cost > c.cost && c.cost > g.cost && g.cost === 0); assert.ok(b.clean > c.clean && c.clean > g.clean + 0.3);
});

// --- As a game plays it ---

test('a season stepped by the hour through JSON gives what the whole season gives, and no figure of a run is broken', () => {
  const s: FairState = JSON.parse(JSON.stringify(fair(true, 5))), p = own(s); let x = beginSeason(s, p);
  while (x.days.length < x.contexts.length) { let d = openDay(s, p, x); while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d))); x = JSON.parse(JSON.stringify(closeDay(x, d))); }
  assert.deepEqual(finishSeason(s, p, x), simulateSeason(s, p));
  for (const level of LEVELS) for (const bot of Object.values(BOTS)) for (const y of runFair(4, bot, 6, fair(true, 4, 'today', level)).years) assert.deepEqual(notFinite(y.season), []);
});
test("the numbers of the two fairs are put together with their counts added, and only the goals that read today's fair are measured again", () => {
  assert.deepEqual(bothFairs({ ca_rd_x: 1, cs_hard: 2, again_lv_moved: 1 }, { ca_td_x: 3, cs_hard: 5, again_lv_moved: 0 }), { ca_rd_x: 1, ca_td_x: 3, cs_hard: 7, again_lv_moved: 1 });
  // Which numbers the goals read, found by handing them made-up ones.
  const asked = new Set<string>(), any = (o: Record<string, number>) => new Proxy(o, { get: (x, k) => (typeof k === 'string' ? (asked.add(k), x[k] ?? 1) : undefined) });
  checkLevelTargets(any({})); const level = [...asked]; checkCalendarTargets(any(Object.fromEntries(level.map((k) => [`${AGAIN_MARK}${k}`, 1]))));
  const mine = speaksOfToday(Object.fromEntries([...asked, ...level.map((k) => `${AGAIN_MARK}${k}`)].map((k) => [k, 1])));
  for (const id of ['143b', '135', '144', '156', '171']) assert.ok(mine.has(id), id); for (const id of ['142', '143a', '148', '170']) assert.ok(!mine.has(id), id);
});
