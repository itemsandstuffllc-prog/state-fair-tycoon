import { afterEach, describe, expect, it, vi } from 'vitest';
import { vendorMoods } from '@sim/core/mood.ts';
import { ownStandCount } from '@sim/core/site.ts';
import { rateFor } from '@sim/core/vendors.ts';
import { houseRules } from '@sim/core/balance.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { readDay, stallAsked, standAsked } from '../../src/day/address.ts';
import { DayController } from '../../src/day/controller.ts';
import type { KeptOrder } from '../../src/day/faults.ts';
import { linesOf, sortRows, termsOf } from '../../src/day/stand-books.ts';
import { backText, moodText, placeText } from '../../src/day/stand-panel.ts';
import { stallTraffic } from '../../src/day/stall-panel.ts';
import { seasonStalls, stallTotal } from '../../src/day/stalls.ts';
import { lookingAt, spotOf, stallSpot } from '../../src/day/stand-spot.ts';
import words from '../../src/day/stands.json';
import { DayView } from '../../src/day/view.ts';
import { formatCount, formatDay, formatMoney } from '../../src/format.ts';
import { readAddress } from '../../src/grounds/camera.ts';
import map from '../../src/grounds/map.json';
import { REVENUE_LABELS, SEASON_STANDS, brokenText } from '../../src/labels.ts';
import { DayTable, seasonSummary } from '../../src/page.ts';
import { playSeason, policyFor } from '../../src/season-run.ts';
import type { PlayedDay, SeasonRun } from '../../src/season-run.ts';
import { SEASON_COLUMNS, SEASON_STALL_COLUMNS, heaviest, ownText, seasonStands, standsPart } from '../../src/season-stands.ts';
import type { SeasonColumn, SeasonStallColumn, SeasonStand } from '../../src/season-stands.ts';
import { DEFAULT_SETTINGS } from '../../src/settings.ts';
import type { Settings } from '../../src/settings.ts';
import { LivePage } from './live-dom.ts';
import type { Live } from './live-dom.ts';

afterEach(() => { vi.unstubAllGlobals(); });
const FAIRS = ['rundown', 'today'] as const, LEVELS = ['easy', 'standard', 'hard'] as const, LAST = T.calendar.seasonDays - 1, W = words.labels;
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const seasons = new Map<string, Promise<SeasonRun>>();
/** The season of an address, played once for all tests that ask for it. */
const season = (query: string): Promise<SeasonRun> => { if (!seasons.has(query)) { const { settings, orders } = readDay(`?${query}`); seasons.set(query, playSeason(settings, {}, undefined, orders)); } return seasons.get(query)!; };
/** A season with a stand that was broken into in the middle of it, and one on its very last night. No night is written down here: the seeds are gone through until the simulation has one. */
async function robbed(last: boolean): Promise<{ run: SeasonRun; query: string; id: number }> {
  for (let seed = 1; seed < 60; seed++) {
    const query = `seed=${seed}&start=rundown&level=hard&plan=n0.0.0.0.0.0`, run = await season(query), find = run.season.nights!.finds.find((f) => f.kind === 'stand' && (f.day === LAST) === last);
    if (find) return { run, query, id: find.stand! };
  }
  throw new Error('no such night');
}

describe('the books of the season', () => {
  for (const start of FAIRS) for (const level of LEVELS) it(`are the simulation's own settlement with each stand and add up to the season's food lines to the cent, at the ${start} fair on ${level}`, async () => {
    // The manager's own terms, and a high share with food deal days.
    for (const plan of ['', '&plan=c25']) {
      const run = await season(`seed=4&start=${start}&level=${level}${plan}`), { stands, total } = seasonStands(run), p = houseRules(run.opening, policyFor(run.settings, run.opening));
      expect(stands.map((s) => s.id)).toEqual(run.season.settlements.map((s) => s.id));
      stands.forEach((s, i) => {
        const { gross, commission, dealCost } = run.season.settlements[i]!, v = run.opening.vendors[i]!;
        expect(s.lines).toEqual(linesOf(termsOf(v, p), { sales: gross, share: commission, deals: dealCost }));
        expect(s.rate).toBe(rateFor(v, p));
      });
      expect(total.sales).toBeCloseTo(run.season.foodSpend - run.season.revenue.ownStands, 2);
      expect(total.share).toBeCloseTo(run.season.revenue.foodCommission, 2);
      expect(total.over).toBeCloseTo(total.takes - total.needs, 2);
      expect(total.takes).toBeCloseTo(sum(stands.map((s) => s.lines.takes)), 2);
    }
  });
  it('hold with orders from the grounds, and with stands of the fair\'s own', async () => {
    const orders: KeptOrder[] = [{ day: 1, hour: 2, order: { kind: 'lots', to: 1 } }, { day: 3, hour: 1, order: { kind: 'closeZone', zone: 1 } }], settings: Settings = { ...DEFAULT_SETTINGS, seed: 4 }, run = await playSeason(settings, {}, undefined, orders), plain = await playSeason(settings), { total } = seasonStands(run);
    expect(total.sales).toBeCloseTo(run.season.foodSpend - run.season.revenue.ownStands, 2);
    expect(run.season.foodSpend).not.toBeCloseTo(plain.season.foodSpend, 0);
    for (const manager of ['balanced', 'cautious', 'greedy'] as const) for (const start of FAIRS) {
      const r = await playSeason({ ...DEFAULT_SETTINGS, start, manager: manager as Settings['manager'] }), books = seasonStands(r);
      expect(books.own).toEqual({ count: ownStandCount(policyFor(r.settings, r.opening)), sales: r.season.revenue.ownStands });
      expect(books.total.sales + books.own.sales).toBeCloseTo(r.season.foodSpend, 2);
    }
  });
  it('call each stand as the grounds do, and end with the mood of the simulation and its largest cause', async () => {
    const heavy = new Set<string>();
    for (const start of FAIRS) for (const plan of ['', '&plan=c25']) {
      const query = `seed=2&start=${start}&level=hard${plan}`, run = await season(query), { stands } = seasonStands(run), day = new DayController(run.settings), moods = vendorMoods(run.opening, policyFor(run.settings, run.opening), run.season.days);
      stands.forEach((s, i) => {
        const { name, sign, at, food, grade } = day.lots.stands[i]! && { ...day.lots.stands[i]!, at: day.lots.stands[i]!.lot }, m = moods[i]!, always = 100 * T.vendors.baseAttrition;
        expect([s.name, s.sign, s.at, s.food, s.grade + 1]).toEqual([name, sign, at, food, grade]);
        expect(s.mood).toBe(m.mood);
        const causes = [...m.causes, { cause: 'broken', points: m.broken ?? 0 }].filter((c) => c.points >= words.least), most = causes.reduce((a, b) => (b.points > a.points ? b : a), { cause: 'none', points: 0 });
        // What is left when all causes are counted is the stand's own books. Where that is the larger part, it is what is named.
        const rest = 100 - m.mood - always - sum(causes.map((c) => c.points));
        const said = rest >= 1 && rest > most.points ? W.books : most.cause === 'none' ? words.season.nothing : words.causes[most.cause as keyof typeof words.causes].split('{')[0]!;
        expect(s.weighs.startsWith(said), `${s.weighs} | ${said}`).toBe(true);
        heavy.add(said);
      });
    }
    expect(heavy.size).toBeGreaterThan(2);
  });
  it('name the books of a stand where those take away more than any cause, and the cause where it takes away more', () => {
    const calm = 100 * (1 - T.vendors.baseAttrition), s = { usual: 0.15, category: 1, found: [] }, of = (lost: number, points: number): string => heaviest({ ...s, mood: calm - lost, causes: points > 0 ? [{ cause: 'weather', points }] : [] }, []);
    expect([of(30, 10), of(30, 20), of(30, 0), of(0, 0)]).toEqual([W.books, words.causes.weather, W.books, words.season.nothing]);
  });
  it('never say that nothing weighs on a stand that is less than very likely back', async () => {
    let nothing = 0;
    for (const start of FAIRS) for (const level of LEVELS) for (const plan of ['', '&plan=c25']) for (const s of seasonStands(await season(`seed=4&start=${start}&level=${level}${plan}`)).stands) if (s.weighs === words.season.nothing) { nothing++; expect(backText(s.mood)).toContain(words.back.at(-1)!); expect(s.causes).toEqual([]); }
    expect(nothing).toBeGreaterThan(0);
  });
  it('sort by any column, up and down, and level rows by name', async () => {
    const { stands } = seasonStands(await season('seed=4&start=today')), columns = Object.keys(SEASON_COLUMNS) as SeasonColumn[];
    expect(columns).toEqual(['name', 'food', 'grade', 'lot', 'sales', 'share', 'takes', 'needs', 'over', 'mood', 'back', 'weighs']);
    for (const column of columns) for (const down of [false, true]) {
      const of = SEASON_COLUMNS[column], rows = sortRows(stands, of, down);
      expect(new Set(rows)).toEqual(new Set(stands));
      for (let i = 1; i < rows.length; i++) {
        const [a, b] = [rows[i - 1]!, rows[i]!], x = of(a), y = of(b), order = typeof x === 'number' ? x - (y as number) : x.localeCompare(y as string, 'en', { numeric: true });
        expect(down ? -order : order, `${column} ${a.name} ${b.name}`).toBeLessThanOrEqual(0);
        if (order === 0) expect(a.name.localeCompare(b.name, 'en', { numeric: true })).toBeLessThanOrEqual(0);
      }
    }
  });
});

/** The part with the books of a season, on a page. */
function onPage(run: SeasonRun, orders: readonly KeptOrder[] = []) {
  vi.stubGlobal('innerWidth', 1366); vi.stubGlobal('innerHeight', 820);
  const page = new LivePage(), part = standsPart(run, orders) as unknown as Live;
  page.body.append(part);
  const rows = (): Live[] => part.querySelectorAll('[data-stand]'), row = (id: number): Live => rows().find((r) => r.dataset.stand === String(id))!, sorts = (c: string): Live => part.querySelectorAll('[data-sort]').find((b) => b.dataset.sort === c)!;
  const cell = (r: Live, c: string): string => r.querySelectorAll('[data-column]').find((x) => x.dataset.column === c)!.textContent;
  const detail = (id: number): Live => part.querySelectorAll('.stand-detail').find((d) => d.id === `season-stand-${id}`)!;
  return { page, part, rows, row, sorts, cell, detail, press: (id: number): void => row(id).querySelector('button').press() };
}

describe('the part on the season page', () => {
  for (const start of FAIRS) it(`has a row for every stand with the season's figures, the most sold first, and the total of all, at the ${start} fair`, async () => {
    const run = await season(`seed=4&start=${start}`), { stands, total } = seasonStands(run), v = onPage(run);
    expect(v.rows()).toHaveLength(stands.length);
    expect(Number(v.rows()[0]!.dataset.stand)).toBe(stands.reduce((a, b) => (b.lines.sales > a.lines.sales ? b : a)).id);
    for (const s of stands) {
      const r = v.row(s.id), l = s.lines;
      expect(['name', 'food', 'grade', 'sales', 'share', 'takes', 'needs', 'over', 'mood', 'back', 'weighs'].map((c) => v.cell(r, c))).toEqual([s.name, s.food.charAt(0).toUpperCase() + s.food.slice(1), String(s.grade + 1), formatMoney(l.sales), formatMoney(l.share), formatMoney(l.takes), formatMoney(l.needs), formatMoney(l.over), moodText(s.mood), backText(s.mood), s.weighs]);
      expect(v.cell(r, 'lot').toLowerCase()).toBe(words.lots[s.lot]);
    }
    const foot = v.part.querySelector('tfoot');
    expect(['sales', 'share', 'takes', 'needs', 'over'].map((c) => v.cell(foot, c))).toEqual([total.sales, total.share, total.takes, total.needs, total.over].map(formatMoney));
    expect(v.cell(foot, 'sales')).toBe(formatMoney(run.season.foodSpend - run.season.revenue.ownStands));
    expect(v.cell(foot, 'share')).toBe(formatMoney(run.season.revenue.foodCommission));
  });
  it('sorts by the column that is pressed, turns round on a second press, and keeps an opened stand open', async () => {
    const run = await season('seed=4&start=today'), { stands } = seasonStands(run), v = onPage(run), order = (): number[] => v.rows().map((r) => Number(r.dataset.stand));
    const id = stands[7]!.id; v.press(id);
    for (const c of Object.keys(SEASON_COLUMNS) as SeasonColumn[]) {
      const text = typeof SEASON_COLUMNS[c](stands[0]!) === 'string', first = v.sorts('sales').parent!.attributes.get('aria-sort') === 'descending' && c === 'sales';
      v.sorts(c).press();
      const down = first ? false : !text;
      expect(order(), c).toEqual(sortRows(stands, SEASON_COLUMNS[c], down).map((s) => s.id));
      expect(v.sorts(c).parent!.attributes.get('aria-sort')).toBe(down ? 'descending' : 'ascending');
      expect(v.part.querySelector('table').querySelectorAll('[aria-sort]')).toHaveLength(1);
      v.sorts(c).press();
      expect(order(), c).toEqual(sortRows(stands, SEASON_COLUMNS[c], !down).map((s) => s.id));
      const body = v.part.querySelector('tbody').children as Live[];
      expect(body[body.indexOf(v.row(id)) + 1]).toBe(v.detail(id)); expect(v.detail(id).hidden).toBe(false);
    }
  });
  it('opens the statement of a stand under its row, with the very lines and figures that the grounds page has once the last day is over', async () => {
    for (const start of FAIRS) {
      const query = `seed=4&start=${start}`, run = await season(query), v = onPage(run), { stands } = seasonStands(run), picks = [...new Set(stands.map((s) => s.grade))].map((g) => stands.find((s) => s.grade === g)!);
      const day = new DayController(run.settings); day.open(LAST, true); day.goTo(T.calendar.hours);
      const said = picks.map((s) => {
        const button = v.row(s.id).querySelector('button');
        expect(button.attributes.get('aria-expanded')).toBe('false'); expect(v.detail(s.id).hidden).toBe(true); expect(v.detail(s.id).textContent).toBe('');
        v.press(s.id);
        expect(button.attributes.get('aria-expanded')).toBe('true'); expect(v.detail(s.id).hidden).toBe(false); expect(button.attributes.get('aria-controls')).toBe(v.detail(s.id).id);
        const d = v.detail(s.id);
        for (const text of [placeText(s), moodText(s.mood), backText(s.mood), W.owner]) expect(d.textContent).toContain(text);
        const lines = d.querySelectorAll('[data-line]').map((c) => [c.dataset.line, (c.parent!.children[0] as Live).textContent, c.textContent]);
        v.press(s.id); expect(v.detail(s.id).hidden).toBe(true);
        return lines;
      });
      // The grounds page on the last day, with its own panel.
      const page = new LivePage(), view = new DayView(page.host as unknown as HTMLElement, day, { places: [], onPhase() {} }), panel = page.get('day-stands');
      picks.forEach((s, i) => { view.showStand({ kind: 'stand', id: s.id }); expect(said[i]).toEqual(panel.querySelectorAll('[data-line]').map((c) => [c.dataset.line, (c.parent!.children[0] as Live).textContent.replace(W.whole, ''), c.textContent])); expect(said[i]!.length).toBeGreaterThan(10); });
    }
  });
  it('opens a stand by a press anywhere on its row, and shuts it the same way', async () => {
    const v = onPage(await season('seed=4&start=rundown')), r = v.rows()[3]!, id = Number(r.dataset.stand);
    r.querySelectorAll('[data-column]').find((c) => c.dataset.column === 'over')!.press(); expect(v.detail(id).hidden).toBe(false);
    v.detail(id).press(); expect(v.detail(id).hidden).toBe(false);
    r.querySelector('button').press(); expect(v.detail(id).hidden).toBe(true);
  });
  it('has the extra cost of deal days in a statement only when there is one', async () => {
    const run = await season('seed=4&start=today'), deals = await season('seed=4&start=today&plan=e26m2'), has = (r: SeasonRun): boolean => { const v = onPage(r), id = seasonStands(r).stands[0]!.id; v.press(id); return v.detail(id).textContent.includes(W.deals); };
    for (const r of [run, deals]) expect(has(r)).toBe(seasonStands(r).stands[0]!.lines.deals > 0);
  });
  it('has one line for the fair\'s own stands and one for the game stalls', async () => {
    const run = await season('seed=4&start=today'), text = onPage(run).part.textContent;
    expect(text).toContain(W.games); expect(text).toContain(ownText(seasonStands(run).own));
    // No manager of the game runs any in a first season yet, so the line for some is held on its own.
    expect(ownText({ count: 2, sales: 12_345 })).toBe('The fair runs 2 more of its own. The books count those all together: $12,345 this season.');
    expect(ownText({ count: 0, sales: 0 })).toBe(words.season.ownNone);
  });
  it('never says that a stand left or stayed, and has no em dash', async () => {
    for (const start of FAIRS) for (const level of LEVELS) {
      const run = await season(`seed=4&start=${start}&level=${level}&plan=c25`), v = onPage(run);
      for (const s of seasonStands(run).stands.slice(0, 12)) v.press(s.id);
      expect(v.part.textContent).not.toMatch(/\b(has left|have left|is gone|came back|stayed|quit|will leave|will not be back)\b|\u2014/i);
    }
    expect(JSON.stringify(words.season)).not.toMatch(/\u2014|\bdear\b/i);
  });
});

describe('a night in the books', () => {
  it('is told in the row of the stand it was at, and only there, under the day that the season page tells it for', async () => {
    const { run, id } = await robbed(false), v = onPage(run), finds = run.season.nights!.finds.filter((f) => f.kind === 'stand');
    for (const s of seasonStands(run).stands) {
      v.press(s.id);
      const own = finds.filter((f) => f.stand === s.id), text = v.detail(s.id).textContent;
      expect(/broken into/i.test(text), s.name).toBe(own.length > 0);
      for (const f of own) { const { dow } = run.season.days[f.day]!; expect(text).toContain(`${formatDay(f.day, dow)}`); expect(text).toContain(brokenText(s.name, f.cost)); }
    }
    expect(finds.some((f) => f.stand === id)).toBe(true);
    // The season page has the same bill under the same day.
    const page = new LivePage(), table = new DayTable(run.settings), found = finds.find((f) => f.stand === id)!, played = { result: run.season.days[found.day]!, context: { day: found.day, dow: run.season.days[found.day]!.dow, weather: 'fine' }, accident: 'none', litter: 0, found: run.season.days[found.day]!.overnight!.finds.map((f) => ({ ...f, shut: false })) } as unknown as PlayedDay;
    table.add(played); page.body.append(table.element as unknown as Live);
    expect(page.body.textContent).toContain(formatDay(found.day, run.season.days[found.day]!.dow)); expect(page.body.textContent).toContain(formatMoney(found.cost));
  });
  it('that was the last one names no day that the fair did not have', async () => {
    const { run, id } = await robbed(true), v = onPage(run), s = seasonStands(run).stands.find((x) => x.id === id)!;
    v.press(id);
    expect(v.detail(id).textContent).toContain(words.season.after);
    expect(v.part.textContent).not.toContain(`Day ${LAST + 2}`);
    expect(s.causes.some((c) => c.cause === 'broken')).toBe(true);
  });
  it('is all there is of the kind: the books say nothing of opening week, and would read the same without its list', async () => {
    const run = await season('seed=2&start=today&level=hard'), all = (r: SeasonRun): string => { const v = onPage(r); for (const s of seasonStands(r).stands) v.press(s.id); return v.part.textContent; }, text = all(run), { shakedown: _, ...rest } = run.season;
    expect(run.season.shakedown!.faults.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/to fix list|health check|opening week|\bshut\b/i);
    expect(all({ ...run, season: rest })).toBe(text);
  });
});

describe('the way to a stand on the grounds', () => {
  it('is the last day of the same season, with the view on the stand', async () => {
    const orders: KeptOrder[] = [{ day: 1, hour: 2, order: { kind: 'lots', to: 1 } }], run = await season('seed=4&start=today&level=hard&plan=c20'), v = onPage(run, orders), { stands } = seasonStands(run), { frame } = map.bounds;
    for (const s of [stands.find((x) => x.at?.building)!, ...stands.filter((x) => x.at?.index != null).slice(0, 5)]) {
      v.press(s.id);
      const link = v.detail(s.id).querySelector('a'), query = `?${link.attributes.get('href')!.split('?')[1]!}`, asked = readDay(query), { at, height } = readAddress(query);
      expect(link.textContent).toBe(words.season.link);
      // The page opens on the stand of this very row.
      expect(standAsked(query)).toBe(s.id);
      expect([asked.settings, asked.day, asked.orders]).toEqual([run.settings, LAST, orders]);
      expect(height).toBeGreaterThan(20); expect(at![0]).toBeGreaterThan(0); expect(at![0]).toBeLessThan(frame.width); expect(at![1]).toBeLessThan(frame.height);
      const row = map.foodLots.find((r) => r.id === s.at!.row)!, hall = map.buildings.find((b) => b.id === s.at!.building), near: number[][] = hall ? hall.polygon : (row as { line: number[][] }).line;
      const xs = near.map((p) => p[0]!), ys = near.map((p) => p[1]!), slack = 30;
      expect(at![0]).toBeGreaterThan(Math.min(...xs) - slack); expect(at![0]).toBeLessThan(Math.max(...xs) + slack); expect(at![1]).toBeGreaterThan(Math.min(...ys) - slack); expect(at![1]).toBeLessThan(Math.max(...ys) + slack);
    }
  });
  it('is another place for every outdoor stand, and none for a stand without a lot', async () => {
    const { stands } = seasonStands(await season('seed=4&start=today')), spots = stands.filter((s) => s.at?.index != null).map((s) => JSON.stringify(spotOf(s)!.at));
    expect(new Set(spots).size).toBe(spots.length);
    expect(spotOf({ ...stands[0]!, at: null } as SeasonStand)).toBeNull();
  });
  it('asks for more height on a narrow screen, so that as much of the stand shows there, and for no more on a wide one', () => {
    // A view is measured by its height, so a screen half as wide as it is tall needs twice the height to show the same width.
    const SIZE = 40, spot = { at: [100, 50] as [number, number], size: SIZE }, WIDE = 2, NARROW = 0.5;
    const height = (aspect?: number): number => readAddress(`?${lookingAt('grounds.html?seed=1', spot, aspect).split('?')[1]!}`).height!;
    expect(height()).toBe(SIZE); expect(height(WIDE)).toBe(SIZE); expect(height(NARROW)).toBe(SIZE / NARROW);
  });
});

describe('the season page with the part on it', () => {
  it('has it shut under the income and costs, and works nothing out until it is opened', async () => {
    const run = await season('seed=4&start=rundown'), page = new LivePage(), summary = seasonSummary(run) as unknown as Live;
    page.body.append(summary);
    const part = page.get('season-stands'), all = page.body.querySelectorAll('details');
    expect(all.at(-1)).toBe(part); expect(all.at(-2)!.textContent).toContain('All income and costs for the season');
    expect(part.open).toBe(false); expect(part.attributes.has('open')).toBe(false); expect(part.textContent).toBe(SEASON_STANDS.title);
    part.dispatchEvent({ type: 'toggle' }); expect(part.textContent).toBe(SEASON_STANDS.title);
    part.open = true; part.dispatchEvent({ type: 'toggle' });
    expect(part.textContent).toBe(`${SEASON_STANDS.title}${SEASON_STANDS.wait}`);
    await vi.waitFor(() => { expect(part.querySelectorAll('[data-stand]')).toHaveLength(seasonStands(run).stands.length); });
    // Shut and opened again it is as it was left.
    const table = part.querySelector('table');
    part.open = false; part.dispatchEvent({ type: 'toggle' }); part.open = true; part.dispatchEvent({ type: 'toggle' });
    expect(part.querySelector('table')).toBe(table);
  });
  it('fetches the books only then', () => {
    const files = import.meta.glob<string>('/src/*.ts', { query: '?raw', import: 'default', eager: true });
    for (const [file, source] of Object.entries(files)) if (file !== '/src/season-stands.ts') expect(source, file).not.toMatch(/from '\.\/(season-stands|day\/stand-(books|lots|panel|spot)|day\/stands)\.ts'/);
    expect(files['/src/page.ts']).toContain("import('./season-stands.ts')");
  });
});

describe('the game stalls on the season page', () => {
  const G = words.stalls;
  /** The part on a page, with what is asked of its table of game stalls. */
  function games(run: SeasonRun, orders: readonly KeptOrder[] = []) {
    const v = onPage(run, orders), table = v.part.querySelectorAll('table').at(-1)!, rows = (): Live[] => table.querySelectorAll('[data-stall]'), row = (id: string): Live => rows().find((r) => r.dataset.stall === id)!;
    return { ...v, table, rows, row, sorts: (c: string): Live => table.querySelectorAll('[data-sort]').find((b) => b.dataset.sort === c)!, detail: (id: string): Live => v.part.querySelectorAll('.stand-detail').find((d) => d.id === `season-stall-${id}`)!, open: (id: string): void => row(id).querySelector('button').press() };
  }
  for (const start of FAIRS) for (const level of LEVELS) it(`have a row each and a total that is the season's games line to the cent, at the ${start} fair on ${level}`, async () => {
    const run = await season(`seed=4&start=${start}&level=${level}`), stalls = seasonStalls(run.opening, run.season.games), v = games(run), total = stallTotal(stalls), foot = v.table.querySelector('tfoot');
    expect(total.fairShare).toBeCloseTo(run.season.revenue.games!, 2); expect(v.cell(foot, 'share')).toBe(formatMoney(run.season.revenue.games!));
    expect(v.rows().map((r) => r.dataset.stall)).toEqual(sortRows(stalls, (s) => s.sales, true).map((s) => s.id));
    for (const s of stalls) {
      const raw = run.season.games!.find((g) => g.id === s.id)!;
      expect(['name', 'plays', 'sales', 'prizes', 'crew', 'share', 'keeps', 'full'].map((c) => v.cell(v.row(s.id), c))).toEqual([s.name, Math.round(raw.plays).toLocaleString('en-US'), ...[raw.sales, raw.prizes, raw.crew, raw.fairShare, raw.keeps].map(formatMoney), `${raw.fullHours} of ${raw.openHours}`]);
    }
    expect(['sales', 'prizes', 'crew', 'keeps'].map((c) => v.cell(foot, c))).toEqual([total.sales, total.prizes, total.crew, total.keeps].map(formatMoney));
    // The fair's list of income has the same line by its name.
    const page = new LivePage(); page.body.append(seasonSummary(run) as unknown as Live);
    expect(page.body.textContent).toContain(`${REVENUE_LABELS.games}${formatMoney(run.season.revenue.games!)}`);
  });
  it('sort by any column, up and down, without the other table', async () => {
    const run = await season('seed=4&start=today'), stalls = seasonStalls(run.opening, run.season.games), v = games(run), above = v.rows, other = (): string[] => v.part.querySelectorAll('[data-stand]').map((r) => r.dataset.stand!), was = other();
    for (const c of Object.keys(SEASON_STALL_COLUMNS) as SeasonStallColumn[]) {
      const first = c === 'sales' ? v.sorts(c).parent!.attributes.get('aria-sort') !== 'descending' : c !== 'name';
      for (const down of [first, !first]) { v.sorts(c).press(); expect(above().map((r) => r.dataset.stall), c).toEqual(sortRows(stalls, SEASON_STALL_COLUMNS[c], down).map((s) => s.id)); }
    }
    expect(v.table.querySelectorAll('[aria-sort]')).toHaveLength(1); expect(other()).toEqual(was);
  });
  it('open a statement with the very figures of the grounds page once the last day is over, and a link to the stall there', async () => {
    for (const start of FAIRS) {
      const run = await season(`seed=4&start=${start}&level=hard`), v = games(run), day = new DayController(run.settings); day.open(LAST, true); day.goTo(T.calendar.hours);
      const stalls = seasonStalls(run.opening, run.season.games), said = stalls.map((s) => {
        v.open(s.id); const d = v.detail(s.id); expect(d.hidden).toBe(false);
        const query = `?${d.querySelector('a').attributes.get('href')!.split('?')[1]!}`, asked = readDay(query), { at } = readAddress(query);
        expect(d.querySelector('a').textContent).toBe(words.season.link); expect(stallAsked(query)).toBe(s.id); expect([asked.settings, asked.day]).toEqual([run.settings, LAST]); expect(at).toEqual(stallSpot(s)!.at);
        for (const [name, value] of [[G.wentOn, s.wentOn], [G.cameOver, s.cameOver]] as const) expect(d.textContent).toContain(`${name}${formatCount(value)}`);
        expect(d.textContent).toContain(stallTraffic(s));
        return d.querySelectorAll('[data-line]').map((c) => [c.dataset.line, (c.parent!.children[0] as Live).textContent, c.textContent]);
      });
      expect(new Set(stalls.map((s) => JSON.stringify(stallSpot(s)!.at))).size).toBe(stalls.length);
      const page = new LivePage(), view = new DayView(page.host as unknown as HTMLElement, day, { places: [], onPhase() {} }), panel = page.get('day-stands');
      stalls.forEach((s, i) => { view.showStand({ kind: 'stall', id: s.id }); expect(panel.querySelectorAll('[data-line]').map((c) => [c.dataset.line, (c.parent!.children[0] as Live).textContent, c.textContent])).toEqual(said[i]); expect(said[i]).toHaveLength(6); });
    }
  });
  it('say that the carnival runs them, and nothing of a mood, a next season or a reason for a shut hour', async () => {
    const run = await season('seed=4&start=rundown'), v = games(run); for (const r of v.rows()) r.querySelector('button').press();
    const text = v.rows().map((r) => v.detail(r.dataset.stall!).textContent).join(' ') + JSON.stringify(G);
    expect(v.part.textContent).toContain(W.games); expect(W.games).toMatch(/carnival runs .* contract/); expect(text).not.toMatch(/mood|next season|come back|accident|\u2014|\bdear\b/i);
  });
});
