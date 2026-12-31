import { describe, expect, it } from 'vitest';
import { closeDay } from '@sim/core/season.ts';
import { gameStalls, gamesShare, mostPlays, stallsSoFar } from '@sim/core/games.ts';
import type { FairState } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { easeStall, seasonStalls, stallTotal, stallsIn, stallsNow } from '../../../src/day/stalls.ts';
import type { StallMoney } from '../../../src/day/stalls.ts';
import { dayIncome } from '../../../src/day-report.ts';
import { GAMES, stallName } from '../../../src/grounds/games.ts';
import { stallPlacesOf, stallsOf, withStalls } from '../../../src/grounds/layout.ts';
import { lotsOf } from '../../../src/grounds/lots.ts';
import { openFair, playSeason } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import { map } from '../crowd/grounds.ts';

const FAIRS = ['rundown', 'today'] as const, LEVELS = ['easy', 'standard', 'hard'] as const, HOURS = T.calendar.hours;
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);
const fair = (start: (typeof FAIRS)[number]): FairState => openFair({ ...DEFAULT_SETTINGS, start });
const balanced = (m: StallMoney): void => { expect(m.prizes + m.crew + m.fairShare + m.keeps).toBeCloseTo(m.sales, 6); };

describe('the game stalls of a fair', () => {
  it('are places that the page and the simulation count alike, with the same games on them', () => {
    const all = T.games.areas.flatMap(({ id, stalls }) => stalls.map((kind, i) => ({ id: `${id}-${i + 1}`, kind, area: id })));
    expect(stallPlacesOf(map).map(({ id, kind, area }) => ({ id, kind, area }))).toEqual(all);
    expect(stallsOf(map)).toHaveLength(all.length);
    expect(stallsIn(fair('today')).map((s) => s.id)).toEqual(all.map((s) => s.id));
  });
  for (const start of FAIRS) it(`are those that the simulation gives the ${start} fair, each with the number on its lot card`, () => {
    const stalls = stallsIn(fair(start)), here = withStalls(map, stalls.map((s) => s.id)), cards = lotsOf(here);
    expect(stalls.map(({ id, kind, zone }) => ({ id, kind, zone }))).toEqual(gameStalls(fair(start)).map(({ id, kind, zone }) => ({ id, kind, zone })));
    expect(stallsOf(here).map((s) => s.id)).toEqual(stalls.map((s) => s.id));
    stallsOf(here).forEach((s, i) => { expect(cards.find((c) => c.x === s.x && c.z === s.z)!.number).toBe(stalls[i]!.lot); expect(s).toBe(stallPlacesOf(here).find((p) => p.id === s.id)); });
    for (const s of stalls) { expect(s.price).toBe(T.games.kinds[s.kind].price); expect(s.places).toBe(T.games.kinds[s.kind].places); expect(s.place).toBe(map.rideAreas.find((a) => s.id.startsWith(a.id))!.name); }
  });
  it('are fewer at the run-down fair', () => { expect(stallsIn(fair('rundown')).length).toBeLessThan(stallsIn(fair('today')).length); });
  it('are called by the plain name of their game, with the ride area and the lot only where two have the same one', () => {
    for (const start of FAIRS) {
      const stalls = stallsIn(fair(start)), plain = (kind: string): string => stallName(kind, map.signs!.games);
      expect(new Set(stalls.map((s) => s.name)).size).toBe(stalls.length);
      for (const s of stalls) { const twice = stalls.filter((o) => plain(o.kind) === plain(s.kind)).length > 1; expect(plain(s.kind)).not.toBe(''); if (twice) { expect(s.name.startsWith(plain(s.kind))).toBe(true); expect(s.name).toContain(s.place); expect(s.name).toContain(String(s.lot)); } else expect(s.name).toBe(plain(s.kind)); }
    }
    expect(Object.keys(GAMES.sizes)).toEqual(expect.arrayContaining(Object.keys(T.games.kinds)));
  });
});

describe('the books of the game stalls', () => {
  for (const start of FAIRS) for (const level of LEVELS) it(`add up to the day's games line at every hour and to the season's at its end, to the cent, at the ${start} fair on ${level}`, async () => {
    const { settings } = readDay(`?seed=4&start=${start}&level=${level}`), { season, opening } = await playSeason(settings), day = new DayController(settings), line = (d: Parameters<typeof dayIncome>[0]): number => dayIncome(d).find((l) => l.label === 'Game stalls')!.amount;
    let before = 0;
    for (const d of [0, 1, T.calendar.seasonDays - 1]) {
      day.open(d); before = sum(season.days.slice(0, d).map((x) => gamesShare(x.games!)));
      for (const h of [1, 5.5, HOURS - 0.5, HOURS]) {
        day.goTo(h);
        const stalls = day.gameStalls, sim = stallsSoFar(day.state), at = Math.ceil(h) - 1;
        expect(stalls.map((s) => s.id)).toEqual(sim.map((s) => s.id));
        stalls.forEach((s, i) => { expect(s.today.sales).toBeCloseTo(sim[i]!.sales, 6); expect(s.today.lost).toBeCloseTo(sim[i]!.lost, 6); expect(s.hour.plays).toBeCloseTo(sim[i]!.byHour.plays[at]!, 6); expect(s.state).toBe(sim[i]!.byHour.state[at]); for (const m of [s.hour, s.today, s.season]) balanced(m); });
        expect(stallTotal(stalls.map((s) => s.today)).fairShare).toBeCloseTo(gamesShare(sim), 2);
        expect(stallTotal(stalls.map((s) => s.season)).fairShare).toBeCloseTo(before + gamesShare(sim), 2);
      }
      expect(line(day.report!.result)).toBeCloseTo(stallTotal(day.gameStalls.map((s) => s.today)).fairShare, 2);
      expect(line(day.report!.result)).toBeCloseTo(line(season.days[d]!), 2);
    }
    const all = seasonStalls(opening, season.games);
    expect(all).toHaveLength(gameStalls(opening).length); expect(season.revenue.games).toBeGreaterThan(0);
    expect(stallTotal(all).fairShare).toBeCloseTo(season.revenue.games!, 2);
    expect(stallTotal(day.gameStalls.map((s) => s.season)).fairShare).toBeCloseTo(season.revenue.games!, 2);
    for (const s of all) { balanced(s); expect(s.fullHours).toBeLessThanOrEqual(s.openHours); }
  });
  it('know nothing of an hour that has not come', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS });
    for (const s of day.gameStalls) { expect(s.state).toBeNull(); expect([s.hour, s.today, s.season].flatMap((m) => Object.values(m))).toEqual(Array(21).fill(0)); }
    day.goTo(3); const early = day.gameStalls; expect(day.gameStalls).toBe(early); day.goTo(4); expect(day.gameStalls).not.toBe(early);
  });
  it('take no more in an hour than a stall can, and lose plays only while it is full', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS, start: 'today' }), seen = new Set<string>();
    for (const d of [0, 3, 10]) { day.open(d); for (let h = 1; h <= HOURS; h++) { day.goTo(h); for (const s of day.gameStalls) { seen.add(s.state!); expect(s.hour.plays).toBeLessThanOrEqual(mostPlays(s.kind) + 1e-9); expect(s.hour.lost > 0 && s.state !== 'full').toBe(false); if (s.state === 'full') expect(s.hour.plays).toBeCloseTo(mostPlays(s.kind), 6); } } }
    expect([...seen]).toEqual(expect.arrayContaining(['open', 'full']));
  });
  it('count along with the clock: nothing of the hour as it begins and all of it as it ends', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS, start: 'today' }); day.open(1); day.goTo(6);
    const before = day.gameStalls; day.goTo(7);
    day.gameStalls.forEach((s, i) => {
      const [none, half, all] = [0, 0.5, 1].map((x) => easeStall(s, x)) as [ReturnType<typeof easeStall>, ReturnType<typeof easeStall>, ReturnType<typeof easeStall>];
      expect(none.today.sales).toBeCloseTo(before[i]!.today.sales, 6); expect(none.season.crew).toBeCloseTo(before[i]!.season.crew, 6); expect(none.hour.sales).toBe(0);
      expect(half.today.plays).toBeCloseTo((none.today.plays + all.today.plays) / 2, 6); expect(all).toEqual({ hour: s.hour, today: s.today, season: s.season });
    });
  });
  it('are shut all day where the carnival stayed shut, and say nothing of why', () => {
    // The day after a ride accident, by the simulation's own rule. The season is told that it had one, so that no seed has to have it.
    const day = new DayController({ ...DEFAULT_SETTINGS, start: 'today' }); day.goTo(HOURS);
    const opening = fair('today'), season = { ...(day as unknown as { before: Parameters<typeof closeDay>[0][] }).before[0]!, accident: true, accidentDay: -1 }, shut = closeDay(season, day.state).days[0]!;
    expect(gamesShare(stallsSoFar(day.state))).toBeGreaterThan(0);
    for (const s of stallsNow({ opening, days: [], books: shut, hours: 6 })) { expect(s.state).toBe('shut'); expect(s.today.sales + s.today.crew + s.season.fairShare).toBe(0); }
  });
  it('are none under rules without them', () => {
    const day = new DayController({ ...DEFAULT_SETTINGS }, undefined, { rules: ['shakedown'] }); day.goTo(4); expect(day.gameStalls).toEqual([]);
  });
});
