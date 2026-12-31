import { describe, expect, it } from 'vitest';
import { curfewQuiet, ruleComplaints, ruleCosts, teenHours } from '@sim/core/nights.ts';
import type { Level, StartKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { dayAddress, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { PLAN_LABELS, SECURITY_LABELS, bothRulesText, curfewText, nightRuleText, planLine, securityBill, securityIdeaText, securityLines } from '../../../src/labels.ts';
import { averageOf, playForecast } from '../../../src/plan/forecast.ts';
import { nightSeason, securityIdeas } from '../../../src/plan/nights.ts';
import { TEEN_HOURS, curfewCost, filled, ownParts, ownSecurity, pricesOf, readPlan, ruleCost, samePlan, securityOf, writePlan } from '../../../src/plan/plan.ts';
import type { FullSecurity, Prices, Security } from '../../../src/plan/plan.ts';
import { openFair, playSeason, policyFor } from '../../../src/season-run.ts';
import type { SeasonRun } from '../../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../../src/settings.ts';
import type { Settings } from '../../../src/settings.ts';

const settings = (more: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...more });
const pricesFor = (s: Settings): Prices => pricesOf(policyFor(s, openFair(s)));
const STARTS = ['rundown', 'today'] as const, [SIX, EIGHT, NINE] = TEEN_HOURS as [number, number, number];
const NONE = [0, 0, 0, 0, 0, 0], ON = { rules: { chaperone: true } } as const, total = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0), mean = (xs: readonly number[]): number => total(xs) / xs.length;
const halved = (start: StartKind): number[] => pricesFor(settings({ start })).security.night.map((n) => Math.round(n / 2));

const kept = new Map<string, Promise<SeasonRun[]>>();
const runs = (start: StartKind, security: Security): Promise<SeasonRun[]> => { const s = settings({ start }), key = `${start} ${writePlan({ security })}`; if (!kept.has(key)) kept.set(key, playForecast(s, filled({ security }, pricesFor(s)))); return kept.get(key)!; };
const told = async (start: StartKind, security: Security) => { const list = await runs(start, security); return { season: averageOf(list), nights: nightSeason(list) }; };
/** Every way to set the two rules. */
const WAYS: Security[] = [undefined, SIX, EIGHT, NINE].flatMap((chaperoneHour) => [undefined, SIX, EIGHT, NINE].map((curfew) => ({ ...(chaperoneHour === undefined ? {} : { ...ON, chaperoneHour }), ...(curfew === undefined ? {} : { curfew }) })));

describe('the two hours in the manager\'s policy', () => {
  it('are the simulation\'s own three, and go in with nothing else changed', () => {
    expect(TEEN_HOURS).toEqual(T.nights.hours);
    for (const start of STARTS) {
      const s = settings({ start }), opening = openFair(s), without = policyFor(s, opening), at = (security: Security) => policyFor({ ...s, plan: { security } }, opening);
      for (const hour of [EIGHT, NINE]) { expect(at({ ...ON, chaperoneHour: hour })).toStrictEqual({ ...without, chaperone: true, chaperoneHour: hour }); expect(at({ curfew: hour })).toStrictEqual({ ...without, curfew: hour }); }
      // At 6 PM the chaperone rule is the one it always was, whether the hour is named or not.
      expect(at({ ...ON, chaperoneHour: SIX })).toStrictEqual(at(ON)); expect(at(ON)).toStrictEqual({ ...without, chaperone: true });
      expect(at({ curfew: null })).toStrictEqual(without); expect(at({ curfew: SIX })).toStrictEqual({ ...without, curfew: SIX });
      expect(securityOf(without)).toMatchObject({ chaperoneHour: SIX, curfew: null });
      expect(securityOf(at({ ...ON, chaperoneHour: NINE, curfew: EIGHT }))).toMatchObject({ chaperoneHour: NINE, curfew: EIGHT });
    }
  });
  it('are a changed plan, and an hour of a rule that is off is none', () => {
    const managers = pricesFor(settings());
    expect(samePlan({ security: ON }, { security: { ...ON, chaperoneHour: SIX } }, managers)).toBe(true);
    expect(samePlan({ security: ON }, { security: { ...ON, chaperoneHour: EIGHT } }, managers)).toBe(false);
    expect(samePlan(undefined, { security: { curfew: NINE } }, managers)).toBe(false); expect(samePlan({ security: { curfew: SIX } }, { security: { curfew: NINE } }, managers)).toBe(false);
    expect(samePlan(undefined, { security: { curfew: null } }, managers)).toBe(true); expect(samePlan(undefined, { security: { chaperoneHour: NINE } }, managers)).toBe(true);
    expect(ownSecurity({ ...managers.security, chaperoneHour: NINE }, managers.security)).toBeUndefined();
    expect(ownSecurity({ ...managers.security, rules: { ...managers.security.rules, chaperone: true }, chaperoneHour: NINE, curfew: SIX }, managers.security)).toEqual({ ...ON, chaperoneHour: NINE, curfew: SIX });
  });
});

describe('the two hours in the address', () => {
  it('are the hour of the 24 hour clock behind h and t, and come back as they were on all three pages', () => {
    expect(writePlan({ security: { ...ON, chaperoneHour: EIGHT, curfew: NINE } })).toBe('rxxxxx1x-h20-t21');
    expect(writePlan({ security: { ...ON, chaperoneHour: SIX, curfew: null } })).toBe('rxxxxx1x-h18-t0');
    for (const security of WAYS) {
      if (Object.keys(security).length === 0) continue;
      expect(readPlan(writePlan({ security })), writePlan({ security })).toEqual({ security });
      const s = settings({ plan: { gatePrice: 11, security } });
      for (const address of [planAddress(s), seasonAddress(s), dayAddress(s, 0)]) expect(readDay(`?${address.split('?')[1]!}`).settings).toEqual(s);
    }
  });
  it('are left out when they make no sense', () => {
    for (const bad of ['h', 'h19', 'h9', 'h0', 'h021', 'hx', 'h22', 't', 't19', 't1', 'tx', 't2100', 'H20']) expect(readPlan(bad), bad).toBeUndefined();
    expect(readPlan('h20-h21-t18-t0')).toEqual({ security: { chaperoneHour: EIGHT, curfew: SIX } });
  });
  it('are in no older address, which means what it did: the chaperone rule from 6 PM, and no curfew', () => {
    const old = readPlan('g11.5-p7-w41-b000200000010-c22.5-slnn-d14-n3.x.20.x.x.0-ke-rxx1xx11')!, managers = pricesFor(settings()), s = settings({ plan: old });
    expect(old.security).not.toHaveProperty('chaperoneHour'); expect(old.security).not.toHaveProperty('curfew');
    expect(filled(old, managers).security).toMatchObject({ chaperoneHour: SIX, curfew: null });
    expect(policyFor(s, openFair(s))).not.toHaveProperty('chaperoneHour'); expect(policyFor(s, openFair(s))).not.toHaveProperty('curfew');
    expect(writePlan(ownParts(filled(old, managers), managers))).toBe('g11.5-p7-w41-b000200000010-c22.5-slnn-d14-n3.x.20.x.x.0-ke-rxx1xx11');
  });
});

describe('what the two rules cost', () => {
  it('is what the simulation books, for every way to set them', async () => {
    for (const security of WAYS) {
      const { season } = await playSeason(settings({ plan: { security } })), now = filled({ security }, pricesFor(settings())).security;
      expect((now.rules.chaperone ? ruleCost('chaperone', now) : 0) + curfewCost(now), writePlan({ security })).toBeCloseTo(season.costs.policies, 6);
    }
    expect([SIX, EIGHT, NINE].map((chaperoneHour) => ruleCost('chaperone', { chaperoneHour, curfew: null }))).toEqual([45_000, 27_000, 18_000]);
    expect([SIX, EIGHT, NINE].map((curfew) => curfewCost({ curfew }))).toEqual([55_000, 33_000, 22_000]);
    expect(ruleCost('chaperone')).toBe(45_000); expect(ruleCost('chaperone', { chaperoneHour: EIGHT, curfew: EIGHT })).toBe(0);
  });
  it('is on the bill, line by line, and adds up', async () => {
    const theirs = await told('rundown', {}), security: Security = { ...ON, curfew: NINE }, mine = await told('rundown', security), now = filled({ security }, pricesFor(settings())).security, lines = securityBill(mine.nights.bill, theirs.nights.bill, now, true);
    expect(lines.slice(3).map((l) => [l.label, l.text])).toEqual([['Chaperone rule after 6 PM', '$27,000'], ['Teen curfew from 9 PM', '$22,000'], ['All security', expect.any(String)]]);
    expect(mine.nights.bill.all).toBeCloseTo(mean((await runs('rundown', security)).map((r) => r.season.costs.security + r.season.costs.policies)), 3);
    const free = securityBill((await told('rundown', { ...ON, chaperoneHour: NINE, curfew: SIX })).nights.bill, theirs.nights.bill, { ...now, chaperoneHour: NINE, curfew: SIX }, true);
    expect(free.find((l) => l.label === 'Chaperone rule after 9 PM')!.text).toBe('No charge');
  });
});

describe('the words of the two rules', () => {
  const at = (chaperoneHour: number, curfew: number | null = null) => nightRuleText('chaperone', { chaperoneHour, curfew });
  it('open the chaperone rule with its hour, and its price and complaints follow', () => {
    expect(at(SIX)).toEqual(nightRuleText('chaperone'));
    expect(at(EIGHT)).toEqual({ name: 'Chaperone rule after 8 PM', price: '$27,000', text: 'After 8 PM, teens need an adult with them. That takes up to 60% of the unsupervised groups out of the crowd. It works in full with 35 officers on duty for every 100,000 guests of the day, less with fewer, and not at all with none. Some guests may stay away, and there are about 5 complaints for every 10,000 guests in the evening. A later hour has a lower price and calms less.' });
    expect(at(NINE)).toMatchObject({ name: 'Chaperone rule after 9 PM', price: '$18,000', text: expect.stringContaining('about 4 complaints') });
    for (const hour of TEEN_HOURS) expect(at(hour).text).toContain(`about ${Math.round(ruleComplaints({ chaperone: true, chaperoneHour: hour }))} complaints`);
  });
  it('say what the curfew does and costs, off and from each hour', () => {
    expect(curfewText({ curfew: null })).toEqual({ name: 'Teen curfew', price: '$22,000 to $55,000', text: 'From the hour you pick, teens go home. The evenings can get calmer, but some families leave too, sales fall and there are up to about 15 complaints for every 10,000 guests in the evening. Fewer people are left at closing, which takes up to 95% off the chance of theft and damage after closing. It needs as many officers as the chaperone rule, and does less with fewer. A later hour has a lower price and calms less.' });
    expect(curfewText({ curfew: NINE })).toEqual({ name: 'Teen curfew', price: '$22,000', text: 'From 9 PM, teens go home. The evenings can get calmer, but some families leave too, sales fall and there are about 6 complaints for every 10,000 guests in the evening. Fewer people are left at closing, which takes up to 85% off the chance of theft and damage after closing. It needs as many officers as the chaperone rule, and does less with fewer. A later hour has a lower price and calms less.' });
    expect(TEEN_HOURS.map((curfew) => curfewText({ curfew }).price)).toEqual(['$55,000', '$33,000', '$22,000']);
  });
  it('say how the two combine, by the simulation\'s own hours, and nothing with only one of them', () => {
    const full = (security: Security): FullSecurity => filled({ security }, pricesFor(settings())).security;
    for (const security of WAYS) {
      const now = full(security), held = teenHours({ chaperone: now.rules.chaperone, chaperoneHour: now.chaperoneHour, curfew: now.curfew }), said = bothRulesText(now);
      if (!now.rules.chaperone || now.curfew === null) expect(said).toBe('');
      else if (held.chaperone === null) { expect(said).toContain('Only the curfew counts'); expect(ruleCost('chaperone', now)).toBe(0); expect(nightRuleText('chaperone', now)).toMatchObject({ price: 'No charge', text: expect.not.stringContaining('complaints') }); }
      else expect(said).toContain('Both rules hold, each for its own part of the evening');
    }
    expect(bothRulesText(full({ ...ON, curfew: NINE }))).toBe('Both rules hold, each for its own part of the evening: teens need an adult from 6 PM and go home at 9 PM. The curfew can also make theft and damage after closing rarer. The chaperone rule costs less, because it ends when the curfew starts.');
    expect(bothRulesText(full({ ...ON, chaperoneHour: NINE, curfew: EIGHT }))).toBe('Only the curfew counts, because it starts first. The chaperone rule does nothing and costs nothing.');
    expect(bothRulesText(full({ ...ON, chaperoneHour: EIGHT, curfew: EIGHT }))).toBe('Only the curfew counts, because it starts at the same hour. The chaperone rule does nothing and costs nothing.');
  });
  it('say of the teen event what a curfew leaves of it', () => {
    expect(nightRuleText('lateActivity', { chaperoneHour: SIX, curfew: null })).toEqual(nightRuleText('lateActivity'));
    expect(nightRuleText('lateActivity', { chaperoneHour: SIX, curfew: EIGHT }).text).toMatch(/Once the curfew starts at 8 PM it does nothing more, and it is still paid for\.$/);
  });
  it('are on the season page with their hours', () => {
    expect(planLine({ security: { ...ON, chaperoneHour: EIGHT, curfew: NINE } }, 'balanced')).toBe('Your choices: security (chaperone rule after 8 PM, teen curfew from 9 PM). The balanced manager decides the rest.');
    expect(planLine({ security: ON }, 'balanced')).toBe('Your choices: security (chaperone rule). The balanced manager decides the rest.');
    expect(planLine({ security: { chaperoneHour: NINE } }, 'balanced')).toBeNull(); expect(planLine({ security: { curfew: null } }, 'balanced')).toBe('Your choices: security (no teen curfew). The balanced manager decides the rest.');
  });
});

describe('what the forecast makes of them', () => {
  it('is the simulation\'s own seasons with the plan applied', async () => {
    const s = settings(), security: Security = { ...ON, chaperoneHour: EIGHT, curfew: NINE };
    for (const run of await runs('rundown', security)) { const plain = await playSeason({ ...s, seed: run.opening.seed, plan: { security } }); expect([run.season.visitors, run.season.net]).toEqual([plain.season.visitors, plain.season.net]); }
    expect(total((await runs('rundown', security)).map((r) => r.season.costs.policies))).toBeCloseTo(12 * ruleCosts({ chaperone: true, chaperoneHour: EIGHT, curfew: NINE }), 3);
  });
  // The lines under the rules say this of every plan, so it is held against the forecasts that stand beside them.
  for (const start of STARTS) for (const thin of [false, true]) it(`bears out what the lines say, with ${thin ? 'half' : 'all'} the night officers: ${start}`, async () => {
    const more = thin ? { night: halved(start) } : {}, [none, ...by] = await Promise.all([undefined, SIX, EIGHT, NINE].map((h) => told(start, { ...more, ...(h === undefined ? {} : { ...ON, chaperoneHour: h }) }))), [, ...late] = await Promise.all([undefined, SIX, EIGHT, NINE].map((h) => told(start, { ...more, curfew: h ?? null })));
    for (const list of [by, late]) {
      for (const [a, b] of [[0, 1], [1, 2]] as const) for (const of of ['top', 'tense', 'restless'] as const) expect(list[a]!.nights[of], of).toBeLessThanOrEqual(list[b]!.nights[of] + 1e-9);
      for (const t of list) expect(t.nights.top).toBeLessThanOrEqual(none!.nights.top + 1e-9);
      // Whether fewer come in all is not certain: at a tense fair a calmer evening also keeps zones open. So the lines say that some may stay away.
    }
    // The curfew's line says that sales fall, and they do in every one of these.
    const sales = async (curfew: number | null): Promise<number> => mean((await runs(start, { ...more, curfew })).map((r) => r.season.revenue.foodCommission + r.season.revenue.midwayShare + r.season.revenue.gate + r.season.revenue.concerts)), without = await sales(null);
    for (const hour of TEEN_HOURS) expect(await sales(hour)).toBeLessThan(without);
  });
  it('is no calmer evening with no officers at all, as the lines say', async () => {
    const none = await told('rundown', { night: NONE });
    for (const security of [{ ...ON, chaperoneHour: NINE }, { curfew: SIX }] as Security[]) expect((await told('rundown', { night: NONE, ...security })).nights.top).toBeCloseTo(none.nights.top, 9);
  });
  it('says of each hour how much of the chance after closing the simulation takes off, and of none the most there is', () => {
    TEEN_HOURS.forEach((curfew, i) => { expect(curfewText({ curfew }).text).toContain(`up to ${Math.round(T.nights.curfew.quiet[i]! * 100)}% off`); });
    expect(curfewText({ curfew: null }).text).toContain(`up to ${Math.round(Math.max(...T.nights.curfew.quiet) * 100)}% off`);
    // With officers to ask, each hour takes off its share. With none it does nothing, and with some a part, as the line says.
    const off = (hour: number, enforced: number): number => curfewQuiet({ curfew: hour, enforced }, T.calendar.hours);
    TEEN_HOURS.forEach((hour, i) => { expect(off(hour, 1)).toBe(T.nights.curfew.quiet[i]); expect(off(hour, 0.5)).toBeLessThan(off(hour, 1)); expect(off(hour, 0)).toBe(0); });
  });
  for (const start of STARTS) it(`has fewer nights with something found under a curfew, at every hour and on every level: ${start}`, async () => {
    const night = halved(start), found = async (security: Security, level?: Level): Promise<number> => { const s = settings({ start, ...(level ? { level } : {}) }); return nightSeason(await playForecast(s, filled({ security }, pricesFor(s)))).found; };
    for (const level of [undefined, 'easy', 'hard'] as const) { const without = await found({ night }, level), nine = await found({ night, curfew: NINE }, level); expect(nine, level).toBeLessThan(without / 2); if (!level) for (const curfew of [SIX, EIGHT]) expect(await found({ night, curfew })).toBeLessThanOrEqual(nine); }
    // Nobody is at the gates to ask, so it changes nothing there.
    expect(await found({ night: NONE, curfew: NINE })).toBe(await found({ night: NONE }));
    // And the tab says so, in the line the player reads.
    const theirs = await told(start, { night }), mine = await told(start, { night, curfew: NINE }), line = securityLines(mine, theirs, true).find((l) => l.label === SECURITY_LABELS.found)!;
    expect(line.text).not.toBe(securityLines(theirs, theirs, false).find((l) => l.label === SECURITY_LABELS.found)!.text);
  }, 60_000);
  it('counts the nights with something found, on average over the forecast seasons, and holds them against the manager\'s', async () => {
    for (const start of STARTS) for (const night of [undefined, halved(start), NONE]) {
      const list = await runs(start, night ? { night } : {});
      expect((await told(start, night ? { night } : {})).nights.found).toBeCloseTo(mean(list.map((r) => r.season.days.filter((d) => d.overnight!.finds.length > 0).length)), 9);
    }
    const theirs = await told('rundown', {}), none = await told('rundown', { night: NONE }), line = securityLines(none, theirs, true).find((l) => l.label === SECURITY_LABELS.found)!;
    expect(line.text).toMatch(/^about \d+ of 12$/); expect(line.note).toMatch(/^Theft, damage or a mess after closing\. With the manager's security: /);
    expect(securityLines(none, theirs, true).map((l) => l.label).indexOf(SECURITY_LABELS.found)).toBe(3);
    expect(none.nights.found).toBeGreaterThan(theirs.nights.found + 5);
  });
  it('tells of the chaperone rule the other way with its hour, and not where the curfew leaves it nothing', async () => {
    const now = filled({ security: { chaperoneHour: EIGHT } }, pricesFor(settings())).security, ideas = securityIdeas({ ...now, chaperoneHour: EIGHT }, 2), mine = await told('rundown', {});
    expect(securityIdeaText(ideas.at(-1)!, mine, mine).title).toBe('Chaperone rule after 8 PM, on.');
    expect(securityIdeas({ ...now, chaperoneHour: EIGHT, curfew: EIGHT }, 2).map((i) => i.id)).toEqual(['day', 'zone']);
    expect(securityIdeas({ ...now, curfew: NINE }, 2).map((i) => i.id)).toEqual(['day', 'zone', 'rule']);
    expect(PLAN_LABELS.theirSecurity).toContain('manager');
  });
});
