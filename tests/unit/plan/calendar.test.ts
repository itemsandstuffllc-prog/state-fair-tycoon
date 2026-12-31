import { afterEach, describe, expect, it, vi } from 'vitest';
import { showPull } from '@sim/core/events.ts';
import { LEVELS } from '@sim/core/levels.ts';
import { cardRules, themeFor } from '@sim/core/themes.ts';
import type { DayResult, Level, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { planAddress, readDay } from '../../../src/day/address.ts';
import { DayTable, dayReport, seasonSummary } from '../../../src/page.ts';
import { CALENDAR_LABELS, SHOW_LABELS, THEME_LABELS, calendarBill, calendarIdeaText, calendarLines, calendarNote, cardText, dayCalendarLines, dayGuests, dayMarks, dealLines, noShowText, onText, planLine, seasonCalendarLine, showLines, showPrice, themeNotes, trafficLine, trafficText, whoseCalendar } from '../../../src/labels.ts';
import { calendarIdeas, calendarSeason, cardFacts, closedBeforeShow, dealFacts, dealLeaving, showFacts, themeFacts } from '../../../src/plan/events.ts';
import type { CalendarSeason } from '../../../src/plan/events.ts';
import { averageOf, playForecast } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { PLAN, filled, ownParts, pricesOf } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { CARDS, NOTHING_ON, SCHEDULE, fullCalendar, ownCalendar } from '../../../src/plan/schedule.ts';
import type { Calendar, Card } from '../../../src/plan/schedule.ts';
import { forecastYears } from '../../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { PlayedDay, SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { dollars, each, moneyChange, sentence, visitorsChange } from '../figures.ts';
import { fakePage } from '../page-dom.ts';

// These tests play hundreds of seasons.
vi.setConfig({ testTimeout: 90_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const FAIRS = (['rundown', 'today'] as StartKind[]).flatMap((start) => LEVELS.map((level) => ({ start, level }))), MONDAY = 5, THURSDAY = 1, SATURDAY = 3, SECOND_SATURDAY = 10;
const OWN: Calendar = { themes: { 5: 'family' }, dealDays: [1, 8], show: { kind: 'fireworks', days: [3, 10] } };
const total = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;

// Each forecast is worked out once and kept for every test that asks for it.
interface Told { runs: SeasonRun[]; season: Forecast; calendar: CalendarSeason; day(day: number, of: (d: DayResult) => number): number }
const kept = new Map<string, Promise<Told>>();
/** The forecast with a calendar and nothing else on, or with the manager's own when none is given. */
function told({ start, level }: { start: StartKind; level: Level }, calendar: Calendar | null = {}, more: Plan = {}): Promise<Told> {
  const key = JSON.stringify([start, level, calendar, more]);
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings({ start, level }), runs = await playForecast(s, filled({ ...more, ...(calendar ? { calendar: fullCalendar(calendar, NOTHING_ON) } : {}) }, pricesFor(s)));
    return { runs, season: averageOf(runs), calendar: calendarSeason(runs), day: (day: number, of: (d: DayResult) => number) => mean(runs.map((r) => of(r.season.days[day]!))) };
  })());
  return kept.get(key)!;
}
const name = ({ start, level }: { start: StartKind; level: Level }): string => `${start}, ${level}`;

describe('what the cards say, held against the seasons', () => {
  for (const fair of FAIRS) it(`brings no more guests than it says, and about as many on a day with room: ${name(fair)}`, async () => {
    const opening = openFair(settings(fair)), base = await told(fair);
    for (const card of CARDS) {
      const facts = cardFacts(card, opening), with_ = await told(fair, { themes: { [MONDAY]: card } }), more = with_.day(MONDAY, (d) => d.visitors) / base.day(MONDAY, (d) => d.visitors) - 1;
      // Said to the whole percent. The hall's own crowd makes it a little less.
      expect(Math.abs(more - facts.guests), card).toBeLessThan(0.006);
      const full = await told(fair, { themes: { [SECOND_SATURDAY]: card } });
      expect(full.day(SECOND_SATURDAY, (d) => d.visitors) / base.day(SECOND_SATURDAY, (d) => d.visitors) - 1, card).toBeLessThan(facts.guests + 0.005);
      // About three in ten of them come from the other days, and none with a card that cuts no price.
      const extra = with_.day(MONDAY, (d) => d.visitors) - base.day(MONDAY, (d) => d.visitors), others = (with_.season.visitors - base.season.visitors) - extra;
      if (facts.moves) { expect(others, card).toBeLessThan(0); expect(-others / extra, card).toBeGreaterThan(0.2); expect(-others / extra, card).toBeLessThan(0.35); } else expect(Math.abs(others), card).toBeLessThan(1);
      expect(with_.day(MONDAY, (d) => d.themeCost)).toBe(facts.cost);
      expect(with_.day(MONDAY, (d) => d.satisfactionLines.extras) - base.day(MONDAY, (d) => d.satisfactionLines.extras), card).toBeCloseTo(facts.points, 6);
    }
  });
  it('take the ticket down by about what they say, for the cards that say it', async () => {
    for (const fair of FAIRS) for (const card of ['college', 'veterans', 'charity'] as Card[]) {
      const base = await told(fair), with_ = await told(fair, { themes: { [MONDAY]: card } }), each = (t: Told): number => t.day(MONDAY, (d) => d.gate) / t.day(MONDAY, (d) => d.visitors);
      expect(Math.abs(1 - each(with_) / each(base) - cardFacts(card, openFair(settings(fair))).ticket), `${card} ${name(fair)}`).toBeLessThan(0.01);
    }
  });
  it('make the evening calmer or busier only where they say so', async () => {
    for (const fair of FAIRS) {
      const base = await told(fair), at = async (card: Card, day: number, of: (d: DayResult) => number): Promise<number> => (await told(fair, { themes: { [day]: card } })).day(day, of) - base.day(day, of);
      for (const day of [MONDAY, SECOND_SATURDAY]) {
        expect(await at('veterans', day, (d) => d.lateTension), `${name(fair)} ${day}`).toBeLessThan(0);
        expect(await at('college', day, (d) => d.lateTension), `${name(fair)} ${day}`).toBeGreaterThan(0); expect(await at('college', day, (d) => d.eveningCrowd)).toBeGreaterThan(0);
      }
    }
    const said = CARDS.filter((card) => /evening is/.test(cardText(cardFacts(card, openFair(settings()))).offer));
    expect(said).toEqual(['college', 'veterans']);
  });
  it('draw less the second time, as the notes say', () => {
    const policy = { ...policyFor(settings(), openFair(settings())), calendar: NOTHING_ON.themes.map((c, d) => (d === 0 || d === 5 || d === 6 ? 'family' as const : c)) };
    const rules = cardRules(openFair(settings())), notes = themeNotes(themeFacts(openFair(settings())));
    expect([0, 5, 6].map((d) => Math.round(themeFor(policy, d, rules)!.fresh * 100))).toEqual([100, 60, 36]);
    expect(notes[0]).toContain('about 60% of the guests and points of the first time, and the third time about 36%');
    const every = { ...policy, calendar: NOTHING_ON.themes.map((_, d) => CARDS[d % CARDS.length]!) };
    expect(total(every.calendar.map((_, d) => themeFor(every, d, rules)!.goodwill))).toBeLessThanOrEqual(T.themes.goodwillCap + 1e-9); expect(notes[2]).toContain('9 points');
  });
  it('are told in full', () => {
    const at = (card: Card, start: StartKind = 'rundown', level: Level = 'standard') => cardText(cardFacts(card, openFair(settings({ start, level }))));
    expect(at('family')).toEqual({ name: 'Family Discount Day', price: '$3,000', offer: 'Families pay about 10% less to get in, and other guests 2% to 5% less. The ride wristband costs about 47% less until 5 PM. Families go home a little earlier in the evening.', brings: "Up to about 11% more guests, on a Monday to Thursday with room to park. About three in ten of them would have come on another day. The day's score gets up to 1.2 points for it." });
    expect(at('family', 'rundown', 'hard')).toEqual({ name: 'Family Discount Day', price: '$3,000', offer: 'Families pay about 30% less to get in, and other guests 5% to 12% less. The ride wristband costs about 47% less until 5 PM. Families go home a little earlier in the evening.', brings: "Up to about 11% more guests, on a day with room to park. About three in ten of them would have come on another day. The day's score gets up to 1.2 points for it." });
    expect(at('veterans').offer).toBe('Veterans and service members with ID get in free. That takes about 3% off the average ticket. The evening is calmer.');
    expect(at('veterans', 'rundown', 'hard').offer).toBe('Veterans and service members with ID get in free. That takes about 4% off the average ticket. The evening is calmer.');
    expect(at('college').offer).toBe('Students with ID pay less to get in. That takes about 5% off the average ticket. Guests come later in the day and want more food and drinks in the evening, and the evening is busier.');
    expect(at('freeMorning').offer).toBe('About 23 in 100 of the guests who come before noon get in free, and some come earlier for it.');
    expect(at('freeMorning', 'rundown', 'hard').offer).toBe('About 35 in 100 of the guests who come before noon get in free, and some come earlier for it.');
    expect(at('sensory')).toMatchObject({ price: '$2,500', offer: 'Rides run without lights and sound until 2 PM. Thrill rides take in about 7% less until then.', brings: "It brings hardly any extra guests. The day's score gets up to 1.2 points for it." });
    expect(at('cause').brings).toBe("It brings hardly any extra guests. The day's score gets up to 0.5 points for it."); expect(at('cause', 'rundown', 'hard').brings).toBe("It brings no extra guests. The day's score gets up to 0.5 points for it.");
    expect(at('kids').brings).toContain('Up to about 1% more guests with the rides for small children that this fair has'); expect(at('kids', 'today').brings).toContain('Up to about 5% more guests');
    for (const card of CARDS) expect(THEME_LABELS[card]).toBe(T.themes.cards[card].name);
  });
});

describe('what a food deal says, held against the seasons', () => {
  for (const fair of FAIRS) it(`brings what it says, from no other day, and guests buy more foods: ${name(fair)}`, async () => {
    const s = settings(fair), opening = openFair(s), base = await told(fair);
    for (const dealPrice of [2, 3, 5]) {
      const facts = dealFacts(opening, policyFor({ ...s, plan: { calendar: { dealDays: [THURSDAY], dealPrice } } }, opening)), with_ = await told(fair, { dealDays: [THURSDAY], dealPrice }), first = (of: (d: DayResult) => number): number => mean(with_.runs.map((r, i) => of(r.season.days[THURSDAY]!) / of(base.runs[i]!.season.days[THURSDAY]!) - 1));
      const more = first((d) => d.visitors);
      expect(more).toBeGreaterThan(0.02); expect(more).toBeLessThan(facts.guests + 0.005);
      // No guest of a deal day is taken off the days before it, and none off those after it but by bad news of the day itself.
      with_.runs.forEach((r, i) => { expect(r.season.days[0]!.visitors).toBe(base.runs[i]!.season.days[0]!.visitors); if (r.season.incidents.length === base.runs[i]!.season.incidents.length) expect(r.season.days[7]!.visitors).toBeCloseTo(base.runs[i]!.season.days[7]!.visitors, 4); });
      expect(first((d) => d.foodItems / d.visitors)).toBeGreaterThan(0.08); expect(first((d) => d.foodItems / d.visitors)).toBeLessThan(facts.foods + 0.01);
      expect(with_.day(THURSDAY, (d) => d.satisfactionLines.dealDay)).toBeCloseTo(facts.points, 6);
      expect(with_.runs[0]!.season.costs).toMatchObject({ show: 0, themes: 0 });
    }
  });
  it('is told in full, with what too many of them do', () => {
    const s = settings(), opening = openFair(s), at = (dealDays: number[], dealPrice = 3) => dealLines(dealFacts(opening, policyFor({ ...s, plan: { calendar: { dealDays, dealPrice } } }, opening)), dealLeaving(dealPrice));
    expect(at([1, 8])).toEqual([
      'At $3, up to about 8% more guests come on a deal day with room to park. They do not come from your other days.',
      'Guests want about 22% more foods, and the average sale is about 22% smaller. A small portion is a lot of work for its price, so a kitchen can sell about 10% less in an hour and the food lines can get longer. For trying more stands guests give the day about 0.7 points.',
      'The fair keeps its usual share of every sale and pays nothing. The stands carry the cost: about 7.5 cents more on every dollar they sell that day.',
      'With more than two in a season each one brings fewer guests, and more plain trailers, polished trailers and signature stands leave in the winter. For each one past two, about 2 in 100 more of the signature stands go.',
    ]);
    expect(at([1, 6, 8], 2.5)[0]).toContain('At $2.50, up to about 6% more'); expect(at([1, 6, 8])[3]).toMatch(/^You have three\. With more than two/);
  });
  it('costs stands in the winter when there are too many', async () => {
    for (const start of ['rundown', 'today'] as StartKind[]) {
      const back = async (dealDays: number[]) => { const s = settings({ start }), managers = pricesFor(s), { runs } = await told({ start, level: 'standard' }, { dealDays }); return (await forecastYears(runs, ownParts(filled({ calendar: fullCalendar({ dealDays }, NOTHING_ON) }, managers), managers))).back!; };
      expect(await back(Array.from({ length: 12 }, (_, d) => d)), start).toBeLessThan(await back([]));
    }
  }, 30_000);
});

describe('what a closing show says, held against the seasons', () => {
  for (const fair of FAIRS) it(`keeps guests late, makes the evening busier, and the crew takes the traffic away: ${name(fair)}`, async () => {
    const base = await told(fair);
    for (const day of [SATURDAY, 6]) {
      const at = (crew: number): Promise<Told> => told(fair, { show: { kind: 'fireworks', days: [day] }, crew }), full = await at(1), held = full.runs.flatMap((r, i) => (r.season.days[day]!.show === 'on' ? [i] : []));
      const more = (of: (d: DayResult) => number): number => mean(held.map((i) => of(full.runs[i]!.season.days[day]!) - of(base.runs[i]!.season.days[day]!)));
      expect(more((d) => d.eveningCrowd)).toBeGreaterThan(0); expect(more((d) => d.hourlyCrowd[T.show.hour]!)).toBeGreaterThan(0); expect(more((d) => d.lateTension)).toBeGreaterThan(0);
      const traffic = await Promise.all(SCHEDULE.crew.map(async (crew) => (await at(crew)).calendar.traffic));
      expect(traffic[0]!).toBeGreaterThan(1); expect(traffic[2]!).toBeLessThan(0.5); expect(traffic[1]!).toBeLessThanOrEqual(traffic[0]!); expect(traffic[2]!).toBeLessThanOrEqual(traffic[1]!);
    }
  });
  it('pays half the show and all of the crew when the weather calls it off', async () => {
    const days = (await told({ start: 'rundown', level: 'standard' }, { show: { kind: 'drones', days: NOTHING_ON.themes.map((_, d) => d) }, crew: 0.5 })).runs.flatMap((r) => r.season.days);
    for (const d of days) expect(d.showCost).toBe({ on: 31_250, cancelled: 16_250, none: 0 }[d.show!]);
    const off = days.filter((d) => d.show === 'cancelled');
    expect(off.length).toBeGreaterThan(0); for (const d of off) expect(d.satisfactionLines.show).toBeLessThanOrEqual(0);
    expect(off.filter((d) => d.weather === 'rain' || d.weather === 'storm')).toHaveLength(days.filter((d) => d.weather === 'rain' || d.weather === 'storm').length);
  });
  it('does not run, and is not paid for, when the grounds close at its hour', async () => {
    const early: Plan = { security: { rules: { closeHour: true } } }, { runs, calendar } = await told({ start: 'rundown', level: 'standard' }, { show: { kind: 'fireworks', days: [3] } }, early), s = settings({ plan: early });
    expect(closedBeforeShow(policyFor(s, openFair(s)))).toBe(true); expect(closedBeforeShow(policyFor(settings(), openFair(settings())))).toBe(false);
    expect(runs.every((r) => r.season.costs.show === 0)).toBe(true); expect(calendar.booked).toBe(0);
    expect(noShowText(true, 1)).toBe('No show runs, and none is paid for: "Close at 10 PM" is on in the Security tab, and the show starts at 10 PM.');
    expect([noShowText(true, 0), noShowText(false, 1)]).toEqual(['', '']);
    expect(dayMarks({ ...NOTHING_ON, show: { kind: 'fireworks', days: [3] } }, 3, true)).toEqual([]);
  });
  it('is told in full', () => {
    const s = settings(), policy = policyFor(s, openFair(s)), facts = showFacts(policy);
    expect(showLines(facts, 'fireworks')).toEqual([
      'About 56% of the guests who would have gone home from 7 PM on stay for it. From 6 PM about 13% more arrive on a Friday or Saturday, and about 4% more on other nights.',
      'More guests stay late and the evening is busier. The night plan is on the Security tab.',
      "Those who see it give points for it, up to 4 on the day's score. While it runs, stands and rides take in less, because people watch.",
      'Rain or a storm calls it off. The fair still pays 50% of the show and all of the traffic crew, and guests who waited take points off.',
      'Fireworks are loud, and bring about 40 complaints a show. Drones make no noise.',
      'With more than four show nights in a season each one pulls less.',
    ]);
    expect(showLines(facts, 'drones')[3]).toContain('Wind also grounds the drones on about 5 nights in 100.');
    expect(trafficLine(facts)).toBe('After a show everyone leaves at once. The exits clear about 37,000 guests with the full crew, 23,000 guests with half of it and 9,000 guests with no crew before a line forms. For a longer line guests take points off.');
    expect(SCHEDULE.crew.map(trafficText)).toEqual([{ name: 'None', price: 'No charge' }, { name: 'Half', price: '$1,250 a night' }, { name: 'Full', price: '$2,500 a night' }]);
    expect((['none', 'fireworks', 'drones'] as const).map(showPrice)).toEqual(['No charge', '$12,000 a night', '$30,000 a night']);
    const many = { ...policy, show: 'fireworks' as const, showDays: [0, 1, 2, 3, 4, 5, 6, 7] };
    expect(showPull(many)).toBeLessThan(1); expect(showFacts(many).stay).toBeCloseTo(T.show.stay * showPull(many), 9);
  });
});

describe('the forecast of a calendar', () => {
  for (const fair of FAIRS) it(`counts guests by day, the shows and the money as the books have them: ${name(fair)}`, async () => {
    const { runs, calendar } = await told(fair, { ...OWN, crew: 0.5 }), books = (k: 'show' | 'themes'): number => mean(runs.map((r) => r.season.costs[k]));
    calendar.days.forEach((guests, day) => expect(guests).toBeCloseTo(mean(runs.map((r) => r.season.days[day]!.visitors)), 6));
    expect(calendar.booked).toBe(24); expect(calendar.held).toBe(runs.flatMap((r) => r.season.days).filter((d) => d.show === 'on').length);
    expect(calendar.bill.themes).toBe(3_000); expect(calendar.bill.crew).toBe(2_500); expect(calendar.bill.shows + calendar.bill.crew).toBeCloseTo(books('show'), 6); expect(calendar.bill.all).toBeCloseTo(books('show') + books('themes'), 6);
  });
  it('is told beside the manager\'s, with lines for a show only when there is one', async () => {
    const fair = { start: 'rundown', level: 'standard' } as const, mine = await told(fair, OWN), theirs = await told(fair), lines = calendarLines(mine, theirs, true);
    expect(lines.map((l) => l.label)).toEqual(['Visitors this season', 'Money before the loan payment', 'Guest satisfaction', "The fair's name after the season", 'Days the parking lots fill', 'Shows that go up', 'Guests at the show']);
    expect(lines[0]!.note).toMatch(/more visitors than with the manager's calendar\.$/);
    expect(lines[5]).toEqual({ label: 'Shows that go up', text: `${mine.calendar.held} of 24`, note: 'Counted over the 12 forecast seasons. Weather called off the rest.' });
    expect(calendarLines(theirs, theirs, false)).toHaveLength(5);
    const now = fullCalendar(OWN, NOTHING_ON), bill = calendarBill(mine.calendar.bill, theirs.calendar.bill, now, true);
    expect(bill.map((l) => l.label)).toEqual(['Setting up the themes', 'Food deal days', 'Closing shows', 'Traffic crew on show nights', 'The whole calendar']);
    expect(bill[4]!.note).toMatch(/more than with the manager's calendar\.$/); expect(calendarBill(theirs.calendar.bill, theirs.calendar.bill, NOTHING_ON, false).map((l) => l.text)).toEqual(['$0', 'None', '$0', '$0', '$0']);
    expect(calendarNote(mine.season, 'balanced', true)).toMatch(/Your orders on the grounds are not counted\. Over the years the calendar runs again every season\.$/);
  });
  it('runs again in each of the six seasons', async () => {
    const s = settings(), managers = pricesFor(s), { runs } = await told({ start: 'rundown', level: 'standard' }, OWN), { follow } = await import('../../../src/plan/years.ts'), course = await follow(runs[0]!, ownParts(filled({ calendar: fullCalendar(OWN, NOTHING_ON) }, managers), managers));
    expect(course.seasons.length).toBeGreaterThan(1);
    for (const season of course.seasons) { expect(season.costs.themes).toBe(3_000); expect(season.days.filter((d) => d.show !== 'none').map((d) => d.day)).toEqual([3, 10]); expect(season.days.filter((d) => d.satisfactionLines.dealDay > 0).map((d) => d.day)).toEqual([1, 8]); }
  });
});

describe('the changes the tab tells about', () => {
  it('are deals on both Thursdays, a show on both Saturdays, one theme, and the crew once there is a show', () => {
    expect(calendarIdeas(NOTHING_ON).map((i) => i.id)).toEqual(['deal', 'show', 'theme']);
    const [deal, show, theme] = calendarIdeas(NOTHING_ON);
    expect(deal!.calendar).toEqual({ ...NOTHING_ON, dealDays: [1, 8] }); expect(show!.calendar).toEqual({ ...NOTHING_ON, show: { kind: 'fireworks', days: [3, 10] } }); expect(theme!.calendar.themes[5]).toBe('family');
    const own = fullCalendar(OWN, NOTHING_ON), next = calendarIdeas(own);
    expect(next.map((i) => [i.id, i.card])).toEqual([['theme', 'senior'], ['crew', undefined], ['clear', undefined]]); expect(next[1]!.calendar.crew).toBe(0); expect(calendarIdeas({ ...own, crew: 0 })[1]!.calendar.crew).toBe(1);
    // A day that is on stays on, and a drone show stays one.
    const some = calendarIdeas({ ...NOTHING_ON, dealDays: [6], show: { kind: 'drones', days: [2] } });
    expect(some[0]!.calendar.dealDays).toEqual([1, 6, 8]); expect(some[1]!.calendar.show).toEqual({ kind: 'drones', days: [2, 3, 10] });
    for (const idea of [...calendarIdeas(NOTHING_ON), ...next, ...some]) if (idea.id === 'clear') expect(idea.calendar).toEqual(NOTHING_ON); else expect(idea.calendar).not.toEqual(NOTHING_ON);
  });
  it('are told with the visitors and the money, more or less', async () => {
    const fair = { start: 'rundown', level: 'standard' } as const, now = await told(fair), said = await Promise.all(calendarIdeas(NOTHING_ON).map(async (idea) => calendarIdeaText(idea, await told(fair, idea.calendar), now)));
    expect(said.map((s) => s.title)).toEqual(['Food deals at $3 on both Thursdays.', 'Fireworks on both Saturdays.', 'Family Discount Day on Monday, day 6.']);
    // Each is the season with the change less the season without it, as the simulation plays them.
    for (const [i, idea] of calendarIdeas(NOTHING_ON).entries()) { const { runs } = await told(fair, idea.calendar), by = (of: (r: SeasonRun) => number): number => each(runs, of) - each(now.runs, of); expect(said[i]!.lines[0], idea.id).toMatch(new RegExp(`^${sentence(visitorsChange(by((r) => r.season.visitors)))} and ${moneyChange(by((r) => r.season.net)).replace('$', '\\$')}\\. Satisfaction: `)); }
    expect(said[0]!.lines[0]).toContain('more visitors'); expect(said[2]!.lines[0]).toContain('more visitors');
  });
});

describe('what the season page and the day reports say', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('names what was on, with the day\'s own figures', async () => {
    fakePage();
    for (const fair of FAIRS) {
      const s = settings({ ...fair, plan: { calendar: fullCalendar({ ...OWN, themes: { 5: 'family', 8: 'cause' } }, NOTHING_ON) } }), days: PlayedDay[] = [], run = await playSeason(s, { onDay: (d) => days.push(d) });
      expect(days.map((d) => d.on)).toEqual(days.map((_, d) => (d === 5 ? { theme: { card: 'family', points: 1.2 } } : d === 8 ? { theme: { card: 'cause', points: 0.5 }, dealPrice: 3 } : d === 1 ? { dealPrice: 3 } : undefined)));
      expect(dayCalendarLines(days[0]!.result, days[0]!.on)).toEqual([]);
      const { result, on } = days[5]!;
      expect(dayCalendarLines(result, on)).toEqual([`Family Discount Day: it cost $3,000 to set up, and the day's score got 1.2 points for it. The gate took in $${(result.gate / result.visitors).toFixed(2)} for each guest.`]);
      const both = dayCalendarLines(days[8]!.result, days[8]!.on);
      expect(both).toHaveLength(2); expect(both[1]).toBe(`Food deal at $3: guests bought about ${Math.round((10 * days[8]!.result.foodItems) / days[8]!.result.visitors)} foods for every ten of them, and the day's score got ${days[8]!.result.satisfactionLines.dealDay.toFixed(1)} points for it.`);
      expect(onText(days[8]!.on!)).toBe('Cause Day, $3 food');
      const table = new DayTable(s); for (const d of days) table.add(d);
      const names = table.element as unknown as { all(tag: string): { textContent: string }[] };
      expect(names.all('small').map((x) => x.textContent)).toEqual(['$3 food', 'Family Discount Day', 'Cause Day, $3 food']);
      expect(dayReport(days[5]!).textContent).toContain('Family Discount Day: it cost $3,000 to set up'); expect(dayReport(days[0]!).textContent).not.toContain('to set up');
      const held = days.filter((d) => d.result.show === 'on').length;
      expect(seasonCalendarLine(run.season, policyFor(s, run.opening))).toBe(`The calendar: 2 theme days for ${dollars(run.season.costs.themes)}, 2 food deal days and 2 closing shows for $${run.season.costs.show.toLocaleString('en-US')} (${held} went up).`);
      expect(seasonSummary(run).textContent).toContain('The calendar: 2 theme days');
    }
    // With nothing on, the line says that. The manager's own season has his.
    const plain = await playSeason(settings({ manager: 'baseline' })), theirs = await playSeason(settings()), { calendar, dealDays, showDays } = policyFor(settings(), theirs.opening);
    expect(seasonCalendarLine(plain.season, policyFor(settings({ manager: 'baseline' }), plain.opening))).toBe('The calendar: no theme day, no food deal and no closing show.');
    expect(seasonSummary(theirs).textContent).toContain(`The calendar: ${calendar.filter((c) => c !== null).length} theme days for ${dollars(theirs.season.costs.themes)}, ${dealDays.length} food deal days and ${showDays.length} closing shows for ${dollars(theirs.season.costs.show)} (${theirs.season.days.filter((d) => d.show === 'on').length} went up).`);
  });
  it('tells of a show that went up and of one that was called off', async () => {
    const days = (await told({ start: 'rundown', level: 'standard' }, { show: { kind: 'drones', days: NOTHING_ON.themes.map((_, d) => d) }, crew: 0.5 })).runs.flatMap((r) => r.season.days), up = days.find((d) => d.show === 'on')!, off = days.find((d) => d.show === 'cancelled')!;
    expect(dayCalendarLines(up)[0]).toMatch(/^The closing show cost \$31,250 in all\. The day's score got \d\.\d points? for it and lost (nothing|\d\.\d points?) for the traffic going home\.$/);
    expect(dayCalendarLines(off)[0]).toMatch(/^The cancelled closing show still cost \$16,250, and the day's score lost \d\.\d points? for it\.$/);
  });
});

describe('the words of the tab', () => {
  it('have no em dash, no "dear", and tie no evening to anybody', () => {
    const s = settings(), opening = openFair(s), policy = policyFor(s, opening), flat = (x: unknown): string[] => (typeof x === 'string' ? [x] : x !== null && typeof x === 'object' ? Object.values(x).flatMap(flat) : []);
    const all = [...flat(CALENDAR_LABELS), ...flat(SHOW_LABELS), ...CARDS.flatMap((card) => flat(cardText(cardFacts(card, opening)))), ...dealLines(dealFacts(opening, policy), dealLeaving(3)), ...showLines(showFacts(policy), 'fireworks'), ...showLines(showFacts(policy), 'drones'), trafficLine(showFacts(policy)), planLine({ calendar: OWN }, 'balanced')!, whoseCalendar(false, NOTHING_ON, 'balanced'), whoseCalendar(true, NOTHING_ON, 'balanced')];
    expect(all.length).toBeGreaterThan(60);
    for (const text of all) {
      expect(text).not.toMatch(/\u2014|\bdear\b|undefined|NaN/i);
      expect(text).not.toMatch(/trouble|tension|fight|teen|unsupervised|unruly|police|crime|safe/i);
    }
    // An evening is only ever calmer or busier.
    for (const text of all) for (const [, word] of text.matchAll(/evening is (\w+)/g)) expect(['calmer', 'busier']).toContain(word);
  });
  it('say whose the calendar is, and mark each day with what is on it', () => {
    expect(whoseCalendar(false, NOTHING_ON, 'cautious')).toBe("The cautious manager's calendar is empty: no theme, no food deal and no closing show."); expect(whoseCalendar(true, NOTHING_ON, 'balanced')).toBe("Your calendar. The manager's is empty.");
    const full = fullCalendar({ themes: { 3: 'charity' }, dealDays: [3], dealPrice: 2.5, show: { kind: 'drones', days: [3] } }, NOTHING_ON);
    expect(dayMarks(full, 3)).toEqual([{ kind: 'theme', text: 'Charity Drive Day' }, { kind: 'deal', text: '$2.50 food' }, { kind: 'show', text: 'Drone show' }]); expect(dayMarks(full, 4)).toEqual([]);
    expect(dayGuests(45_120, 40_600)).toEqual({ guests: '45,000', change: '+4,500' }); expect(dayGuests(40_600, 45_120).change).toBe('\u22124,500'); expect(dayGuests(40_600, 40_700).change).toBe('');
  });
});

describe('the Calendar tab on its page', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  const open = async (search: string, forecasts = false) => {
    const page = fakePage(search);
    if (!forecasts) vi.stubGlobal('window', { setTimeout: () => 0 });
    await import('../../../src/plan/main.ts');
    if (forecasts) await vi.waitFor(() => { expect(document.body.dataset.all).toBeDefined(); }, { timeout: 40_000 });
    return { ...page, plan: () => readDay(page.kept.at(-1)!).settings.plan, press: (id: string, at: number) => page.get(id).all('button')[at]!.tell('click') };
  };
  it('sets each part by a press, keeps it in the address, and puts the manager\'s back', async () => {
    const { get, kept: kept_, plan, press } = await open('?seed=1&start=rundown&manager=baseline&plan=g11&tab=calendar');
    expect(get('cal-themes').hidden).toBe(true); expect(get('deal-price').hidden).toBe(true); expect(get('show-set').hidden).toBe(true);
    await press('cal-days', 5); expect(get('cal-themes').hidden).toBe(false); expect(get('cal-day').textContent).toBe('Theme for Monday, day 6'); expect(kept_).toEqual([]);
    await press('cal-cards', 1 + CARDS.indexOf('family')); expect(plan()).toEqual({ gatePrice: 11, calendar: { themes: { 5: 'family' } } });
    await press('deal-days', 8); await press('deal-days', 1); await press('deal-price', 0); expect(plan()!.calendar).toEqual({ themes: { 5: 'family' }, dealDays: [1, 8], dealPrice: 2.5 });
    expect(get('deal-price').hidden).toBe(false);
    await press('show-kinds', 1); expect(plan()!.calendar!.show).toEqual({ kind: 'fireworks', days: [3, 10] });
    await press('show-crew', 0); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&manager=baseline&plan=g11-a6f-e29-m2.5-ff4b-x0&tab=calendar');
    expect(get('cal-days').textContent).toContain('Mon 6Family Discount Day'); expect(get('cal-days').textContent).toContain('Thu 2$2.50 food'); expect(get('cal-days').textContent).toContain('Sat 4Fireworks');
    for (const id of ['cal-run-link', 'run-link']) expect(readDay(`?${get(id).href.split('?')[1]!}`).settings.plan).toEqual(plan()); expect(get('cal-run-link').href).toContain('run=1'); expect(get('cal-grounds-link').href).toContain('grounds.html');
    // The last night taken away takes the show away, and its crew.
    await press('show-days', 3); expect(plan()!.calendar!.show).toEqual({ kind: 'fireworks', days: [10] }); await press('show-days', 10); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&manager=baseline&plan=g11-a6f-e29-m2.5&tab=calendar');
    await press('cal-cards', 0); expect(plan()!.calendar!.themes).toBeUndefined();
    await get('reset').tell('click'); expect(plan()).toEqual({ calendar: { dealDays: [1, 8], dealPrice: 2.5 } });
    await get('cal-reset').tell('click'); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&manager=baseline&tab=calendar'); expect(get('cal-whose').textContent).toContain('is empty');
  });
  it('shows the forecast of the calendar in the address, day by day and in all', async () => {
    const { get } = await open(`?${planAddress(settings({ plan: { calendar: ownCalendar(fullCalendar(OWN, NOTHING_ON), pricesFor(settings()).calendar)! } })).split('?')[1]!}&tab=calendar`, true), { calendar } = await told({ start: 'rundown', level: 'standard' }, OWN);
    expect(get('cal-days').textContent).toContain(`Mon 6Family Discount Day${dayGuests(calendar.days[5]!, 0).guests} guests +`);
    expect(get('cal-forecast').textContent).toContain(`Shows that go up${calendar.held} of 24`); expect(get('cal-years').textContent).toContain('After six seasons with this calendar'); expect(get('cal-idea-list').textContent).toContain('Senior Day on Tuesday, day 7.');
    for (const id of ['cal-forecast', 'cal-years', 'cal-days', 'cal-bill-list', 'cal-idea-list']) expect(get(id).attributes.get('aria-busy')).toBe('false');
  }, 60_000);
  it('says why no show runs when the grounds close early', async () => { const { get } = await open('?plan=rxxxxxx1-ff4&tab=calendar'); expect(get('no-show').textContent).toContain('No show runs'); expect(get('cal-days').textContent).not.toContain('Fireworks'); });
  it('counts as part of the whole plan on the Prices tab', async () => { const { get } = await open('?plan=e39', true); expect(get('years').textContent).toContain('with your plan'); expect(PLAN.forecast.played).toBe(12); }, 60_000);
});
