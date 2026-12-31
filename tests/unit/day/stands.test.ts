import { describe, expect, it } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import { vendorMoods } from '@sim/core/mood.ts';
import { grievances } from '@sim/core/vendors.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { easeMoney, standBook, standsIn } from '../../../src/day/stands.ts';
import type { StandBook, StandNow } from '../../../src/day/stands.ts';
import { FOOD_LINE_LABELS } from '../../../src/labels.ts';
import map from '../../../src/grounds/map.json';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from '../../../src/settings.ts';
import type { ManagerId, Settings } from '../../../src/settings.ts';

const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0), all = (rows: readonly (readonly number[])[]): number => sum(rows.map(sum));
const LEVELS = ['easy', 'standard', 'hard'] as const, FAIRS = ['rundown', 'today'] as const, LAST = T.calendar.seasonDays - 1;
const BROKEN = 'seed=1&start=rundown&level=hard&plan=n4.5.8.3.3.4';
const at = (query: string): DayController => { const asked = readDay(`?${query}`), day = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] }); day.open(asked.day, true); if (asked.hour) day.goTo(asked.hour); return day; };
const fair = (more: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, seed: 1, ...more });
const total = (book: StandBook, when: 'hour' | 'today' | 'season', what: 'sales' | 'share'): number => sum(book.stands.map((s) => s[when][what]));

describe('who the stands are', () => {
  for (const start of FAIRS) it(`lists every stand of the ${start} fair once, with its name and its lot`, () => {
    const settings = fair({ start }), opening = openFair(settings), list = standsIn(opening, policyFor(settings, opening));
    expect(list.map((s) => s.id)).toEqual(opening.vendors.map((v) => v.id));
    expect(new Set(list.map((s) => s.name)).size).toBe(list.length);
    list.forEach((s, i) => { const v = opening.vendors[i]!, food = T.items.list[v.item]![0]; expect(s.food).toBe(food); expect(s.at).not.toBeNull(); expect(s.lot).toBe(v.lot); expect(['popup', 'local', 'established', 'iconic'][s.grade]).toBe(v.tier); });
  });
  it('calls each by the name that goes with the sign on its lot', () => {
    const signs = new Set([...map.signs.stands.map((s) => s.sign), ...T.items.list.map(([food]) => String(food).toUpperCase())]), day = at('seed=1&start=today');
    day.foodStands.stands.forEach((s, i) => { const placed = day.lots.stands[i]!; expect(signs.has(s.sign), s.sign).toBe(true); expect([s.name, s.sign, s.at]).toEqual([placed.name, placed.sign, placed.lot]); });
  });
  it('has the rate each pays, with more in the halls', () => {
    const { stands } = at('seed=1&start=today&plan=c20').foodStands;
    for (const s of stands) { expect(s.rate).toBeCloseTo(s.lot === 'hall' ? 0.225 : 0.2); expect(s.usual).toBeCloseTo(s.lot === 'hall' ? 0.175 : 0.15); }
  });
});

describe('what a stand sells', () => {
  for (const start of FAIRS) for (const level of LEVELS) it(`adds up to the food the fair sold and to its share of it, hour by hour, at the ${start} fair on ${level}`, () => {
    const day = at(`seed=3&start=${start}&level=${level}&day=4`);
    expect(total(day.foodStands, 'today', 'sales')).toBe(0);
    const before = total(day.foodStands, 'season', 'sales');
    expect(before).toBeGreaterThan(0);
    let last = 0;
    for (let h = 1; h <= T.calendar.hours; h++) {
      day.goTo(h);
      const sold = all(day.state.now.food), book = day.foodStands;
      expect(book.own.count).toBe(0);
      expect(total(book, 'hour', 'sales')).toBeCloseTo(sold - last, 3);
      expect(total(book, 'today', 'sales')).toBeCloseTo(sold, 3);
      expect(total(book, 'season', 'sales')).toBeCloseTo(before + sold, 3);
      for (const s of book.stands) for (const when of ['hour', 'today', 'season'] as const) expect(s[when].share).toBeCloseTo(s[when].sales * s.rate, 6);
      last = sold;
    }
    expect(total(day.foodStands, 'today', 'share')).toBeCloseTo(day.report!.result.foodCommission, 2);
  });
  it('comes to the very books that the simulation settles with each stand at the end of the season', async () => {
    const settings = fair({ start: 'rundown', level: 'hard', seed: 5 }), { season } = await playSeason(settings), day = new DayController(settings);
    day.open(LAST); day.goTo(T.calendar.hours);
    day.foodStands.stands.forEach((s, i) => { const books = season.settlements[i]!; expect(s.id).toBe(books.id); expect(s.season.sales).toBeCloseTo(books.gross, 3); expect(s.season.share).toBeCloseTo(books.commission, 3); });
  });
  it('counts the hour in as the hour goes by, as the panel of a zone does', () => {
    const s = { hour: { sales: 100, share: 15 }, today: { sales: 400, share: 60 }, season: { sales: 900, share: 135 } };
    expect(easeMoney(s, 0.25)).toEqual({ hour: { sales: 25, share: 3.75 }, today: { sales: 325, share: 48.75 }, season: { sales: 825, share: 123.75 } });
    expect(easeMoney(s, 1)).toEqual(s);
  });
});

describe('the line at a stand', () => {
  it('is the one of all stands of its kind, on its side of the doors', () => {
    const day = at('seed=1&start=today&day=4');
    let long = 0;
    for (let h = 1; h <= T.calendar.hours; h++) {
      day.goTo(h);
      const { food } = day.crowds.at(-1)!.waits;
      for (const s of day.foodStands.stands) { expect(s.kind).toBe(FOOD_LINE_LABELS[s.side]![s.category]); expect(s.line).toBe(food[s.side]![s.category]); if (s.line! > 5) long++; }
    }
    expect(long).toBeGreaterThan(0);
  });
  it('is not known before the first hour', () => { for (const s of at('seed=1&day=2').foodStands.stands) expect(s.line).toBeNull(); });
});

describe('the mood of a stand', () => {
  const moods = (day: DayController): (number | null)[] => day.foodStands.stands.map((s) => s.mood);
  it('is not known until a day has been played, though the simulation has a number for it', () => {
    const day = at('seed=1');
    for (const h of [0, 6]) { day.goTo(h); expect(moods(day).every((m) => m === null)).toBe(true); expect(day.foodStands.moodDay).toBeNull(); expect(day.foodStands.stands.every((s) => s.causes.length === 0)).toBe(true); }
    day.goTo(T.calendar.hours);
    expect(moods(day).every((m) => m !== null)).toBe(true);
    expect(day.foodStands.moodDay).toBe(0);
  });
  it('holds through the day and is worked out again once the day is over', () => {
    const day = at('seed=1&start=today&plan=c25&day=3'), morning = moods(day);
    expect(day.foodStands.moodDay).toBe(1);
    // The last hour is played as it begins, and the evening's mood still waits for its end.
    for (const h of [8, T.calendar.hours - 0.5]) { day.goTo(h); expect(moods(day)).toEqual(morning); }
    day.goTo(T.calendar.hours);
    expect(moods(day)).not.toEqual(morning);
    expect(day.foodStands.moodDay).toBe(2);
  });
  it('is the number of the simulation, with its causes, the largest first', () => {
    const settings = fair({ start: 'today', plan: { commission: 0.25 } }), day = new DayController(settings), opening = openFair(settings), policy = policyFor(settings, opening), days = [];
    for (let d = 0; d < 4; d++) { day.open(d); day.goTo(T.calendar.hours); days.push(day.report!.result); }
    vendorMoods(opening, policy, days).forEach((m, i) => {
      const s = day.foodStands.stands[i]!;
      expect(s.mood).toBeCloseTo(m.mood, 6);
      expect(s.causes.map((c) => c.cause)).toEqual(m.causes.filter((c) => c.points >= 0.5).map((c) => c.cause));
      expect(s.causes.every((c, k) => k === 0 || c.points <= s.causes[k - 1]!.points)).toBe(true);
    });
  });
  it('has nothing behind it but the causes, the winter that nobody can help and the books of the stand, in every fair the game can open', () => {
    // What the simulation could add beside these is a drink deal and a high price for parking a trailer. No fair of season one has either, and the panel says so by what it leaves out.
    for (const start of FAIRS) for (const level of LEVELS) for (const manager of Object.keys(MANAGERS) as ManagerId[]) {
      const settings = fair({ start, level, manager }), opening = openFair(settings), policy = policyFor(settings, opening);
      expect(grievances(opening, policy).exclusive).toBe(false);
      expect(policy.rvFee).toBeLessThanOrEqual(T.rv.fee);
      for (const m of vendorMoods(opening, policy, [])) expect(m.mood).toBe(100);
    }
  });
  it('is never over what the simulation leaves to chance', () => {
    for (const start of FAIRS) for (const level of LEVELS) for (const s of at(`seed=2&start=${start}&level=${level}&day=6`).foodStands.stands) expect(s.mood!).toBeLessThanOrEqual(100 * (1 - T.vendors.baseAttrition) + 1e-9);
  });
});

describe('a stand that is broken into', () => {
  const broken = (day: DayController): StandNow[] => day.foodStands.stands.filter((s) => s.causes.some((c) => c.cause === 'broken') || s.found.length > 0);
  it('shows nothing of it until the morning has told it, at any hour and after closing', () => {
    const day = at(`${BROKEN}&day=2`), mood = (d: DayController, id: number): number => d.foodStands.stands.find((s) => s.id === id)!.mood!;
    for (let h = 0; h <= T.calendar.hours; h++) { day.goTo(h); expect(broken(day), `hour ${h}`).toEqual([]); }
    const evening = at(`${BROKEN}&day=2&clock=23`);
    day.open(2);
    const [hit, ...more] = broken(day);
    // The morning tells it by the stand's name, which nobody knew the evening before.
    expect(day.morning[0]).toContain(`Overnight ${hit!.name} was broken into.`);
    expect([...evening.morning, ...evening.found].join()).not.toContain('broken into');
    expect(more).toEqual([]);
    expect(hit!.found).toEqual([2]);
    // The points are what the mood lost overnight, for this stand and for nobody else.
    const lost = hit!.causes.find((c) => c.cause === 'broken')!.points;
    expect(lost).toBeGreaterThan(5);
    for (const s of day.foodStands.stands) expect(mood(evening, s.id) - s.mood!, s.name).toBeCloseTo(s.id === hit!.id ? lost : 0, 6);
  });
  it('leaves the night out even when it is handed a day that has one', () => {
    const settings = fair({ start: 'today' }), day = new DayController(settings), opening = openFair(settings), policy = policyFor(settings, opening);
    day.goTo(T.calendar.hours);
    const { result } = day.report!, id = opening.vendors[7]!.id, night = { ...result, overnight: { chance: 1, cover: 0, short: [], finds: [{ zone: 1, kind: 'stand' as const, cost: 9000, stand: id }] } };
    const book = (books: typeof night | typeof result): StandBook => standBook({ opening, policy, days: [], books, was: null, crowd: null, over: true, board: null });
    expect(book(night)).toEqual(book(result));
    expect(broken(day)).toEqual([]);
  });
  it('keeps telling it on the days after', () => { const day = at(`${BROKEN}&day=3`), id = broken(day)[0]!.id; day.goTo(5); expect(broken(day).map((s) => s.id)).toEqual([id]); day.open(5); expect(day.foodStands.stands.find((s) => s.id === id)!.found).toContain(2); });
  it('never knows a morning that has not come, on any day of a fair with nobody on watch', () => {
    const day = at('seed=1&start=today&level=hard&manager=no_security');
    let told = 0;
    for (let d = 0; d <= LAST; d++) {
      day.open(d); told += day.foodStands.stands.filter((s) => s.found.includes(d)).length;
      const known = JSON.stringify(day.foodStands.stands.map((s) => s.found));
      expect(day.foodStands.stands.flatMap((s) => s.found).every((f) => f <= d)).toBe(true);
      day.goTo(T.calendar.hours);
      expect(JSON.stringify(day.foodStands.stands.map((s) => s.found))).toBe(known);
    }
    expect(told).toBeGreaterThan(3);
  });
});

describe('stands that are shut in opening week', () => {
  it('are only counted, once they have turned up, since the simulation does not say which they are', () => {
    let seen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const day = at(`seed=${seed}&start=today&level=hard`);
      expect(day.foodStands.shut).toBe(0);
      for (let h = 1; h <= 6; h++) {
        day.goTo(h);
        const open = day.boardAfter(h - 1)!.faults.filter((f) => (f.kind === 'late' || f.kind === 'check') && f.state !== 'done');
        expect(day.foodStands.shut).toBe(open.length);
        expect(day.foodStands.checks).toBe(open.filter((f) => f.kind === 'check').length);
        seen += open.length;
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
