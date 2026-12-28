/** Rules from Addendum 5, part E3: vendor mood and warnings. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTS, EVENT_BOTS, THEME_BOTS, moodBot } from '../src/bots.ts';
import { TUNABLES as T } from '../src/tunables.ts';
import { nextWarning, seasonMood, unhappyShare, vendorMoods } from '../src/core/mood.ts';
import { winter } from '../src/core/offseason.ts';
import { defaultPolicy } from '../src/core/policy.ts';
import { runFair } from '../src/core/run.ts';
import { simulateSeason } from '../src/core/season.ts';
import { linedToday } from '../src/runners/lines.ts';
import { tweak } from '../src/runners/lab.ts';
import type { MoodCause, MoodWarning, Policy, VendorMood } from '../src/core/types.ts';

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const EVERY_DAY = Array.from({ length: 12 }, (_, i) => i);
const log = (seed: number, p: Policy) => { const s = linedToday(seed); return seasonMood(s, p, simulateSeason(s, p).days); };
const points = (moods: VendorMood[], cause: MoodCause) => avg(moods.map((m) => m.causes.find((c) => c.cause === cause)?.points ?? 0));

test('mood is a readout: a manager that reads it plays the same run, and nothing it is given changes', () => {
  for (let s = 1; s <= 6; s++) for (const bot of [BOTS.balanced, BOTS.greedy, THEME_BOTS.balanced]) {
    const a = runFair(s, bot, 4), b = runFair(s, { ...bot, readsMood: true }, 4);
    assert.ok(b.years.every((y) => y.season.mood && y.season.mood.days.length === 12));
    assert.deepEqual(b.years.map((y) => { const { mood: _, ...rest } = y.season; return { ...y, season: rest }; }), a.years);
    assert.deepEqual(b.final, a.final);
  }
  const state = linedToday(3), p = defaultPolicy(), days = simulateSeason(state, p).days, before = structuredClone({ state, p, days });
  seasonMood(state, p, days);
  assert.deepEqual({ state, p, days }, before);
});

test('every vendor has a mood from 0 to 100 every day, and causes come largest first', () => {
  for (const p of [defaultPolicy(), tweak((q) => { q.commission = 0.3; q.dealDays = EVERY_DAY; q.ownStands = 4; q.ownStandPrice = 0.4; })]) for (let s = 1; s <= 5; s++) {
    const state = linedToday(s), days = simulateSeason(state, p).days;
    for (let k = 0; k <= 12; k += 3) {
      const moods = vendorMoods(state, p, days.slice(0, k));
      assert.equal(moods.length, state.vendors.length);
      for (const m of moods) {
        assert.ok(m.mood >= 0 && m.mood <= 100);
        m.causes.forEach((c, i) => assert.ok(c.points > 0 && (i === 0 || c.points <= m.causes[i - 1]!.points)));
      }
    }
  }
});

test('at closing day mood equals the chance of coming back under unchanged terms', () => {
  let expected = 0, back = 0, n = 0;
  for (let s = 1; s <= 60; s++) {
    const state = linedToday(s), p = tweak((q) => { q.commission = 0.25; }), season = simulateSeason(state, p);
    const next = new Set(winter(state, season, p, []).state.vendors.map((v) => v.id));
    for (const m of seasonMood(state, p, season.days).vendors) { expected += m.mood / 100; back += next.has(m.id) ? 1 : 0; n++; }
  }
  assert.ok(Math.abs(expected - back) / n < 0.01, `${expected / n} against ${back / n}`);
});

test('each cause answers to its own setting', () => {
  const cases: [MoodCause, (p: Policy) => void][] = [
    ['commission', (p) => { p.commission = 0.25; }], ['dealDays', (p) => { p.dealDays = EVERY_DAY; }], ['cheapStand', (p) => { p.ownStands = 6; p.ownStandPrice = 0.3; }],
  ];
  for (const [cause, change] of cases) {
    const calm = avg([1, 2, 3, 4, 5, 6].map((s) => points(log(s, defaultPolicy()).vendors, cause))), hit = avg([1, 2, 3, 4, 5, 6].map((s) => points(log(s, tweak(change)).vendors, cause)));
    assert.equal(calm, 0, cause);
    assert.ok(hit > 1, `${cause} ${hit}`);
  }
  const state = linedToday(1);
  state.vendors[0]!.hasHookup = false;
  const m = vendorMoods(state, defaultPolicy(), simulateSeason(state, defaultPolicy()).days)[0]!;
  assert.equal(m.causes[0]!.cause, 'noHookup');
});

test('warnings come in order, one a day at most, and name a grade and two causes', () => {
  const kinds = T.mood.warnings.map((w) => w[0]);
  let seen = 0;
  for (let s = 1; s <= 30; s++) for (const p of [tweak((q) => { q.commission = 0.25; }), tweak((q) => { q.dealDays = EVERY_DAY; })]) {
    const { warnings } = log(s, p);
    warnings.forEach((w, i) => {
      seen++;
      assert.equal(w.kind, kinds[i]);
      assert.ok(i === 0 || w.day > warnings[i - 1]!.day);
      assert.ok(w.grade >= 1 && w.grade <= 4 && w.from === T.mood.groups[w.grade - 1] && w.unhappy >= T.mood.warnings[i]![1]);
      assert.ok(w.causes.length === 2 && w.causes[0] !== w.causes[1]);
    });
  }
  assert.ok(seen > 60);
});

test('a handful of stands does not count as a group, and rain is partly excused', () => {
  const m = (id: number, mood: number, weather = 0): VendorMood => ({ id, tier: 'iconic', mood, causes: weather ? [{ cause: 'weather', points: weather }] : [] });
  assert.deepEqual(unhappyShare([m(1, 5), m(2, 5)]), [0, 0, 0, 0]);
  assert.equal(unhappyShare([m(1, 5), m(2, 5), m(3, 99)])[3], 2 / 3);
  const wet = T.mood.unhappyBelow - 5;
  assert.equal(unhappyShare([m(1, wet, 20), m(2, wet, 20), m(3, wet, 20)])[3], 0);
  const done = Array.from({ length: T.mood.warnings.length }, () => ({}) as MoodWarning);
  assert.equal(nextWarning([m(1, 5), m(2, 5), m(3, 5)], done, 5), null, 'nothing follows the public complaint');
});

test('the listening manager gives ground only after a warning, and the usual managers never read the mood', () => {
  for (const set of [BOTS, EVENT_BOTS, THEME_BOTS]) for (const bot of Object.values(set)) assert.ok(!bot.readsMood);
  for (let s = 1; s <= 8; s++) {
    const years = runFair(s, moodBot('reacts', true, 0.25, EVERY_DAY), 4, linedToday(s), true).years;
    for (let i = 1; i < years.length; i++) {
      const a = years[i - 1]!.season.mood!, b = years[i]!.season.mood!;
      if (a.warnings.length === 0) assert.deepEqual(b.plan, a.plan);
      else assert.ok(b.plan.commission < a.plan.commission || b.plan.dealDays.length < a.plan.dealDays.length);
    }
  }
});
