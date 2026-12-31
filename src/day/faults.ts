import type { DayState } from '@sim/core/day.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { FaultBoard, FaultOrders, FaultTime, FaultView } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatDay, formatHour, formatMoney, formatPercent } from '../format.ts';
import { CHANGE_LABELS, DEPARTMENT_LABELS, ZONE_LABELS, inspectionText, walkText } from '../labels.ts';
import { FAIR_HOURS, FIRST_HOUR } from './clock.ts';
import { STANDS_IN, placeOf } from './fault-places.ts';
import words from './faults.json';
import type { Order } from './orders.ts';

// The list of what is not ready, in words, and the orders it takes. It reads the simulation's fault board and nothing else, so it cannot know of a fault
// that has not turned up. Things are told apart by their place on the list. The simulation's own numbers for them have gaps, which would tell of more to come.

const S = T.shakedown, W = words.labels, SAY = words.tells, { friday: FRIDAY, monday: MONDAY } = S;
/** Estimates are given in steps of this many dollars. */
const STEP = 10;

/** An order about the list. `place` counts from 0 in the order things turned up. */
export type FaultOrder = { kind: 'fix'; how: 'now' | 'next' | 'callIn'; place: number } | { kind: 'overtime'; on: boolean };

/** An order of any kind with the day it was given and the hour it was carried out: what is kept from day to day, and in the page's address. */
export interface KeptOrder { day: number; hour: number; order: Order }

/**
 * The list as the simulation gives it, with one thing set right: the simulation takes it that everybody is back where the plan has them tomorrow, and
 * here people stay where the player left them. So what it says of the coming days counts with the repair staff there are now.
 */
export function boardOf(state: DayState, orders?: FaultOrders): FaultBoard | null {
  const { inputs, now } = state, { policy } = inputs, { maintenance } = now.staff;
  if (maintenance === policy.staff.maintenance) return faultBoard(state, orders);
  return faultBoard({ inputs: { ...inputs, policy: { ...policy, staff: { ...policy.staff, maintenance } } }, now }, orders);
}

/** Whether an order is about the list. */
export const isFaultOrder = (o: { kind: string }): o is FaultOrder => o.kind === 'fix' || o.kind === 'overtime';

/** Puts values into the gaps of a sentence. `{Name}` is `{name}` with a capital. */
function fill(text: string, values: Record<string, string>): string {
  const big = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
  return text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? big(values[key.charAt(0).toLowerCase() + key.slice(1)]!));
}
const open = (f: FaultView): boolean => f.state !== 'done';
const hourText = (hour: number): string => formatHour(FIRST_HOUR + hour);
/** The weekday of a day of the fair, for example Thu. The fair opens on a Wednesday. */
const dayName = (day: number): string => formatDay(day, (day + 2) % 7).split(', ')[1]!;

/** A time as seen from a day: the hour alone for the same day, with the weekday for any other. */
function timeText({ day, hour }: FaultTime, today: number, at = ''): string {
  if (day < 0) return W.before;
  if (hour >= FAIR_HOURS) return day === today ? W.tonight : fill(W.night, { day: dayName(day) });
  if (day === MONDAY && hour === 0) return fill(W.morning, { day: dayName(day) });
  return day === today ? `${at}${hourText(hour)}` : `${dayName(day)} ${at}${hourText(hour)}`;
}
/** The food stands of each zone by name, for the ones that a fault is about. */
type Stands = readonly (readonly { name: string }[])[];
/** What a crew needs to know: the thing in a few words. */
const shortOf = (f: FaultView, stands: Stands): string => fill(words.kinds[f.kind].short, { place: placeOf(f, stands) });
const money = (dollars: number, exact: boolean): string => formatMoney(exact ? dollars : Math.round(dollars / STEP) * STEP);
/** Dollars that the list cost in the last hour played. */
const lately = (b: FaultBoard): number => b.faults.reduce((n, f) => n + f.lately, 0);

/** Whether something is damage of a night that is open, or that a crew has fixed in the course of this day. */
const nightWork = (f: FaultView, day: number): boolean => f.overnight === true && (open(f) || (f.done.day === day && f.done.hour > 0));

/** Whether the list matters on a board's day: from opening day to the check on Friday, over the weekend while something is still open, and after it on a day with damage found overnight. */
export const matters = (b: FaultBoard): boolean => b.day <= FRIDAY || (b.day < MONDAY ? b.faults.some(open) : b.faults.some((f) => nightWork(f, b.day)));

/**
 * What came of the check on Friday morning, or null before it. The simulation counts everything, also what nobody has met yet. Should such a thing ever
 * be the only one left, this says nothing until it has turned up. Damage found overnight is not in that count, so it does not speak here either.
 */
export function verdictOf(b: FaultBoard): 'clean' | 'left' | null {
  return b.clean ? 'clean' : b.clean === false && b.faults.some((f) => !f.overnight && (open(f) || f.done.day >= FRIDAY)) ? 'left' : null;
}

/** Whether an order can do something as the board stands. */
export function canOrder(o: FaultOrder, b: FaultBoard | null): boolean {
  if (!b || b.hour >= FAIR_HOURS) return false;
  if (o.kind === 'overtime') return b.overtime.can && b.overtime.booked !== o.on;
  const f = b.faults[o.place];
  if (!f) return false;
  return o.how === 'callIn' ? b.callIn.can.includes(f.id) : !b.weekend && f.state === 'waiting' && b.crews.some((c) => c.trade === f.trade);
}

/** Orders about the list as the simulation takes them, for the hour that is about to be played. An order that can do nothing is left out. Undefined with none. */
export function coreOrders(orders: readonly FaultOrder[], state: DayState): FaultOrders | undefined {
  let out: FaultOrders | undefined;
  for (const o of orders) {
    const b = boardOf(state, out);
    if (!canOrder(o, b)) continue;
    if (o.kind === 'overtime') { out = { ...out, overtime: o.on }; continue; }
    const f = b!.faults[o.place]!;
    if (o.how === 'callIn') { out = { ...out, callIn: [...(out?.callIn ?? []), f.id] }; continue; }
    // Next in line means behind whatever the crews of its trade are on by now.
    const ahead = o.how === 'next' ? b!.faults.filter((x) => x.state === 'working' && x.trade === f.trade).map((x) => x.id) : [], front = [...ahead, f.id];
    out = { ...out, send: [...front, ...(out?.send ?? []).filter((id) => !front.includes(id))] };
  }
  return out;
}

/** What an order costs. Overtime is paid at closing time, and only if something is still open. */
export const faultCost = (o: FaultOrder): number => (o.kind === 'overtime' ? (o.on ? S.overtime.price : 0) : o.how === 'callIn' ? S.callIn : 0);

/** What an order is about. Two with the same key are for the same thing. */
export const faultKey = (o: FaultOrder): string => (o.kind === 'overtime' ? 'overtime' : `fix-${o.place}`);

/** The key of the words for an order: the inspector is one person and no crew. */
const wordFor = <K extends 'now' | 'next' | 'callIn'>(how: K, f: FaultView): K | 'nowInspector' => (how === 'now' && f.trade === 'inspector' ? 'nowInspector' : how);

/** An order in a few plain words. */
export function faultWords(o: FaultOrder, b: FaultBoard | null, stands: Stands = STANDS_IN): string {
  if (o.kind === 'overtime') return words.orders[o.on ? 'on' : 'off'];
  const f = b?.faults[o.place];
  return f ? fill(words.orders[wordFor(o.how, f)], { short: shortOf(f, stands) }) : '';
}

/** One thing on the list, in words. */
export interface FixItem {
  /** Its place on the list, from 0. */
  place: number; open: boolean;
  title: string; where: string; met: string;
  /** What it does while it is open. */
  does: string;
  /** What is happening to it, and when it will be done. */
  state: string;
  cost: string;
  /** The orders it can be given, with the words for their buttons. */
  actions: { order: FaultOrder; label: string }[];
}

/** Everything the panel shows, as words. */
export interface FixList {
  /** What to say while the list is empty. */
  empty: string | null;
  /** How many things are open. */
  count: number;
  /** What happens to what is left on Friday, or that it is the weekend. */
  note: string | null;
  items: FixItem[];
  crews: { name: string; job: string }[];
  crewNote: string | null;
  overtime: { text: string; order: FaultOrder; label: string } | null;
  spent: { label: string; text: string }[];
  verdict: string | null;
}

/** The words for a thing on the list. A ride or a restroom that was damaged overnight has some of its own. */
const wordsOf = (f: FaultView): (typeof words.kinds)[FaultView['kind']] => ({ ...words.kinds[f.kind], ...(f.overnight && f.kind in words.overnight ? words.overnight[f.kind as keyof typeof words.overnight] : {}) });

function stateText(f: FaultView, b: FaultBoard): string {
  const K = wordsOf(f), done = timeText(f.done, b.day), by = fill(W.doneBy, { time: done });
  if (f.state === 'done') return fill(W.done, { end: K.end, time: timeText(f.done, b.day, 'at ') });
  if (f.state === 'called') return fill(W.called, { time: done });
  if (f.state === 'alone' || f.trade === null) return fill(K.still, { time: done });
  if (f.done.day >= T.calendar.seasonDays) return `${K.still} ${W.never}`;
  if (b.weekend || (b.day < MONDAY && f.done.day >= MONDAY)) return `${K.still} ${W.monday}`;
  return `${b.hour >= FAIR_HOURS ? K.still : f.state === 'working' ? words.on[f.trade] : words.line[f.trade]} ${by}`;
}

function costText(f: FaultView): string {
  const { exact } = words.kinds[f.kind], about = exact ? '' : W.about, values = { about, cost: money(f.cost, exact), lately: money(f.lately, exact) };
  // The repairs of what was damaged overnight are paid for by the time it is on the list.
  if (Math.round(f.cost) === 0) return open(f) && !f.overnight ? W.noCost : '';
  return fill(open(f) && Math.round(f.lately) > 0 ? W.cost : W.costOver, values);
}

/** Whether a thing is already the first in line for its crew. */
const isNext = (f: FaultView, b: FaultBoard): boolean => !b.faults.some((x) => x !== f && x.state === 'waiting' && x.trade === f.trade && (x.done.day - f.done.day || x.done.hour - f.done.hour) < 0);

function itemOf(f: FaultView, place: number, b: FaultBoard, stands: Stands): FixItem {
  const K = wordsOf(f), at = f.kind === 'noshow' ? DEPARTMENT_LABELS[f.dept ?? 'gate'] : `${fill('{Place}', { place: placeOf(f, stands) })}${f.zone === null ? '' : `, ${ZONE_LABELS[f.zone]}`}`;
  const numbers = { share: formatPercent(S.short), cover: formatMoney(S.cover), portables: formatMoney(S.portables), unpaid: formatCount(S.unpaid), row: formatPercent(S.row) };
  return {
    place, open: open(f), title: K.title, where: at,
    met: f.overnight && f.showed ? fill(W.found, { time: f.showed.day === b.day ? W.thisMorning : fill(W.morning, { day: dayName(f.showed.day) }) }) : f.showed ? fill(W.met, { time: timeText(f.showed, b.day, 'at ') }) : W.early, does: fill(K.does, numbers), state: stateText(f, b), cost: costText(f),
    actions: (['now', 'next', 'callIn'] as const).filter((how) => how !== 'next' || !isNext(f, b)).map((how) => ({ order: { kind: 'fix', how, place } as FaultOrder, label: words.actions[wordFor(how, f)] })).filter((a) => canOrder(a.order, b)),
  };
}

/** The crews by name, with what each works on in the coming hour. */
function crewsOf(b: FaultBoard, stands: Stands): FixList['crews'] {
  return b.crews.map(({ trade, crew, fault }) => {
    const f = b.faults.find((x) => x.id === fault), many = b.crews.filter((c) => c.trade === trade).length > 1;
    return { name: `${words.crews[trade]}${many ? ` ${crew + 1}` : ''}`, job: f ? shortOf(f, stands) : W.free };
  });
}

/** What the season has paid for the list so far, by what for, with the total. Empty while nothing is paid. */
function spentOf(b: FaultBoard): FixList['spent'] {
  const rows = (Object.keys(words.spent) as (keyof FaultBoard['spent'])[]).filter((k) => Math.round(b.spent[k]) > 0).map((k) => ({ label: words.spent[k], amount: b.spent[k] }));
  return rows.length === 0 ? [] : [...rows, { label: W.total, amount: rows.reduce((n, r) => n + r.amount, 0) }].map((r) => ({ label: r.label, text: formatMoney(r.amount) }));
}

/** The list in words, from what the simulation says the player may know. What is open stands first. `stands` are the food stands of the fair by zone. */
export function listOf(b: FaultBoard, stands: Stands = STANDS_IN): FixList {
  // The first days are over by Monday, and then only what the nights have damaged is left. Each thing keeps its place, which the orders go by.
  const items = b.faults.flatMap((f, place) => (b.day < MONDAY || nightWork(f, b.day) ? [itemOf(f, place, b, stands)] : [])), count = items.filter((i) => i.open).length, over = b.hour >= FAIR_HOURS, { booked, hours, price } = b.overtime, numbers = { hours: formatCount(hours), price: formatMoney(price) };
  const order: FaultOrder = { kind: 'overtime', on: !booked }, verdict = b.day < MONDAY ? verdictOf(b) : null;
  return {
    empty: items.length === 0 ? W.empty : null, count,
    note: count === 0 ? null : b.weekend ? W.weekend : b.day < FRIDAY ? fill(W.friday, { time: hourText(0) }) : null,
    items: [...items.filter((i) => i.open), ...items.filter((i) => !i.open)],
    crews: over || b.weekend ? [] : crewsOf(b, stands),
    crewNote: !over || b.weekend ? null : b.day === 0 && booked ? fill(W.homeLate, numbers) : W.home,
    overtime: (b.faults.some((f) => open(f) && f.trade !== null) || booked) && canOrder(order, b) ? { text: fill(booked ? W.overtimeBooked : W.overtimeNote, numbers), order, label: words.actions[booked ? 'off' : 'on'] } : null,
    spent: spentOf(b),
    verdict: verdict && fill(W[verdict], { points: formatNumber(verdict === 'clean' ? S.clean.points : S.weekend.points) }),
  };
}
const formatNumber = (n: number): string => (n === 0.5 ? 'half a' : String(n));

/** What an order would do, for the player to read before giving it. */
export interface Preview { title: string; price: string; lines: string[] }

/** Looks ahead with the simulation's own rules at what an order would change, on top of the orders already waiting. The day is left alone. */
export function previewOf(state: DayState, waiting: readonly FaultOrder[], o: FaultOrder, stands: Stands = STANDS_IN): Preview {
  const others = waiting.filter((w) => faultKey(w) !== faultKey(o)), b = boardOf(state, coreOrders(others, state))!, then = boardOf(state, coreOrders([...others, o], state))!, time = (t: FaultTime): string => timeText(t, b.day);
  const cost = faultCost(o), at = 'place' in o ? o.place : -1, f = b.faults[at], next = then.faults[at];
  const lines = [fill(SAY.holds, { time: hourText(b.hour) })], differs = (i: number): boolean => { const x = b.faults[i]!.done, y = then.faults[i]!.done; return x.day !== y.day || x.hour !== y.hour; };
  if (o.kind === 'overtime') {
    lines.push(fill(o.on ? SAY.on : SAY.off, { hours: formatCount(S.overtime.hours) }));
    if (o.on && !b.faults.some((_, i) => differs(i))) lines.push(SAY.onSame);
  } else if (o.how === 'callIn') {
    // The agency is still paid for the hour in which the people are on their way.
    const saved = f!.lately * Math.max(0, state.now.closeHour - b.hour - 1);
    lines.push(fill(SAY.callIn, { time: time(next!.done) }), saved < 1 ? SAY.savesNone : fill(SAY.saves, { saved: formatMoney(saved), than: saved > cost ? SAY.more : SAY.less }));
  } else lines.push(f!.trade === 'inspector' ? SAY[`${o.how}Inspector`] : SAY[o.how], fill(differs(at) ? SAY.doneBy : SAY.same, { time: time(next!.done), was: time(f!.done) }));
  b.faults.forEach((x, i) => { if (i !== at && differs(i)) lines.push(fill(SAY.moved, { short: shortOf(x, stands), time: time(then.faults[i]!.done), was: time(x.done) })); });
  return { title: faultWords(o, b, stands), price: cost > 0 ? `${CHANGE_LABELS.costs} ${formatMoney(cost)}` : CHANGE_LABELS.free, lines };
}

/** What can be paid for before the gates open on day one, in words. */
export interface Offers { title: string; inspection: { title: string; price: string; buys: string; not: string; booked: boolean; label: string }; walk: { title: string; from: string; buys: string } }

/** The choices before the gates open, or null when the shakedown is not in the rules. */
export function offersOf(state: DayState, booked: boolean): Offers | null {
  const board = faultBoard(state);
  if (!board) return null;
  return {
    title: W['before-title'],
    inspection: {
      ...inspectionText(board.inspection.price), not: booked ? W.inspected : W.inspectionNot, booked, label: booked ? W.unbook : W.book,
    },
    walk: walkText(),
  };
}

/** What to tell of an hour: what guests met and what was fixed, and what the list cost. The morning has told of damage found overnight already. Null for either with nothing to tell. */
export function newsOf(before: FaultBoard, after: FaultBoard, stands: Stands = STANDS_IN): { said: string | null; cost: string | null } {
  const story = words.story, met = after.faults.filter((f) => !f.overnight && !before.faults.some((x) => x.id === f.id)), done = after.faults.filter((f) => !open(f) && before.faults.some((x) => x.id === f.id && open(x)));
  const say = (f: FaultView, key: 'news' | 'fixed'): string => fill(wordsOf(f)[key], { place: placeOf(f, stands) }), cost = Math.round(lately(after) / STEP) * STEP;
  const said = [
    met.length > 0 && fill(met.length > 1 ? story.many : story.one, { count: formatCount(met.length), news: say(met[0]!, 'news') }),
    done.length > 0 && (done.length > 1 ? fill(story.fixed, { count: formatCount(done.length) }) : say(done[0]!, 'fixed')),
  ].filter((s) => typeof s === 'string').join(' ');
  return { said: said || null, cost: cost > 0 ? fill(story.cost, { cost: formatMoney(cost) }) : null };
}

