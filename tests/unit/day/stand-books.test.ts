import { describe, expect, it } from 'vitest';
import { houseRules } from '@sim/core/balance.ts';
import { vendorMoods } from '@sim/core/mood.ts';
import { grievances, hookupCount, menuPrice, needsHookup, quitOdds, rateFor, takeHome } from '@sim/core/vendors.ts';
import type { DayResult, FairState, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { linesOf, paceOf, sortBooks, termsOf, totalsOf } from '../../../src/day/stand-books.ts';
import type { StandLines } from '../../../src/day/stand-books.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const FAIRS = ['rundown', 'today'] as const, LEVELS = ['easy', 'standard', 'hard'] as const, LAST = T.calendar.seasonDays - 1, HOURS = T.calendar.hours;
// The manager's own plan, a high rate with four food deal days, and a low rate.
const PLANS = ['', '&plan=c25', '&plan=c10'];
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const setUp = (query: string): { settings: Settings; opening: FairState; policy: Policy } => { const { settings } = readDay(`?${query}`), opening = openFair(settings); return { settings, opening, policy: policyFor(settings, opening) }; };
const DEALS: Policy['dealDays'] = [1, 4, 6, 8];

describe('the statement of a stand', () => {
  for (const start of FAIRS) for (const level of LEVELS) it(`comes to the very take-home that the simulation settles and judges with, at the ${start} fair on ${level}`, async () => {
    for (const plan of PLANS) {
      const { settings, opening, policy } = setUp(`seed=4&start=${start}&level=${level}${plan}`), { season } = await playSeason(settings), p = houseRules(opening, policy);
      const pace = paceOf(opening, policy, season.days)!;
      opening.vendors.forEach((v, i) => {
        const { gross, commission, take, dealCost } = season.settlements[i]!, terms = termsOf(v, p), l = linesOf(terms, { sales: gross, share: commission, deals: dealCost }), rate = rateFor(v, p);
        expect(l.takes).toBeCloseTo(takeHome(v, gross, rate, menuPrice(v, rate), p.rvFee) - dealCost, 4);
        expect(l.left).toBeCloseTo(take, 4);
        expect(l.sales - l.share - l.supplies - l.deals - l.fixed - l.lodging).toBeCloseTo(l.takes, 6);
        expect(l.needs).toBeCloseTo(v.reservation * v.normalGross, 6);
        expect(l.over).toBeCloseTo(l.takes - l.needs, 6);
        // With every day played there is nothing left to work out ahead.
        expect(pace[i]!.sales).toBeCloseTo(gross, 3); expect(pace[i]!.deals).toBeCloseTo(dealCost, 3);
      });
      const all = totalsOf(opening.vendors.map((v, i) => linesOf(termsOf(v, p), { sales: season.settlements[i]!.gross, share: season.settlements[i]!.commission, deals: 0 })));
      expect(all.share).toBeCloseTo(season.revenue.foodCommission, 2);
      expect(all.sales).toBeCloseTo(season.foodSpend - season.revenue.ownStands, 2);
    }
  });
  it('has the hookup fee only from those who have a hookup, and as many of them as the fair lets', () => {
    for (const start of FAIRS) {
      const { opening, policy } = setUp(`seed=2&start=${start}`), p = houseRules(opening, policy), terms = opening.vendors.map((v) => termsOf(v, p)), need = opening.vendors.filter((v) => needsHookup(v.tier)).length;
      expect(sum(terms.map((t) => t.fee))).toBeCloseTo(p.rvFee * Math.min(need, hookupCount(opening, p)), 6);
      terms.forEach((t, i) => { const v = opening.vendors[i]!; expect(t.lodging).toBe(!needsHookup(v.tier) ? 0 : v.hasHookup ? p.rvFee : T.rv.offsiteCost); expect(t.fee).toBe(needsHookup(v.tier) && v.hasHookup ? p.rvFee : 0); });
    }
    const { opening, policy } = setUp('seed=2&start=today'), v = opening.vendors.find((x) => needsHookup(x.tier))!, off = termsOf({ ...v, hasHookup: false }, houseRules(opening, policy));
    expect([off.lodging, off.fee, off.stay]).toEqual([T.rv.offsiteCost, 0, 'off']);
  });
});

describe('the season at this pace', () => {
  it('is the projection that the simulation judges a mood by, on every day of the season', () => {
    let deals = 0;
    for (const start of FAIRS) for (const query of [`seed=3&start=${start}&level=hard`, `seed=6&start=${start}&plan=c25`]) for (const dealDays of [[], DEALS]) {
      const { settings, opening, policy: plain } = setUp(query), policy = { ...plain, dealDays, dealPrice: 2 }, day = new DayController(settings), days: DayResult[] = [], p = houseRules(opening, policy), g = grievances(opening, p);
      for (let d = 0; d <= LAST; d += 1) {
        day.open(d); day.goTo(HOURS); days.push(day.report!.result);
        if (![0, 2, 5, LAST].includes(d)) continue;
        const pace = paceOf(opening, policy, days)!, moods = vendorMoods(opening, policy, days);
        opening.vendors.forEach((v, i) => {
          const trend = T.vendors.memory * (pace[i]!.sales / v.normalGross) + (1 - T.vendors.memory) * v.trend, { chance } = quitOdds({ ...v, trend }, p, pace[i]!.deals, g, 0);
          expect(100 * (1 - chance), `${query} ${d} ${i}`).toBeCloseTo(moods[i]!.mood, 6);
        });
        deals += sum(pace.map((x) => x.deals));
      }
    }
    expect(deals).toBeGreaterThan(0);
  }, 60_000);
  it('is not known before a day is over', () => { const { opening, policy } = setUp('seed=1'); expect(paceOf(opening, policy, [])).toBeNull(); });
});

describe('the books of all stands on the grounds', () => {
  for (const start of FAIRS) it(`add up to what the ${start} fair sold and to its share, at any hour, with only whole days in the pace`, () => {
    const day = new DayController({ ...DEFAULT_SETTINGS, seed: 5, start }), before = { food: 0, share: 0 };
    for (let d = 0; d < 3; d++) {
      day.open(d);
      const morning = day.foodStands.stands.map((s) => s.pace);
      expect(morning.every((x) => (d === 0 ? x === null : x !== null))).toBe(true);
      for (const h of [1, 6, HOURS - 0.5, HOURS]) {
        day.goTo(h);
        const { stands } = day.foodStands, lines = totalsOf(stands.map((s) => linesOf(s.terms, s.season)));
        const sold = sum(day.state.now.food.flat());
        expect(lines.sales).toBeCloseTo(before.food + sold, 2);
        expect(lines.takes).toBeCloseTo(sum(stands.map((s) => linesOf(s.terms, s.season).takes)), 4);
        if (h < HOURS) expect(stands.map((s) => s.pace)).toEqual(morning); else expect(stands.map((s) => s.pace)).not.toEqual(morning);
      }
      before.food += sum(day.report!.result.food.flat()); before.share += day.report!.result.foodCommission;
      expect(sum(day.foodStands.stands.map((s) => s.season.share))).toBeCloseTo(before.share, 2);
    }
  });
  it('sort by any column, up or down, and level rows by name', () => {
    const line = (sales: number, takes: number): StandLines => ({ sales, share: 0, left: 0, supplies: 0, deals: 0, fixed: 0, lodging: 0, takes, needs: 5, over: takes - 5 });
    // What a stand takes home is sorted by its statement at this pace, which differs here from the one so far. A row without a pace sorts below the others.
    const rows = [{ name: 'B', grade: 2, today: 5, lines: line(9, 8), ahead: line(9, 1) }, { name: 'A', grade: 2, today: 7, lines: line(3, 9), ahead: line(3, 2) }, { name: 'C', grade: 0, today: 6, lines: line(4, 7), ahead: line(4, 3) }], by = (key: Parameters<typeof sortBooks>[1], down: boolean): string => sortBooks(rows, key, down).map((r) => r.name).join('');
    expect([by('name', false), by('name', true), by('grade', true), by('grade', false), by('today', true), by('season', true), by('takes', false), by('needs', true)]).toEqual(['ABC', 'CBA', 'ABC', 'CAB', 'ACB', 'BCA', 'BAC', 'ABC']);
    expect(sortBooks([...rows, { name: 'D', grade: 1, today: 1, lines: line(1, 99), ahead: null }], 'takes', true).map((r) => r.name).join('')).toBe('CABD');
  });
});
