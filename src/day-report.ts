import { TUNABLES } from '@sim/tunables.ts';
import type { DayContext, DayResult, SatisfactionLine } from '@sim/core/types.ts';
import { formatCount, formatHour, formatMoney } from './format.ts';
import { INCIDENT_LABELS, SATISFACTION_LABELS, WEATHER_LABELS, ZONE_LABELS } from './labels.ts';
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
    { label: 'Late activity', amount: day.activityCost },
    { label: 'Heat illness', amount: day.heatCost },
    { label: 'Trouble', amount: day.incidentCost },
    { label: "The fair's own stands", amount: day.ownCost },
    { label: 'Closing show', amount: day.showCost },
    { label: 'Theme day', amount: day.themeCost },
    { label: 'Restroom attendants', amount: day.grounds?.restrooms?.attendantCost ?? 0 },
    { label: 'Chairlift crew', amount: day.grounds?.chairlift?.crewCost ?? 0 },
    { label: 'Dairy counter', amount: day.grounds?.dairy?.cost ?? 0 },
  ];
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

/** What happened that night, as short sentences. Trouble comes first. */
export function nightNotes({ result, accident }: PlayedDay): string[] {
  const notes: string[] = [];
  if (accident === 'today') notes.push('A serious ride accident.');
  if (accident === 'yesterday') notes.push("Rides stayed shut after yesterday's accident.");
  for (const i of result.incidents) notes.push(`${clock(i.hour)}: ${INCIDENT_LABELS[i.kind]}, ${ZONE_LABELS[i.zone]}, ${formatMoney(i.cost)}.`);
  if (result.incidents.length === 0) notes.push('No trouble.');
  const peak = Math.max(...result.peakTension);
  notes.push(`Tension peaked at ${formatCount(peak)} of 100, ${ZONE_LABELS[result.peakTension.indexOf(peak)]}.`);
  if (result.hallGuests > 0) notes.push(`${formatCount(result.hallGuests)} at the concert.`);
  if (result.show === 'on') notes.push('The closing show went up.');
  if (result.show === 'cancelled') notes.push('The closing show was cancelled.');
  return notes;
}
