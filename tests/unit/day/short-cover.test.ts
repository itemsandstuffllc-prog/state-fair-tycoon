import { afterEach, describe, expect, it, vi } from 'vitest';
import { advanceHour } from '@sim/core/day.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import type { ShortZone } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, seasonAddress } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { HourPanel } from '../../../src/day/hour-panel.ts';
import { DAY } from '../../../src/day/settings.ts';
import { LAST_NIGHT, NOTHING_FOUND, QUIET_NIGHT, ZONE_LABELS, shortText } from '../../../src/labels.ts';
import { dayReport } from '../../../src/page.ts';
import { playSeason } from '../../../src/season-run.ts';
import type { PlayedDay } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';
import { Fake, fakePage } from '../page-dom.ts';

const LAST = T.calendar.seasonDays - 1, HALF = [4, 5, 8, 3, 3, 4], NONE = [0, 0, 0, 0, 0, 0], FULL = [40, 40, 40, 40, 40, 40];
const fair = (seed: number, night: number[] | null, more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, seed, ...(night ? { plan: { security: { night } } } : {}), ...more });
const days = async (s: Settings): Promise<PlayedDay[]> => { const list: PlayedDay[] = []; await playSeason(s, { onDay: (d) => list.push(d) }); return list; };
const short = (...shares: [number, number][]): ShortZone[] => shares.map(([zone, share]) => ({ zone, share }));
afterEach(() => { vi.unstubAllGlobals(); });
/** Leaves the counts of a measuring test where they can be read, when asked to. They decide nothing. */
const writeCounts = (counts: Record<string, number>): void => { if (process.env.SHORT_COUNTS) console.info(`short-cover counts ${JSON.stringify(counts)}`); };
/** What the hour panel says of the hour, a paragraph each. */
function told(c: DayController): string[] { fakePage(); const panel = new HourPanel(); panel.update(c); return (panel.body as unknown as Fake).all('div').find((d) => d.attributes.get('role') === 'status')!.children.map((p) => (p as Fake).textContent); }

describe('the line about zones that were short of officers', () => {
  it('names one zone and about how many of its officers it had', () => {
    expect(shortText(short([1, 0.6]))).toBe('Food Row had about half the officers it needed last evening.');
    expect(shortText(short([2, 1]))).toBe('The Midway had none of the officers it needed last evening.');
    expect(shortText(short([0, 0.96]))).toBe('The Gate Plaza had hardly any of the officers it needed last evening.');
    expect(shortText(short([3, 0.72]))).toBe("Kids' Rides and Park had about a quarter of the officers it needed last evening.");
    // So mild a shortfall is worth a line only where something was found.
    expect(shortText(short([4, 0.32]), false, [4])).toBe('Barns and Exhibits had about three quarters of the officers it needed last evening.');
  });
  it('names the two shortest, the shortest first, and counts the rest', () => {
    expect(shortText(short([1, 0.6], [2, 0.75]))).toBe('The Midway had about a quarter of the officers it needed last evening, and Food Row had about half.');
    expect(shortText(short([1, 0.6], [2, 0.6]))).toBe('Food Row had about half the officers it needed last evening, and so did the Midway.');
    expect(shortText(short([0, 0.6], [1, 0.62], [2, 0.75]))).toBe('The Midway had about a quarter of the officers it needed last evening, and Food Row had about half. 1 more zone was short too.');
    expect(shortText(short(...ZONE_LABELS.map((_, zone): [number, number] => [zone, 1])))).toBe('The Gate Plaza had none of the officers it needed last evening, and so did Food Row. 4 more zones were short too.');
  });
  it('leaves out a zone that was hardly short, and says nothing when none was shorter', () => {
    const { least } = DAY.short;
    expect(shortText([])).toBeNull(); expect(shortText(short([1, 0.02], [2, least - 0.001]))).toBeNull();
    expect(shortText(short([1, least]))).not.toBeNull();
    expect(shortText(short([1, 0.7], [2, least - 0.001]))).toBe('Food Row had about a quarter of the officers it needed last evening.');
    // Such a zone is not counted among the others either.
    expect(shortText(short([0, least - 0.001], [1, 0.7], [2, 0.75], [3, 0.01]))).toBe(shortText(short([1, 0.7], [2, 0.75])));
  });
  it('names the zone where something was found first, and from a smaller share missing than the others', () => {
    const { least, found } = DAY.short;
    // The shortest zones would crowd it out, so it leads.
    expect(shortText(short([0, 1], [1, 0.6], [2, 1]), false, [1])).toBe('Food Row had about half the officers it needed last evening, and the Gate Plaza had none. 1 more zone was short too.');
    expect(shortText(short([0, 1], [1, 0.6], [2, 1], [3, 0.7]), false, [3, 1])).toBe("Kids' Rides and Park had about a quarter of the officers it needed last evening, and Food Row had about half. 2 more zones were short too.");
    // A zone that lacked too few for a line of its own gets one after a find there, down to a smaller share.
    expect(shortText(short([1, 0.45]))).toBeNull();
    expect(shortText(short([1, 0.45]), false, [1])).toBe('Food Row had about half the officers it needed last evening.');
    expect(found).toBeGreaterThan(0); expect(found).toBeLessThan(least);
    expect(shortText(short([1, found]), false, [1])).not.toBeNull(); expect(shortText(short([1, found - 0.001]), false, [1])).toBeNull();
    // A find somewhere else does not lower the bar for the rest, and a zone that was not short says nothing.
    expect(shortText(short([1, least - 0.001]), false, [2])).toBeNull();
    expect(shortText(short([1, least - 0.001], [2, 0.45]), false, [2])).toBe(shortText(short([2, 0.45]), false, [2]));
    expect(shortText([], false, [1])).toBeNull();
  });
  // Measured, not a rule: the smallest share is set so that the manager's own officers, who are a little short somewhere on most evenings, get a line on few of the mornings, and a fair with half of them on far more.
  it('comes on few of the mornings with the manager\'s own officers, and on far more with half of them', async () => {
    const share = async (night: number[] | null): Promise<number> => { const evenings = (await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => days(fair(seed, night))))).flat().map((d) => shortText(d.result.overnight!.short)); return evenings.filter((line) => line !== null).length / evenings.length; };
    const own = await share(null), half = await share(HALF);
    expect(own).toBeGreaterThan(0.02); expect(own).toBeLessThan(0.2); expect(half).toBeGreaterThan(0.4); expect(half).toBeGreaterThan(3 * own);
  }, 60_000);
  it('follows on from a night in which nothing was found, so that the two do not read against each other', () => {
    expect(shortText(short([1, 0.6]), true)).toBe('Even so, Food Row had about half the officers it needed last evening.');
    expect(shortText(short([2, 0.6]), true)).toBe('Even so, the Midway had about half the officers it needed last evening.');
    expect(shortText([], true)).toBeNull();
  });
  it('takes its shares and its words from the game\'s data, in order, up to a zone that hardly lacked any', () => {
    const { there, named, least } = DAY.short, ends = there.map((t) => t.upTo);
    expect(ends).toEqual([...ends].sort((a, b) => a - b)); expect(ends[0]).toBe(0); expect(ends.at(-1)).toBeGreaterThanOrEqual(1 - DAY.short.found); expect(named).toBe(2);
    // Every share gets the nearest of the words, and none is for a zone with nobody there at all.
    const words = (share: number): string => shortText(short([1, share]))!;
    for (let share = 0.999; share >= least; share -= 0.001) { const said = there.find((t) => 1 - share <= t.upTo)!; expect(words(share)).toContain(said.officers); expect(words(share)).not.toContain('none'); }
  });
});

describe('the morning on the grounds', () => {
  const FAIRS = [fair(2, HALF), fair(1, NONE), fair(3, null), fair(5, null, { level: 'hard' }), fair(2, HALF, { start: 'today', level: 'easy' }), fair(4, FULL)];
  it('names them under what it says of the night, at 9:00 and through the first hour, whether or not anything was found', async () => {
    let withFind = 0, quiet = 0, nothing = 0, none = 0, named = 0;
    for (const s of FAIRS) {
      const played = await days(s), c = new DayController(s);
      for (let d = 1; d <= LAST; d++) {
        const { result, found } = played[d - 1]!, line = shortText(result.overnight!.short, found.length === 0, found.map((f) => f.zone)), where = [...new Set(found.map((f) => f.zone))].filter((zone) => result.overnight!.short.some((z) => z.zone === zone && z.share >= DAY.short.found));
        // A zone in which something was found, and which was short, is named, as far as there is room for names.
        if (where.length > 0) { expect(line).not.toBeNull(); const names = where.filter((zone) => line!.toLowerCase().includes(ZONE_LABELS[zone]!.toLowerCase())).length; expect(names).toBe(Math.min(where.length, DAY.short.named)); named += names; }
        for (const h of [0, 1]) {
          if (h === 0) c.open(d); else c.goTo(h);
          const said = told(c).slice(0, -1);
          expect(said, `day ${d + 1}`).toEqual(c.morning); expect(said).toHaveLength(Math.max(1, found.length) + (line ? 1 : 0));
          if (line) expect(said.at(-1)).toBe(line); else expect(said.join(' ')).not.toMatch(/officers/);
        }
        if (!line) none++; else if (found.length > 0) withFind++; else if (c.morning[0] === QUIET_NIGHT) quiet++; else if (c.morning[0] === NOTHING_FOUND) nothing++;
        for (const h of [2, 9, 14]) { c.goTo(h); expect(told(c).join(' ')).not.toMatch(/last evening/); }
      }
    }
    writeCounts({ withFind, quiet, nothing, none, named });
    // Counted on these six fairs: 18 mornings with a find and a line, 10 quiet ones with a line, 4 after trouble, 34 with no line, 26 names of a zone with a find.
    expect(withFind).toBeGreaterThan(10); expect(quiet).toBeGreaterThan(5); expect(nothing).toBeGreaterThan(0); expect(none).toBeGreaterThan(20); expect(named).toBeGreaterThan(15);
  });
  it('never calls a night quiet flatly right above a zone that was short', () => {
    for (const s of FAIRS) { const c = new DayController(s); for (let d = 1; d <= LAST; d++) { c.open(d); const [first, second] = c.morning; if (first === QUIET_NIGHT && second) expect(second).toMatch(/^Even so, /); if (second?.startsWith('Even so')) expect([QUIET_NIGHT, NOTHING_FOUND]).toContain(first); } }
  });
  it('goes by the officers that the player sent on the evening, not by the plan', () => {
    const c = new DayController(fair(4, FULL)); c.open(1); c.goTo(8);
    expect(c.order({ kind: 'officers', zone: 2, to: 0 })).toBe(true); c.goTo(14); c.open(2);
    expect(c.morning.at(-1)).toMatch(/^(Even so, t|T)he Midway had none of the officers it needed last evening\.$/);
  });
  it('is the first to tell: nothing of it is there the evening before, on a page or in an address, nor on day 1', () => {
    for (const s of FAIRS) {
      const c = new DayController(s);
      for (let d = 0; d <= LAST; d++) { c.open(d); if (d === 0) expect(c.morning).toEqual([]); for (const h of [10, 13, 14]) { c.goTo(h); fakePage(); expect(JSON.stringify([told(c), c.morning, c.report, c.readings, c.stories, c.list, ...(c.report ? [(dayReport(c.report) as unknown as Fake).textContent] : []), ...[dayAddress(c.settings, c.day, c.orders), seasonAddress(c.settings, c.orders), planAddress(c.settings, c.orders)]])).not.toMatch(/last evening|"short"|"cover"|"overnight"|officers it needed/); } }
    }
  });
  it('has the news of the night above the empty figures at 9:00, and the figures first once there are some', () => {
    const first = (c: DayController): string | undefined => { fakePage(); const panel = new HourPanel(); panel.update(c); return (panel.body as unknown as Fake).dataset.first; }, c = new DayController(fair(2, HALF));
    expect(first(c)).toBe('figures');
    for (const d of [1, 8]) { c.open(d); expect(first(c)).toBe('story'); for (const h of [1, 2, 14]) { c.goTo(h); expect(first(c)).toBe('figures'); } }
  });
  it('says nothing at a fair whose rules know nothing of the nights', () => {
    const c = new DayController(fair(1, NONE), advanceHour, { rules: GAME_RULES.filter((r) => r !== 'nights') });
    for (let d = 0; d <= LAST; d++) { c.open(d); expect(c.morning).toEqual([]); }
  });
});

describe('the report of the last day', () => {
  it('says where what is found after that night is told, and no other report does', () => {
    expect(LAST_NIGHT).toBe('This was the last night of the fair. If anything is found after closing, the season page has it under this day.');
    fakePage();
    for (const s of [fair(1, NONE), fair(3, null)]) {
      const c = new DayController(s);
      for (let d = 0; d <= LAST; d++) { c.open(d); c.goTo(14); const { seen } = dayReport(c.report!) as unknown as Fake; expect(seen.includes(LAST_NIGHT), `day ${d + 1}`).toBe(d === LAST); }
    }
  });
  it('says it in the same words whether or not something will be found', async () => {
    const finds = await Promise.all([NONE, null].flatMap((night) => [1, 2, 3].map((seed) => fair(seed, night))).map(async (s) => { const c = new DayController(s); c.open(LAST); c.goTo(14); fakePage(); const paragraph = (dayReport(c.report!) as unknown as Fake).all('p').at(-1)!.textContent; expect(paragraph).toBe(LAST_NIGHT); return (await days(s))[LAST]!.found.length > 0; }));
    expect(new Set(finds).size).toBe(2);
  });
});
