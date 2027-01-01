/** Addendum 17: overcharging and hard that bite again. Numbers of the levels and no new rule of the fair. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAME_RULES, LEVELS_AGAIN_RULE, RULES_BEFORE_GAMES, RULES_BEFORE_LEVELS_AGAIN, RULES_BEFORE_TODAYS_GROUNDS, SWITCHES, someSwitches } from '../src/core/balance.ts';
import { fairGatePrice } from '../src/core/day.ts';
import { LEVELS, STANDARD, levelOf, loanRate } from '../src/core/levels.ts';
import { annuity, newFair } from '../src/core/offseason.ts';
import { runFair } from '../src/core/run.ts';
import { beginSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { cardRules } from '../src/core/themes.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { sameFingerprint } from '../src/runners/fingerprint.ts';
import { notFinite } from '../src/runners/finite.ts';
// The runners import each other in a ring, which has to be entered here.
import '../src/runners/lab.ts';
import { latestGoals } from '../src/runners/addendum17.ts';
import { readCsv } from '../src/runners/addendum13.ts';
import { BEFORE, FORECAST, HONEST, WITH_LEVELS_AGAIN, figuresOf, printOf } from '../src/runners/levels_again.ts';
import { AGAIN_MARK } from '../src/runners/calendar.ts';
import { checkCalendarTargets, checkLevelTargets } from '../src/runners/targets.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { FairState, Level, LevelNumber, LevelNumbers, StartKind } from '../src/core/types.ts';

const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1), mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length, STARTS = ['rundown', 'today'] as const, A = T.levelsAgain;
const fair = (level: Level = 'standard', on = true, seed = 1, start: StartKind = 'rundown', only?: readonly LevelNumber[]): FairState => newFair(seed, start, undefined, undefined, undefined, on ? WITH_LEVELS_AGAIN : RULES_BEFORE_LEVELS_AGAIN, level, only);
type Who = keyof typeof BOTS;
const half = (x: number) => Math.round(2 * x) / 2;
/** The balanced manager's first season on a fair, with a price some times what the fair is worth. */
function priced(s: FairState, times?: number): number { const p = BOTS.balanced.policy(s, null); return simulateSeason(s, times === undefined ? p : { ...p, gatePrice: half(times * fairGatePrice(s, p, foodMarkets(s, p).offer)) }).net; }

test('the new level numbers are a rule of the game, are off by default in the simulation, and are in no older list', () => {
  assert.equal(GAME_RULES.at(-1), LEVELS_AGAIN_RULE); assert.equal(ALL_SWITCHES.at(-1), LEVELS_AGAIN_RULE); assert.deepEqual([...RULES_BEFORE_LEVELS_AGAIN], [...RULES_BEFORE_TODAYS_GROUNDS, 'todaysGrounds']); assert.deepEqual([...WITH_LEVELS_AGAIN], [...GAME_RULES]);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_GAMES, RULES_BEFORE_LEVELS_AGAIN]) assert.ok(!(list as readonly string[]).includes('levelsAgain'));
  assert.ok(!('levelsAgain' in someSwitches(true)) && !('levelsAgain' in newFair(1).balance) && !('levelsAgain' in fair('hard', false).balance)); assert.equal(fair().balance.levelsAgain, true);
});
test('standard gets one new number and hard three, each harsher than it was, and the rest and all of easy stay', () => {
  assert.deepEqual(Object.keys(A).sort(), ['hard', 'standard']); assert.deepEqual(Object.keys(A.standard), ['stayHome']); assert.deepEqual(Object.keys(A.hard).sort(), ['breakdowns', 'interest', 'stayHome']); assert.equal(A.hard.stayHome, 2.9);
  for (const level of ['standard', 'hard'] as const) for (const [k, now] of Object.entries(A[level])) assert.ok(now > T.levels[level][k as LevelNumber], `${level} ${k}`);
  for (const level of LEVELS) { const x: Partial<LevelNumbers> = level === 'easy' ? {} : A[level]; assert.deepEqual(levelOf(fair(level)), { ...T.levels[level], ...x }); assert.equal(levelOf(fair(level, false)), T.levels[level]); }
  assert.equal(levelOf({}), STANDARD); assert.equal(levelOf({ level: 'hard' }), T.levels.hard);
});
test('the loan of a hard fair is drawn up and paid at its new interest, and the other levels\' is as it was', () => {
  const rate = T.loan.rate + A.hard.interest; assert.equal(loanRate(fair('hard')), rate); assert.equal(fair('hard').loan.payment, annuity(T.loan.principal, rate, T.loan.years));
  for (const level of ['easy', 'standard'] as const) { assert.equal(loanRate(fair(level)), T.loan.rate); assert.deepEqual(fair(level).loan, fair(level, false).loan); }
});
test('with only some of a level\'s numbers named, the rest are those that standard has now', () => {
  assert.deepEqual(levelOf(fair('hard', true, 1, 'rundown', ['interest'])), { ...STANDARD, ...A.standard, interest: A.hard.interest }); assert.deepEqual(levelOf(fair('hard', false, 1, 'rundown', ['interest'])), { ...STANDARD, interest: T.levels.hard.interest });
});
test('the numbers reach the day and the theme cards, and a fair without the rule carries no mark of them', () => {
  for (const level of ['standard', 'hard'] as const) { const s = fair(level), p = BOTS.balanced.policy(s, null); assert.deepEqual(openDay(s, p, beginSeason(s, p)).inputs.level, levelOf(s)); assert.deepEqual(cardRules(s).level, levelOf(s)); }
  const s = fair('standard', false), p = BOTS.balanced.policy(s, null); assert.ok(!('level' in openDay(s, p, beginSeason(s, p)).inputs));
});
test('with the rule off three seasons of every manager on every level at both fairs are the ones from before it was written', () => {
  assert.equal(Object.keys(BEFORE).length, 30); for (const [k, was] of Object.entries(BEFORE)) { const [start, level, who] = k.split(' ') as [StartKind, Level, Who]; assert.ok(sameFingerprint(printOf(start, level, who), was), k); }
});
test('under the rule easy is what it was for every manager, and so is standard at the run-down fair for those who do not overcharge', () => {
  const same = (level: Level, who: Who, start: StartKind, k: number) => assert.equal(figuresOf(runFair(k, BOTS[who], 6, fair(level, true, k, start))), figuresOf(runFair(k, BOTS[who], 6, fair(level, false, k, start))), `${level} ${who} ${start} ${k}`);
  for (const k of seeds(3)) { for (const who of Object.keys(BOTS) as Who[]) for (const start of STARTS) same('easy', who, start, k); for (const who of HONEST) same('standard', who, 'rundown', k); }
});
test('on standard a quarter over at the run-down fair gains less in the first season than it did, and still gains', () => {
  const gain = (on: boolean) => mean(seeds(60).map((k) => priced(fair('standard', on, k), 1.25) - priced(fair('standard', on, k))));
  const was = gain(false), now = gain(true); assert.ok(now > 0 && now < was - 20_000, `${now} and ${was}`);
});
test('on standard a quarter over, held, loses money over six seasons in the twelve forecast fairs of the game, which are the ones the page plays', () => {
  const page = JSON.parse(readFileSync(new URL('../../src/plan/plan.json', import.meta.url), 'utf8')) as { forecast: { seeds: number[]; played: number }; years: { runs: number; seasons: number } };
  assert.deepEqual([...FORECAST], page.forecast.seeds.slice(0, page.forecast.played)); assert.equal(page.years.runs, FORECAST.length); assert.equal(page.years.seasons, 6);
  const six = (on: boolean, over: boolean) => mean(FORECAST.map((k) => { const s = fair('standard', on, k), first = BOTS.balanced.policy(s, null), price = half(1.25 * fairGatePrice(s, first, foodMarkets(s, first).offer)); return runFair(k, over ? { ...BOTS.balanced, policy: (x, last) => ({ ...BOTS.balanced.policy(x, last), gatePrice: price }) } : BOTS.balanced, 6, s).years.reduce((n, y) => n + y.season.net, 0); }));
  const now = six(true, true) - six(true, false); assert.ok(now < -100_000, `${now}`); assert.ok(six(false, true) - six(false, false) > 0);
});
test('on hard a tenth over loses more in the first season than it did, at both fairs', () => {
  for (const start of STARTS) { const gain = (on: boolean) => mean(seeds(300).map((k) => priced(fair('hard', on, k, start), 1.1) - priced(fair('hard', on, k, start)))); const now = gain(true); assert.ok(now < -5_000 && now < gain(false), `${start} ${now}`); }
});
test('on hard rides are down more of the time than they were, and no figure of a run is broken', () => {
  for (const start of STARTS) { const down = (on: boolean) => { const s = fair('hard', on, 1, start), p = BOTS.balanced.policy(s, null); return openDay(s, p, beginSeason(s, p)).inputs.downtime; }; assert.ok(Math.abs(down(true) / down(false) - A.hard.breakdowns / T.levels.hard.breakdowns) < 1e-9); }
  for (const level of LEVELS) for (const bot of Object.values(BOTS)) for (const start of STARTS) for (const y of runFair(4, bot, 6, fair(level, true, 4, start)).years) assert.deepEqual(notFinite(y.season), []);
});
test('the older goals are set beside the last table that measured them', () => {
  const asked = new Set<string>(), any = (o: Record<string, number>) => new Proxy(o, { get: (x, k) => (typeof k === 'string' ? (asked.add(k), x[k] ?? 1) : undefined) });
  checkLevelTargets(any({})); const level = [...asked], goals = any(Object.fromEntries(level.map((k) => [`${AGAIN_MARK}${k}`, 1]))), ids = checkCalendarTargets(goals).map((t) => t.id);
  const read = (f: string) => readCsv(readFileSync(new URL(`../results/${f}.csv`, import.meta.url), 'utf8')).slice(1), full = read('126_goals_with_full_stalls'), today = read('136_todays_goals');
  const rows = latestGoals(goals, [...full, ...today]).rows; assert.deepEqual(rows.map((r) => r[0]), ids); for (const r of rows) assert.equal(r[4], (today.find((x) => x[0] === r[0]) ?? full.find((x) => x[0] === r[0]))![5]);
});
