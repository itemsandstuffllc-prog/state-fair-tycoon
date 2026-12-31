import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOTS, CALENDARS } from '@sim/bots.ts';
import { LEVELS } from '@sim/core/levels.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { cardOf, cardRules } from '@sim/core/themes.ts';
import type { DayResult, Level, Policy, StartKind } from '@sim/core/types.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { beforeMorning } from '../../../src/day-report.ts';
import { CALENDAR_LABELS, LEVEL_LINES, calendarIdeaText, cardText, planLine, seasonCalendarLine, themeNotes, whoseCalendar } from '../../../src/labels.ts';
import { seasonSummary } from '../../../src/page.ts';
import { calendarIdeas, cardFacts, themeFacts } from '../../../src/plan/events.ts';
import { averageOf, playForecast } from '../../../src/plan/forecast.ts';
import { filled, ownParts, pricesOf, readPlan, writePlan } from '../../../src/plan/plan.ts';
import type { Prices } from '../../../src/plan/plan.ts';
import { CARDS, NOTHING_ON, cleared, fullCalendar, nothingRuns } from '../../../src/plan/schedule.ts';
import type { Calendar, Card } from '../../../src/plan/schedule.ts';
import { forecastYears } from '../../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { PlayedDay, SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';
import { fakePage } from '../page-dom.ts';

// These tests play many seasons.
vi.setConfig({ testTimeout: 90_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const query = (address: string): string => `?${address.split('?')[1]!}`;
const MANAGER_IDS = Object.keys(MANAGERS) as ManagerId[], STARTS: readonly StartKind[] = ['rundown', 'today'], MONDAY = 5, SATURDAY = 3;
const mean = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0) / xs.length;
/** The calendar each manager runs, as the simulation has it. The default settings have none. */
const THEIRS = { ...CALENDARS, no_security: CALENDARS.balanced, baseline: null };
/** A policy with the simulation's own words for nothing on. */
const without = (policy: Policy): Policy => ({ ...policy, calendar: Array<null>(12).fill(null), dealDays: [], show: 'none', showDays: [] });
/** The plan of a player who has taken everything off a manager's calendar. */
const clearedPlan = (s: Settings) => { const managers = pricesFor(s); return ownParts({ ...managers, calendar: cleared(managers.calendar) }, managers); };

const kept = new Map<string, Promise<SeasonRun[]>>();
/** The forecast seasons with a calendar and nothing else on. */
function played(start: StartKind, level: Level, calendar: Calendar): Promise<SeasonRun[]> {
  const key = JSON.stringify([start, level, calendar]), s = settings({ start, level });
  if (!kept.has(key)) kept.set(key, playForecast(s, { ...pricesFor(s), calendar: fullCalendar(calendar, NOTHING_ON) }));
  return kept.get(key)!;
}
const onDay = (runs: SeasonRun[], day: number, of: (d: DayResult) => number): number => mean(runs.map((r) => of(r.season.days[day]!)));

describe('the manager\'s calendar', () => {
  it('is the simulation\'s, for every manager, at both fairs and on every level', () => {
    for (const manager of MANAGER_IDS) for (const start of STARTS) for (const level of LEVELS) {
      const theirs = THEIRS[manager], { themes, dealDays, show } = pricesFor(settings({ manager, start, level })).calendar;
      expect({ themes, dealDays, show }, `${manager}, ${start}, ${level}`).toEqual(theirs ? { themes: theirs.calendar, dealDays: theirs.dealDays, show: { kind: theirs.show, days: theirs.showDays } } : { themes: NOTHING_ON.themes, dealDays: [], show: NOTHING_ON.show });
    }
  });
  it('is what an address without a word of the calendar plays, and writes nothing into it', async () => {
    for (const start of STARTS) {
      const s = readDay(`?seed=4&start=${start}`).settings, fair = openFair(s), run = await playSeason(s);
      expect(run.season).toStrictEqual(simulateSeason(fair, BOTS.balanced.policy(fair, null)));
      expect(run.season.days.flatMap((d) => (d.show === 'none' ? [] : [d.day]))).toEqual(CALENDARS.balanced.showDays);
      expect(seasonAddress(s)).not.toContain('plan='); expect(ownParts(pricesFor(s), pricesFor(s))).toBeUndefined();
    }
  });
  it('is told on the tab in a line, for each manager', () => {
    const said = (manager: ManagerId): string => { const { calendar } = pricesFor(settings({ manager })); return whoseCalendar(false, calendar, manager, 7); };
    expect(said('balanced')).toBe("The balanced manager's calendar: 5 theme days, food deals on 2 days, fireworks on 4 nights and concerts on 7 nights.");
    expect(said('cautious')).toBe("The cautious manager's calendar: 3 theme days, food deals on 1 day and concerts on 7 nights.");
    expect(said('greedy')).toBe("The greedy manager's calendar: food deals on 12 days and concerts on 7 nights.");
    expect(said('baseline')).toContain('calendar is empty but for concerts on 7 nights');
    const { calendar } = pricesFor(settings());
    expect(whoseCalendar(true, calendar, 'balanced', 7, cleared(calendar))).toBe("Your calendar: no theme day, no food deal and no closing show. The manager's has 5 theme days, food deals on 2 days, fireworks on 4 nights and concerts on 7 nights.");
    expect(whoseCalendar(true, calendar, 'balanced', 7, { ...calendar, dealDays: [] })).toMatch(/^Your calendar\. The manager's has 5 theme days/);
  });
});

describe('a cleared calendar', () => {
  it('counts as nothing on only with no theme, no food deal and no show night, each of which alone is something', () => {
    const MONDAY = 5, SATURDAY = 10, theme = { ...NOTHING_ON, themes: NOTHING_ON.themes.map((_, d) => (d === MONDAY ? CARDS[0]! : null)) }, deal = { ...NOTHING_ON, dealDays: [MONDAY] }, show = { ...NOTHING_ON, show: { kind: 'fireworks' as const, days: [SATURDAY] } };
    expect(nothingRuns(NOTHING_ON)).toBe(true);
    for (const one of [theme, deal, show]) { expect(nothingRuns(one)).toBe(false); expect(nothingRuns(cleared(one))).toBe(true); }
  });
  it('is written into the address, read back, and is not the manager\'s own', () => {
    expect(writePlan(clearedPlan(settings()))).toBe('a2060708090-e0-f0');
    for (const manager of MANAGER_IDS) for (const start of STARTS) {
      const s = settings({ manager, start }), managers = pricesFor(s), plan = clearedPlan(s);
      // The default settings have nothing to take off.
      if (manager === 'baseline') { expect(plan).toBeUndefined(); continue; }
      expect(plan, manager).toBeDefined(); expect(readPlan(writePlan(plan))).toEqual(plan);
      for (const address of [planAddress, seasonAddress, (x: Settings) => dayAddress(x, 3)]) {
        const back = readDay(query(address({ ...s, plan: plan! }))).settings;
        expect(back.plan).toEqual(plan); expect(filled(back.plan, managers).calendar).toEqual({ ...managers.calendar, ...cleared(managers.calendar) });
        expect(policyFor(back, openFair(back))).toStrictEqual(without(policyFor(s, openFair(s))));
      }
    }
  });
  for (const start of STARTS) it(`is played as it says, on the season page and on the grounds, and says so: ${start}`, async () => {
    fakePage();
    const own = settings({ seed: 5, start }), s = readDay(query(seasonAddress({ ...own, plan: clearedPlan(own)! }))).settings, fair = openFair(s), days: PlayedDay[] = [], run = await playSeason(s, { onDay: (d) => days.push(d) }), theirs = await playSeason(own);
    expect(run.season).toStrictEqual(simulateSeason(fair, without(BOTS.balanced.policy(fair, null))));
    expect(run.season.costs).toMatchObject({ themes: 0, show: 0 }); expect(run.season.days.every((d) => d.show === 'none' && d.satisfactionLines.dealDay === 0)).toBe(true); expect(days.every((d) => d.on === undefined)).toBe(true);
    expect(theirs.season.costs.themes).toBeGreaterThan(0); expect(theirs.season.visitors).not.toBe(run.season.visitors);
    const day = new DayController(readDay(query(dayAddress(s, 3))).settings); day.open(3, true); day.goTo(14);
    expect(day.report!.result).toStrictEqual(beforeMorning(run.season.days[3]!));
    expect(seasonCalendarLine(run.season, policyFor(s, fair))).toBe('The calendar: no theme day, no food deal and no closing show.'); expect(seasonSummary(run).textContent).toContain('The calendar: no theme day');
    expect(planLine(s.plan, 'balanced')).toBe('Your choices: calendar (no theme on Thu 2, Mon 6, Tue 7, Wed 8 and Thu 9, no food deal, no closing show). The balanced manager decides the rest.');
    vi.unstubAllGlobals();
  });
  it('stays cleared in every season of the forecast over the years', async () => {
    const s = settings(), managers = pricesFor(s), prices = { ...managers, calendar: cleared(managers.calendar) }, runs = (await playForecast(s, prices)).slice(0, 2), mine = await forecastYears(runs, ownParts(prices, managers)), empty = pricesFor(settings({ manager: 'balanced' }));
    const { follow } = await import('../../../src/plan/years.ts'), course = await follow(runs[0]!, ownParts(prices, empty));
    expect(course.seasons.length).toBeGreaterThan(1); for (const season of course.seasons) expect(season.costs).toMatchObject({ themes: 0, show: 0 });
    expect(mine.runs).toBe(2);
  });
  it('leaves the concerts and the parade as they are', () => {
    const bill = Array(12).fill(null), parade = { time: 'dusk' as const, days: [3], floats: 2 };
    expect(cleared({ ...NOTHING_ON, themes: NOTHING_ON.themes.map(() => 'kids' as const), dealDays: [1], dealPrice: 2, show: { kind: 'drones', days: [3] }, crew: 0.5, bill, parade })).toEqual({ ...NOTHING_ON, dealPrice: 2, crew: 0.5, bill, parade });
  });
});

describe('the theme cards of this fair', () => {
  it('have the numbers that the simulation plays on this level', () => {
    for (const start of STARTS) for (const level of LEVELS) for (const card of CARDS) {
      const opening = openFair(settings({ start, level })), facts = cardFacts(card, opening), now = cardOf(card, cardRules(opening));
      expect(facts.rules, `${card}, ${level}`).toEqual(now); expect(facts.cost).toBe(now.cost);
    }
    const at = (card: Card, level: Level) => cardText(cardFacts(card, openFair(settings({ level }))));
    expect([at('family', 'standard').offer, at('family', 'hard').offer].map((x) => x.slice(0, 82))).toEqual(['Families pay about 10% less to get in, and other guests 2% to 5% less. The ride wr', 'Families pay about 30% less to get in, and other guests 5% to 12% less. The ride w']);
    expect(at('freeMorning', 'standard').offer).toMatch(/^About 23 in 100/); expect(at('freeMorning', 'hard').offer).toMatch(/^About 35 in 100/);
    expect(at('kids', 'standard').price).toBe('$1,000'); expect(at('kids', 'hard').price).toBe('$6,000');
    expect(at('senior', 'standard').offer).toContain('For every two who come for it, about three paying guests come along.'); expect(at('senior', 'hard').offer).toContain('For every four who come for it, about one paying guest comes along.');
    expect(at('cause', 'easy').brings).toContain('It brings hardly any extra guests.'); expect(at('cause', 'hard').brings).toContain('It brings no extra guests.');
    expect(at('family', 'easy').brings).toContain('more guests, on a Monday to Thursday with room to park.'); expect(at('family', 'hard').brings).toContain('more guests, on a day with room to park.');
  });
  it('bring about as many extra guests on a Saturday as on a Monday, but on hard, as the notes say', async () => {
    const extra = async (level: Level, day: number): Promise<number> => onDay(await played('rundown', level, { themes: { [day]: 'family' } }), day, (d) => d.visitors) - onDay(await played('rundown', level, {}), day, (d) => d.visitors);
    for (const level of ['easy', 'standard'] as const) {
      const [monday, saturday] = [await extra(level, MONDAY), await extra(level, SATURDAY)]; expect(saturday / monday, level).toBeGreaterThan(0.85); expect(saturday / monday, level).toBeLessThan(1.15);
      expect(themeNotes(themeFacts(openFair(settings({ level })))).join(' ')).toContain('On a Friday to Sunday about as many extra guests come, which is a smaller share of the bigger crowd.');
    }
    expect(await extra('hard', SATURDAY) / await extra('hard', MONDAY)).toBeGreaterThan(1.3);
    expect(themeNotes(themeFacts(openFair(settings({ level: 'hard' })))).join(' ')).not.toContain('Friday to Sunday');
  });
  it('bring fewer each when there are more than six in a season, but on hard, as the notes say', async () => {
    // One card on the last Sunday, with nothing else on or with eleven other days before it.
    const many: Calendar = { themes: Object.fromEntries(NOTHING_ON.themes.map((_, d) => [d, d === 11 ? 'charity' : 'cause'])) };
    const eleven: Calendar = { themes: Object.fromEntries(NOTHING_ON.themes.map((_, d) => [d, d === 11 ? null : 'cause'])) };
    const extra = async (level: Level, with_: Calendar, base: Calendar): Promise<number> => onDay(await played('rundown', level, with_), 11, (d) => d.visitors) - onDay(await played('rundown', level, base), 11, (d) => d.visitors);
    const share = async (level: Level): Promise<number> => await extra(level, many, eleven) / await extra(level, { themes: { 11: 'charity' } }, {});
    expect(await share('standard')).toBeGreaterThan(0.89); expect(await share('standard')).toBeLessThan(0.97); expect(await share('hard')).toBeGreaterThan(0.98);
    const facts = themeFacts(openFair(settings()));
    expect(facts).toMatchObject({ older: false, freshDays: 6 }); expect(facts.fewer).toBeCloseTo(1 - 0.5 ** 0.1, 9); expect(themeFacts(openFair(settings({ level: 'hard' })))).toMatchObject({ older: true, fewer: 0 });
    expect(themeNotes(facts).join(' ')).toContain('With more than six theme days in a season each one brings a few fewer: about 7% fewer with 12.');
  });
  it('cost more on hard, and the tab and the level say so', async () => {
    const hard = themeFacts(openFair(settings({ level: 'hard' }))), said = themeNotes(hard)[0]!;
    expect(said).toBe('Theme days cost more on hard. With seven of the nine the fair is left with less than on the other levels: they cost more to set up, cut the ticket price by more, or bring fewer guests who pay.');
    expect(LEVEL_LINES.hard).toContain('most theme days cost more');
    for (const level of ['easy', 'standard'] as const) { const facts = themeFacts(openFair(settings({ level }))); expect(facts.costlier).toEqual([]); expect(themeNotes(facts).join(' ')).not.toContain('on hard'); }
    // What a card leaves the fair in its first season, on a Monday.
    for (const start of STARTS) for (const card of CARDS) {
      const left = async (level: Level): Promise<number> => averageOf(await played(start, level, { themes: { [MONDAY]: card } })).money - averageOf(await played(start, level, {})).money;
      if (hard.costlier.includes(card)) for (const level of ['easy', 'standard'] as const) expect(await left('hard'), `${start} ${card} ${level}`).toBeLessThan(await left(level) - 500);
    }
    expect(CARDS.filter((card) => !hard.costlier.includes(card))).toEqual(['college', 'sensory']);
  });
  it('say of a second time only what the simulation does, a free morning on hard included', async () => {
    const notes = (level: Level): string => themeNotes(themeFacts(openFair(settings({ level })))).join(' ');
    expect(notes('hard')).toContain('A Free Morning brings as many guests every time.'); expect(notes('standard')).not.toContain('every time');
    const extra = async (level: Level, first: Calendar['themes']): Promise<number> => onDay(await played('rundown', level, { themes: { ...first, 8: 'freeMorning' } }), 8, (d) => d.visitors) - onDay(await played('rundown', level, { themes: { ...first } }), 8, (d) => d.visitors);
    for (const [level, least, most] of [['standard', 0.4, 0.8], ['hard', 0.9, 1.1]] as const) { const share = await extra(level, { 5: 'freeMorning' }) / await extra(level, {}); expect(share, level).toBeGreaterThan(least); expect(share, level).toBeLessThan(most); }
  });
});

describe('the changes the tab tells about, from the manager\'s calendar', () => {
  it('are no traffic crew, and nothing on at all', async () => {
    const { calendar } = pricesFor(settings()), ideas = calendarIdeas(calendar);
    expect(ideas.map((i) => i.id)).toEqual(['crew', 'clear']); expect(ideas[1]!.calendar).toEqual(cleared(calendar));
    expect(calendarIdeas(cleared(calendar)).map((i) => i.id)).toEqual(['deal', 'show', 'theme']);
    const s = settings(), told = async (at: Prices['calendar']) => ({ season: averageOf(await playForecast(s, { ...pricesFor(s), calendar: at })), calendar: null as never }), now = await told(calendar), text = calendarIdeaText(ideas[1]!, await told(ideas[1]!.calendar), now);
    expect(text.title).toBe('No theme days, no food deals and no closing shows.'); expect(text.lines[0]).toMatch(/fewer visitors and about \$[\d,]+ (less|more)|fewer visitors and about the same money/);
  });
});

describe('the Calendar tab opens with the manager\'s calendar', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  const open = async (search: string) => {
    const page = fakePage(search);
    vi.stubGlobal('window', { setTimeout: () => 0 });
    await import('../../../src/plan/main.ts');
    return { ...page, press: (id: string, at: number) => page.get(id).all('button')[at]!.tell('click'), marks: (day: number) => page.get('cal-days').all('button')[day]!.textContent };
  };
  for (const start of STARTS) for (const level of LEVELS) it(`and clears it with one press, and brings it back with another: ${start}, ${level}`, async () => {
    const at = `?seed=1&start=${start}${level === 'standard' ? '' : `&level=${level}`}`, { get, kept: addresses, marks } = await open(`${at}&tab=calendar`);
    expect(marks(1)).toContain('Sensory Friendly Morning'); expect(marks(1)).toContain('$3 food'); expect(marks(MONDAY)).toContain('College Student Day'); expect(marks(2)).toContain('Fireworks'); expect(marks(8)).toContain('Cause Day');
    expect(get('deal-price').hidden).toBe(false); expect(get('show-set').hidden).toBe(false); expect(get('cal-whose').textContent).toMatch(/^The balanced manager's calendar: 5 theme days/); expect(get('cal-clear').textContent).toBe(CALENDAR_LABELS.clear);
    expect(get('cal-theme-notes').textContent.includes('Theme days cost more on hard.')).toBe(level === 'hard');
    await get('cal-clear').tell('click');
    expect(addresses.at(-1)).toBe(`${at}&plan=a2060708090-e0-f0&tab=calendar`); expect(get('cal-clear').attributes.get('aria-disabled')).toBe('true'); expect(get('cal-whose').textContent).toMatch(/^Your calendar: no theme day, no food deal and no closing show\./);
    for (let d = 0; d < 12; d++) expect(marks(d)).not.toMatch(/Day|Morning|food|Fireworks/);
    expect(readDay(query(get('cal-run-link').href)).settings.plan).toEqual(readPlan('a2060708090-e0-f0'));
    const before = addresses.length; await get('cal-clear').tell('click'); expect(addresses).toHaveLength(before);
    await get('cal-reset').tell('click'); expect(addresses.at(-1)).toBe(`${at}&tab=calendar`); expect(marks(MONDAY)).toContain('College Student Day');
  });
});
