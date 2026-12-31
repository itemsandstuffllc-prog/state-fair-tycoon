import { gamesShare } from '@sim/core/games.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { CostLines, DayContext, DayResult, SatisfactionLine, SeasonResult } from '@sim/core/types.ts';
import { formatCount, formatHour, formatMoney } from './format.ts';
import { COST_LABELS, INCIDENT_LABELS, MORNING_COST_LABEL, NIGHT_COST_LABEL, SATISFACTION_LABELS, WEATHER_LABELS, ZONE_LABELS, foundText } from './labels.ts';
import type { PlayedDay } from './season-run.ts';

/** A line of money with the name shown beside it. */
export interface MoneyLine { label: string; amount: number }

/** The sum of some money lines. */
export function total(lines: readonly MoneyLine[]): number {
  return lines.reduce((sum, line) => sum + line.amount, 0);
}

/** What the fair earned on a day. The first five lines are the main ones and come in a fixed order. */
export function dayIncome(day: DayResult): MoneyLine[] {
  return [
    { label: 'Gate', amount: day.gate },
    { label: 'Parking', amount: day.parking },
    { label: 'Food', amount: day.foodCommission },
    { label: 'Rides', amount: day.rides * TUNABLES.midway.fairShare },
    { label: 'Concerts', amount: day.concertRevenue },
    { label: 'Rain gear', amount: day.rainGear * TUNABLES.weather.rainGearShare },
    { label: "The fair's own stands", amount: day.ownSales },
    { label: 'Chairlift', amount: day.grounds?.chairlift?.sales ?? 0 },
    { label: 'Dairy counter', amount: day.grounds?.dairy?.sales ?? 0 },
    { label: 'Game stalls', amount: gamesShare(day.games ?? []) },
  ];
}

/** What the day itself cost. Season costs such as wages and insurance are not part of a day. */
export function dayCosts(day: DayResult): MoneyLine[] {
  return [
    { label: 'Security', amount: day.securityCost },
    { label: 'Concerts', amount: day.concertCost },
    { label: 'Cleaning and utilities', amount: day.variableCost },
    { label: 'Park and ride buses', amount: day.busCost },
    { label: 'Cooling stations', amount: day.coolingCost },
    { label: 'Teen evening event', amount: day.activityCost },
    { label: 'Heat illness', amount: day.heatCost },
    { label: 'Trouble', amount: day.incidentCost },
    { label: "The fair's own stands", amount: day.ownCost },
    { label: 'Closing show', amount: day.showCost },
    { label: 'Theme day', amount: day.themeCost },
    { label: 'Parade', amount: day.extras?.paradeCost ?? 0 },
    { label: 'Restroom attendants', amount: day.grounds?.restrooms?.attendantCost ?? 0 },
    { label: 'Chairlift crew', amount: day.grounds?.chairlift?.crewCost ?? 0 },
    { label: 'Dairy counter', amount: day.grounds?.dairy?.cost ?? 0 },
    // Once opening week is over, portable units for a restroom that was damaged overnight are all that the list still costs.
    { label: day.day < TUNABLES.shakedown.monday ? 'Opening week repairs' : 'Portable restrooms', amount: day.shakedown?.cost ?? 0 },
    { label: NIGHT_COST_LABEL, amount: nightBills(day) },
  ];
}

/** What the fair pays for what was found the morning after a day. The simulation books it on the day itself. */
const nightBills = (day: DayResult): number => (day.overnight?.finds ?? []).reduce((sum, f) => sum + f.cost, 0);

/** A day as it stands at closing time, when nobody knows yet what the next morning will find. The grounds page shows no other. */
export function beforeMorning(day: DayResult): DayResult {
  const { overnight: _, ...rest } = day;
  return { ...rest, contribution: day.contribution + nightBills(day) };
}

/** What was found on the morning after the last of some days and what the fair paid for it, in dollars. 0 after a quiet night, and before the first day is over. */
export const morningBill = (days: readonly DayResult[]): number => { const last = days.at(-1); return last ? nightBills(last) : 0; };

/** What a day cost as its report has it. On the grounds the bill for what its morning found is a line of its own. */
export function reportCosts({ result, bill }: Pick<PlayedDay, 'result' | 'bill'>): MoneyLine[] {
  return [...dayCosts(result), ...(bill ? [{ label: MORNING_COST_LABEL, amount: bill }] : [])];
}

/** What a day left the fair as its report has it, after the bill for what its morning found. */
export const reportNet = ({ result, bill = 0 }: Pick<PlayedDay, 'result' | 'bill'>): number => result.contribution - bill;

/** Everything a season cost, line by line. What was found in the mornings has a line of its own, which the simulation books with the trouble of the evenings. */
export function seasonCosts({ costs, nights }: Pick<SeasonResult, 'costs' | 'nights'>): MoneyLine[] {
  const found = nights?.cost ?? 0;
  return [...(Object.entries(costs) as [keyof CostLines, number][]).map(([k, amount]) => ({ label: COST_LABELS[k], amount: k === 'incidents' ? amount - found : amount })), { label: NIGHT_COST_LABEL, amount: found }];
}

/** How opening week went, for the season page: what turned up, what was dealt with before the weekend, whether the list was clear on Friday and what was paid. */
export function openingLine({ faults, clean, spent }: NonNullable<SeasonResult['shakedown']>): string {
  // What nobody ever met is left out here too, and so is what was damaged overnight, with the portable units it took: that is no part of the opening list.
  const nights = faults.filter((f) => f.overnight && f.kind === 'water').reduce((sum, f) => sum + f.cost, 0);
  const met = faults.filter((f) => !f.overnight && (f.shown || f.known)), all = met.length, done = met.filter((f) => f.fixed && f.fixed.day < TUNABLES.shakedown.friday).length;
  const dealt = all === 1 ? `it was ${done ? '' : 'not '}dealt with` : done === 0 ? 'none of them was dealt with' : `${done === all ? 'all' : formatCount(done)} of them were dealt with`;
  return `Opening week: ${all === 0 ? 'nothing turned up' : `${formatCount(all)} ${all === 1 ? 'thing' : 'things'} turned up, and ${dealt.replace(/^1 of them were/, '1 of them was')} before Friday`}. The list was ${clean ? '' : 'not '}clear on Friday. Repairs, stand-ins and checks cost ${formatMoney(Object.values(spent).reduce((a, b) => a + b, 0) - nights)}.`;
}

/** The parts of the day's satisfaction score, largest first. Parts that round to zero are left out. */
export function satisfactionItems(day: DayResult): { label: string; points: number }[] {
  return Object.entries(day.satisfactionLines)
    .map(([key, points]) => ({ label: SATISFACTION_LABELS[key as SatisfactionLine], points }))
    .filter((item) => Math.abs(item.points) >= 0.05)
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points));
}

/** The clock time of one of the simulation's hour indexes. */
const clock = (hour: number): string => formatHour(TUNABLES.calendar.firstHour + hour);

/** The day's weather in a few words, with the hours of any storm. */
export function weatherText(context: DayContext): string {
  if (context.weather !== 'storm') return WEATHER_LABELS[context.weather];
  return `${context.washout ? 'Washout' : WEATHER_LABELS.storm}, ${clock(context.stormFrom)} to ${clock(context.stormTo)}`;
}

/** What happened that night, as short sentences. Trouble comes first, and what the next morning found comes last. A calm evening with a find to follow is called calm before closing only, so that the two do not read as a contradiction. */
export function nightNotes({ result, accident, found }: PlayedDay): string[] {
  const notes: string[] = [];
  if (accident === 'today') notes.push('A serious ride accident.');
  if (accident === 'yesterday') notes.push("Rides stayed shut after yesterday's accident.");
  for (const i of result.incidents) notes.push(`${clock(i.hour)}: ${INCIDENT_LABELS[i.kind]}, ${ZONE_LABELS[i.zone]}, ${formatMoney(i.cost)}.`);
  if (result.incidents.length === 0) notes.push(found.length > 0 ? 'No trouble before closing.' : 'No trouble.');
  const peak = Math.max(...result.peakTension);
  notes.push(`Tension peaked at ${formatCount(peak)} of 100, ${ZONE_LABELS[result.peakTension.indexOf(peak)]}.`);
  if (result.hallGuests > 0) notes.push(`${formatCount(result.hallGuests)} at the concert.`);
  if (result.show === 'on') notes.push('The closing show went up.');
  if (result.show === 'cancelled') notes.push('The closing show was cancelled.');
  return [...notes, ...found.map(foundText)];
}
