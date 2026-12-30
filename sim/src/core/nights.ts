/**
 * Addendum 11: what happens at the fair after closing, and the two rules about teens in the evening. Acts only with `balance.nights` on.
 *
 * After closing, something may be stolen or broken in a zone that had too few officers. It is told as what was found and where. Nothing here
 * says or reads who did it, and nothing here is about who the guests are. Age is named only in the rules that are about age.
 */
import { TUNABLES as T } from '../tunables.ts';
import { clamp, pick, stream, sum } from './rng.ts';
import { STANDARD } from './levels.ts';
import type { FairState, LevelNumbers, NightFind, NightKind, Policy, ShortZone } from './types.ts';

const N = T.nights, H = T.calendar.hours, NIGHT = T.calendar.nightStart;
/** The three kinds of thing found in the morning, in the order the luck picks them. */
export const NIGHT_KINDS: readonly NightKind[] = ['stand', 'damage', 'mess'];

// --- After closing ---

/** Officers each zone needed in the evening and those it had of them, on average over the hours from 18:00. */
export interface Watch { need: number[]; have: number[] }
/** An evening as the night sees it: who watched, the highest tension in each zone, and the share of the chance that a curfew took off, left out for none. */
export interface Evening extends Watch { peak: readonly number[]; quiet?: number }

/** What the nights of a season need to know. Plain data. */
export interface FairNights {
  seed: number; year: number;
  /** The food stands by id, and whether each is in a hall. */
  stands: { id: number; hall: boolean }[];
  /** Restroom buildings open by zone. */
  restrooms: number[];
  /** Hours of clearing up that a normal crew still has to do. */
  mess: number;
}

export const openNights = (state: FairState): FairNights => ({
  seed: state.seed, year: state.year, stands: state.vendors.map((v) => ({ id: v.id, hall: v.lot === 'hall' })), restrooms: [...state.restrooms.open], mess: 0,
});

/** Share of the officers the whole fair needed in the evening who were there. */
export const coverOf = (e: Watch): number => (sum(e.need) > 0 ? sum(e.have) / sum(e.need) : 1);

/** The zones that had fewer officers in the evening than their crowd needed, in order, and the share of those needed that was missing. A zone with nobody in it was not short. */
export const shortZones = (e: Watch): ShortZone[] => e.need.flatMap((need, zone) => (need > e.have[zone]! ? [{ zone, share: 1 - e.have[zone]! / need }] : []));

/** The chance that something is found in each zone in the morning. */
export function nightChances(e: Evening, p: Pick<Policy, 'lights' | 'cameras'>, level: LevelNumbers = STANDARD): number[] {
  const kept = (p.lights ? 1 - N.lights : 1) * (p.cameras ? 1 - N.cameras : 1) * (1 - (e.quiet ?? 0));
  return e.need.map((need, z) => {
    const missing = need > 0 ? 1 - Math.min(1, e.have[z]! / need) : 1;
    const restless = clamp((e.peak[z]! - N.calm) / (T.tension.red - N.calm), 0, 1);
    // A zone with nobody in it all evening counts as one that needs a single officer and has none.
    const short = (need > 0 ? need : 1) * (N.least + (1 - N.least) * missing ** N.thin);
    return 1 - Math.exp(-N.rate * level.finds * short * (1 + N.restless * restless) * kept);
  });
}

/**
 * What the morning after a day finds: one thing in a zone at most, and no more than `most` in all. It has its own stream with the same number of
 * draws whatever happens, so no plan changes anybody else's luck, and more officers never bring more finds.
 */
export function afterClosing(fair: Pick<FairNights, 'seed' | 'year' | 'stands'>, day: number, e: Evening, p: Pick<Policy, 'lights' | 'cameras'>, level: LevelNumbers = STANDARD): NightFind[] {
  const r = stream(fair.seed, 'overnight', fair.year, day), out: { sure: number; find: NightFind }[] = [];
  nightChances(e, p, level).forEach((chance, zone) => {
    const roll = r(), kindRoll = r(), where = r(), size = r();
    if (roll >= chance) return;
    const add = (find: NightFind) => out.push({ sure: roll / chance, find });
    const between = ([lo, hi]: readonly [number, number]) => lo + size * (hi - lo), stands = fair.stands.filter((v) => v.hall === T.zones.indoor[zone as 0]);
    const kind = NIGHT_KINDS[pick(() => kindRoll, NIGHT_KINDS.map((k) => N.kinds[k]))]!;
    if (kind === 'stand' && stands.length > 0) add({ zone, kind, cost: N.stand.share * between(N.stand.loss), stand: stands[Math.floor(where * stands.length)]!.id });
    else if (kind === 'damage') add({ zone, kind, cost: level.repairBill * between(N.damage.bill), what: zone === 2 ? 'ride' : 'building', where });
    else add({ zone, kind: 'mess', cost: N.mess.cost });
  });
  return out.sort((a, b) => a.sure - b.sure).slice(0, N.most).map((x) => x.find).sort((a, b) => a.zone - b.zone);
}

// --- The two rules about teens ---

const NEVER = 99;
type TeenPolicy = Pick<Policy, 'chaperone' | 'chaperoneHour' | 'curfew'>;

/** From which hour each rule holds, or null. The two cannot begin together: with the curfew at or before the chaperone rule's hour, only the curfew is left. */
export function teenHours(p: TeenPolicy): { chaperone: number | null; curfew: number | null } {
  const curfew = p.curfew ?? null, chaperone = p.chaperone ? p.chaperoneHour ?? NIGHT : null;
  for (const h of [curfew, chaperone]) if (h !== null && !(N.hours as readonly number[]).includes(h)) throw new Error(`a rule about teens can begin at hour ${N.hours.join(', ')} and not at ${h}`);
  return { chaperone: curfew !== null && chaperone !== null && curfew <= chaperone ? null : chaperone, curfew };
}

/** Share of the evening from 18:00 to 23:00 that each rule holds. */
function partsOf(p: TeenPolicy): { chaperone: number; curfew: number } {
  const { chaperone, curfew } = teenHours(p), all = H - NIGHT, end = curfew ?? H;
  return { chaperone: chaperone === null ? 0 : (end - chaperone) / all, curfew: curfew === null ? 0 : (H - curfew) / all };
}
/** What the two rules cost a season at the gates. */
export const ruleCosts = (p: TeenPolicy): number => { const x = partsOf(p); return T.policies.chaperoneGateCost * x.chaperone + N.curfew.gateCost * x.curfew; };
/** Complaints for every 10,000 evening guests. */
export const ruleComplaints = (p: TeenPolicy): number => { const x = partsOf(p); return T.policies.complaints.chaperone * x.chaperone + N.curfew.complaints * x.curfew; };
/** What a season with a curfew takes off the fair's name. */
export const curfewName = (p: TeenPolicy): number => (teenHours(p).curfew === null ? 0 : N.curfew.name);

/** The two rules on one evening. Rows are families, then teens. */
export interface TeenRules {
  /** The hour each begins, 99 for never. */ chaperone: number; curfew: number;
  /** How far there are officers at the gates to ask, 0 to 1. */ enforced: number;
  /** Share of the teens on the grounds without an adult, before the chaperone rule and under it. */ unsupervised: [number, number];
  /** What the evening event leaves of that share, until the curfew. */ event: number;
  /** Share of the teens' concert tickets that is still sold. */ tickets: number;
  /** Share of each group's arrivals that still comes, by hour. */ come: number[][];
  /** Share of each group on the grounds that stays, at the hour a rule begins. */ goHome: Record<number, number>[];
}

/** Share of teens still let in or on the grounds at an hour, for the curfew alone. */
export const curfewKeeps = (r: Pick<TeenRules, 'curfew' | 'enforced'>, h: number): number => (h >= r.curfew ? 1 - r.enforced : 1);

/**
 * Share of the chance of a find that tonight's curfew takes off, because fewer people are left on the grounds at closing. It counts as far as the
 * curfew was enforced, and not at all when the grounds had closed (at `closed`) before it began.
 */
export function curfewQuiet(rules: Pick<TeenRules, 'curfew' | 'enforced'> | undefined, closed: number): number {
  const at = (N.hours as readonly number[]).indexOf(rules?.curfew ?? NEVER);
  return at >= 0 && closed > N.hours[at]! ? N.curfew.quiet[at]! * rules!.enforced : 0;
}

/**
 * How the evening goes with the rules as they are set, or null when there is no curfew and the chaperone rule is off or begins at 18:00, which
 * the day itself has always known. `card` is what a theme card leaves of the groups with no adult.
 */
export function teenRules(p: Policy, guests: number, officers: number, needsOfficers: boolean, card: number): TeenRules | null {
  const { chaperone, curfew } = teenHours(p), P = T.policies, C = N.curfew;
  if (curfew === null && (chaperone === null || chaperone === NIGHT)) return null;
  const enforced = needsOfficers ? clamp(officers / Math.max(1, (T.balance.chaperoneOfficers * guests) / 100_000), 0, 1) : 1;
  const event = p.lateActivity ? 1 - T.tension.activityTeens : 1, base = T.segments.unsupervisedEvening * card, cut = P.chaperoneCut * enforced;
  // The same sums as for the rule from 18:00: some of the groups come back with an adult, and the rest stay away.
  const stay = 1 - base * event * cut * (1 - P.chaperoneConverted), under = (base * (1 - cut)) / stay;
  const from = { chaperone: chaperone ?? NEVER, curfew: curfew ?? NEVER }, soon = from.curfew - C.before, family = 1 - P.chaperoneFamilyDrop * enforced;
  const hours = Array.from({ length: H }, (_, h) => h);
  const come = [
    hours.map((h) => (h >= from.chaperone ? family : 1) * (h >= soon ? 1 - C.away * enforced : 1)),
    hours.map((h) => (h >= from.chaperone ? stay : 1) * (h >= from.curfew ? 1 - enforced : h >= soon ? 1 - C.late * enforced : 1)),
  ];
  const goHome: Record<number, number>[] = [{}, {}];
  if (chaperone !== null) { goHome[0]![chaperone] = family; goHome[1]![chaperone] = stay; }
  if (curfew !== null) { goHome[0]![curfew] = 1 - C.leave * enforced; goHome[1]![curfew] = 1 - enforced; }
  return { ...from, enforced, unsupervised: [base, under], event, tickets: 1 - C.tickets * partsOf(p).curfew * enforced, come, goHome };
}
