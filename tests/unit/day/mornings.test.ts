import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceHour, dayOver } from '@sim/core/day.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { beginSeason, closeDay, openDay } from '@sim/core/season.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { matters } from '../../../src/day/faults.ts';
import type { FixItem, KeptOrder } from '../../../src/day/faults.ts';
import { HourPanel } from '../../../src/day/hour-panel.ts';
import { dayCosts, dayIncome, reportCosts, reportNet, total } from '../../../src/day-report.ts';
import { formatMoney } from '../../../src/format.ts';
import { ACCIDENT_YESTERDAY, MORNING_COST_LABEL, NIGHT_COST_LABEL, foundText, shortText } from '../../../src/labels.ts';
import { DayTable, dayReport } from '../../../src/page.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { PlayedDay } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { Fake, fakePage } from '../page-dom.ts';

const { friday: FRIDAY, monday: MONDAY } = T.shakedown, LAST = T.calendar.seasonDays - 1, QUIET = 'A quiet night. Everything is where it was.', NOTHING = 'Nothing was found after closing.';
const fair = (seed: number, night: number[], more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, seed, plan: { security: { night } }, ...more });
/** Half the balanced manager's night officers at the run-down fair, and none. */
const HALF = [4, 5, 8, 3, 3, 4], NONE = [0, 0, 0, 0, 0, 0];
const FAIRS = [fair(2, HALF), fair(1, NONE), fair(3, NONE), fair(17, NONE), fair(1, NONE, { start: 'today' }), { ...DEFAULT_SETTINGS }, { ...DEFAULT_SETTINGS, manager: 'greedy' as const }, fair(2, HALF, { start: 'today' }), fair(4, HALF), fair(19, HALF, { start: 'today' })];
const ORDERS: KeptOrder[] = [{ day: 0, hour: 3, order: { kind: 'officers', zone: 2, to: 0 } }, { day: 3, hour: 2, order: { kind: 'staff', from: 'gate', to: 'maintenance', people: 10 } }, { day: 6, hour: 8, order: { kind: 'closeGrounds', hour: 12 } }];
const nameOf = (s: Settings): string => `seed ${s.seed}, ${s.start}, ${s.manager}, ${s.plan ? 'thin' : 'his own'}`;
const days = async (s: Settings, orders: KeptOrder[] = []): Promise<PlayedDay[]> => { const list: PlayedDay[] = []; await playSeason(s, { onDay: (d) => list.push(d) }, undefined, orders); return list; };
/** What the grounds say of the things a night left: the words of the season page, but for a stand, which has a name there. */
const tellAt = (c: DayController, found: PlayedDay['found']): string[] => found.map((f) => { if (f.kind !== 'stand') return foundText(f); const { name } = c.lots.stands.find((s) => s.id === f.stand)!; return foundText(f).replace(/ a stand .* was broken into/, ` ${name} was broken into`); });
const billOf = (d: PlayedDay): number => d.found.reduce((sum, f) => sum + f.cost, 0);

afterEach(() => { vi.unstubAllGlobals(); });
/** What the hour panel says of the hour, a paragraph each. */
function told(c: DayController): string[] { fakePage(); const panel = new HourPanel(); panel.update(c); return (panel.body as unknown as Fake).all('div').find((d) => d.attributes.get('role') === 'status')!.children.map((p) => (p as Fake).textContent); }

describe('a quiet night', () => {
  it('is told at 9:00 and through the first hour of every morning that found nothing, and on no other', async () => {
    let quiet = 0, found = 0, afterTrouble = 0;
    for (const s of FAIRS) {
      const played = await days(s), c = new DayController(s);
      for (let d = 1; d <= LAST; d++) {
        // An evening with trouble was no quiet night, even when nothing was found after closing: the morning says only that.
        const finds = tellAt(c, played[d - 1]!.found), trouble = played[d - 1]!.result.incidents.length > 0, short = shortText(played[d - 1]!.result.overnight!.short, finds.length === 0, played[d - 1]!.found.map((f) => f.zone)), wanted = [...(finds.length > 0 ? finds : [trouble ? NOTHING : QUIET]), ...(short ? [short] : [])];
        if (finds.length > 0) found++; else if (trouble) afterTrouble++; else quiet++;
        c.open(d); expect(c.morning, `${nameOf(s)}, day ${d + 1}`).toEqual(wanted); expect(told(c).slice(0, -1)).toEqual(wanted);
        c.goTo(1); expect(c.morning).toEqual(wanted); expect(told(c).slice(0, -1)).toEqual(wanted);
        for (const h of [2, 9, 14]) { c.goTo(h); expect(c.morning).toEqual([]); expect(told(c).join(' ')).not.toMatch(/quiet night|Nothing was found|Overnight/); }
      }
    }
    expect(quiet).toBeGreaterThan(15); expect(found).toBeGreaterThan(30); expect(afterTrouble).toBeGreaterThan(1);
  });
  it('is not told on day 1, which has no night before it', () => {
    for (const s of FAIRS) { const c = new DayController(s); for (const h of [0, 1, 2, 14]) { c.goTo(h); expect(c.morning).toEqual([]); expect(told(c).join(' ')).not.toMatch(/quiet night|Nothing was found/); } }
  });
  it('is not told by a fair whose rules know nothing of the nights', () => {
    const c = new DayController({ ...DEFAULT_SETTINGS }, advanceHour, { rules: GAME_RULES.filter((r) => r !== 'nights') });
    for (let d = 0; d <= LAST; d++) { c.open(d); expect(c.morning).toEqual([]); }
  });
  it('is not told in the evening before it, on the page or in the address', () => {
    for (const s of FAIRS) {
      const c = new DayController(s);
      for (let d = 0; d <= LAST; d++) { c.open(d); for (const h of [2, 13, 14]) { c.goTo(h); expect(JSON.stringify([c.morning, c.stories, c.list, c.report, c.readings, c.carried, dayAddress(c.settings, c.day, c.orders), seasonAddress(c.settings, c.orders)])).not.toMatch(/[Qq]uiet night|Nothing was found|"finds"|Overnight/); } }
    }
  });
  it('leaves the season page\'s day table as it was', async () => {
    fakePage();
    const table = new DayTable({ ...DEFAULT_SETTINGS });
    for (const d of await days({ ...DEFAULT_SETTINGS })) { expect(d.found).toEqual([]); table.add(d); }
    expect((table.element as unknown as Fake).textContent).not.toMatch(/quiet night|Nothing was found/);
  });
});

describe('the bill of a night on the grounds', () => {
  for (const [s, orders] of [...FAIRS.map((s) => [s, []] as const), [fair(2, HALF), ORDERS] as const]) it(`is in the report of the morning that found it, and the days add up to the season page but for the last night: ${nameOf(s)}${orders.length ? ', with orders' : ''}`, async () => {
    const played = await days(s, [...orders]), c = new DayController(s, undefined, { orders });
    let grounds = 0, season = 0;
    for (let d = 0; d <= LAST; d++) {
      c.open(d, true); c.goTo(14);
      const report = c.report!, before = d === 0 ? 0 : billOf(played[d - 1]!), lines = reportCosts(report).filter((l) => l.label === MORNING_COST_LABEL);
      // The night's line on the season page and the morning's on the grounds are the same money.
      if (d > 0) expect(before).toBeCloseTo(dayCosts(played[d - 1]!.result).find((l) => l.label === NIGHT_COST_LABEL)!.amount, 6);
      expect(lines.map((l) => l.amount)).toEqual(before > 0 ? [before] : []);
      expect(reportNet(report)).toBeCloseTo(total(dayIncome(report.result)) - total(reportCosts(report)), 4);
      expect(c.reading!.net).toBeCloseTo(reportNet(report), 4); expect(c.reading!.costs).toBeCloseTo(total(reportCosts(report)), 4);
      grounds += reportNet(report); season += played[d]!.result.contribution;
      // At every closing time the two are apart by the night that is about to come, and by nothing else.
      expect(grounds, `day ${d + 1}`).toBeCloseTo(season + billOf(played[d]!), 3);
    }
  });
  it('is counted in the money of the hour panel from the first hour on, and in no evening before', () => {
    const c = new DayController(FAIRS[1]!), plain = (): number => total(dayCosts(c.report!.result));
    let some = 0;
    for (let d = 1; d <= LAST; d++) {
      c.open(d - 1); c.goTo(14); expect(JSON.stringify(c.report)).not.toMatch(/overnight/);
      c.open(d); c.goTo(1);
      const first = c.reading!; c.goTo(14);
      const bill = c.report!.bill ?? 0;
      expect(first.costs).toBeGreaterThanOrEqual(bill); expect(c.reading!.costs - plain()).toBeCloseTo(bill, 4);
      if (bill > 0) some++;
    }
    expect(some).toBeGreaterThan(8);
  });
  it('is a line of its own in the report, with a sentence in sight that says whose night it was', () => {
    fakePage();
    const c = new DayController(FAIRS[1]!); c.open(1); c.goTo(14);
    const { report } = c, bill = formatMoney(report!.bill!), page = dayReport(report!) as unknown as Fake, rows = page.all('dt').map((dt) => dt.textContent), cells = page.all('td').filter((td) => td.attributes.has('data-label')), cell = (label: string): string => cells.find((td) => td.attributes.get('data-label') === label)!.textContent;
    expect(rows).toContain('Found this morning, from the night before'); expect(rows).not.toContain(NIGHT_COST_LABEL);
    expect(page.seen).toContain(`Day costs here include ${bill} for what was found this morning. It belongs to the night before, so the season page has it under the day before.`);
    expect(cell('Day costs')).toBe(formatMoney(total(dayCosts(report!.result)) + report!.bill!)); expect(cell('Day net')).toBe(formatMoney(report!.result.contribution - report!.bill!));
    expect(page.textContent).toContain(`Found this morning, from the night before${bill}`);
  });
  it('is what the page\'s own report window shows, and the season page has no such bill', async () => {
    const view = Object.values(import.meta.glob<string>('/src/day/view.ts', { query: '?raw', import: 'default', eager: true }))[0]!;
    expect(view.slice(view.indexOf('private showReport()'))).toMatch(/const \{ report \} = this\.day;[\s\S]*this\.report\.replaceChildren\([^;]*\bdayReport\(report\)/);
    for (const d of await days(FAIRS[1]!)) expect(d).not.toHaveProperty('bill');
  });
  it('leaves no word in the report of a day whose night before was quiet, or of day 1', () => {
    fakePage();
    for (const [s, d] of [[DEFAULT_SETTINGS, 3], [FAIRS[1]!, 0]] as const) { const c = new DayController(s); c.open(d); c.goTo(14); expect(c.report).not.toHaveProperty('bill'); expect((dayReport(c.report!) as unknown as Fake).textContent).not.toMatch(/this morning|night before/); }
  });
});

describe('damage found overnight, at 9:00', () => {
  const open = (c: DayController): FixItem[] => c.list?.items.filter((i) => i.open && /damaged overnight$/.test(i.title)) ?? [];
  it('is on the list as the first hour has it, on any day', async () => {
    let late = 0, early = 0;
    for (const s of FAIRS) {
      const played = await days(s), c = new DayController(s);
      for (let d = 1; d <= LAST; d++) {
        const shut = played[d - 1]!.found.filter((f) => f.shut).length;
        c.open(d);
        const now = open(c).filter((i) => i.met.startsWith('Found this morning')), was = c.list;
        expect(now, `${nameOf(s)}, day ${d + 1}`).toHaveLength(shut);
        c.goTo(1);
        const then = open(c).filter((i) => i.met.startsWith('Found this morning'));
        expect(now.map((i) => [i.title, i.where, i.does, i.state])).toEqual(then.map((i) => [i.title, i.where, i.does, i.state]));
        // The repairs are paid, so the list does not say in the same breath that nothing has been.
        for (const i of now) expect(i.cost).toBe('');
        if (shut === 0) continue;
        expect(was!.empty).toBeNull(); expect(was!.count).toBeGreaterThanOrEqual(shut);
        if (d >= MONDAY) late++; else early++;
      }
    }
    expect(late).toBeGreaterThan(8); expect(early).toBeGreaterThan(5);
  });
  it('tells of nothing else that has not turned up', () => {
    let hidden = 0;
    for (const s of FAIRS) { const c = new DayController(s); for (let d = 0; d < MONDAY; d++) { c.open(d); const x = c.state.now.shake!, dark = x.faults.filter((f) => !f.shown && !f.known); hidden += dark.length; expect(dark.every((f) => !f.overnight)).toBe(true); expect(faultBoard(c.state)!.faults).toHaveLength(x.faults.length - dark.length); } }
    expect(hidden).toBeGreaterThan(5);
  });
  it('changes nothing that the simulation works out: every hour is the same as without it', () => {
    for (const s of FAIRS) {
      const c = new DayController(s), opening = openFair(s), policy = policyFor(s, opening);
      let season = beginSeason(opening, policy);
      for (let d = 0; d <= LAST; d++) {
        c.open(d);
        let day = openDay(opening, policy, season);
        for (let h = 1; !dayOver(day); h++) { day = advanceHour(day); c.goTo(h); expect(c.state.now, `${nameOf(s)}, ${d} ${h}`).toEqual(day.now); }
        season = closeDay(season, day);
      }
    }
  });
  it('takes an order at 9:00, which holds, is in the address and gives the same season', async () => {
    // Two restrooms on the morning of day 9, and one repair crew.
    const s = fair(17, NONE), c = new DayController(s); c.open(8);
    const second = open(c)[1]!, first = (day: DayController): number[] => faultBoard(day.state)!.faults.filter((f) => f.overnight && f.showed!.day === 8).map((f) => f.done.hour);
    expect(second.state).toMatch(/^In line for the repair crew\./);
    expect(c.order(second.actions[0]!.order)).toBe(true); expect(c.queue).toHaveLength(1);
    c.goTo(14);
    expect(first(c)[1]!).toBeLessThan(first(c)[0]!);
    const asked = readDay(`?${dayAddress(s, 8, c.orders).split('?')[1]!}`), played = await days(asked.settings, asked.orders);
    expect(asked.orders).toEqual([{ day: 8, hour: 0, order: second.actions[0]!.order }]);
    expect(played[8]!.result.shakedown).toEqual(c.report!.result.shakedown);
  });
  it('waits for Monday when it is found on the first weekend, and says so at 9:00', async () => {
    let some = 0;
    for (const s of FAIRS) { const c = new DayController(s); for (let d = FRIDAY; d < MONDAY; d++) { c.open(d); for (const i of open(c).filter((x) => x.met.startsWith('Found this morning'))) { expect(i.state).toBe('Not repaired yet. Fixed on Monday morning.'); some++; } expect(c.list !== null).toBe(matters(faultBoard(c.state)!)); } }
    expect(some).toBeGreaterThan(2);
  });
});

describe('the morning after a serious ride accident', () => {
  it('tells of it first and does not call the night quiet, and the mornings around it say nothing of one', () => {
    // It is rare, so the test looks for the first season that has one early enough to have a morning on either side.
    for (let seed = 1; seed < 4000; seed++) {
      const settings = { ...DEFAULT_SETTINGS, seed }, opening = openFair(settings), season = beginSeason(opening, policyFor(settings, opening));
      if (!season.accident || season.accidentDay < 1 || season.accidentDay > 9) continue;
      const day = new DayController(settings), on = season.accidentDay, at = (d: number): string[] => { day.open(d, true); return day.morning; };
      expect(at(on + 1)[0]).toBe(ACCIDENT_YESTERDAY); expect(at(on + 1).join(' ')).not.toContain(QUIET); expect(at(on + 1).length).toBeGreaterThan(1);
      for (const d of [on, on + 2]) expect(at(d)).not.toContain(ACCIDENT_YESTERDAY);
      return;
    }
    throw new Error('no accident');
  });
});
