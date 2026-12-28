/** Rules from Addendum 6, parts F3 and F4: the butter display and the dairy counter. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNABLES as T } from '../src/tunables.ts';
import { butterCost, butterLift, butterPlan } from '../src/core/butter.ts';
import { makeContext } from '../src/core/context.ts';
import { advanceHour, beginDay, dayOver, finishDay } from '../src/core/day.ts';
import { dairyHour, dairyPlan, freshDairy } from '../src/core/dairy.ts';
import { newFair, winter } from '../src/core/offseason.ts';
import { defaultPolicy, parcelEffects } from '../src/core/policy.ts';
import { simulateSeason } from '../src/core/season.ts';
import { assetOffer, assetsOf, clutter, openingDeals, winterDeals } from '../src/core/sponsors.ts';
import { foodMarkets, grievances } from '../src/core/vendors.ts';
import { fullToday } from '../src/runners/grounds.ts';
import { runDay, tweak } from '../src/runners/lab.ts';
import type { Weather } from '../src/core/types.ts';

const near = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b)), `${a} vs ${b}`);
const TUESDAY = 6, SATURDAY = 10, DAIRY = ['dairy'] as const;
const CROWD = [16_000, 13_000, 4_000, 5_000];

test('a new theme lifts opening day most and fades, a second year is neutral and a third is trimmed', () => {
  const [fresh, second, third, fourth, old] = [0, 1, 2, 3, 20].map((butterAge) => butterPlan({ projects: ['dairy'], butterAge }));
  assert.ok(fresh!.lift > 0 && fresh!.points > 0);
  for (let d = 1; d < 12; d++) assert.ok(butterLift(fresh!, d) < butterLift(fresh!, d - 1));
  assert.deepEqual(second, { lift: 0, points: -0 });
  assert.ok(third!.lift === 0 && third!.points < 0 && fourth!.points < third!.points && old!.points === -T.butter.stale[1]);
  assert.ok(butterCost(0) > butterCost(1) && butterCost(1) === butterCost(5));
});

test('before the dairy project the lift is halved', () => {
  const now = butterPlan({ projects: [], butterAge: 0 }), done = butterPlan({ projects: ['dairy'], butterAge: 0 });
  near(now.lift, done.lift / 2);
  near(now.points, done.points / 2);
});

test('the winter choice sets the theme, and its cost lands in the next season', () => {
  const s = fullToday(1), p = tweak((q) => { q.newButterTheme = true; }), season = simulateSeason(s, defaultPolicy());
  const fresh = winter(s, season, p, []).state, kept = winter(s, season, defaultPolicy(), []).state;
  assert.equal(fresh.butterAge, 0);
  assert.equal(kept.butterAge, 2);
  assert.equal(simulateSeason(fresh, p).costs.butter, T.butter.keepCost + T.butter.newCost);
  assert.equal(simulateSeason(kept, p).costs.butter, T.butter.keepCost);
  assert.equal(winter(newFair(1, 'today'), season, p, []).state.butterAge, 1, 'off: nothing moves');
});

test('the presenter pays for the crowd in the barns and the state of the landmark, and counts toward clutter', () => {
  const s = fullToday(1), season = simulateSeason(s, defaultPolicy()), asset = assetsOf(true).at(-1)!;
  assert.equal(asset.id, 'butter');
  assert.ok(!assetsOf(false).some((a) => a.id === 'butter'));
  const offer = assetOffer(asset, 1, season), empty = { ...season, days: season.days.map((d) => ({ ...d, indoorShare: d.indoorShare / 2 })) };
  near(assetOffer(asset, 1, empty), offer / 2);
  near(assetOffer(asset, 1, season, 0.5), offer / 2);
  const all = openingDeals(T.sponsors.assets.map((a) => a.id).filter((id) => id !== 'gates' && id !== 'stages'), 1, 1);
  assert.ok(clutter([...all, { asset: 'butter', amount: 1, yearsLeft: 1 }], true) > clutter(all, true));
  const sell = tweak((p) => { p.sponsorAssets = ['butter']; });
  const sold = (on: boolean) => Array.from({ length: 20 }, (_, i) => winterDeals({ ...fullToday(i + 1, undefined, on), deals: [] }, sell, 1, season)).filter((d) => d.length > 0).length;
  assert.ok(sold(true) > 15 && sold(false) === 0);
});

test('the counter is shut until the dairy project is done, or when the player says so', () => {
  assert.equal(dairyPlan(newFair(1), defaultPolicy('rundown')), null);
  assert.equal(simulateSeason(newFair(1), defaultPolicy('rundown')).revenue.dairy, 0);
  assert.ok(dairyPlan({ projects: [...DAIRY] }, defaultPolicy()));
  const shut = simulateSeason(fullToday(1), tweak((p) => { p.dairy.open = false; }));
  assert.ok(shut.revenue.dairy === 0 && shut.costs.dairy === 0);
});

test('an hour at the counter: heat lifts it by the A1 rule or more, rain does not hurt, a new theme helps, and it shuts with the halls', () => {
  const sell = (w: Weather, news = 0, price = 1, hour = 5) => { const now = freshDairy(), taken = dairyHour({ price }, now, CROWD, hour, w, news, true); return { sales: now.sales, taken }; };
  assert.ok(sell('hot').sales >= 1.5 * sell('normal').sales && sell('rain').sales >= sell('normal').sales);
  assert.ok(sell('normal', 1).sales > sell('normal').sales);
  assert.equal(sell('normal', 0, 1, T.calendar.exhibitsClose).sales, 0);
  assert.equal(sell('normal').taken, 0);
  assert.ok(sell('normal', 0, 0.4).taken > 0);
});

test('its customers come for the display, not from whoever is passing', () => {
  // Closing Food Row pushes more people through the barns, and sends some home. The counter follows the crowd at the fair, not the barns.
  const s = fullToday(1), p = defaultPolicy(), start = beginDay(s, p, foodMarkets(s, p), parcelEffects(s), makeContext(1, 1, TUESDAY, 'normal'));
  const play = (shut: boolean) => { let d = start; while (!dayOver(d)) d = advanceHour(d, shut && d.now.hour === 3 ? { closeZones: [1] } : undefined); return finishDay(d); };
  const open = play(false), pushed = play(true);
  assert.ok(pushed.indoorShare * pushed.guestHours > open.indoorShare * open.guestHours);
  assert.ok(pushed.grounds!.dairy!.sales < open.grounds!.dairy!.sales);
  const day = (p = defaultPolicy()) => runDay(1, p, makeContext(1, 1, TUESDAY, 'normal'), fullToday(1));
  near(day().grounds!.dairy!.sales, day(tweak((q) => { q.ownStands = 4; })).grounds!.dairy!.sales, 0.03);
  assert.ok(day(tweak((q) => { q.ownStands = 4; })).ownSales > 0, 'the player\'s own stands are counted apart');
});

test('a low price takes sales and mood from the indoor drink stands, and only from them', () => {
  const cheap = tweak((p) => { p.dairy.price = 0.4; }), day = (p = defaultPolicy()) => runDay(2, p, makeContext(2, 1, SATURDAY, 'normal'), fullToday(2));
  const a = day(), b = day(cheap);
  assert.ok(b.food[1]![0]! < a.food[1]![0]! * 0.98);
  near(b.food[1]![1]!, a.food[1]![1]!, 1e-3);
  // Less beer indoors means a little less waiting for restrooms, so a few guests stay on.
  near(b.food[0]![0]!, a.food[0]![0]!, 1e-3);
  assert.ok(b.satisfactionLines.ownStands > a.satisfactionLines.ownStands);
  assert.ok(grievances(fullToday(2), cheap).undercutHall > 0 && grievances(fullToday(2), defaultPolicy()).undercutHall === 0);
  assert.equal(grievances(fullToday(2, undefined, false), cheap).undercutHall, 0);
});
