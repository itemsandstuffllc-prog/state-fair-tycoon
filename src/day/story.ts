import type { ShowState } from '@sim/core/events.ts';
import type { DayContext, Incident, ShowKind } from '@sim/core/types.ts';
import { TUNABLES as T } from '@sim/tunables.ts';
import { formatCount } from '../format.ts';
import { SHOW_NEWS, TROUBLE_LABELS, ZONE_LABELS } from '../labels.ts';
import type { Given } from './orders.ts';
import type { Reading } from './readings.ts';
import { DAY } from './settings.ts';
import type { CalledOff } from './show.ts';
import { effectWords } from './weather-effects.ts';
import type { Effects } from './weather-effects.ts';

/** What happened in an hour, as far as the story needs it. */
export interface HourFacts {
  reading: Reading; before: Reading | null;
  weather: Pick<DayContext, 'weather' | 'stormFrom' | 'stormTo'>;
  /** People with a seat at tonight's concert, 0 with none. */
  concert: number;
  show: ShowState;
  /** The closing show that is booked, and what called it off if anything did. */
  kind: ShowKind; off: CalledOff | null;
  /** The hour the grounds close, 14 is 23:00. */
  closeHour: number;
  /** Orders of the player that took hold in this hour. */
  changes?: readonly Given[];
  /** Trouble in this hour. */
  incidents: readonly Incident[];
  /** What guests met and what was fixed on the list of opening week, and what the list cost. */
  news?: { said: string | null; cost: string | null } | null;
  /** What the weather did to this hour, if anything. */
  effects?: Effects | null;
}

const NIGHT = T.calendar.nightStart, HEAT = T.weather.hotShiftHours;

/** What the weather did to an hour, or nothing worth saying. */
function weatherLine(hour: number, { weather, stormFrom, stormTo }: HourFacts['weather'], effects?: Effects | null): string | null {
  if (effects && (weather === 'hot' || weather === 'rain' || weather === 'storm')) {
    const said = effectWords(effects, weather, { hour, heat: hour >= HEAT[0] && hour < HEAT[1], barns: hour < T.calendar.exhibitsClose, begins: hour === stormFrom });
    if (said) return said;
  }
  if (weather === 'storm') {
    if (hour === stormFrom) return 'A storm hit. Rides and outdoor stands are shut, and many guests went home.';
    if (hour > stormFrom && hour < stormTo) return 'The storm is still here. Nobody new comes in, and guests wait in the halls and barns.';
    return hour === stormTo ? 'The storm has passed. The gates, rides and outdoor stands are open again.' : null;
  }
  if (weather === 'hot') {
    if (hour === HEAT[0]) return 'The heat is building. Some guests put off coming until it cools.';
    if (hour > HEAT[0] && hour < HEAT[1]) return hour % 2 ? 'It is hot. Guests rest in the shade, buy cold drinks and leave sooner.' : 'The heat sends some guests indoors, and fewer come in.';
    return hour === HEAT[1] ? 'The heat is easing, and more guests come in.' : null;
  }
  if (weather === 'rain') return hour % 2 ? `Rain sends guests into the ${hour < T.calendar.exhibitsClose ? 'barns and halls' : 'halls'}. Outdoor stands sell less.` : 'Rain keeps guests off the rides.';
  return null;
}

/** The rush in an hour, with the longest food line if there is a real one. */
function rushLine({ hour, lines }: Reading): string | null {
  if (T.appetite[1][hour]! < DAY.rush) return null;
  const longest = lines.find((l) => l.food && l.minutes >= DAY.lines.long), name = hour < NIGHT - 2 ? 'lunch' : 'dinner';
  return `The ${name} rush is on.${longest ? ` The longest food line is ${formatCount(longest.minutes)} minutes.` : ''}`;
}

/** How the crowd moved, for an hour with nothing bigger to tell. */
function crowdLine({ guests, arrivals }: Reading, before: Reading | null): string {
  const change = guests - (before?.guests ?? 0);
  if (change > arrivals * 0.25) return `${formatCount(arrivals)} guests came in, more than went home.`;
  return change > 0 ? 'About as many guests came in as went home.' : 'More guests are going home than coming in.';
}

/** What the player did, for the hour it took hold. */
function changeLine({ changes = [] }: HourFacts): string | null {
  const first = changes[0];
  if (!first) return null;
  return changes.length === 1 ? `You made a change. ${first.words}.` : `You made ${formatCount(changes.length)} changes. The first: ${first.words}.`;
}

/** What the hour of the closing show tells of it, or nothing in any other hour or on a night without one. */
function showLine({ reading, show, kind, off }: HourFacts): string | null {
  if (reading.hour !== T.show.hour || show === 'none' || kind === 'none') return null;
  return show === 'on' ? SHOW_NEWS.on[kind] : off && SHOW_NEWS.off[off];
}

/** One or two plain sentences on what moved the numbers in an hour, the weightiest first. In the hour of the closing show a third one tells of it when bigger news has taken the first two. */
export function storyOf(f: HourFacts): string[] {
  const { reading, before } = f, { hour, moods } = reading;
  const closing = showLine(f);
  if (hour >= f.closeHour) return ['The grounds are closed for the night.', ...(closing && f.show === 'cancelled' ? [closing] : [])];
  const worst = moods ? (['tense', 'restless'] as const).map((m) => ({ m, zone: moods.indexOf(m) })).find((x) => x.zone >= 0) : undefined;
  const weather = weatherLine(hour, f.weather, f.effects), told = f.effects ? weather : null;
  const said: (string | null | false | undefined)[] = [
    ...f.incidents.map((i) => `${TROUBLE_LABELS[i.kind]} ${ZONE_LABELS[i.zone]}.`),
    changeLine(f),
    f.news?.said,
    worst && (worst.m === 'tense' ? `${ZONE_LABELS[worst.zone]} is tense. More officers there would help.` : `${ZONE_LABELS[worst.zone]} is getting restless.`),
    hour === 0 && `The gates opened, and ${formatCount(reading.arrivals)} guests come in this hour.`,
    f.weather.weather === 'storm' && weather,
    closing,
    hour === NIGHT && f.concert > 0 && `The concert opened its doors to ${formatCount(f.concert)} people. Its tickets and its bill are counted now.`,
    rushLine(reading),
    f.weather.weather !== 'storm' && weather,
    hour === T.calendar.exhibitsClose && 'The barns and exhibits closed for the night.',
    hour === T.calendar.hours - 1 && 'It is the last hour before closing.',
    hour > 0 && crowdLine(reading, before),
  ];
  const lines = said.filter((s): s is string => typeof s === 'string');
  let two = lines.slice(0, 2);
  // When the weather moved the numbers, one of the two says so, whatever else went on. News of the list comes before even that.
  for (const must of [told, f.news?.said]) if (must && !two.includes(must)) two = [two[0]!, must];
  // The gates open first, and then guests find out what is not ready.
  if (hour === 0 && two[0] === f.news?.said) two.reverse();
  const all = withCost(two, f.news?.cost ?? null);
  return closing && !two.includes(closing) ? [...all, closing] : all;
}

/** Adds what the list cost to the last of two lines that has room for it. */
function withCost(lines: string[], cost: string | null): string[] {
  const at = cost ? lines.findLastIndex((l) => l.length + cost.length + 1 < DAY.longestLine) : -1;
  return at < 0 ? lines : lines.map((l, i) => (i === at ? `${l} ${cost}` : l));
}
