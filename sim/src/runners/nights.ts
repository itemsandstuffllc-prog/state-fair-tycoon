/** Experiments 85 to 89 from Addendum 11: theft and damage after closing, an hour for the chaperone rule, and a teen curfew. No file access. */
import { BOTS } from '../bots.ts';
import { RULES_BEFORE_NIGHTS } from '../core/balance.ts';
import { newFair } from '../core/offseason.ts';
import { NIGHT_KINDS } from '../core/nights.ts';
import { runFair } from '../core/run.ts';
import type { Bot, RunResult } from '../core/run.ts';
import { simulateSeason } from '../core/season.ts';
import { TUNABLES as T } from '../tunables.ts';
import type { FairState, NightKind, Policy, StartKind } from '../core/types.ts';
import { avg } from './lab.ts';
import type { Cell, Lab, Table } from './lab.ts';
import { mean, seeds, share } from './stats.ts';

const fix = (x: number, d = 2) => +x.toFixed(d) + 0;
const pc = (x: number, d = 1) => fix(100 * x, d);
const thousands = (x: number) => Math.round(x / 1000) * 1000 + 0;
const hundreds = (x: number) => Math.round(x / 100) * 100 + 0;
const mil = (x: number) => fix(x / 1e6);
/** One standard error of a mean. */
const se = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)) / Math.max(1, xs.length - 1)); };
const SEASONS = 6, [SIX, EIGHT, NINE] = T.nights.hours;
interface Part { tables: Table[]; metrics: Record<string, number> }

/** The game's own fair as it was when this part was written, with the night rules or without them. */
const fair = (seed: number, start: StartKind, on: boolean): FairState => newFair(seed, start, undefined, undefined, undefined, on ? [...RULES_BEFORE_NIGHTS, 'nights'] : RULES_BEFORE_NIGHTS);

/** The balanced manager with a share of his first season's night officers held for good, as the game's forecast does, and some rules of the night. With all of them he sets the number anew each season. */
function guardedBot(cover: number, rules: Partial<Policy> = {}): Bot {
  let night: number[] | null = null;
  return { ...BOTS.balanced, policy: (s, last) => {
    const p = { ...BOTS.balanced.policy(s, last), ...rules };
    if (cover === 1) return p;
    night ??= p.security.night.map((n) => n * cover);
    return { ...p, security: { ...p.security, night } };
  } };
}

/** The few numbers of a run that the tables need. */
interface Brief {
  net1: number; six: number; fired: boolean; nights: number; found: Record<NightKind, number>; bills: Record<NightKind, number>; bill: number; list: number; left1: number; left: number; all: number;
  visitors: number; evening: number; peak: number; top: number; complaints: number; score: number;
}
const brief = (r: RunResult): Brief => {
  const a = r.years[0]!, s = a.season, finds = s.nights?.finds ?? [], of = (f: (k: NightKind) => number) => Object.fromEntries(NIGHT_KINDS.map((k) => [k, f(k)])) as Record<NightKind, number>, peaks = s.days.map((d) => Math.max(...d.peakTension));
  return {
    net1: s.net, six: r.years.reduce((n, y) => n + y.season.net, 0), fired: r.final.fired, nights: s.nights?.nights ?? 0, bill: s.nights?.cost ?? 0,
    found: of((k) => finds.filter((f) => f.kind === k).length), bills: of((k) => finds.reduce((n, f) => n + (f.kind === k ? f.cost : 0), 0)),
    list: (s.shakedown?.faults ?? []).reduce((n, f) => n + (f.overnight ? f.cost : 0), 0), left1: a.winter?.brokenLeft ?? 0, left: r.years.reduce((n, y) => n + (y.winter?.brokenLeft ?? 0), 0), all: r.years.reduce((n, y) => n + (y.season.nights?.cost ?? 0), 0),
    visitors: s.visitors, evening: mean(s.days.map((d) => d.eveningCrowd)), peak: mean(peaks), top: Math.max(...peaks), complaints: s.days.reduce((n, d) => n + d.complaints, 0), score: s.satisfaction,
  };
};
const play = (n: number, start: StartKind, on: boolean, make: () => Bot): Brief[] => seeds(n).map((s) => brief(runFair(s, make(), SEASONS, fair(s, start, on))));

const PLACES: [StartKind, string, string][] = [['rundown', 'rd', 'the run-down fair'], ['today', 'td', "today's fair"]];
const COVERS: [number, string, string][] = [[1, 'own', 'his own'], [0.5, 'half', 'half'], [0, 'none', 'none']];
const KITS: [string, string, Partial<Policy>][] = [['plain', 'none', {}], ['lights', 'lights', { lights: true }], ['cameras', 'cameras', { cameras: true }], ['both', 'both', { lights: true, cameras: true }]];

/** Everything a set of runs comes to, under one key. `own` and `base` are what it is held against: his own officers, and the same officers with no extra rule. */
function book(M: Record<string, number>, k: string, rs: Brief[], own: Brief[], base: Brief[]): void {
  const m = (f: (r: Brief) => number) => avg(rs, f), over = (of: Brief[], f: (r: Brief) => number) => m(f) - avg(of, f);
  Object.assign(M, {
    [`${k}_net1`]: m((r) => r.net1), [`${k}_six`]: m((r) => r.six), [`${k}_fired`]: share(rs.map((r) => r.fired)), [`${k}_nights`]: m((r) => r.nights), [`${k}_bill`]: m((r) => r.bill), [`${k}_list`]: m((r) => r.list), [`${k}_left`]: m((r) => r.left), [`${k}_all`]: m((r) => r.all),
    [`${k}_own1`]: over(own, (r) => r.net1), [`${k}_own6`]: over(own, (r) => r.six), [`${k}_base1`]: over(base, (r) => r.net1), [`${k}_base6`]: over(base, (r) => r.six), [`${k}_ownse`]: se(rs.map((r, i) => r.six - own[i]!.six)), [`${k}_basese`]: se(rs.map((r, i) => r.six - base[i]!.six)),
    [`${k}_visitors`]: m((r) => r.visitors), [`${k}_evening`]: m((r) => r.evening), [`${k}_peak`]: m((r) => r.peak), [`${k}_top`]: m((r) => r.top), [`${k}_complaints`]: m((r) => r.complaints), [`${k}_score`]: m((r) => r.score),
  });
}

/** 85 to 87. The nights by how many officers are out, with lights and cameras, and the rules about teens. */
function nightsLab(n: number): Part {
  const M: Record<string, number> = { nt_seeds: n }, tables: Table[] = [], kinds: Cell[][] = [], evenings: Cell[][] = [];
  for (const [start, place, name] of PLACES) {
    const rows: Cell[][] = [], own: Partial<Record<'off' | 'on', Brief[]>> = {};
    for (const [cover, key, label] of COVERS) {
      let plain: Brief[] = [];
      for (const on of [false, true]) for (const [kit, extra, rules] of on ? KITS : KITS.slice(0, 1)) {
        const mode = on ? 'on' : 'off', k = `nt_${place}_${key}_${kit}_${mode}`, rs = play(n, start, on, () => guardedBot(cover, rules));
        if (kit === 'plain') { plain = rs; if (key === 'own') own[mode] = rs; }
        book(M, k, rs, own[mode]!, plain);
        rows.push([label, extra, mode, fix(M[`${k}_nights`]!), thousands(M[`${k}_bill`]!), thousands(M[`${k}_net1`]!), thousands(M[`${k}_own1`]!), thousands(M[`${k}_base1`]!), mil(M[`${k}_six`]!), mil(M[`${k}_own6`]!), mil(M[`${k}_base6`]!), pc(M[`${k}_fired`]!)]);
        if (on) kinds.push([name, label, extra, fix(M[`${k}_nights`]!), ...NIGHT_KINDS.map((x) => fix(avg(rs, (r) => r.found[x]))), ...NIGHT_KINDS.map((x) => hundreds(avg(rs, (r) => r.bills[x]))), hundreds(M[`${k}_list`]!), fix(avg(rs, (r) => r.left1)), fix(M[`${k}_left`]!)]);
      }
      // The rules about teens, against the same officers with neither. With no officers nobody is there to ask.
      if (start === 'today' && key === 'none') continue;
      const teens: [string, string, Partial<Policy>][] = [
        ['c9', 'an adult from 9 PM', { chaperone: true, chaperoneHour: NINE }], ['c8', 'an adult from 8 PM', { chaperone: true, chaperoneHour: EIGHT }], ['c6', 'an adult from 6 PM', { chaperone: true, chaperoneHour: SIX }],
        ['k9', 'curfew at 9 PM', { curfew: NINE }], ['k8', 'curfew at 8 PM', { curfew: EIGHT }], ['k6', 'curfew at 6 PM', { curfew: SIX }], ['c6k9', 'an adult from 6 PM, curfew at 9 PM', { chaperone: true, chaperoneHour: SIX, curfew: NINE }],
      ];
      for (const [id, rule, rules] of [['off', 'neither', {}] as const, ...teens]) {
        const rs = id === 'off' ? plain : play(n, start, true, () => guardedBot(cover, rules)), k = `nt_${place}_${key}_${id}`, v = (x: string) => M[`${k}_${x}`]!;
        book(M, k, rs, own.on!, plain);
        evenings.push([name, label, rule, fix(v('peak'), 1), fix(v('top'), 1), thousands(v('visitors') - avg(plain, (r) => r.visitors)), thousands(v('evening')), fix(v('complaints'), 0), fix(v('score'), 1), fix(v('nights')), thousands(v('base1')), mil(v('base6')), mil(v('basese')), pc(v('fired'))]);
      }
    }
    tables.push({ id: start === 'rundown' ? '85a_nights' : '85b_nights_today', title: `Night officers, lights and cameras, ${name}`, columns: ['night officers', 'bought', 'rule', 'nights with a find, season 1', 'paid for finds $, season 1', 'season 1 net $', 'against his own officers $', 'against the same officers and nothing bought $', 'six seasons $M', 'against his own officers $M', 'against nothing bought $M', 'lender ends it %'], rows,
      note: `The balanced manager with the game's rules, ${n} seeds, the night rules off and on. A share of his officers is his first season's number times that share, held for six seasons, and he moves everything else. "His own" follows the crowd from year to year. Net is before the loan payment and after the price of lights and cameras, and a run the lender ends keeps the seasons it had.` });
  }
  return { metrics: M, tables: [...tables,
    { id: '86_finds', title: 'What the mornings find', columns: ['fair', 'night officers', 'bought', 'nights with a find of 12', 'stands broken into', 'rides or buildings damaged', 'messes', 'the fair\'s share for stands $', 'repair bills $', 'cleaners $', 'what damage held up $', 'stands lost the first winter', 'stands lost over six'], rows: kinds,
      note: `The runs of tables 85a and 85b with the rule on. All but the last column are the first season's. More than one thing can be found on a morning. "What damage held up" is the estimate of the fault list: rides not sold and portable restrooms. Stands lost are those that would have stayed had nobody broken in.` },
    { id: '87_teens', title: 'An hour for the chaperone rule, and the curfew', columns: ['fair', 'night officers', 'rule about teens', 'highest tension of a night', 'highest of the season', 'visitors, season 1, against neither', 'guests on an evening', 'complaints', 'satisfaction', 'nights with a find', 'season 1 net against neither $', 'six seasons against neither $M', 'give or take $M', 'lender ends it %'], rows: evenings,
      note: `The same runs with the night rules on and nothing else bought. The rule is held for six seasons. "Neither" is the same officers with no rule about teens.` }] };
}

/** 88. One first season at more shares of the officers. */
function coverLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [];
  for (const [start, place, name] of PLACES) for (const cover of [1, 0.9, 0.75, 0.5, 0.25, 0]) {
    const one = (on: boolean) => seeds(n).map((s) => { const f = fair(s, start, on); return simulateSeason(f, guardedBot(cover).policy(f, null)); }), off = one(false), on = one(true), k = `nt_${place}_cover${100 * cover}`;
    Object.assign(M, { [`${k}_takes`]: avg(off, (r) => r.net) - avg(on, (r) => r.net), [`${k}_nights`]: avg(on, (r) => r.nights!.nights), [`${k}_cover`]: avg(on, (r) => mean(r.days.map((d) => d.overnight!.cover))) });
    rows.push([name, pc(cover, 0), pc(M[`${k}_cover`]!), pc(avg(on, (r) => mean(r.days.map((d) => d.overnight!.chance)))), fix(M[`${k}_nights`]!), hundreds(avg(on, (r) => r.nights!.cost)), hundreds(M[`${k}_takes`]!)]);
  }
  return { metrics: M, tables: [{ id: '88_cover', title: 'What a night costs as the officers thin out', columns: ['fair', 'share of his officers %', 'needed officers who were there %', 'chance of a find a night %', 'nights with a find of 12', 'paid for finds $', 'what the rule takes from the season $'], rows, note: `First season, the balanced manager, ${n} seeds.` }] };
}

/** 89. The managers as they are, for ten seasons, with the night rules off and on. */
function managersLab(n: number): Part {
  const M: Record<string, number> = {}, rows: Cell[][] = [], few = Math.max(12, Math.round(n / 5)), years = 10;
  const who: [string, string, Bot][] = [['balanced', 'balanced', BOTS.balanced], ['cautious', 'cautious', BOTS.cautious], ['baseline', 'default settings', BOTS.baseline], ['greedy', 'greedy', BOTS.greedy], ['no_security', 'no security', BOTS.no_security]];
  M.nt_managers = few;
  for (const [start, place, name] of PLACES) for (const [key, label, bot] of who) {
    const of = (on: boolean) => seeds(few).map((s) => { const r = runFair(s, bot, years, fair(s, start, on)); return { first: r.years[0]!.season.net, net: r.years.reduce((a, y) => a + y.season.net, 0), missed: r.years.some((y) => y.missed), fired: r.final.fired, nights: r.years[0]!.season.nights?.nights ?? 0 }; });
    const off = of(false), on = of(true), k = `nm_${place}_${key}`;
    Object.assign(M, { [`${k}_first`]: avg(on, (x) => x.first) - avg(off, (x) => x.first), [`${k}_ten`]: avg(on, (x) => x.net) - avg(off, (x) => x.net), [`${k}_fired_off`]: share(off.map((x) => x.fired)), [`${k}_fired_on`]: share(on.map((x) => x.fired)), [`${k}_nights`]: avg(on, (x) => x.nights) });
    rows.push([name, label, fix(M[`${k}_nights`]!), thousands(M[`${k}_first`]!), mil(avg(off, (x) => x.net)), mil(avg(on, (x) => x.net)), pc(share(off.map((x) => x.missed))), pc(share(on.map((x) => x.missed))), pc(M[`${k}_fired_off`]!), pc(M[`${k}_fired_on`]!)]);
  }
  return { metrics: M, tables: [{ id: '89_managers', title: 'The managers when nobody changes anything', columns: ['fair', 'manager', 'nights with a find, season 1', 'season 1 against the rule off $', 'ten seasons $M, rule off', 'rule on', 'missed a payment %, off', 'on', 'lender ends it %, off', 'on'], rows, note: `The game's rules and the loan, ten seasons, ${few} seeds. The greedy manager and the one with no security have no officers at all.` }] };
}

/** Everything of Addendum 11. */
export function runNightsLab(n: number): Lab {
  const parts = [nightsLab(n), coverLab(Math.min(n, 300)), managersLab(n)];
  return { tables: parts.flatMap((p) => p.tables), metrics: Object.assign({}, ...parts.map((p) => p.metrics)) };
}
