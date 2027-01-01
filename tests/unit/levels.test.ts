import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOTS } from '@sim/bots.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { LEVELS, levelOf, loanRate } from '@sim/core/levels.ts';
import { nightChances } from '@sim/core/nights.ts';
import { collectLoan, newFair } from '@sim/core/offseason.ts';
import { overCharge, staysHome } from '@sim/core/overcharge.ts';
import { runFair } from '@sim/core/run.ts';
import { simulateSeason } from '@sim/core/season.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { Level, LevelNumbers, SeasonResult, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { beforeMorning } from '../../src/day-report.ts';
import { dayAddress, followDay, planAddress, readDay, runAddress, seasonAddress } from '../../src/day/address.ts';
import { DayController } from '../../src/day/controller.ts';
import type { KeptOrder } from '../../src/day/faults.ts';
import faultWords from '../../src/day/faults.json';
import { formatMoney } from '../../src/format.ts';
import { HAND_LABELS, LEVEL_LINES, aboutText, fairText, reportTitle, stormClauseLines, worthLine } from '../../src/labels.ts';
import { gateWorth, scaleOf } from '../../src/plan/facts.ts';
import { averageOf, forecastSeeds, playForecast } from '../../src/plan/forecast.ts';
import { PLAN, pricesOf } from '../../src/plan/plan.ts';
import { forecastYears } from '../../src/plan/years.ts';
import { openFair, playSeason, policyFor } from '../../src/season-run.ts';
import { DEFAULT_SETTINGS, LEVEL_NAMES, levelFromUrl, sameSeason, settingsQuery } from '../../src/settings.ts';
import type { Settings } from '../../src/settings.ts';
import { Fake, fakePage } from './page-dom.ts';

const OTHER = ['easy', 'hard'] as const, STARTS = ['rundown', 'today'] as const;
const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const query = (address: string): string => `?${address.split('?')[1]!}`;
const ORDERS: KeptOrder[] = [{ day: 1, hour: 2, order: { kind: 'lots', to: 1 } }];
const mean = (xs: readonly number[]): number => xs.reduce((sum, x) => sum + x, 0) / xs.length;
/** The fair as the simulation itself opens it on a level, with none of the game's own code. */
const simFair = (seed: number, start: StartKind, level?: Level) => newFair(seed, start, undefined, undefined, undefined, GAME_RULES, level);
const simSeason = (seed: number, start: StartKind, level?: Level): SeasonResult => { const fair = simFair(seed, start, level); return simulateSeason(fair, BOTS.balanced.policy(fair, null)); };

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('the level in an address', () => {
  it('is on every page for easy and hard, and is read back', () => {
    for (const level of OTHER) {
      const s = settings({ seed: 7, start: 'today', manager: 'greedy', level, inspection: true, plan: { gatePrice: 11 } });
      for (const address of [seasonAddress(s, ORDERS), planAddress(s, ORDERS), dayAddress(s, 3, ORDERS), runAddress(s, ORDERS)]) {
        expect(new URLSearchParams(query(address)).get('level')).toBe(level);
        expect(readDay(query(address))).toMatchObject({ settings: s, orders: ORDERS });
      }
      // The grounds rewrite their own address as the day goes on.
      expect(readDay(followDay(query(dayAddress(s, 3)), s, 5, ORDERS)).settings).toEqual(s);
    }
    expect(seasonAddress(settings({ level: 'hard' }))).toBe('./index.html?seed=1&start=rundown&level=hard');
    expect(dayAddress(settings({ level: 'easy' }), 0)).toBe('./grounds.html?seed=1&start=rundown&day=1&level=easy');
  });
  it('is never written for standard, so every address stays what it was', () => {
    for (const s of [settings(), settings({ level: 'standard' })]) {
      expect(settingsQuery(s)).toEqual({ seed: '1', start: 'rundown' });
      expect([seasonAddress(s), planAddress(s), dayAddress(s, 2), runAddress(s)]).toEqual(['./index.html?seed=1&start=rundown', './plan.html?seed=1&start=rundown', './grounds.html?seed=1&start=rundown&day=3', './index.html?seed=1&start=rundown&run=1']);
    }
  });
  it('means standard when it is left out or makes no sense, and the settings carry no mark of it then', () => {
    for (const q of ['', '?seed=4&start=today', '?level=', '?level=standard', '?level=Hard', '?level=toString', '?level=9']) { expect(levelFromUrl(q), q).toBe('standard'); expect(readDay(q).settings, q).not.toHaveProperty('level'); }
    expect(readDay('?seed=4&start=today&manager=greedy&inspection=1&plan=g11&fix=203b1')).toEqual({ settings: { seed: 4, start: 'today', manager: 'greedy', inspection: true, plan: { gatePrice: 11 } }, day: 0, hour: null });
  });
  it('is part of what a season is, so orders of another level are for another season', () => {
    for (const a of LEVELS) for (const b of LEVELS) expect(sameSeason(settings({ level: a }), settings({ level: b }))).toBe(a === b);
    expect(sameSeason(settings(), settings({ level: 'standard' }))).toBe(true);
    for (const level of OTHER) expect(sameSeason(settings(), settings({ level }))).toBe(false);
  });
});

describe('a season on a level', () => {
  for (const level of OTHER) for (const start of STARTS) it(`is the simulation's own, on the season page and on the grounds: ${level}, ${start}`, async () => {
    for (const seed of [2, 10]) {
      const s = settings({ seed, start, level }), fair = simFair(seed, start, level), policy = BOTS.balanced.policy(fair, null), season = simSeason(seed, start, level), settled = collectLoan(fair, season, policy), run = await playSeason(s);
      expect(run.opening).toStrictEqual(fair); expect(run.season).toStrictEqual(season);
      expect(run.loan).toEqual({ paid: settled.paid, missed: settled.missed, balance: settled.state.loan.balance, ended: settled.state.fired });
      // It is another season than on standard, with the same weather.
      const plain = simSeason(seed, start);
      expect(season.days.map((d) => d.weather)).toEqual(plain.days.map((d) => d.weather));
      if (level === 'hard') expect(season.net).not.toBe(plain.net);
      const c = new DayController(readDay(query(dayAddress(s, 0))).settings);
      for (const d of [0, 5, 11]) { c.open(d); c.goTo(14); expect(c.report!.result, `day ${d}`).toStrictEqual(beforeMorning(season.days[d]!)); }
    }
  }, 30_000);
  it('stays the season of its level when the rides are inspected on the grounds, and when that is taken back', async () => {
    const c = new DayController(settings({ seed: 3, level: 'hard' }));
    expect(c.inspect(true)).toBe(true); expect(c.settings).toEqual(settings({ seed: 3, level: 'hard', inspection: true }));
    c.open(4); c.goTo(14); expect(c.report!.result).toStrictEqual(beforeMorning((await playSeason(c.settings)).season.days[4]!));
    c.open(0); c.inspect(false); expect(c.settings).toEqual(settings({ seed: 3, level: 'hard' }));
  });
  for (const start of STARTS) it(`with standard named is the one with nothing named: ${start}`, async () => {
    const [named, plain] = await Promise.all([playSeason(settings({ seed: 10, start, level: 'standard' })), playSeason(settings({ seed: 10, start }))]);
    expect(named.opening).toStrictEqual(plain.opening); expect(named.season).toStrictEqual(plain.season); expect(named.cashAfter).toBe(plain.cashAfter);
    expect(plain.opening).not.toHaveProperty('level');
  });
  for (const level of OTHER) it(`is what the planning page's forecasts play, this season and over the years: ${level}`, async () => {
    const s = settings({ level }), managers = pricesOf(policyFor(s, openFair(s))), runs = await playForecast(s, managers), sims = forecastSeeds(1).map((seed) => simSeason(seed, 'rundown', level));
    expect(averageOf(runs).money).toBeCloseTo(mean(sims.map((x) => x.net)), 4); expect(averageOf(runs).visitors).toBeCloseTo(mean(sims.map((x) => x.visitors)), 4);
    const years = await forecastYears(runs, undefined), fairs = forecastSeeds(1).slice(0, PLAN.years.runs).map((seed) => runFair(seed, BOTS.balanced, PLAN.years.seasons, simFair(seed, 'rundown', level)));
    expect(years.money).toBeCloseTo(mean(fairs.map((f) => f.years.reduce((sum, y) => sum + y.season.net, 0))), 2);
    expect(years.ended).toBe(fairs.filter((f) => f.final.fired).length);
  }, 60_000);
});

/** Opens the season page at an address and waits for a season that runs by itself. */
async function seasonPage(search: string) {
  const page = fakePage(search);
  page.get('inspection').append(new Fake('option'), new Fake('option'));
  await import('../../src/main.ts');
  return { ...page, done: () => vi.waitFor(() => { expect(page.get('status').textContent).toMatch(/^Season done/); }, { timeout: 20_000 }) };
}

describe('the season page', () => {
  it('offers the three levels by name, with the one of the address picked and its line under the controls', async () => {
    for (const [search, level] of [['', 'standard'], ['?level=easy', 'easy'], ['?level=hard', 'hard'], ['?level=none', 'standard']] as const) {
      const { get } = await seasonPage(search);
      expect(get('level').all('option').map((o) => [o.attributes.get('value'), o.textContent])).toEqual([['easy', 'Easy'], ['standard', 'Standard'], ['hard', 'Hard']]);
      expect(get('level').value).toBe(level); expect(get('level-help').textContent).toBe(`${LEVEL_NAMES[level]}. ${LEVEL_LINES[level]}`);
      vi.resetModules();
    }
  });
  it('follows the choice: the line, the header, the address and the two links', async () => {
    const { get, kept } = await seasonPage('');
    expect(get('settings-line').textContent).toBe('Run-down fair, season one, seed 1');
    get('level').value = 'hard'; await get('controls').tell('input');
    expect(get('level-help').textContent).toBe(`Hard. ${LEVEL_LINES.hard}`); expect(get('settings-line').textContent).toBe('Run-down fair on hard, season one, seed 1');
    expect(kept.at(-1)).toBe('?seed=1&start=rundown&level=hard');
    expect(get('plan-link').href).toBe('./plan.html?seed=1&start=rundown&level=hard'); expect(get('grounds-link').href).toBe('./grounds.html?seed=1&start=rundown&day=1&level=hard');
    get('seed').value = 'x'; await get('controls').tell('input');
    expect(get('settings-line').textContent).toBe('Run-down fair on hard, season one, no seed yet');
    get('seed').value = '1'; get('level').value = 'standard'; await get('controls').tell('input');
    expect(kept.at(-1)).toBe('?seed=1&start=rundown'); expect(get('settings-line').textContent).toBe('Run-down fair, season one, seed 1');
  });
  for (const level of LEVELS) it(`runs the season of its level and says which in the heading: ${level}`, async () => {
    const s = settings({ seed: 4, level }), { get, done } = await seasonPage(query(runAddress(s)));
    await done();
    const run = await playSeason(s);
    expect(get('results-title').textContent).toBe(level === 'standard' ? 'Run-down fair, season one, seed 4, balanced manager' : `Run-down fair on ${level}, season one, seed 4, balanced manager`);
    expect(get('summary').textContent).toContain(`Net before the loan${formatMoney(run.season.net)}`);
    // Each day of the table leads to the same season on the grounds.
    expect(readDay(query(get('days').all('a')[5]!.attributes.get('href')!)).settings).toEqual(level === 'standard' ? settings({ seed: 4 }) : s);
  });
  it('leaves out orders that were given on another level, and says so', async () => {
    const { get, kept } = await seasonPage(query(seasonAddress(settings({ level: 'hard' }), ORDERS)));
    expect(get('hand-note').textContent).toBe(HAND_LABELS.kept); expect(get('grounds-link').href).toContain('fix=');
    get('level').value = 'standard'; await get('controls').tell('input');
    expect(get('hand-note').textContent).toBe(HAND_LABELS.left); expect(HAND_LABELS.left).toContain('level');
    expect(kept.at(-1)).toBe('?seed=1&start=rundown'); expect(get('grounds-link').href).not.toContain('fix=');
  });
});

describe('the level beside the name of the fair', () => {
  it('is named on easy and on hard, and not on standard', () => {
    expect(LEVELS.map((level) => fairText({ start: 'rundown', level }))).toEqual(['Run-down fair on easy', 'Run-down fair', 'Run-down fair on hard']);
    expect(fairText({ start: 'today' })).toBe("Today's fair"); expect(fairText({ start: 'today', level: 'easy' })).toBe("Today's fair on easy");
    expect([undefined, ...LEVELS].map((level) => reportTitle(level))).toEqual(['Day report', 'Day report, on easy', 'Day report', 'Day report, on hard']);
    expect(Object.keys(LEVEL_NAMES)).toEqual([...LEVELS]);
  });
  it('is on the grounds and in the report of a day, which take it from the settings and offer no change', () => {
    const src = (path: string): string => Object.values(import.meta.glob<string>(['/src/grounds/main.ts', '/src/day/view.ts', '/grounds.html', '/plan.html'], { query: '?raw', import: 'default', eager: true }))[['/grounds.html', '/plan.html', '/src/day/view.ts', '/src/grounds/main.ts'].indexOf(path)]!;
    expect(src('/src/grounds/main.ts')).toContain("get('fair-level').textContent = onLevel(day.settings.level);");
    expect(src('/grounds.html')).toMatch(/<small id="fair-level"><\/small>/);
    expect(src('/src/day/view.ts')).toMatch(/private showReport\(\)[\s\S]*el\('h2', \{\}, reportTitle\(this\.day\.settings\.level\)\)/);
    for (const page of ['/grounds.html', '/plan.html']) expect(src(page)).not.toMatch(/<select[^>]*level/);
  });
});

/** Opens the planning page at an address. It waits until everything on the open tab is worked out, or leaves the forecasts alone. */
async function planPage(search: string, forecasts = true) {
  const page = fakePage(search);
  if (!forecasts) vi.stubGlobal('window', { setTimeout: () => 0 });
  await import('../../src/plan/main.ts');
  if (forecasts) await vi.waitFor(() => { expect(document.body.dataset.all).toBeDefined(); }, { timeout: 40_000 });
  return page;
}

describe('the planning page', () => {
  for (const level of LEVELS) it(`names the level, the payment and the forecast of its fair: ${level}`, async () => {
    const s = settings({ level }), { get } = await planPage(query(planAddress(s))), fair = simFair(1, 'rundown', level), sims = forecastSeeds(1).map((seed) => simSeason(seed, 'rundown', level));
    expect(get('season-line').textContent).toBe(`Season one · ${level === 'standard' ? 'Run-down fair' : `Run-down fair on ${level}`} · Seed 1`);
    expect(get('standing').textContent).toContain(`Loan payment after day 12${{ easy: '$500,913', standard: '$500,913', hard: '$582,567' }[level]}`);
    expect(formatMoney(fair.loan.payment)).toBe({ easy: '$500,913', standard: '$500,913', hard: '$582,567' }[level]);
    expect(get('forecast').textContent).toContain(aboutText(mean(sims.map((x) => x.net)), 'money'));
    for (const id of ['run-link', 'grounds-link', 'guard-open']) expect(readDay(query(get(id).href)).settings).toEqual(level === 'standard' ? settings() : s);
  }, 60_000);
});

describe('the sentence under the price scale on the planning page', () => {
  it('is the one of the level in the address', async () => {
    const at = async (level: Level, gatePrice: number): Promise<string> => { const { get } = await planPage(query(planAddress(settings({ level, plan: { gatePrice } }))), false), said = get('worth').textContent; vi.unstubAllGlobals(); vi.resetModules(); return said; };
    expect(await at('easy', 11)).toContain('a little above it'); expect(await at('standard', 11)).toContain('more than this fair is worth'); expect(await at('hard', 11)).toContain('even to a fair with a good name');
    expect(await at('easy', 12.5)).toContain('seasons after'); expect(await at('standard', 12.5)).not.toContain('good name');
  });
});

describe('words that follow the level', () => {
  const ALL = LEVELS.map((level) => ({ level, numbers: levelOf(simFair(1, 'rundown', level)) }));
  it('name what each level changes, as the simulation has it, and nothing that it leaves alone', () => {
    const [easy, standard, hard] = ALL.map(({ numbers }) => numbers) as [LevelNumbers, LevelNumbers, LevelNumbers];
    expect(LEVEL_LINES).toEqual({
      easy: 'The lender forgives a second missed payment, evenings stay calmer, rides break down less often, less is stolen or broken after closing, and guests mind a high price less.',
      standard: 'The fair as it was meant to be played.',
      hard: 'The loan costs more, evenings get tense faster, rides break down more often and repairs take longer. Thin security and most theme days cost more, and a price well over what the fair is worth loses money that season.',
    });
    const changed = (level: object): string[] => Object.entries(level).filter(([k, n]) => n !== standard[k as 'finds']).map(([k]) => k);
    expect(changed(easy)).toEqual(['moreMisses', 'unrest', 'breakdowns', 'finds', 'room', 'stayHome']); expect(easy.moreMisses).toBe(1); for (const less of ['unrest', 'breakdowns', 'finds', 'stayHome'] as const) expect(easy[less], less).toBeLessThan(standard[less]); expect(easy.room).toBeGreaterThan(0);
    expect(changed(hard)).toEqual(['interest', 'unrest', 'breakdowns', 'repairHours', 'repairBill', 'finds', 'trusted', 'stayHome', 'themes']);
    // The kinder theme cards are for the other two.
    expect([easy.themes, standard.themes, hard.themes]).toEqual([1, 1, 0]);
    for (const more of ['interest', 'unrest', 'breakdowns', 'repairHours', 'repairBill', 'finds', 'trusted', 'stayHome'] as const) expect(hard[more], more).toBeGreaterThan(standard[more]);
  });
  it('say when the lender ends a run only as the simulation does it', () => {
    // A season the fair cannot pay for, with the misses it already has.
    const after = (level: Level, misses: number): boolean => { const fair = simFair(1, 'rundown', level), policy = BOTS.balanced.policy(fair, null), poor = { ...simSeason(1, 'rundown', level), net: -900_000, days: [] }; return collectLoan({ ...fair, loan: { ...fair.loan, misses } }, poor, policy).state.fired; };
    expect(LEVELS.map((level) => [0, 1, 2].map((misses) => after(level, misses)))).toEqual([[false, false, true], [false, true, true], [false, true, true]]);
  });
  it('name the interest of this fair in what the storm clause moved, and work it out with the same rate', async () => {
    const said = { easy: '8%', standard: '8%', hard: '14%' };
    for (const level of LEVELS) {
      // Seed 10 pays a part, and seed 19 ends without any cash.
      for (const seed of [10, 19]) {
        const { opening, loan, delay } = await playSeason(settings({ seed, level })), owed = opening.loan.balance * (1 + loanRate(opening));
        expect(delay!.rate).toBe(loanRate(opening)); expect(delay!.due).toBeCloseTo(opening.loan.payment, 6); expect(delay!.moved + loan.paid).toBeCloseTo(delay!.due, 6);
        expect(loan.balance).toBeCloseTo(owed - loan.paid + delay!.lent, 2);
        if (seed === 10 && level !== 'hard') expect(delay!.lent).toBe(0);
        expect(stormClauseLines(delay)[1]).toBe(`What moved is paid off over the payments from then on, at the usual ${said[level]} interest, and the last one comes a year later.`);
      }
    }
  });
  for (const start of STARTS) it(`call a price more than the fair is worth only where the overcharging rule of the level counts it: ${start}`, () => {
    const fair = simFair(1, start), worth = gateWorth(fair, BOTS.balanced.policy(fair, null)), told: Record<string, Set<string>> = {};
    for (const { level, numbers } of ALL) for (let price = 8; price <= 18; price += 0.05) {
      const scale = scaleOf(price, worth, numbers), line = worthLine(price, scale), over = overCharge(price, worth, numbers), best = T.reputation.max;
      (told[level] ??= new Set()).add(scale.deal);
      if (scale.deal === 'over') expect(over, `${level} ${price}`).toBeGreaterThan(0);
      if (over === 0) expect(line, `${level} ${price}`).not.toMatch(/more than this fair is worth|seasons after/);
      expect(line.includes('seasons after')).toBe(scale.deal === 'over');
      // Points are taken off for anything over the worth, on every level.
      expect(/no points are lost/.test(line)).toBe(price <= worth);
      // Only on hard does a good name not make up for it.
      if (scale.deal === 'over') expect(line.includes('even to a fair with a good name'), `${level} ${price}`).toBe(staysHome(price, worth, best, 1, numbers) > 0);
      expect(scale.at < scale.band[0] ? 'good' : scale.at > scale.band[1] ? 'over' : 'about').toBe(scale.deal);
    }
    for (const { level } of ALL) expect(told[level]).toEqual(new Set(['good', 'about', 'over']));
  });
  it('set the price scale in these words on each level', () => {
    const at = (price: number, i: number): string => worthLine(price, scaleOf(price, 10, ALL[i]!.numbers)), near = 'it is about what this fair is worth to them, but a little above it, so they take a few points off.';
    const over = 'it is more than this fair is worth to them, and they take points off for it. You may take in more this year, but fewer guests come, and it can cost the fair in the seasons after.';
    expect([at(10.9, 0), at(10.9, 1)]).toEqual([`At $10.90 ${near}`, `At $10.90 ${over}`]); expect(at(11.1, 0)).toBe(`At $11.10 ${over}`);
    // On hard the sentence does not promise more money this year: there a price a tenth over already ends the season with less.
    expect(at(10.9, 2)).toBe('At $10.90 it is more than this fair is worth to them, and they take points off for it. Fewer guests come, even to a fair with a good name, so it may not pay even this year, and it can cost the fair in the seasons after.');
    for (const i of [0, 1]) expect(at(12.5, i)).toContain('You may take in more this year'); expect(at(12.5, 2)).not.toContain('take in more');
    expect(at(10.4, 2)).toBe(`At $10.40 ${near}`);
    // On standard nothing has moved.
    for (const price of [8, 10, 10.29, 10.4, 10.6, 12.5]) expect(scaleOf(price, 10, ALL[1]!.numbers)).toEqual(scaleOf(price, 10));
    expect(scaleOf(10, 10).band).toEqual([0.45, 0.55]);
  });

  it('say of a price over the worth only what the season bears out: more money this year on standard, less on hard', async () => {
    const SEEDS = [1, 2, 3, 4, 5, 6];
    const gain = async (start: StartKind, level: Level, times: number): Promise<number> => {
      let sum = 0;
      for (const seed of SEEDS) {
        const plain = settings({ seed, start, level }), opening = openFair(plain), worth = gateWorth(opening, policyFor(plain, opening));
        const [own, over] = await Promise.all([playSeason(plain), playSeason(settings({ seed, start, level, plan: { gatePrice: Math.round(worth * times * 100) / 100 } }))]);
        expect(worthLine(worth * times, scaleOf(worth * times, worth, levelOf(opening))), `${start} ${level}`).toContain(level === 'hard' ? 'it may not pay even this year' : 'You may take in more this year');
        sum += over.season.net - own.season.net;
      }
      return sum / SEEDS.length;
    };
    // Standard, the run-down fair: a quarter over still takes in more in its first season, as the sentence there says it may.
    expect(await gain('rundown', 'standard', 1.25)).toBeGreaterThan(0);
    // Hard, both fairs: a tenth over ends the first season with less than the manager's own price, and a quarter over with far less.
    for (const start of ['rundown', 'today'] as const) { const tenth = await gain(start, 'hard', 1.1), quarter = await gain(start, 'hard', 1.25); expect(tenth, start).toBeLessThan(0); expect(quarter, start).toBeLessThan(tenth); }
  }, 120_000);
  it('promise of lights, cameras and a curfew no more than each level gives', () => {
    const evening = { need: [2, 12, 20, 9, 1, 0], have: [0, 6, 10, 9, 1, 0], peak: [0, 30, 80, 10, 5, 0] }, N = T.nights;
    for (const { level, numbers } of ALL) {
      const plain = nightChances(evening, { lights: false, cameras: false }, numbers);
      for (const [share, less] of [[N.lights, nightChances(evening, { lights: true, cameras: false }, numbers)], [N.cameras, nightChances(evening, { lights: false, cameras: true }, numbers)], ...N.curfew.quiet.map((quiet) => [quiet, nightChances({ ...evening, quiet }, { lights: false, cameras: false }, numbers)] as const)] as const) less.forEach((chance, zone) => {
        // The page says up to so much, which a small chance comes close to and a large one falls short of.
        const off = 1 - chance / plain[zone]!;
        expect(off, `${level} ${zone}`).toBeLessThanOrEqual(share + 1e-9); expect(off, `${level} ${zone}`).toBeGreaterThan(share * 0.7);
      });
    }
  });
  it('need nothing of their own for the list of what to fix: its times are the simulation\'s for the level', () => {
    let later = 0, higher = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const [easy, plain, hard] = LEVELS.map((level) => { const c = new DayController(settings({ seed, level })); c.goTo(3); const board = faultBoard(c.state)!; expect(c.list!.items.map((i) => i.title).length).toBe(board.faults.length); return { list: c.list!.items, board }; });
      // Everything but the money is the same on easy: rides are down less there, so one that is shut costs a little more.
      const unpriced = (list: typeof plain) => list!.list.map(({ cost, ...item }) => item);
      expect(unpriced(easy)).toEqual(unpriced(plain));
      // The money is told in the same words, and no figure on the easy list is smaller than the same one on standard.
      const figures = (text: string): number[] => (text.match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
      easy!.list.forEach((item, i) => { const was = plain!.list[i]!; if (figures(item.cost).length !== figures(was.cost).length) return; expect(item.cost.replace(/\d[\d,]*/g, '#')).toBe(was.cost.replace(/\d[\d,]*/g, '#')); figures(item.cost).forEach((n, k) => { expect(n, `${item.title}: ${item.cost} against ${was.cost}`).toBeGreaterThanOrEqual(figures(was.cost)[k]!); if (n > figures(was.cost)[k]!) higher++; }); });
      // The same things turn up on hard, and a crew needs longer.
      expect(hard!.board.faults.map((f) => [f.id, f.kind])).toEqual(plain!.board.faults.map((f) => [f.id, f.kind]));
      hard!.board.faults.forEach((f, i) => { if (f.done.day === 0 && f.trade && f.done.hour > plain!.board.faults[i]!.done.hour) { later++; const was = plain!.list.find((x) => x.place === i)!, now = hard!.list.find((x) => x.place === i)!; expect(now.title).toBe(was.title); expect(now.state).not.toBe(was.state); } });
    }
    expect(later).toBeGreaterThan(3); expect(higher).toBeGreaterThan(0);
    expect(JSON.stringify(faultWords)).not.toMatch(/\b(\d+|two|three|four|five|six) (crew )?hours?\b/i);
  });
});
