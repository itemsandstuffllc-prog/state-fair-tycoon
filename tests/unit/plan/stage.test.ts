import { afterEach, describe, expect, it, vi } from 'vitest';
import { actOf } from '@sim/core/acts.ts';
import { LEVELS } from '@sim/core/levels.ts';
import { ACTS } from '@sim/data/acts.ts';
import type { DayResult, Level, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { actName } from '../../../src/act-names.ts';
import { planAddress, readDay } from '../../../src/day/address.ts';
import { dayCosts, dayIncome, total as sumOf } from '../../../src/day-report.ts';
import { DayTable, dayReport, seasonSummary } from '../../../src/page.ts';
import { SIZE_LABELS, STAGE_LABELS, actText, billWhose, calendarBill, concertNotes, dayConcertLine, dayMarks, dayParadeLine, droppedLine, floatText, nightLines, onText, paradeLines, paradeTimeText, seasonConcertLine, seasonParadeLine, sizeText, stageIdeaText, stageLines, actPriceLine, ticketText, whoseCalendar, worthOfBill } from '../../../src/labels.ts';
import { DARK, NO_PARADE, billLike, topTicket, withNight } from '../../../src/plan/bill.ts';
import type { Bill } from '../../../src/plan/bill.ts';
import { calendarSeason } from '../../../src/plan/events.ts';
import { gateWorth } from '../../../src/plan/facts.ts';
import { averageOf, playForecast } from '../../../src/plan/forecast.ts';
import type { Forecast } from '../../../src/plan/forecast.ts';
import { filled, ownParts, pricesOf } from '../../../src/plan/plan.ts';
import type { Plan, Prices } from '../../../src/plan/plan.ts';
import { NOTHING_ON, SCHEDULE, fullCalendar } from '../../../src/plan/schedule.ts';
import type { Calendar } from '../../../src/plan/schedule.ts';
import { eveningsOf, stageIdeas, stageSeason } from '../../../src/plan/stage.ts';
import type { Evenings, StageSeason } from '../../../src/plan/stage.ts';
import { follow, forecastYears } from '../../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { PlayedDay, SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { dollars, each } from '../figures.ts';
import { fakePage } from '../page-dom.ts';

// These tests play hundreds of seasons.
vi.setConfig({ testTimeout: 90_000 });

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const FAIRS = (['rundown', 'today'] as StartKind[]).flatMap((start) => LEVELS.map((level) => ({ start, level }))), MONDAY = 5, SATURDAY = 3, SECOND_SATURDAY = 10, STANDARD = { start: 'rundown', level: 'standard' } as const;
const total = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;
const BILL: Bill = DARK.map((_, day) => (day === SECOND_SATURDAY ? { act: 'act23', price: 68 } : day === MONDAY ? { act: 'act05', price: 0 } : day === SATURDAY ? { act: 'act12', price: 35 } : null));
const PARADE = { time: 'afternoon', days: [SATURDAY, SECOND_SATURDAY], floats: 6 } as const, OWN: Calendar = { bill: BILL, parade: PARADE };
type Fair = { start: StartKind; level: Level };
const name = ({ start, level }: Fair): string => `${start}, ${level}`;

interface Told { runs: SeasonRun[]; season: Forecast; stage: StageSeason; day(day: number, of: (d: DayResult) => number): number }
const kept = new Map<string, Promise<Told>>();
function told({ start, level }: Fair, calendar: Calendar = {}, more: Plan = {}): Promise<Told> {
  const key = JSON.stringify([start, level, calendar, more]);
  if (!kept.has(key)) kept.set(key, (async () => {
    const s = settings({ start, level }), runs = await playForecast(s, filled({ ...more, calendar }, pricesFor(s)));
    return { runs, season: averageOf(runs), stage: stageSeason(runs), day: (day: number, of: (d: DayResult) => number) => mean(runs.map((r) => of(r.season.days[day]!))) };
  })());
  return kept.get(key)!;
}
const evenings = (fair: Fair, calendar: Calendar = {}): Evenings => { const s = settings(fair); return eveningsOf(s, filled({ calendar }, pricesFor(s))); };
const only = (day: number, act: string, price = actOf(act).price): Bill => withNight(DARK, day, { act, price });

describe('what the screen says an act does, held against the seasons', () => {
  for (const fair of FAIRS) it(`sells about the tickets it says, and brings about the money it says: ${name(fair)}`, async () => {
    const dark = await told(fair, { bill: DARK }), at = evenings(fair, { bill: DARK });
    for (const day of [MONDAY, SECOND_SATURDAY]) for (const [act, price] of [['act05', 18], ['act12', 35], ['act12', 50], ['act19', 49], ['act23', 68], ['act23', 90], ['act05', 0]] as const) {
      const said = at(day, { act, price }, DARK), played = await told(fair, { bill: only(day, act, price) }), more = (of: (d: DayResult) => number): number => played.day(day, of) - dark.day(day, of), about = `${act} at ${price} on ${day}`;
      expect(Math.abs(said.tickets - played.day(day, (d) => d.concertTickets)), about).toBeLessThan(60); expect(Math.abs(said.hall - played.day(day, (d) => d.hallGuests)), about).toBeLessThan(60);
      // "Busier" is told by the guests an act adds to the evening against a dark hall, never by the whole crowd that is there.
      expect(Math.abs(said.late), about).toBeLessThan(played.day(day, (d) => d.hourlyCrowd[SCHEDULE.stage.late]!) / 2);
      expect(said.booking).toBe(actOf(act).booking); expect(played.day(day, (d) => d.concertCost)).toBe(said.booking); expect(said.income).toBeCloseTo(said.tickets * price, 4);
      // The seasons have bad news and rides that are down, which a day by itself has not.
      expect(Math.abs(said.gate - more((d) => d.gate + d.parking)), about).toBeLessThan(1_500); expect(Math.abs(said.inside - more((d) => d.foodCommission + d.rides * T.midway.fairShare)), about).toBeLessThan(3_500);
      expect(said.points).toBeCloseTo(more((d) => d.satisfactionLines.shows), 6); expect(said.full).toBe(played.runs.filter((r) => r.season.days[day]!.hallGuests >= T.concerts.seats - 1).length);
      expect(said.all).toBeCloseTo(said.income - said.booking + said.gate + said.inside - said.clean, 6);
      // More people come for a concert than for a dark hall, and the evening has more guests in it.
      expect(more((d) => d.visitors), about).toBeGreaterThan(0); expect(Math.sign(said.late), about).toBe(Math.sign(more((d) => d.hourlyCrowd[11]!)));
    }
  });
  it('never sells more tickets than the hall has seats, and none for a free show', async () => {
    const at = evenings({ start: 'today', level: 'easy' }, { bill: DARK });
    for (const { id, price } of ACTS) { const night = at(SECOND_SATURDAY, { act: id, price }, DARK); expect(night.hall).toBeLessThanOrEqual(T.concerts.seats); expect(at(SECOND_SATURDAY, { act: id, price: 0 }, DARK)).toMatchObject({ tickets: 0, income: 0 }); }
  });
  it('sells fewer tickets the more a ticket costs, by about what the price line says', () => {
    const at = evenings(STANDARD, { bill: DARK });
    for (const id of ['act05', 'act12']) {
      const act = actOf(id), usual = at(MONDAY, { act: id, price: act.price }, DARK).tickets, over = at(MONDAY, { act: id, price: act.band[1] + 2 }, DARK).tickets, [, share] = /About (\d+)% fewer/.exec(actPriceLine({ act: id, price: act.band[1] + 2 }))!;
      expect(Math.abs((1 - over / usual) * 100 - Number(share))).toBeLessThan(1);
    }
  });
  it('knows that more than ten concerts thin each other out, and more than two headliners', async () => {
    const at = evenings(STANDARD, { bill: DARK }), tickets = (bill: Bill): number => at(SATURDAY, bill[SATURDAY]!, bill).tickets, locals = (n: number): Bill => DARK.map((_, d) => (d < n ? { act: 'act05', price: 18 } : null));
    expect(tickets(locals(10))).toBeCloseTo(tickets(locals(4)), 6); expect(tickets(locals(12))).toBeLessThan(tickets(locals(10)));
    const stars = (n: number): Bill => DARK.map((_, d) => (d >= SATURDAY && d < SATURDAY + n ? { act: 'act24', price: 87 } : null));
    expect(tickets(stars(2)) / tickets(stars(1))).toBeCloseTo(1, 2); expect(tickets(stars(4))).toBeLessThan(tickets(stars(2)));
  });
});

describe('a big name on the bill', () => {
  for (const fair of FAIRS) it(`brings a few more guests on the days before it too: ${name(fair)}`, async () => {
    const dark = await told(fair, { bill: DARK });
    for (const act of ACTS.filter((a) => a.level === 'national' || a.level === 'headliner')) { const played = await told(fair, { bill: only(SECOND_SATURDAY, act.id) }), more = played.day(1, (d) => d.visitors) / dark.day(1, (d) => d.visitors) - 1; expect(more, act.id).toBeGreaterThan(0); expect(more, act.id).toBeLessThan(0.02); }
  });
});

describe('the forecast of the concerts and the parade', () => {
  for (const fair of FAIRS) it(`counts tickets, bookings and parades as the books have them: ${name(fair)}`, async () => {
    for (const calendar of [{}, OWN] as Calendar[]) {
      const { runs, stage } = await told(fair, calendar), days = runs.flatMap((r) => r.season.days);
      expect(stage.tickets).toBeCloseTo(mean(runs.map((r) => total(r.season.days.map((d) => d.concertTickets)))), 6); expect(stage.income).toBeCloseTo(mean(runs.map((r) => r.season.revenue.concerts)), 4); expect(stage.booking).toBeCloseTo(total(days.map((d) => d.concertCost)) / runs.length, 6);
      expect(stage.parades).toBe(calendar.parade ? 24 : 0); expect(stage.ran).toBe(days.filter((d) => d.extras?.parade).length); expect(stage.paradeCost).toBe(calendar.parade ? 18_000 : 0); expect(stage.floats).toBe(calendar.parade ? 15_000 : 0);
      stage.days.forEach(({ tickets }, d) => expect(tickets).toBeCloseTo(mean(runs.map((r) => r.season.days[d]!.concertTickets)), 6));
    }
  });
  it('is told in lines, with a parade only when there is one', async () => {
    const mine = await told(STANDARD, OWN), theirs = await told(STANDARD), lines = stageLines(mine.stage, theirs.stage, true);
    expect(lines.map((l) => l.label)).toEqual(['Concert tickets sold', 'Ticket income less booking prices', 'Parades that go out']);
    expect(lines[2]).toEqual({ label: 'Parades that go out', text: `${mine.stage.ran} of 24`, note: `Counted over the 12 forecast seasons.${mine.stage.ran < 24 ? ' Storms called off the rest.' : ''}` });
    expect(stageLines(theirs.stage, theirs.stage, false).map((l) => l.label)).toEqual(['Concert tickets sold', 'Ticket income less booking prices']);
  });
  it('has its place in the cost box, and in its sum', async () => {
    const mine = await told(STANDARD, OWN), theirs = await told(STANDARD), a = calendarSeason(mine.runs).bill, b = calendarSeason(theirs.runs).bill, now = fullCalendar(OWN, pricesFor(settings()).calendar), lines = calendarBill(a, b, now, true, { mine: mine.stage, theirs: theirs.stage });
    expect(lines.map((l) => l.label)).toEqual(['Setting up the themes', 'Food deal days', 'Closing shows', 'Traffic crew on show nights', 'Booking the acts', 'Parade', 'The whole calendar']);
    expect(lines[4]!.text).toBe(`$${(787_000 + 196_000 + 47_000).toLocaleString('en-US')}`); expect(lines[4]!.note).toMatch(/^Paid in full at the fair in this first season\. Tickets bring in about \$/); expect(lines[5]).toEqual({ label: 'Parade', text: '$18,000', note: 'The sponsors of the floats pay the fair $15,000.' }); // The acts and the parade, with the manager's own themes and shows as the books have them.
    expect(lines[6]!.text).toBe(dollars(787_000 + 196_000 + 47_000 + 18_000 + each(mine.runs, (r) => r.season.costs.themes + r.season.costs.show)));
    const plain = calendarBill(b, b, NOTHING_ON, false, { mine: theirs.stage, theirs: theirs.stage }); expect(plain[4]!.text).not.toBe('$0'); expect(plain[5]!.text).toBe('None');
  });
});

describe('over the years', () => {
  it('pays half of a booking in the winter from the second season on, plays the bill again, and leaves a night dark that the fair had no deposit for', async () => {
    const s = settings({ start: 'today' }), managers = pricesFor(s), bill = billLike(policyFor(s, openFair(s)).concerts), own = ownParts(filled({ calendar: { bill, parade: PARADE } }, managers), managers)!, { runs } = await told({ start: 'today', level: 'standard' }, { bill, parade: PARADE }), course = await follow(runs[0]!, own);
    expect(course.seasons[0]!.prepaid).toBe(0); expect(course.seasons.length).toBeGreaterThan(1);
    for (const season of course.seasons.slice(1)) { expect(season.prepaid).toBeGreaterThan(0); expect(season.prepaid).toBeCloseTo(total(season.days.map((d) => d.concertCost)) * T.acts.deposit, 4); expect(season.extras!.costs.parade).toBe(18_000); }
    const dark = course.seasons.slice(1).map((season) => bill.filter((b, d) => b && season.days[d]!.concertCost === 0).length); expect(course.dropped).toBe(total(dark));
  });
  it('says so when money for a deposit ran out', async () => {
    const stars = DARK.map((_, d) => ({ act: ['act23', 'act22', 'act24', 'act21'][d % 4]!, price: 68 })), s = settings(), managers = pricesFor(s), years = async (calendar: Calendar) => forecastYears((await told(STANDARD, calendar)).runs, ownParts(filled({ calendar }, managers), managers));
    const none = await years({}), many = await years({ bill: stars });
    expect(none.dropped).toEqual({ fairs: 0, acts: 0 }); expect(droppedLine(none)).toBe('');
    if (many.dropped!.fairs > 0) expect(droppedLine(many)).toMatch(/^In (all|\d+ of the) 12 fairs there was no money for a deposit in some winter/);
    expect(droppedLine({ runs: 12, dropped: { fairs: 3, acts: 7 } })).toBe('In 3 of the 12 fairs there was no money for a deposit in some winter. Together 7 acts were not booked, and their nights were dark.');
    expect(droppedLine({ runs: 12, dropped: { fairs: 12, acts: 40 } })).toMatch(/^In all 12 fairs there was/);
    expect(droppedLine({ runs: 12, dropped: { fairs: 1, acts: 1 } })).toBe('In 1 of the 12 fairs there was no money for a deposit in some winter. Together 1 act was not booked, and its night was dark.');
  });
});

describe('the deposit of the manager\'s concerts', () => {
  it('is none, in any season', async () => { const { runs } = await told(STANDARD), course = await follow(runs[0]!, undefined); expect(course.seasons.length).toBeGreaterThan(1); for (const season of course.seasons) expect(season.prepaid).toBe(0); });
});

describe('what the parade says, held against the seasons', () => {
  for (const fair of FAIRS) it(`does at each time what it says, and nothing on other days before it: ${name(fair)}`, async () => {
    const base = await told(fair, { parade: NO_PARADE }), off = (r: SeasonRun): boolean => r.season.days[SATURDAY]!.weather === 'storm';
    const route = async (time: 'morning' | 'afternoon' | 'dusk') => {
      const t = await told(fair, { parade: { time, days: [SATURDAY], floats: 6 } }), clear = t.runs.flatMap((r, i) => (r.season.days[SATURDAY]!.extras!.parade ? [i] : []));
      expect(clear.length).toBeGreaterThan(6); t.runs.forEach((r, i) => { if (!clear.includes(i)) expect(off(r)).toBe(true); expect(r.season.days[SATURDAY]!.extras!.paradeCost).toBe(9_000); expect(r.season.days[0]!.visitors).toBe(base.runs[i]!.season.days[0]!.visitors); });
      const more = (of: (d: DayResult) => number): number => mean(clear.map((i) => of(t.runs[i]!.season.days[SATURDAY]!) / of(base.runs[i]!.season.days[SATURDAY]!) - 1));
      const points = mean(clear.map((i) => t.runs[i]!.season.days[SATURDAY]!.satisfactionLines.extras - base.runs[i]!.season.days[SATURDAY]!.satisfactionLines.extras));
      expect(points).toBeCloseTo(T.later.parade.times[time].satisfaction, 6); expect(Math.abs(more((d) => d.visitors))).toBeLessThan(0.002);
      const hour = T.later.parade.times[time].hour, at = (h: number): number => more((d) => total(d.foodHourly.map((row) => row[h]!)) / d.hourlyCrowd[h]!);
      // About two fifths of all food is sold along the route, where a guest buys more just before and after it. Everywhere else he buys less while it passes.
      expect(at(hour), time).toBeLessThan(0); expect(at(hour), time).toBeGreaterThan(-T.later.parade.elsewhere);
      return { early: more((d) => total(d.hourlyCrowd.slice(0, 3))), late: more((d) => d.hourlyCrowd[10]!), evening: more((d) => d.eveningCrowd), beside: at(hour - 1) };
    };
    const morning = await route('morning'), afternoon = await route('afternoon'), dusk = await route('dusk');
    expect(morning.early).toBeGreaterThan(0.005); expect(Math.abs(afternoon.early)).toBeLessThan(0.001); expect(dusk.late).toBeGreaterThan(0); expect(dusk.evening).toBeGreaterThan(0); expect(afternoon.beside).toBeGreaterThan(morning.beside); expect(afternoon.beside).toBeGreaterThan(dusk.beside); expect(afternoon.beside).toBeGreaterThan(0);
  });
  it('brings the money of its floats, and floats do nothing else', async () => {
    const with_ = await told(STANDARD, { parade: PARADE }), without = await told(STANDARD, { parade: { ...PARADE, floats: 0 } });
    with_.runs.forEach((r, i) => { expect(r.season.net - without.runs[i]!.season.net).toBeCloseTo(15_000, 4); expect(r.season.visitors).toBe(without.runs[i]!.season.visitors); expect(r.season.satisfaction).toBe(without.runs[i]!.season.satisfaction); });
  });
  it('is told in full', () => {
    expect((['morning', 'afternoon', 'dusk'] as const).map(paradeTimeText)).toEqual([
      { name: 'Morning', at: '11 AM', text: "Some families and older guests come before noon who would have come later. It brings no more guests in all. Guests along the route buy about 4% more food in the hour before and the hour after. The day's score gets 0.5 points." },
      { name: 'Afternoon', at: '2 PM', text: "Guests along the route buy about 10% more food in the hour before and the hour after, the most of the three. The day's score gets 1.0 point." },
      { name: 'Dusk', at: '8 PM', text: "From 5 PM on families stay a little longer, and the evening is a little busier. Guests along the route buy about 5% more food in the hour before and the hour after. The day's score gets 1.0 point." },
    ]);
    expect(paradeLines()).toEqual([
      'Nothing has to be bought or built for it. It goes along Food Row and costs $9,000 a day.',
      'About one in ten guests go to watch. While it passes, guests everywhere else buy about 5% less food.',
      'A sponsor pays the fair $1,250 a parade day for each float, and there is room for six. Floats bring that money and change nothing else.',
      'A storm at its hour calls it off. The fair still pays the $9,000, the sponsors still pay for their floats, and the day gets no points for it.',
    ]);
    expect(floatText(PARADE)).toBe('2 parades cost $18,000, and the floats bring in $15,000.'); expect(floatText({ ...PARADE, days: [3], floats: 0 })).toBe('1 parade costs $9,000, and no float brings in money.');
  });
});

describe('the words about an act', () => {
  it('name it, its level, who buys its tickets and its booking price', () => {
    const night = evenings(STANDARD, { bill: DARK })(MONDAY, { act: 'act12', price: 35 }, DARK), said = actText('act12', night);
    expect(said).toMatchObject({ name: 'Hay Bull', level: 'Regional act', audience: 'Teens and young adults buy its tickets.', booking: '$196,000 to book' }); expect(said.sells).toMatch(/^About \d,\d00 tickets at \$35\.$/); expect(said.comes).toMatch(/^The night comes to about \$\d+,000 (more|less) than with a dark hall\.$/);
    expect(actText('act12').sells).toBe('');
  });
  it('say whether a price is under, inside or over what fans take as fair, and what it does to sales', () => {
    expect(actPriceLine({ act: 'act12', price: 35 })).toBe('Its fans take $26 to $44 as fair. $35 is inside that, and is the usual price.');
    expect(actPriceLine({ act: 'act12', price: 40 })).toMatch(/^Its fans take \$26 to \$44 as fair\. \$40 is inside that\. About \d+% fewer of them want a ticket than at the usual \$35\.$/);
    expect(actPriceLine({ act: 'act12', price: 50 })).toMatch(/\$50 is over that\. about \d+% fewer/i); expect(actPriceLine({ act: 'act12', price: 20 })).toMatch(/\$20 is under that\. about \d+% more of them want a ticket/i);
    expect(actPriceLine({ act: 'act05', price: 0 })).toBe('Free with admission. It sells no tickets, and whoever comes for it pays at the gate like any other guest. About 49% more people want to see it than at the usual $18.');
    expect([ticketText(0), ticketText(35)]).toEqual(['Free', '$35']);
  });
  it('add the night up: tickets, booking, the gate, inside, and what it comes to', () => {
    const at = evenings({ start: 'today', level: 'standard' }, { bill: DARK }), full = at(SECOND_SATURDAY, { act: 'act23', price: 68 }, DARK), lines = nightLines({ act: 'act23', price: 68 }, full);
    expect(lines.map((l) => l.label)).toEqual(['Tickets', 'Ticket income', 'Booking price', 'Gate and parking', 'Inside the fair', 'Cleaning and utilities', 'What the night comes to']);
    expect(lines[0]!.note).toMatch(/^The hall is full in (\d+ of|all) 12 forecast seasons\. It has 10,200 seats\.$/); expect(lines[3]!.note).toContain('A ticket includes admission'); expect(lines[2]!.text).toBe('$787,000');
    const free = nightLines({ act: 'act05', price: 0 }, at(MONDAY, { act: 'act05', price: 0 }, DARK)); expect(free[0]).toMatchObject({ label: 'In the hall' }); expect(free[1]!.text).toBe('None');
    expect(nightLines({ act: 'act23', price: 68 }, { ...full, gate: -4_000 })[3]!.note).toContain('take parking spaces');
  });
  it('tell of the older sizes as what they are', () => {
    expect(sizeText('mid')).toEqual({ name: 'Mid-size act', price: '$199,000 to book, tickets at $36' }); expect(sizeText('none')).toEqual({ name: 'No concert', price: '' }); expect(Object.values(SIZE_LABELS)).toEqual(['No concert', 'Small act', 'Mid-size act', 'Big act']);
    const { concerts } = policyFor(settings(), openFair(settings())), start = billLike(concerts);
    expect(billWhose(undefined, concerts, 'balanced')).toBe("The balanced manager's concerts, on 7 nights. They are sizes of act without a name.");
    expect(billWhose(start, concerts, 'balanced')).toBe("Your bill. It starts with the acts nearest the manager's sizes, night for night, at their usual prices. It stands for all twelve nights: none of the manager's concerts play, and a night without an act is dark.");
    expect(billWhose(BILL, concerts, 'balanced')).toBe("Your bill, with acts on 3 nights. It stands for all twelve nights: none of the manager's concerts play, and a night without an act is dark.");
  });
  it('tell how deposits, many concerts, headliners and the price of the gate go', () => {
    const notes = concertNotes().join(' ');
    expect(notes).toContain('10,200 seats'); expect(notes).toContain('no winter before it, so every act is paid in full at the fair'); expect(notes).toContain('half of each booking price is paid the winter before'); expect(notes).toContain('more than ten concerts'); expect(notes).toContain('more than two headliners'); expect(notes).toContain("The manager's concerts need no deposit.");
    expect(worthOfBill(10.42, 10.1)).toBe("With these concerts guests think an adult ticket is worth about $10.42. With the manager's it is about $10.10. Your gate price does not follow by itself."); expect(worthOfBill(10.1, 10.101)).toBe('');
  });
  it('have no em dash, and tie no evening to anybody', () => {
    const flat = (x: unknown): string[] => (typeof x === 'string' ? [x] : x !== null && typeof x === 'object' ? Object.values(x).flatMap(flat) : []), at = evenings(STANDARD, { bill: DARK });
    const all = [...flat(STAGE_LABELS), ...concertNotes(), ...ACTS.flatMap((a) => { const b = { act: a.id, price: a.price }, night = at(SATURDAY, b, DARK); return [...flat(actText(a.id, night)), ...flat(nightLines(b, night)), actPriceLine(b)]; }), ...paradeLines(), ...flat((['morning', 'afternoon', 'dusk'] as const).map(paradeTimeText))];
    expect(all.length).toBeGreaterThan(200);
    for (const text of all) { expect(text).not.toMatch(/\u2014|\bdear\b|undefined|NaN|\$-|-\$/i); expect(text).not.toMatch(/trouble|tension|fight|unsupervised|unruly|rowdy|police|crime|safe|music|genre/i); for (const [, word] of text.matchAll(/evening is (?:a little )?(\w+)/g)) expect(['calmer', 'busier']).toContain(word); }
    // Who buys the tickets stands on a line of its own, away from any evening.
    for (const text of all.filter((t) => /teens|adults/i.test(t))) expect(text).toMatch(/^(Teens and young adults|Adults|Older adults) buy its tickets\.$/);
  });
});

describe('the changes the tab tells about', () => {
  const { concerts } = policyFor(settings(), openFair(settings())), start = billLike(concerts);
  it('are a bill like the manager\'s, a bigger act on the second Saturday, a free show and a parade', () => {
    const ideas = stageIdeas(NOTHING_ON, concerts);
    expect(ideas.map((i) => i.id)).toEqual(['start', 'bigger', 'free', 'parade']); expect(ideas[0]!.calendar.bill).toEqual(start);
    const big = ideas[1]!.calendar.bill![SECOND_SATURDAY]!; expect(actOf(big.act).level).toBe('national'); expect(actOf(big.act).audience).toBe(actOf(start[SECOND_SATURDAY]!.act).audience); expect(ideas[1]!.calendar.bill!.filter((b, d) => b?.act !== start[d]?.act)).toHaveLength(1);
    expect(ideas[2]!.calendar.bill![MONDAY]).toEqual({ act: 'act05', price: 0 }); expect(ideas[3]!.calendar).toEqual({ ...NOTHING_ON, parade: { time: 'afternoon', days: [3, 4, 10, 11], floats: 6 } });
    // With a bill of the player's own they go on from it, and one that would change nothing is left out.
    const next = stageIdeas({ ...fullCalendar(OWN, NOTHING_ON), parade: { time: 'dusk', days: [3, 4, 10, 11], floats: 2 } }, concerts); expect(next.map((i) => i.id)).toEqual(['free']); expect(next[0]!.calendar.bill![6]).toEqual({ act: 'act05', price: 0 });
  });
  it('are told with the visitors and the money', async () => {
    const now = await told(STANDARD), said = await Promise.all(stageIdeas(NOTHING_ON, concerts).map(async (idea) => stageIdeaText(idea, await told(STANDARD, { bill: idea.calendar.bill, parade: idea.calendar.parade } as Calendar), now, false)));
    expect(said.map((x) => x.title)).toEqual(["The acts nearest the manager's sizes, night for night.", `The same acts, but with ${actName(stageIdeas(NOTHING_ON, concerts)[1]!.act!)} on Saturday, day 11.`, 'The same acts, and a free show by Mr. Drowsy the Hypnotist on Monday, day 6.', 'A parade on both weekends.']);
    for (const { lines } of said) expect(lines[0]).toMatch(/Satisfaction: /);
  });
});

describe('what the season page and the day reports say', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('tells of a concert night and of a parade from the day\'s own figures', async () => {
    fakePage();
    for (const fair of FAIRS) {
      const s = settings({ ...fair, plan: { calendar: OWN } }), days: PlayedDay[] = [], run = await playSeason(s, { onDay: (d) => days.push(d) }), money = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`, count = (n: number): string => Math.round(n).toLocaleString('en-US');
      const { result, on } = days[SECOND_SATURDAY]!;
      expect(on).toEqual({ act: { act: 'act23', price: 68 }, parade: 'afternoon' }); expect(onText(on!)).toBe('Boyz II Hen, parade');
      expect(dayConcertLine(result, on)).toBe(`Boyz II Hen sold ${count(result.concertTickets)} tickets at $68 and took in ${money(result.concertRevenue)}.${result.hallGuests >= 10_199 ? ' The hall was full.' : ''} Booking the act cost $787,000.`);
      expect(dayConcertLine(days[MONDAY]!.result, days[MONDAY]!.on)).toBe(`Mr. Drowsy the Hypnotist played free with admission to ${count(days[MONDAY]!.result.hallGuests)} people. Booking the act cost $47,000.`); expect(dayConcertLine(days[0]!.result, days[0]!.on)).toBeNull();
      expect(dayParadeLine(result, on)).toBe(result.extras!.parade ? "The parade went out at 2 PM. It cost $9,000, and the day's score got 1.0 point for it." : 'The parade at 2 PM was called off. It still cost $9,000.');
      expect(dayParadeLine(days[0]!.result, days[0]!.on)).toBeNull();
      expect(seasonConcertLine(run.season)).toBe(`Concerts on 3 nights: ${count(total(run.season.days.map((d) => d.concertTickets)))} tickets took in ${money(run.season.revenue.concerts)}, and booking the acts cost $1,030,000.`);
      expect(seasonParadeLine(run.season)).toBe(`The parade went out on ${run.season.days.filter((d) => d.extras!.parade).length} of 2 days. It cost $18,000, and the sponsors of its floats paid $15,000.`);
      expect(seasonSummary(run).textContent).toContain('Concerts on 3 nights'); expect(seasonSummary(run).textContent).toContain('The parade went out'); expect(dayReport(days[SECOND_SATURDAY]!).textContent).toContain('Booking the act cost $787,000.');
      const table = new DayTable(s); for (const d of days) table.add(d); expect((table.element as unknown as { textContent: string }).textContent).toContain('Boyz II Hen, parade');
      // Every dollar of a day is on its lists, the parade's too.
      for (const { result: d } of days) expect(sumOf(dayIncome(d)) - sumOf(dayCosts(d))).toBeCloseTo(d.contribution, 4);
    }
  });
  it('tells of the manager\'s concerts without a name, and of no parade', async () => {
    const days: PlayedDay[] = [], run = await playSeason(settings(), { onDay: (d) => days.push(d) }), at = days.find((d) => d.result.concertCost > 0)!;
    expect(at.on).toBeUndefined(); expect(dayConcertLine(at.result, at.on)).toMatch(/^The concert sold [\d,]+ tickets at \$\d+ and took in \$[\d,]+\. Booking the act cost \$62,000\.$/); expect(seasonConcertLine(run.season)).toMatch(/^Concerts on 7 nights/); expect(seasonParadeLine(run.season)).toBeNull();
  });
  it('tells of a parade that a storm called off', async () => {
    const days = (await Promise.all(FAIRS.map((f) => told(f, { parade: { time: 'dusk', days: DARK.map((_, d) => d), floats: 0 } })))).flatMap((t) => t.runs.flatMap((r) => r.season.days)), off = days.find((d) => !d.extras!.parade)!;
    expect(off.weather).toBe('storm'); expect(dayParadeLine(off, { parade: 'dusk' })).toBe('The parade at 8 PM was called off. It still cost $9,000.');
  });
});

describe('the gate and a bill', () => {
  it('are worth more with bigger names on the bill, as the simulation adds shows into what the gate is worth', () => {
    const s = settings(), opening = openFair(s), at = (bill: Bill): number => gateWorth(opening, policyFor({ ...s, plan: { calendar: { bill } } }, opening));
    expect(at(DARK)).toBeLessThan(at(billLike(Array(12).fill('local')))); expect(at(billLike(Array(12).fill('local')))).toBeLessThan(at(billLike(Array(12).fill('top'))));
  });
});

describe('the concerts and the parade on their page', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
  const open = async (search: string, forecasts = false) => {
    const page = fakePage(search);
    if (!forecasts) vi.stubGlobal('window', { setTimeout: () => 0 });
    await import('../../../src/plan/main.ts');
    if (forecasts) await vi.waitFor(() => { expect(document.body.dataset.all).toBeDefined(); }, { timeout: 60_000 });
    return { ...page, plan: () => readDay(page.kept.at(-1)!).settings.plan, press: (id: string, at: number) => page.get(id).all('button')[at]!.tell('click'), marks: (day: number) => page.get('cal-days').all('button')[day]!.textContent };
  };
  it('show the manager\'s sizes until the player books, and start a bill from them', async () => {
    const { get, kept: kept_, plan, press, marks } = await open('?seed=1&start=rundown&tab=calendar'), { concerts } = policyFor(settings(), openFair(settings()));
    expect(get('cal-whose').textContent).toBe(`The balanced manager's calendar: 5 theme days, food deals on 2 days, fireworks on 4 nights and concerts on ${concerts.filter((c) => c !== 'none').length} nights.`);
    expect(marks(0)).toContain('Small act'); expect(marks(3)).toContain('Mid-size act'); expect(marks(1)).not.toContain('act'); expect(get('bill-edit').hidden).toBe(true);
    await press('bill-nights', 3); expect(kept_).toEqual([]);
    await get('bill-start').tell('click'); expect(plan()).toEqual({ calendar: { bill: billLike(concerts) } }); expect(get('bill-whose').textContent).toContain("starts with the acts nearest the manager's sizes"); expect(marks(3)).toContain('Hay Bull');
    // One night is changed, and the other eleven stay as they are.
    await press('bill-nights', 10); expect(get('bill-edit').hidden).toBe(false); expect(get('bill-day').textContent).toBe('Saturday, day 11');
    await press('bill-acts', ACTS.findIndex((a) => a.id === 'act23')); expect(plan()!.calendar!.bill).toEqual(withNight(billLike(concerts), 10, { act: 'act23', price: 68 }));
    await press('bill-price', 0); expect(plan()!.calendar!.bill![10]).toEqual({ act: 'act23', price: 65 }); await press('bill-price', 1); expect(plan()!.calendar!.bill![10]!.price).toBe(68);
    await get('bill-dark').tell('click'); expect(plan()!.calendar!.bill![10]).toBeNull(); expect(get('bill-price').hidden).toBe(true);
    await get('bill-back').tell('click'); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&tab=calendar'); expect(marks(3)).toContain('Mid-size act');
  });
  it('set a parade by its time, its days and its floats', async () => {
    const { get, kept: kept_, plan, press, marks } = await open('?seed=1&start=rundown&tab=calendar');
    expect(get('parade-set').hidden).toBe(true); await press('parade-times', 2); expect(plan()).toEqual({ calendar: { parade: PARADE } }); expect(marks(3)).toContain('Parade, 2 PM'); expect(get('parade-set').hidden).toBe(false);
    await press('parade-days', 4); await press('parade-floats', 0); await press('parade-times', 3); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&plan=od545b&tab=calendar');
    await press('parade-days', 3); await press('parade-days', 4); await press('parade-days', 10); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&tab=calendar'); expect(get('parade-set').hidden).toBe(true); expect(get('parade-times').all('button')[0]!.attributes.get('aria-pressed')).toBe('true');
    await press('parade-times', 2); await press('parade-times', 0); expect(kept_.at(-1)).toBe('?seed=1&start=rundown&tab=calendar');
  });
  it('show their forecast, and the whole plan on the Prices tab', async () => {
    const { get } = await open(`?${planAddress(settings({ plan: { calendar: OWN } })).split('?')[1]!}&tab=calendar`, true), { stage } = await told(STANDARD, OWN);
    expect(get('cal-forecast').textContent).toContain(`Parades that go out${stage.ran} of 24`); expect(get('cal-bill-list').textContent).toContain('Booking the acts$1,030,000'); expect(get('cal-years').textContent).toContain('After six seasons with this calendar'); expect(get('cal-idea-list').textContent).toContain('free show by'); expect(get('cal-whose').textContent).toBe("Your calendar. The manager's has 5 theme days, food deals on 2 days, fireworks on 4 nights and concerts on 7 nights.");
    for (const id of ['cal-forecast', 'cal-years', 'cal-bill-list', 'cal-idea-list']) expect(get(id).attributes.get('aria-busy')).toBe('false');
  });
  it('say what the gate is worth with the bill as it is', async () => {
    const s = settings(), opening = openFair(s), with_ = settings({ plan: { calendar: { bill: billLike(Array(12).fill('top')) } } }), { get } = await open(`?${planAddress(with_).split('?')[1]!}`), said = gateWorth(opening, policyFor(with_, opening));
    expect(get('worth').textContent).toContain(`$${said.toFixed(2)}`);
  });
  it('mark each day with its act or its size, and with the parade', () => {
    const full = fullCalendar(OWN, NOTHING_ON), { concerts } = policyFor(settings(), openFair(settings()));
    expect(dayMarks(full, 10, false, concerts)).toEqual([{ kind: 'act', text: 'Boyz II Hen' }, { kind: 'parade', text: 'Parade, 2 PM' }]); expect(dayMarks(full, 0, false, concerts)).toEqual([]); expect(dayMarks(NOTHING_ON, 0, false, concerts)).toEqual([{ kind: 'act', text: 'Small act' }]);
    expect(whoseCalendar(true, NOTHING_ON, 'balanced', 7)).toBe("Your calendar. The manager's is empty but for concerts on 7 nights."); expect(topTicket('act23')).toBe(138);
  });
});
