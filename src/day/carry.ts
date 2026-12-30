import { advanceHour, dayOver, playThrough } from '@sim/core/day.ts';
import type { DayState, Department } from '@sim/core/day.ts';
import { openDay } from '@sim/core/season.ts';
import type { SeasonState } from '@sim/core/season.ts';
import type { FairState, Policy } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount, formatMoney } from '../format.ts';
import { CARRY_LABELS as W, DEPARTMENT_LABELS, ZONE_LABELS, listed } from '../labels.ts';
import type { KeptOrder } from './faults.ts';
import { queued, standing, toChange } from './orders.ts';
import type { Given, Order } from './orders.ts';

// What one day hands to the next beside the simulation's own books. Staff and crews stay where the player left them. Officers carry over as so many
// more or fewer than planned, since the plan has more of them at weekends. Everything else a player can change is for one day in the simulation's own rules: each
// morning it opens every zone and takes the closing hour, the buses and the cooling places from the plan, and so does this.

/** What the player has changed about people. Null, or 0 for officers, means that the plan of the day holds. */
export interface Stand {
  /** Officers by zone, as whole officers more than the day's plan or, below zero, fewer. */
  officers: readonly number[];
  /** Staff by department, in the simulation's own shares of a full shift. */
  staff: Readonly<Record<Department, number>> | null;
  /** Crew by chairlift station. Its plan is the same every day. */
  crew: readonly (number | null)[];
}

/** Everybody where the plan has them. */
export const AS_PLANNED: Stand = { officers: ZONE_LABELS.map(() => 0), staff: null, crew: [null, null] };

/** Where people stand after some orders have taken hold. `state` is the day by then. */
export function standAfter(stand: Stand, orders: readonly Order[], state: DayState): Stand {
  const officers = [...stand.officers], crew = [...stand.crew];
  let { staff } = stand;
  for (const o of orders) {
    if (o.kind === 'officers') officers[o.zone] = o.to - Math.round(state.inputs.officers[o.zone]!);
    else if (o.kind === 'crew') crew[o.station] = o.to;
    else if (o.kind === 'staff') staff = { ...state.now.staff };
  }
  return { officers, staff, crew };
}

/** What was damaged overnight, as something the player knows of at 9:00. The simulation shows it in the first hour, but the morning has told of it by then, so the list has it and takes orders for it. Nothing else that waits to turn up is touched. */
const withDamage = (now: DayState['now'], day: number): DayState['now'] => (now.shake ? { ...now, shake: { ...now.shake, faults: now.shake.faults.map((f) => (f.overnight && f.day <= day ? { ...f, shown: true } : f)) } } : now);

/** Opens the next day of a season at 9:00 with the player's changes to people still in place, and with the damage of the night on the list. The simulation sees no difference to a manager who sends them there as the gates open. */
export function openAt(opening: FairState, policy: Policy, season: SeasonState, stand: Stand): DayState {
  const { inputs, now: opened } = openDay(opening, policy, season), now = withDamage(opened, inputs.ctx.day), lift = now.grounds?.chairlift;
  return {
    inputs,
    now: {
      ...now, officers: now.officers.map((n, z) => Math.max(0, n + stand.officers[z]!)), staff: { ...(stand.staff ?? now.staff) },
      ...(lift ? { grounds: { ...now.grounds!, chairlift: { ...lift, crew: lift.crew.map((n, k) => stand.crew[k] ?? n) } } } : {}),
    },
  };
}

/** Plays the next day of a season through with the orders that were given on it. Gives the finished day, and where people stand at its end. Orders of other days are passed over. */
export function playDay(opening: FairState, policy: Policy, season: SeasonState, stand: Stand, orders: readonly KeptOrder[]): { state: DayState; stand: Stand } {
  let state = openAt(opening, policy, season, stand), left = orders.filter((o) => o.day === season.days.length);
  while (left.length > 0 && !dayOver(state)) {
    const { hour } = state.now, queue = left.filter((o) => o.hour === hour).reduce<Given[]>((q, o) => queued(q, o.order, state) ?? q, []).map((g) => g.order);
    state = advanceHour(state, queue.length > 0 ? toChange(queue, state) : undefined);
    stand = standAfter(stand, queue, state);
    left = left.filter((o) => o.hour > hour);
  }
  return { state: dayOver(state) ? state : playThrough(state), stand };
}

/** What carries over into a morning, in a few short lines: where people stand, what the officers cost tonight, and which of yesterday's orders ended with the day. `state` is the day at 9:00. */
export function carriedWords(stand: Stand, state: DayState, yesterday: readonly Order[]): string[] {
  const now = standing(state), { officers: plan } = state.inputs, lines: string[] = [];
  if (stand.staff) lines.push(`${W.staff}: ${(Object.keys(DEPARTMENT_LABELS) as Department[]).map((d) => `${DEPARTMENT_LABELS[d].toLowerCase()} ${formatCount(now.staff[d])}`).join(', ')}.`);
  const stations = stand.crew.flatMap((n, k) => (n === null || !now.crew ? [] : [`${ZONE_LABELS[now.stations[k]!]!} ${formatCount(n)}`]));
  if (stations.length > 0) lines.push(`${W.crew}: ${stations.join(', ')}.`);
  // Fewer than planned can only go down to none, so this counts what the change comes to today.
  const zones = now.officers.map((n, zone) => ({ zone, n, by: Math.round(n - plan[zone]!) })).filter((x) => x.by !== 0);
  if (zones.length > 0) {
    const cost = T.security.hourlyRate * zones.reduce((sum, { zone, n }) => sum + n - plan[zone]!, 0) * Math.max(0, now.closeHour - T.calendar.nightStart);
    const said = zones.map(({ zone, n, by }, i) => `${ZONE_LABELS[zone]}: ${formatCount(Math.abs(by))} ${by > 0 ? W.more : W.fewer}${i === 0 ? ` ${Math.abs(by) === 1 ? W.officer : W.officers}` : ''}, ${formatCount(n)} ${W.tonight}.`);
    lines.push([...said, ...(Math.round(cost) === 0 ? [] : [`${cost > 0 ? W.costs : W.saves} ${formatMoney(Math.abs(cost))} ${W.tonight}.`])].join(' '));
  }
  const ended = (Object.keys(W.ended) as (keyof typeof W.ended)[]).filter((kind) => yesterday.some((o) => o.kind === kind)).map((kind) => W.ended[kind]);
  return ended.length > 0 ? [...lines, `${W.yesterday} ${listed(ended)} ${W.over}`] : lines;
}
