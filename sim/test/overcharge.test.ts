/** Addendum 10: a ticket dearer than the fair is worth hurts more, the same season and for some seasons after. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, THEME_BOTS } from '../src/bots.ts';
import { ALL_SWITCHES, GAME_RULES, RULES_BEFORE_OVERCHARGE, SWITCHES, someSwitches } from '../src/core/balance.ts';
import { advanceHour, dayOver, fairGatePrice } from '../src/core/day.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { grudgeAfter, overCharge, staysHome } from '../src/core/overcharge.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { fixedBot, runFair } from '../src/core/run.ts';
import type { Bot, RunResult } from '../src/core/run.ts';
import { beginSeason, closeDay, finishSeason, openDay, simulateSeason } from '../src/core/season.ts';
import { siteEffects } from '../src/core/site.ts';
import { foodMarkets } from '../src/core/vendors.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import type { FairState, Policy, SeasonResult, StartKind } from '../src/core/types.ts';

const O = T.overcharge, ON = [...RULES_BEFORE_OVERCHARGE, 'overcharge'] as const, STARTS: StartKind[] = ['rundown', 'today'];
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const near = (a: number, b: number, d = 1e-9) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`);
const fair = (on: boolean, seed = 1, start: StartKind = 'rundown', change: Partial<FairState> = {}): FairState => ({ ...newFair(seed, start, undefined, undefined, undefined, on ? ON : RULES_BEFORE_OVERCHARGE), ...change });
const worthOf = (s: FairState, p: Policy): number => fairGatePrice(s, p, foodMarkets(s, p).offer);
/** The balanced manager's settings with the gate at some multiple of its worth, not rounded. */
const priced = (s: FairState, times: number): Policy => { const p = BOTS.balanced.policy(s, null); return { ...p, gatePrice: times * worthOf(s, p) }; };
/** A state without the switch that sets it apart, for a comparison. */
const plain = (s: FairState): FairState => { const balance = { ...s.balance }; delete balance.overcharge; return { ...s, balance }; };
const plainRun = (r: RunResult) => ({ final: plain(r.final), years: r.years.map((y) => ({ ...y, next: plain(y.next) })) });

// --- The switch ---

test('the switch is a rule of the game, is off by default in the simulation, and leaves no trace while it is off', () => {
  assert.ok(GAME_RULES.includes('overcharge')); assert.deepEqual([...GAME_RULES], [...ON, 'nights', 'calendar', 'games', 'todaysGrounds', 'levelsAgain']); assert.deepEqual([...ALL_SWITCHES], [...SWITCHES, 'shakedown', 'overcharge', 'nights', 'calendar', 'games', 'todaysGrounds', 'levelsAgain']);
  for (const list of [T.balance.on, SWITCHES, RULES_BEFORE_OVERCHARGE]) assert.ok(!(list as readonly string[]).includes('overcharge'));
  assert.ok(!('overcharge' in someSwitches(true)) && !('overcharge' in newFair(1).balance) && !('overcharge' in fair(false).balance));
  assert.equal(fair(true).balance.overcharge, true);
  const s = fair(false), p = priced(s, 1.5), r = simulateSeason(s, p);
  assert.ok(!('overcharge' in r)); assert.ok(!('grudge' in winter(s, r, p, []).state));
});

// --- Right away ---

test('nobody extra stays home within the grace, which covers a price rounded to 50 cents, and there is no cliff after it', () => {
  assert.ok(O.grace >= 0.25);
  for (const price of [0, 5, 9.99, 10, 10.25]) { assert.equal(overCharge(price, 10), 0); assert.equal(staysHome(price, 10, 0.8), 0); }
  near(overCharge(12.5 + O.grace, 10), 0.25);
  const just = staysHome(10.01 + O.grace, 10, 0.8);
  assert.ok(just > 0 && just < 0.001);
});
test('the dearer the ticket the more stay home, and each dollar costs more visitors than the one before', () => {
  const crowd = (on: boolean, times: number) => { const s = fair(on); return simulateSeason(s, priced(s, times)).visitors; };
  const at = [1, 1.1, 1.2, 1.3, 1.4].map((x) => crowd(true, x)), lost = at.slice(1).map((v, i) => at[i]! - v);
  lost.forEach((x, i) => assert.ok(x > (lost[i - 1] ?? 0), `${lost.map(Math.round)}`));
  for (const x of [1.1, 1.25, 1.5]) assert.ok(crowd(true, x) < crowd(false, x));
});
test('a fair with a good name is given the benefit of the doubt', () => {
  const at = (name: number) => staysHome(13, 10, name);
  assert.equal(at(O.trusted), 0); assert.equal(at(1.2), 0);
  assert.ok(at(0.8) > at(0.85) && at(0.85) > at(0.9) && at(0.9) > 0);
  near(at(0.8), 1 - Math.exp(-O.steeper * overCharge(13, 10)));
});
test('first season at the run-down fair, a quarter over: still a gain, and far less of one than today', () => {
  const gain = (on: boolean) => seeds(20).reduce((a, k) => { const s = fair(on, k); return a + simulateSeason(s, priced(s, 1.25)).net - simulateSeason(s, priced(s, 1)).net; }, 0);
  assert.ok(gain(true) > 0 && gain(true) < gain(false) / 2, `${gain(true)} against ${gain(false)}`);
});

// --- Later ---

const seasonAt = (s: FairState, satisfaction: number, times: number): [SeasonResult, Policy] => { const p = priced(s, times); return [{ ...simulateSeason(s, p), satisfaction, reputationHit: 0 }, p]; };
const after = (s: FairState, satisfaction: number, times: number): FairState => winter(s, ...seasonAt(s, satisfaction, times), []).state;

test('what the floor swallows of a dear ticket becomes a grudge', () => {
  const s = fair(true), next = after(s, 49, 1.25), R = T.reputation;
  assert.equal(next.reputation, R.min);
  const over = overCharge(1.25 * worthOf(s, priced(s, 1)), worthOf(s, priced(s, 1))), points = Math.min(T.satisfaction.price[0] * over, T.satisfaction.price[1]);
  const below = R.min - (0.8 + R.adjust * (1 + R.perPoint * (49 - T.satisfaction.reference) - 0.8));
  near(next.grudge!, O.grudge * Math.min(R.adjust * R.perPoint * points, below));
  assert.ok(next.grudge! > 0);
  near(siteEffects(next, priced(next, 1)).draw / siteEffects({ ...next, grudge: 0 }, priced(next, 1)).draw, 1 - next.grudge!);
});
test('a poor season that is not about the price leaves no grudge, and neither does a fall that the name can show', () => {
  assert.ok(!('grudge' in after(fair(true), 40, 1)));
  const s = fair(true, 1, 'rundown', { reputation: 1 });
  assert.ok(!('grudge' in after(s, 65, 1.25)));
  assert.ok(!('grudge' in after(fair(true, 1, 'today'), 65, 1.25)));
});
test('the floor swallows no more for the price than what is below it', () => {
  near(grudgeAfter(0, 0.4, 0.79), O.grudge * 0.01);
  assert.equal(grudgeAfter(0, 0.4, 0.8), 0); assert.equal(grudgeAfter(0, 0, 0.6), 0);
});
test('a grudge fades over some seasons and grows while the price stays dear', () => {
  near(grudgeAfter(0.03, 0, 0.9), 0.03 * O.kept); assert.ok(O.kept > 0.5, 'slower than the crowd that stays away for a poor season');
  const one = grudgeAfter(0, 0.2, 0.7);
  assert.ok(one > 0 && grudgeAfter(one, 0.2, 0.7) > one);
  // One dear season, then the manager's own price: still felt three winters later.
  const once: Bot = { ...BOTS.balanced, policy: (s, last) => (s.year === 1 ? priced(s, 1.25) : BOTS.balanced.policy(s, last)) };
  const run = runFair(3, once, 5, fair(true, 3), true), g = run.years.map((y) => y.next.grudge!);
  g.slice(1).forEach((x, i) => near(x, g[i]! * O.kept));
  // With no repairs the fair stays on its floor, so every dear season adds to it.
  const held = runFair(3, { name: 'dear', policy: (s) => priced(s, 1.25), buy: () => [] }, 3, fair(true, 3), true).years.map((y) => y.next.grudge!);
  assert.ok(held[1]! > held[0]! && held[2]! > held[1]!);
});

// --- What the rule leaves alone ---

test('a price at or under the worth changes nothing, to the dollar', () => {
  for (const start of STARTS) for (const times of [1, 0.75]) for (const k of seeds(6)) {
    const run = (on: boolean) => runFair(k, { ...BOTS.balanced, policy: (s) => priced(s, times) }, 6, fair(on, k, start));
    assert.deepEqual(plainRun(run(true)), plainRun(run(false)));
  }
});
/** Seasons in which a manager's own price is more than the grace over the worth. */
const dear = (r: RunResult): number[] => r.years.filter((y) => y.season.overcharge).map((y) => y.year);
const HONEST: [string, Bot][] = [['balanced', BOTS.balanced], ['cautious', BOTS.cautious], ['default settings', BOTS.baseline], ['balanced with events and cards', THEME_BOTS.balanced]];
test('the honest managers at the run-down fair come out number for number the same over ten seasons', () => {
  for (const [who, bot] of HONEST) for (const k of seeds(60)) {
    const run = (on: boolean) => runFair(k, bot, 10, fair(on, k));
    const on = run(true);
    assert.deepEqual(dear(on), [], `${who}, seed ${k}`);
    assert.deepEqual(plainRun(on), plainRun(run(false)), `${who}, seed ${k}`);
  }
});
test('at today\'s fair with every system on the balanced and cautious managers come out the same too', () => {
  for (const [who, bot] of HONEST) if (who !== 'default settings') for (const k of seeds(25)) {
    const run = (on: boolean) => runFair(k, bot, 8, newFair(k, 'today', true, undefined, undefined, on ? ON : RULES_BEFORE_OVERCHARGE));
    assert.deepEqual(plainRun(run(true)), plainRun(run(false)), `${who}, seed ${k}`);
  }
});
test('at the plain today\'s fair a manager comes out the same until he has charged too much by his own rule', () => {
  let changed = 0;
  for (const [, bot] of HONEST) for (const k of seeds(60)) {
    const run = (on: boolean) => runFair(k, bot, 10, fair(on, k, 'today'));
    const on = run(true), off = run(false), first = dear(on)[0] ?? 99;
    const upTo = (r: RunResult) => plainRun(r).years.filter((y) => y.year < first);
    assert.deepEqual(upTo(on), upTo(off));
    if (first === 99) assert.deepEqual(plainRun(on), plainRun(off)); else changed++;
  }
  assert.ok(changed > 0, 'the balanced manager holds $13.50 there, which is 50 cents over the worth');
});

// --- The season as a game plays it ---

test('a dear season stepped by the hour gives what the whole season gives, and the state survives JSON', () => {
  const s = fair(true, 2, 'rundown', { grudge: 0.04 }), p = priced(s, 1.3);
  let season = beginSeason(s, p);
  while (season.days.length < season.contexts.length) {
    let d = openDay(s, p, season);
    while (!dayOver(d)) d = JSON.parse(JSON.stringify(advanceHour(d)));
    season = JSON.parse(JSON.stringify(closeDay(season, d)));
  }
  assert.deepEqual(finishSeason(s, p, season), simulateSeason(s, p));
});
test('a season says what the ticket was worth and how far over it the price was', () => {
  const s = fair(true), p = priced(s, 1.25), r = simulateSeason(s, p);
  near(r.overcharge!.worth, worthOf(s, p)); assert.equal(r.overcharge!.price, p.gatePrice); near(r.overcharge!.over, overCharge(p.gatePrice, worthOf(s, p)));
  assert.ok(!('overcharge' in simulateSeason(s, priced(s, 1))));
});
test('six seasons of a price a quarter over end below the manager\'s own', () => {
  const total = (r: RunResult) => r.years.reduce((a, y) => a + y.season.net, 0);
  const sum = (bot: Bot) => seeds(12).reduce((a, k) => a + total(runFair(k, bot, 6, fair(true, k))), 0);
  const held = (k: number): Bot => { const price = priced(fair(true, k), 1.25).gatePrice; return { ...BOTS.balanced, policy: (s, last) => ({ ...BOTS.balanced.policy(s, last), gatePrice: price }) }; };
  assert.ok(seeds(12).reduce((a, k) => a + total(runFair(k, held(k), 6, fair(true, k))), 0) < sum(BOTS.balanced));
});
test('nothing breaks at a price nobody would pay', () => {
  for (const start of STARTS) for (const gatePrice of [0, 30, 500]) {
    const r = runFair(1, fixedBot({ ...defaultPolicy(start), gatePrice }), 3, fair(true, 1, start), true);
    for (const y of r.years) assert.ok(Number.isFinite(y.season.net) && Number.isFinite(y.season.satisfaction) && y.season.visitors >= 0 && (y.next.grudge ?? 0) < 1);
  }
});
