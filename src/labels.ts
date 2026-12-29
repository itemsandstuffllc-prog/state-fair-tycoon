import type { Department } from '@sim/core/day.ts';
import type { BalanceSwitch, BalanceSwitches, CostLines, FaultLine, IncidentKind, RestroomLine, RevenueLines, SatisfactionLine, Weather } from '@sim/core/types.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { KeptOrder } from './day/faults.ts';
import { formatCount, formatDay, formatHour, formatMoney, formatPercent } from './format.ts';
import type { Deal, Scale } from './plan/facts.ts';
import type { Forecast, Idea } from './plan/forecast.ts';
import { PLAN } from './plan/plan.ts';
import type { Plan, PricePart, Prices } from './plan/plan.ts';
import type { LoanDelay } from './season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS } from './settings.ts';
import type { ManagerId } from './settings.ts';

// Plain words for the simulation's keys. The types make the build fail if the simulation adds a key that has no words here.

/** Names for the kinds of weather. */
export const WEATHER_LABELS: Record<Weather, string> = { fine: 'Fine', normal: 'Normal', hot: 'Hot', rain: 'Rain', storm: 'Storm' };

/** Names for the kinds of trouble, as they read in the middle of a sentence. */
export const INCIDENT_LABELS: Record<IncidentKind, string> = { vandalism: 'vandalism', brawl: 'fight', panic: 'crowd panic' };

/** Trouble as the start of a sentence that ends with the zone. */
export const TROUBLE_LABELS: Record<IncidentKind, string> = { vandalism: 'Something was broken in', brawl: 'A fight closed', panic: 'A crowd panic closed the grounds. It began in' };

/** The simulation's six zones, in its order. Plain descriptions, since its own names are placeholders. */
export const ZONE_LABELS: readonly string[] = ['Gate Plaza', 'Food Row', 'Midway', "Kids' Rides and Park", 'Barns and Exhibits', 'Concert Hall'];

/** Names for the lines of the satisfaction score. */
export const SATISFACTION_LABELS: Record<SatisfactionLine | RestroomLine | FaultLine, string> = {
  start: 'Starting score', landmarks: 'Landmarks', shows: 'Concerts', food: 'Food on offer', clean: 'Clean grounds', fineDay: 'Fine weather',
  extras: 'Extras', crowding: 'Crowding', gateQueue: 'Line at the gate', foodQueue: 'Food lines', litter: 'Litter', heat: 'Heat',
  price: 'Gate price', menuPrice: 'Menu prices', parkingPrice: 'Parking price', fullLots: 'Full parking lots', rides: 'Rides out of order',
  patrols: 'Too few day patrols', incidents: 'Trouble', busRide: 'Bus ride in', complaints: 'Complaints', shabby: 'Shabby grounds',
  halls: 'Exhibit halls', ownStands: "The fair's own stands", familyRides: 'Too few family rides', dealDay: 'Food deal day',
  show: 'Closing show', exitQueue: 'Traffic going home', rideQueue: 'Ride lines', restroomLines: 'Restroom lines',
  restroomCondition: 'Restroom condition', faults: 'Opening week faults',
};

/** Names for the season's income lines. */
export const REVENUE_LABELS: Record<keyof RevenueLines, string> = {
  gate: 'Gate', parking: 'Parking', foodCommission: 'Food commission', boothRent: 'Booth rent', rainGear: 'Rain gear', midwayShare: 'Share of rides',
  concerts: 'Concert tickets', sponsorship: 'Sponsors', rentals: 'Rentals', camping: 'Camping', rvFees: 'Vendor RV fees', ownStands: "The fair's own stands",
  chairlift: 'Chairlift', dairy: 'Dairy counter', extras: 'Projects, rides and rentals',
};

/** Names for the season's cost lines. */
export const COST_LABELS: Record<keyof CostLines, string> = {
  wages: 'Wages', security: 'Security', sanitation: 'Cleaning', entertainment: 'Concerts and stages', buses: 'Park and ride buses', utilities: 'Utilities',
  marketing: 'Marketing', insurance: 'Insurance', overhead: 'Overhead', premiums: 'Livestock prizes', cooling: 'Cooling stations', policies: 'Safety rules',
  incidents: 'Trouble and heat illness', parcelUpkeep: 'Land upkeep', ownStands: "The fair's own stands", show: 'Closing shows', themes: 'Theme days',
  restrooms: 'Restrooms', chairlift: 'Chairlift crew', butter: 'Butter display', dairy: 'Dairy counter',
  carnival: 'Carnival guarantee', extras: 'Projects, pledges and parade', shakedown: 'Opening week repairs and checks',
};

/** The balance switches as house rules, as they read in the middle of a sentence. */
export const RULE_LABELS: Record<BalanceSwitch, string> = {
  costCurve: 'running costs follow the crowd', signatureLimit: 'a limit on signature stands', stormClause: 'a storm clause on the loan',
  chaperoneNeedsOfficers: 'chaperones need officers', rentVacancy: 'high booth rent leaves booths empty', readouts: 'security coverage is recorded',
  hallsByCrowd: 'the best booths depend on the crowd', carnivalGuarantee: 'the bigger carnivals want a guarantee', coolingCapacity: 'cooling stations have a limit',
  shakedown: 'opening Wednesday is a small day with things to fix',
};

/** Why a loan payment was smaller than it should have been, as short sentences: how much the storm clause moved, to when, and what it costs. None when it moved nothing. */
export function stormClauseLines(delay: LoanDelay | null): string[] {
  if (!delay) return [];
  const { moved, due, lent, stormDays } = delay, what = due - moved < 0.5 ? `the whole ${formatMoney(due)} payment` : `${formatMoney(moved)} of the ${formatMoney(due)} payment`;
  return [
    `The storm clause moved ${what} to next season, after ${formatCount(stormDays)} storm days. There is no penalty.`,
    `What moved is paid off over the payments from then on, at the usual ${formatPercent(TUNABLES.loan.rate)} interest, and the last one comes a year later.`,
    ...(lent > 0 ? [`The fair ended the season ${formatMoney(lent)} short of cash. That was added to the loan too.`] : []),
  ];
}

/** The ride inspection in words: its price for a fair's rides, and what it buys. */
export function inspectionText(price: number): { title: string; price: string; buys: string } {
  const { perRide, fewer } = TUNABLES.shakedown.inspection;
  return {
    title: 'Ride inspection', price: `${formatMoney(price)} for this fair's ${formatCount(price / perRide)} rides, ${formatMoney(perRide)} each.`,
    buys: `An outside inspector signs off every ride before the fair opens. No ride is shut for want of a sign-off, and rides break down ${formatPercent(fewer)} less often through the first Sunday.`,
  };
}

/** The Tuesday walk-through in words: when it can be had and for how much, and what it buys. */
export function walkText(): { title: string; from: string; buys: string } {
  const { from, price, hours } = TUNABLES.shakedown.walk;
  return { title: 'Tuesday walk-through', from: `From season ${from} on, for ${formatMoney(price)}.`, buys: `You walk the grounds the day before. Crews start on what you find at ${formatHour(TUNABLES.calendar.firstHour - hours)}, before the gates open.` };
}

/** Names in a row as they read in a sentence: one, one and two, or one, two and three. */
export const listed = (names: readonly string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`);

/** The words for what one day hands to the next. Only the orders that are for one day have words under `ended`. */
export const CARRY_LABELS = {
  staff: 'Staff', crew: 'Chairlift crew', more: 'more', fewer: 'fewer', officer: 'officer than planned', officers: 'officers than planned', tonight: 'tonight', costs: 'Costs', saves: 'Saves',
  yesterday: "Yesterday's", over: 'ended with the day.', ended: { lots: 'bus lots', cool: 'cool rooms', closeZone: 'closed zone', closeGrounds: 'early closing' },
};

/** What the season page says of the orders in its address before the season runs: that they are in it, or that they belong to another season. */
export const HAND_LABELS = {
  kept: 'The orders you gave on the grounds are part of this season. The manager runs the days after your last one.',
  left: 'The orders you gave on the grounds belong to another seed, start or inspection, so this season leaves them out. Change it back and they return.',
};

/** Which days of a season were played by hand, and who runs the rest, or null when nobody gave an order. `manager` is the one the season page has chosen. */
export function handLine(orders: readonly KeptOrder[], manager: ManagerId): string | null {
  const days = [...new Set(orders.map((o) => o.day))].sort((a, b) => a - b), last = days.at(-1);
  if (last === undefined) return null;
  // The fair opens on a Wednesday, whatever the season.
  const names = (list: readonly number[]): string => listed(list.map((d) => formatDay(d, (d + 2) % 7).replace(/, (.*)/, ' ($1)'))), between = Array.from({ length: last }, (_, d) => d).filter((d) => !days.includes(d));
  const people = ([['staff', 'staff'], ['officers', 'officers'], ['crew', 'chairlift crews']] as const).filter(([kind]) => orders.some((o) => o.order.kind === kind)).map(([, name]) => name);
  return [
    `${names(days)} ${days.length > 1 ? 'were' : 'was'} played with the orders you gave on the grounds.`,
    ...(between.length > 0 ? [`You gave none on ${names(between)}.`] : []),
    ...(last < TUNABLES.calendar.seasonDays - 1 ? [`From day ${last + 2} on the ${MANAGERS[manager].toLowerCase()} manager runs the fair${people.length > 0 ? `, with your changes to ${listed(people)} still in place` : ''}.`] : []),
    ...(manager !== DEFAULT_SETTINGS.manager && last < TUNABLES.calendar.seasonDays - 1 ? ['What was settled before opening, such as staff numbers, concerts and stand rents, stays as it was.'] : []),
  ].join(' ');
}

/** One line that names the house rules a fair is played by. */
export function ruleLine(rules: BalanceSwitches): string {
  const on = (Object.keys(RULE_LABELS) as BalanceSwitch[]).filter((k) => rules[k]);
  return `House rules: ${on.length > 0 ? on.map((k) => RULE_LABELS[k]).join(', ') : 'none'}.`;
}

/** Names for the food lines, outdoors and then in the halls: drinks, meals and snacks. */
export const FOOD_LINE_LABELS: readonly (readonly string[])[] = [['Drinks, outside', 'Meals, outside', 'Snacks, outside'], ['Drinks, in the halls', 'Meals, in the halls', 'Snacks, in the halls']];

/** Names for the ride lines, by kind of ride in the simulation's order. */
export const RIDE_LINE_LABELS: readonly string[] = ['Thrill rides', 'Family rides', "Small kids' rides"];

/** Names for the other lines. */
export const OTHER_LINE_LABELS = { gate: 'The gates', chairlift: 'Chairlift', restrooms: 'Restrooms' };

/** Names for the departments staff can be moved between. */
export const DEPARTMENT_LABELS: Record<Department, string> = { gate: 'Gates', sanitation: 'Cleaning', maintenance: 'Ride repairs' };

/** Names for the mood of a zone at night. */
export const MOOD_LABELS = { calm: 'Calm', restless: 'Restless', tense: 'Tense', closed: 'Closed' };

/** The words on the panels of a running day. */
export const DAY_LABELS = {
  controls: 'The day', pick: 'Pick a day', days: 'Days of the fair', again: 'Start this day again', againNote: 'Goes back to 9:00 and waits.', fresh: 'Picking a day drops the changes made on it and on later days. Those of the days before it hold.', play: 'Play', pause: 'Pause', speed: 'Speed',
  hour: 'This hour', guests: 'Guests now', arrivals: 'Came this hour', satisfaction: 'Satisfaction', income: 'Money in', costs: 'Money out', net: 'Net so far',
  why: 'What moved the numbers', lines: 'Longest lines', noLines: 'No long lines.', moods: 'Mood tonight', close: 'Close', report: 'Day report',
  people: 'The people you see stand for a larger crowd. These numbers count everybody.',
  waiting: 'The gates open at 9:00. Press play to start the day.', minutes: 'min',
};

/** The words on the panel of things a manager can change during a day. */
export const CHANGE_LABELS = {
  title: 'Changes', before: 'From the day before', today: "Today's changes", none: 'None yet. A change takes hold at the next hour.', takeBack: 'Take back', less: 'Fewer', more: 'More', was: 'was',
  free: 'no charge', costs: 'costs', saves: 'saves', from: `from`, shut: 'The grounds are closed. Nothing more can change today.',
  officers: 'Officers', officersNote: 'They count and are paid from 6 PM. More officers calm a tense zone.', onDuty: 'tonight', onShift: 'on shift', running: 'running', working: 'working',
  staff: 'Staff', staffNote: 'Gates keep the entry line short. Cleaning keeps litter down. Ride repairs get broken rides running.', move: 'Move', of: 'From department', to: 'To department', people: 'How many',
  lots: 'Park and ride', lotsNote: 'Buses bring guests who would not fight for a parking spot.', lotsRunning: 'Lots running',
  cool: 'Cool rooms', coolNote: 'On a hot day guests in the zone stay longer.', coolMild: 'It is not hot today, so a cool room would only cost money.', coolOpen: 'Open', zone: 'Zone', stations: 'cooling places',
  zones: 'Close a zone', zonesNote: 'Some of its guests go home. The rest move to the zones still open.', closeZone: 'Close it', allOpen: 'All open', closedNow: 'closed',
  grounds: 'Close early', groundsNote: 'No charge, but sales stop at that hour and guests do not like it.', closeAt: 'Close at', set: 'Set', closesAt: 'Closes at',
  crew: 'Chairlift crew', crewNote: 'A full crew is 5 at each station. It stops with fewer than 2 at either.', crewDone: 'The chairlift has stopped for the night.',
  askZone: 'Close this zone for the rest of the day?', askGrounds: 'Close the whole grounds early?', askNote: 'You can take it back until', yes: 'Yes, close', no: 'Keep it open',
};

/** The words on the planning page. */
export const PLAN_LABELS = {
  title: 'Before opening', season: 'Season one', seed: 'Seed', cash: 'Cash', loan: 'Loan payment after day 12', name: "The fair's name", later: 'later',
  tabs: { prices: 'Prices', vendors: 'Vendors', staff: 'Staff', security: 'Security' },
  parts: { gatePrice: 'Gate price', parkingPrice: 'Parking', wristband: 'Ride wristband' } satisfies Record<PricePart, string>,
  /** How a stepper's buttons name the price they change. */
  spoken: { gatePrice: 'Gate price', parkingPrice: 'Parking price', wristband: 'Wristband price' } satisfies Record<PricePart, string>,
  up: 'up', down: 'down', gateNote: 'An adult ticket at the gate', wristbandNote: 'All the rides for a day. The carnival keeps its share.', yours: 'Your price.',
  scale: { good: 'A good deal', about: 'About what the fair is worth', over: 'More than it is worth' } satisfies Record<Deal, string>,
  reduced: 'Youth and seniors', ahead: 'Bought ahead', free: 'Under six free', freeParking: 'Free',
  buses: 'Park and ride', busesNote: 'Guests park free and ride a bus in. Press a day to change its lots.', off: 'Off', lot: 'lot', lots: 'lots',
  expect: 'What to expect', visitors: 'Visitors this season', money: 'Money before the loan payment', satisfaction: 'Guest satisfaction', nameAfter: "The fair's name after the season", fullDays: 'Days the parking lots fill', notCounted: 'Your orders on the grounds are not counted.', none: 'None', hardly: 'Hardly ever',
  working: 'Working it out.', again: 'Working it out again.', failed: 'The forecast stopped because of an error.', ideas: 'If you change it',
  reset: "Use the manager's prices", run: 'Run the season', grounds: 'See the grounds',
  ordersKept: 'The orders you gave on the grounds are part of this season.',
  ordersLeft: 'The orders you gave on the grounds belong to other prices, so this season leaves them out. Set the prices back and they return.',
};

/** A price with its cents, for example $11.00. */
export const formatPrice = (dollars: number): string => `$${dollars.toFixed(2)}`;

/** One part of a plan as the page shows it: the gate with its cents, the others in whole dollars, and parking that costs nothing as free. */
export const priceText = (part: PricePart, dollars: number): string => (part === 'gatePrice' ? formatPrice(dollars) : part === 'parkingPrice' && dollars === 0 ? PLAN_LABELS.freeParking : formatMoney(dollars));

/** What a stepper's button is called, for example Gate price up 50 cents. */
export function stepText(part: PricePart, way: -1 | 1): string {
  const { by } = PLAN.steps[part], size = by < 1 ? `${by * 100} cents` : `${by} ${by === 1 ? 'dollar' : 'dollars'}`;
  return `${PLAN_LABELS.spoken[part]} ${way > 0 ? PLAN_LABELS.up : PLAN_LABELS.down} ${size}`;
}

/** The weekdays from the one the fair opens on. */
const FAIR_WEEK = ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday'];

/** A day of the fair, counted from 0, as a small button has it and as a screen reader says it. */
export const dayText = (day: number): { short: string; long: string } => { const name = FAIR_WEEK[day % 7]!; return { short: `${name.slice(0, 3)} ${day + 1}`, long: `${name}, day ${day + 1}` }; };

/** How many lots run on a day: Off, 1 lot or 2 lots. */
export const lotsText = (lots: number): string => (lots === 0 ? PLAN_LABELS.off : `${lots} ${lots === 1 ? PLAN_LABELS.lot : PLAN_LABELS.lots}`);

/** Whose a price is. With a price of the player's own it says what the manager would ask. */
export const whoseLine = (part: PricePart, price: number, managers: number, manager: ManagerId): string =>
  (price === managers ? `The ${MANAGERS[manager].toLowerCase()} manager's price.` : `${PLAN_LABELS.yours} The manager's is ${priceText(part, managers).toLowerCase()}.`);

/** Whose the bus days are. With days of the player's own it says how many the manager would run. */
export function whoseBuses(own: boolean, managersDays: number, manager: ManagerId): string {
  const theirs = managersDays === 0 ? 'none' : `them on ${managersDays} ${managersDays === 1 ? 'day' : 'days'}`;
  return own ? `Your choice. The manager would run ${theirs}.` : `The ${MANAGERS[manager].toLowerCase()} manager's choice.`;
}

/** The sentence under the scale: how the price sits with what the fair offers, and what that does. */
export function worthLine(price: number, { deal, costs }: Pick<Scale, 'deal' | 'costs'>): string {
  const at = `Guests weigh the ticket against what the fair offers. At ${formatPrice(price)}`;
  if (deal === 'good') return `${at} it is a good deal, so more of them come and no points are lost.`;
  if (deal === 'over') return `${at} it is more than this fair is worth to them. Fewer come, and those who do take points off for it.`;
  return `${at} it is about what this fair is worth to them, ${costs ? 'but a little above it, so they take a few points off' : 'so no points are lost'}.`;
}

/** The other tickets in one line. */
export const ticketLine = ({ reduced, ahead }: { reduced: number; ahead: number }): string => `${PLAN_LABELS.reduced} ${formatPrice(reduced)} · ${PLAN_LABELS.ahead} ${formatPrice(ahead)} · ${PLAN_LABELS.free}`;

/** What the bus lots of the season come to, and what one of them costs and brings. */
export function busLine(bill: { days: number; lots: number; cost: number }, lot: { cost: number; riders: number }): string {
  const each = `Each lot costs ${formatMoney(lot.cost)} a day and brings up to ${formatCount(lot.riders)} guests.`;
  if (bill.lots === 0) return `No bus lots. ${each}`;
  return `${formatCount(bill.lots)} ${bill.lots === 1 ? 'lot day' : 'lot days'}: ${formatMoney(bill.cost)}. ${each}`;
}

const near = (x: number, to: number): number => Math.round(x / to) * to;

/** A number of the forecast, rounded to a sensible size, always as about so many. */
export const aboutText = (x: number, kind: 'visitors' | 'money'): string => `about ${(kind === 'money' ? formatMoney : formatCount)(near(x, PLAN.forecast.round[kind]))}`;

/** What a plan changes against another: about so many more or fewer visitors, or so much more or less money. Null when it is too little to tell. */
export function changeText(by: number, kind: 'visitors' | 'money'): string | null {
  const size = Math.abs(near(by, PLAN.forecast.round[`${kind}Change`]));
  if (size === 0) return null;
  return kind === 'money' ? `about ${formatMoney(size)} ${by > 0 ? 'more' : 'less'}` : `about ${formatCount(size)} ${by > 0 ? 'more' : 'fewer'} visitors`;
}

/** On how many of the twelve days the lots fill, on average. */
export function fullDaysText(days: number): string {
  if (days === 0) return PLAN_LABELS.none;
  return days < 0.5 ? PLAN_LABELS.hardly : `about ${Math.round(days)} of ${TUNABLES.calendar.seasonDays}`;
}

/** Why a name at its lowest does not fall further, and what happens instead, by the simulation's own rule. Null for a name above that, or with a score that would not take it lower. */
export function floorLine({ name, satisfaction }: Forecast): string | null {
  const { min, perPoint } = TUNABLES.reputation, asked = 1 + perPoint * (satisfaction - TUNABLES.satisfaction.reference);
  return near(name, PLAN.forecast.round.name) > min || asked >= min ? null : `A name cannot fall below ${formatPercent(min)}, so a score this low keeps guests away next season instead.`;
}

/** The lines of the forecast: a name, the figure, and how it compares with the manager's plan. */
export function forecastLines(mine: Forecast, managers: Forecast, own: boolean): { label: string; text: string; note: string }[] {
  const note = (text: string | null): string => (own ? `${text ? `${text.charAt(0).toUpperCase()}${text.slice(1)} than` : 'About the same as'} with the manager's prices.` : ''), days = Math.round(mine.fullDays) - Math.round(managers.fullDays);
  // The steps between the figures as they are shown, so that the note agrees with what the eye sees.
  const points = (part: 'satisfaction' | 'name'): string => {
    const size = PLAN.forecast.round[part], by = Math.round(mine[part] / size) - Math.round(managers[part] / size), said = Math.abs(by) * (part === 'name' ? size * 100 : size);
    return !own ? '' : by === 0 ? "The same as with the manager's prices." : note(`about ${formatCount(said)} ${Math.round(said) === 1 ? 'point' : 'points'} ${by > 0 ? 'higher' : 'lower'}`);
  };
  const { round } = PLAN.forecast;
  return [
    { label: PLAN_LABELS.visitors, text: aboutText(mine.visitors, 'visitors'), note: note(changeText(mine.visitors - managers.visitors, 'visitors')) },
    { label: PLAN_LABELS.money, text: aboutText(mine.money, 'money'), note: note(changeText(mine.money - managers.money, 'money')) },
    { label: PLAN_LABELS.satisfaction, text: `about ${formatCount(near(mine.satisfaction, round.satisfaction))} of 100`, note: points('satisfaction') },
    { label: PLAN_LABELS.nameAfter, text: `about ${formatPercent(near(mine.name, round.name))}`, note: [points('name'), floorLine(mine) ?? ''].filter((x) => x !== '').join(' ') },
    { label: PLAN_LABELS.fullDays, text: fullDaysText(mine.fullDays), note: mine.fullDays + managers.fullDays === 0 ? '' : note(days === 0 ? null : `about ${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'} ${days > 0 ? 'more' : 'fewer'}`) },
  ];
}

/** Where the forecast comes from, and how far apart its seasons were. With orders from the grounds it says that they are not in it. */
export const forecastNote = ({ least, most }: Forecast, manager: ManagerId, orders = false): string =>
  `The average of ${PLAN.forecast.played} other seasons run by the ${MANAGERS[manager].toLowerCase()} manager. Weather and luck moved their money from ${aboutText(least, 'money')} to ${aboutText(most, 'money')}, so yours can land far from the average.${orders ? ` ${PLAN_LABELS.notCounted}` : ''}`;

/** What one change to the plan would do, as a title and a sentence. */
export function ideaText({ id, prices }: Idea, changed: Forecast, now: Forecast): { title: string; text: string } {
  const title = {
    gateUp: `Gate at ${formatPrice(prices.gatePrice)}, up by about a quarter.`, parking: `Parking at ${formatMoney(prices.parkingPrice)}.`, freeParking: 'Free parking.', saturday: 'One more bus lot on a Saturday.',
  }[id];
  const visitors = changeText(changed.visitors - now.visitors, 'visitors'), money = changeText(changed.money - now.money, 'money');
  const said = [visitors ?? 'about as many visitors', money ?? 'about the same money'].join(' and ');
  return { title, text: `${said.charAt(0).toUpperCase()}${said.slice(1)}.` };
}

/** What a screen reader says once the forecast has changed. */
export const forecastSpoken = (lines: ReturnType<typeof forecastLines>): string => lines.map(({ label, text, note }) => `${label}: ${text}.${note ? ` ${note}` : ''}`).join(' ');

/** What the grounds page does differently from this page under any manager but the usual one, or null under that one. */
export const groundsNote = (manager: ManagerId): string | null => (manager === DEFAULT_SETTINGS.manager ? null
  : `The grounds page is always run by the ${MANAGERS[DEFAULT_SETTINGS.manager].toLowerCase()} manager, so what you leave to the manager here has that manager's prices there.`);

/** Which prices of a season are the player's own, or null when the manager has set them all. */
export function planLine(plan: Plan | undefined, manager: ManagerId): string | null {
  if (!plan) return null;
  const { gatePrice, parkingPrice, wristband, parkAndRide }: Partial<Prices> = plan, days = parkAndRide?.filter((n) => n > 0).length;
  const said = [
    ...(gatePrice === undefined ? [] : [`gate ${formatPrice(gatePrice)}`]), ...(parkingPrice === undefined ? [] : [parkingPrice === 0 ? 'free parking' : `parking ${formatMoney(parkingPrice)}`]),
    ...(wristband === undefined ? [] : [`wristband ${formatMoney(wristband)}`]), ...(days === undefined ? [] : [days === 0 ? 'no bus lots' : `bus lots on ${days} ${days === 1 ? 'day' : 'days'}`]),
  ];
  return said.length === 0 ? null : `Your prices: ${said.join(', ')}. The ${MANAGERS[manager].toLowerCase()} manager decides the rest.`;
}
