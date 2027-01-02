import type { Department } from '@sim/core/day.ts';
import { actOf } from '@sim/core/acts.ts';
import type { ActLevel } from '@sim/data/acts.ts';
import type { BalanceSwitch, BalanceSwitches, Booking, CardId, ConcertTier, CostLines, DayResult, FaultLine, IncidentKind, Level, ParadeTime, Policy, RestroomLine, RevenueLines, SatisfactionLine, SeasonResult, ShortZone, ShowKind, Weather } from '@sim/core/types.ts';
import { ruleComplaints } from '@sim/core/nights.ts';
import { TUNABLES } from '@sim/tunables.ts';
import type { KeptOrder } from './day/faults.ts';
import { actName } from './act-names.ts';
import { DAY } from './day/settings.ts';
import { formatCount, formatDay, formatHour, formatMoney, formatPercent } from './format.ts';
import type { CrewIdea, CrewSeason, Mark, Payroll } from './plan/crews.ts';
import type { Deal, Scale } from './plan/facts.ts';
import type { Forecast, Idea } from './plan/forecast.ts';
import type { NightSeason, Packed, SecurityBill, SecurityIdea } from './plan/nights.ts';
import { CREWS, PLAN, RULES, TEEN_HOURS, USUAL, USUAL_TEENS, curfewCost, heldHours, pointsOf, ruleCost, sizeOf } from './plan/plan.ts';
import { MOST_FLOATS, billLike, writeBill } from './plan/bill.ts';
import type { Bill, Parade } from './plan/bill.ts';
import { SCHEDULE, nothingRuns } from './plan/schedule.ts';
import { sold, ticketFacts } from './plan/stage.ts';
import type { Evening, StageIdea, StageSeason } from './plan/stage.ts';
import type { Calendar, Card, FullCalendar, OnTheDay } from './plan/schedule.ts';
import { RELIEF } from './plan/relief.ts';
import type { Comfort, DayKind, FullComfort } from './plan/relief.ts';
import { waitMark } from './plan/care.ts';
import type { ComfortBill, ComfortFacts, ComfortIdea, ComfortSeason, ZoneWait } from './plan/care.ts';
import type { CalendarBill, CalendarIdea, CalendarSeason, CardFacts, DealFacts, ShowFacts, ThemeFacts } from './plan/events.ts';
import type { Crew, FullSecurity, NightRule, Plan, PricePart, Security, Size, TeenRules, Weighting } from './plan/plan.ts';
import type { FoodRow, GradeList, RateRules, StandSeason } from './plan/stands.ts';
import type { Years } from './plan/years.ts';
import type { Found, LoanDelay } from './season-run.ts';
import { LEVEL_NAMES, MANAGERS, STARTS } from './settings.ts';
import type { ManagerId, Settings } from './settings.ts';

// Plain words for the simulation's keys. The types make the build fail if the simulation adds a key that has no words here.

/** The words on the board of a food lot that nobody has taken. */
export const EMPTY_LOT = { name: 'OPEN LOT', line: 'ROOM FOR A STAND' };

/** The word on every side of a ticket booth between the rides. */
export const TICKETS = 'TICKETS';

/** The word over the opening by which riders leave a ride. */
export const WAY_OUT = 'WAY OUT';

/** What each difficulty level means, in a line under the choice. */
export const LEVEL_LINES: Record<Level, string> = {
  easy: 'The lender forgives a second missed payment, evenings stay calmer, rides break down less often, less is stolen or broken after closing, and guests mind a high price less.',
  standard: 'The fair as it was meant to be played.',
  hard: 'The loan costs more, evenings get tense faster, rides break down more often and repairs take longer. Thin security and most theme days cost more, and a price well over what the fair is worth loses money that season.',
};

/** The line under the choice of a level: its name and what it means. */
/** What a fair has on the day it is taken over, for the first page. */
export const opensWith = (cash: number, loan: number): string => `Opens with ${formatMoney(cash)} in cash and ${loan > 0 ? `a ${formatMoney(loan)} loan to pay back` : 'no loan'}.`;

/** The first page's way to the map: into the fair, or back to one that the player has given orders in. */
export const TO_GROUNDS = { first: 'Open the gates', back: 'Back to the grounds' };

export const levelLine = (level: Level): string => `${LEVEL_NAMES[level]}. ${LEVEL_LINES[level]}`;

/** The level behind the name of a fair, for example on hard. Empty on standard, which needs no word. */
export const onLevel = (level: Level = 'standard'): string => (level === 'standard' ? '' : `on ${LEVEL_NAMES[level].toLowerCase()}`);

/** What kind of fair some settings are for, with its level when that is not standard. */
export const fairText = ({ start, level }: Pick<Settings, 'start' | 'level'>): string => `${STARTS[start]} ${onLevel(level)}`.trimEnd();

/** The heading over the report of a day on the grounds. */
export const reportTitle = (level?: Level): string => [DAY_LABELS.report, onLevel(level)].filter((x) => x !== '').join(', ');

/** Names for the kinds of weather. */
export const WEATHER_LABELS: Record<Weather, string> = { fine: 'Fine', normal: 'Normal', hot: 'Hot', rain: 'Rain', storm: 'Storm' };

/** Names for the kinds of trouble, as they read in the middle of a sentence. */
export const INCIDENT_LABELS: Record<IncidentKind, string> = { vandalism: 'vandalism', brawl: 'fight', panic: 'crowd panic' };

/** Trouble as the start of a sentence that ends with the zone. */
export const TROUBLE_LABELS: Record<IncidentKind, string> = { vandalism: 'Something was broken in', brawl: 'A fight closed', panic: 'A crowd panic closed the grounds. It began in' };

/** The simulation's six zones, in its order. Plain descriptions, since its own names are placeholders. */
export const ZONE_LABELS: readonly string[] = ['Gate Plaza', 'Food Row', 'Midway', "Kids' Rides and Park", 'Barns and Exhibits', 'Concert Hall'];

/** The zones as they read in a sentence, and with the word that says something is there. */
const ZONE_NAMES: readonly { the: string; in: string }[] = ['the Gate Plaza, at', 'Food Row, on', 'the Midway, on', "Kids' Rides and Park, in", 'Barns and Exhibits, in', 'the Concert Hall, in'].map((said) => { const [the, word] = said.split(', '); return { the: the!, in: `${word} ${the}` }; });

/** The bills for what is found in the mornings, as a line of the books. */
export const NIGHT_COST_LABEL = 'Theft and damage after closing';

/** What a morning says of a break-in at a stand. On the grounds it is told by the name of the stand alone: the simulation draws the zone and the stand of a break-in apart, so the stand may be on a lot in another zone. */
export const brokenText = (stand: string, cost: number): string => `Overnight ${stand} was broken into. The fair pays ${formatMoney(cost)} of the loss, and its owner is less sure to come back.`;

/** What one morning found, in the order of the simulation's three kinds: what happened, where, and what it costs. It tells nothing of who did it, because nobody knows. */
export function foundText({ kind, zone, cost, what, shut }: Found): string {
  const { the, in: at } = ZONE_NAMES[zone]!, bill = formatMoney(cost);
  if (kind === 'stand') return brokenText(`a stand ${at}`, cost);
  if (kind === 'mess') return `Overnight ${the} was left in a mess. Cleaners are on it, and it costs ${bill}.`;
  // A zone may have no restroom, and nothing waits for a crew once the fair is over. Then there is only the bill.
  return `Overnight a ${what === 'ride' ? 'ride' : shut ? 'restroom' : 'building'} ${at} was damaged. Repairs cost ${bill}${shut ? ', and it stays closed until a crew has fixed it' : ''}.`;
}

/** What a morning says on the grounds when the night before it left nothing to find. */
export const QUIET_NIGHT = 'A quiet night. Everything is where it was.';

/** What a morning says instead when the evening before had trouble: that was no quiet night, so the morning says only that nothing was found. */
export const NOTHING_FOUND = 'Nothing was found after closing.';

/** What a morning says first on the day after a serious ride accident. */
export const ACCIDENT_YESTERDAY = 'There was a serious ride accident yesterday. The rides and game stalls bring in nothing today.';

/**
 * What a morning says of the zones that were short of officers the evening before: by name, with about how many they had, and how many more there were. The
 * zones in which something was `found` come first, and they are named from a smaller share missing, so that a find is followed by what there is to know of
 * its own zone. After those come the shortest. Null when none was short enough for a line. `quiet` is for a morning that found nothing, so that the line
 * follows on from the one that says so.
 */
export function shortText(short: readonly ShortZone[], quiet = false, found: readonly number[] = []): string | null {
  const { least, named, there } = DAY.short, hit = (z: ShortZone): boolean => found.includes(z.zone);
  const zones = short.filter((z) => z.share >= (hit(z) ? DAY.short.found : least)).sort((a, b) => Number(hit(b)) - Number(hit(a)) || b.share - a.share), more = zones.length - named;
  if (zones.length === 0) return null;
  const [first, ...others] = zones.slice(0, named).map(({ zone, share }) => ({ the: ZONE_NAMES[zone]!.the, had: there.find((t) => 1 - share <= t.upTo)! }));
  // Two names that each hold an and of their own read badly in a row, so the second gets words of its own.
  const next = others.map(({ the, had }) => `, and ${had === first!.had ? `so did ${the}` : `${the} had ${had.words}`}`).join('');
  const text = `${first!.the} had ${first!.had.officers} it needed last evening${next}.${more > 0 ? ` ${formatCount(more)} more ${more === 1 ? 'zone was' : 'zones were'} short too.` : ''}`;
  return quiet ? `Even so, ${text}` : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** Under the report of the last day on the grounds. That night has no morning there, so it says where the season has it. It says the same whatever will be found. */
export const LAST_NIGHT = 'This was the last night of the fair. If anything is found after closing, the season page has it under this day.';

/** The part of the season page with the books of every food stand and game stall: its name, what it says while they are worked out, and what it says when they cannot be fetched. */
export const SEASON_STANDS = { title: 'The stands this season', wait: 'Working out the books.', failed: 'The books could not be fetched. Close this part and open it again to try once more.' };

/** The same bills in the report of a day on the grounds, which has them on the morning they are found. */
export const MORNING_COST_LABEL = 'Found this morning, from the night before';

/** Under the report of a day on the grounds: what of its costs was found that morning, and where the season page has it. */
export const morningBillText = (bill: number): string => `Day costs here include ${formatMoney(bill)} for what was found this morning. It belongs to the night before, so the season page has it under the day before.`;

/** Names for the lines of the satisfaction score. */
export const SATISFACTION_LABELS: Record<SatisfactionLine | RestroomLine | FaultLine, string> = {
  start: 'Starting score', landmarks: 'Landmarks', shows: 'Concerts', food: 'Food on offer', clean: 'Clean grounds', fineDay: 'Fine weather',
  extras: 'Extras', crowding: 'Crowding', gateQueue: 'Line at the gate', foodQueue: 'Food lines', litter: 'Litter', heat: 'Heat',
  price: 'Gate price', menuPrice: 'Menu prices', parkingPrice: 'Parking price', fullLots: 'Full parking lots', rides: 'Rides out of order',
  patrols: 'Too few day patrols', incidents: 'Trouble', busRide: 'Bus ride in', complaints: 'Complaints', shabby: 'Shabby grounds',
  halls: 'Exhibit halls', ownStands: "The fair's own stands", familyRides: 'Too few family rides', dealDay: 'Food deal day',
  show: 'Closing show', exitQueue: 'Traffic going home', rideQueue: 'Ride lines', restroomLines: 'Restroom lines',
  restroomCondition: 'Restroom condition', faults: 'What is on the To fix list',
};

/** Names for the season's income lines. */
export const REVENUE_LABELS: Record<keyof RevenueLines, string> = {
  gate: 'Gate', parking: 'Parking', foodCommission: 'Food commission', boothRent: 'Booth rent', rainGear: 'Rain gear', midwayShare: 'Share of rides',
  concerts: 'Concert tickets', sponsorship: 'Sponsors', rentals: 'Rentals', camping: 'Camping', rvFees: 'Vendor RV fees', ownStands: "The fair's own stands",
  chairlift: 'Chairlift', dairy: 'Dairy counter', extras: 'Parade floats, projects and rentals', games: 'Share of game stalls',
};

/** Names for the season's cost lines. */
export const COST_LABELS: Record<keyof CostLines, string> = {
  wages: 'Wages', security: 'Security', sanitation: 'Cleaning', entertainment: 'Concerts and stages', buses: 'Park and ride buses', utilities: 'Utilities',
  marketing: 'Marketing', insurance: 'Insurance', overhead: 'Overhead', premiums: 'Livestock prizes', cooling: 'Cooling stations', policies: 'Safety rules',
  incidents: 'Trouble and heat illness', parcelUpkeep: 'Land upkeep', ownStands: "The fair's own stands", show: 'Closing shows', themes: 'Theme days',
  restrooms: 'Restrooms', chairlift: 'Chairlift crew', butter: 'Butter display', dairy: 'Dairy counter',
  carnival: 'Carnival guarantee', extras: 'Projects, pledges and parade', shakedown: 'Repairs and checks from the To fix list',
};

/** The balance switches as house rules, as they read in the middle of a sentence. */
export const RULE_LABELS: Record<BalanceSwitch, string> = {
  costCurve: 'running costs follow the crowd', signatureLimit: 'a limit on signature stands', stormClause: 'a storm clause on the loan',
  chaperoneNeedsOfficers: 'chaperones need officers', rentVacancy: 'high booth rent leaves booths empty', readouts: 'security coverage is recorded',
  hallsByCrowd: 'the best booths depend on the crowd', carnivalGuarantee: 'the bigger carnivals want a guarantee', coolingCapacity: 'cooling stations have a limit',
  shakedown: 'opening Wednesday is a small day with things to fix', overcharge: 'overcharging keeps guests away', nights: 'too few night officers can mean theft and damage after closing',
  calendar: 'most theme days cost more on hard and most managers run a calendar of their own',
  games: 'the carnival gives the fair a share of what its game stalls sell',
  todaysGrounds: "restrooms and shade count at today's fair too",
  levelsAgain: 'a high gate price keeps more guests away on standard and hard, and hard has a costlier loan and more broken rides',
};

/** Why a loan payment was smaller than it should have been, as short sentences: how much the storm clause moved, to when, and what it costs. None when it moved nothing. */
export function stormClauseLines(delay: LoanDelay | null): string[] {
  if (!delay) return [];
  const { moved, due, lent, stormDays, rate } = delay, what = due - moved < 0.5 ? `the whole ${formatMoney(due)} payment` : `${formatMoney(moved)} of the ${formatMoney(due)} payment`;
  return [
    `The storm clause moved ${what} to next season, after ${formatCount(stormDays)} storm days. There is no penalty.`,
    `What moved is paid off over the payments from then on, at the usual ${formatPercent(rate)} interest, and the last one comes a year later.`,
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
  left: 'The orders you gave on the grounds belong to another seed, start, level, manager or inspection, so this season leaves them out. Change it back and they return.',
};

/** Which days of a season were played by hand, and who runs the rest, or null when nobody gave an order. `manager` is the season's. */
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
  controls: 'The day', pick: 'Pick a day', days: 'Days of the fair', again: 'Start this day again', againNote: 'Goes back to 9:00 and drops the changes made on this day. Later days keep theirs, but may need their To fix orders again.', fresh: 'Picking an earlier day drops the changes made on it. The other days keep theirs, but later ones may need their To fix orders again.', play: 'Play', pause: 'Pause', speed: 'Speed',
  hour: 'This hour', guests: 'Guests now', arrivals: 'Came this hour', satisfaction: 'Satisfaction', income: 'Money in', costs: 'Money out', net: 'Net so far',
  why: 'What moved the numbers', lines: 'Longest lines', noLines: 'No long lines.', moods: 'Mood tonight', close: 'Close', report: 'Day report',
  people: 'The people you see stand for a larger crowd. These numbers count everybody.',
  waiting: 'The gates open at 9:00. Press play to start the day.', minutes: 'min',
};

/** What the hour of the closing show tells: that it is in the sky, by its kind, or what called it off. No earlier hour says a word of it. */
export const SHOW_NEWS = {
  on: { fireworks: 'The fireworks are going up, and guests stop to watch the closing show.', drones: 'The drone show is in the air, and guests stop to watch the closing show.' },
  off: {
    rain: 'The closing show was called off because of the rain.', storm: 'The closing show was called off because of the storm.',
    wind: 'The closing show was called off because the wind is too strong for the drones.', closed: 'The closing show was called off because the grounds closed early.',
  },
};

/** The words of the button that takes the roof off a big building on the grounds, and puts it back. */
export const LOOK_LABELS = { open: 'Look inside', close: 'Close the roof' };

/** The words of the switches for the light and the surfaces, in the panel of the page's choices, each with a line that says what it does. */
export const EFFECT_LABELS = {
  title: 'Light and surfaces', on: 'On', off: 'Off',
  low: 'With Crowd size on Low, all of these are left out.',
  surfaces: { name: 'Surface detail', tells: 'Grain in grass, paving, walls and roofs, and a shine on wet ground' },
  sky: { name: 'Light from the sky', tells: 'Light that follows the sky, and the sky in water and wet paving' },
  shadows: { name: 'Soft shadows', tells: 'Shadows that get softer the further they fall. Needs Crowd size on High or more' },
  contact: { name: 'Shade under things', tells: 'Soft shade on the ground round buildings, stands and tables' },
  cloth: { name: 'Light through cloth', tells: 'Tents, umbrellas and leaves that let some light through' },
  grade: { name: 'Color by hour', tells: 'Colors that shift a little with the hour, the weather and the state of the fair' },
  particles: { name: 'Smoke and dust', tells: 'Smoke and steam over food stands that are serving, dust on dry dirt where people walk, and confetti at the parade' },
  glow: { name: 'Soft glow', tells: 'A soft glow round bulbs and signs after dark. Needs Crowd size on High or more' },
  beams: { name: 'Light beams', tells: 'Light under the lamps, through the trees when the sun is low, and on the stages. Needs Crowd size on High or more' },
  ultra: 'These need Crowd size on Ultra and a strong computer.',
  reflections: { name: 'Reflections', tells: 'The fair itself seen in the ponds and in puddles' },
  corners: { name: 'Shade in corners', tells: 'Soft shade where things meet' },
  rays: { name: 'Light in the haze', tells: 'Light and shadow that show in the air' },
  blur: { name: 'Motion blur', tells: 'A light blur while the view moves. It is off whenever Motion is off or the device asks for less motion' },
};

/** The words of the choice about the news of the night, in the panel of the page's choices. */
export const NEWS_LABELS = { title: 'Morning news', opens: 'Opens by itself', closed: 'Stays closed' };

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
  tabs: { prices: 'Prices', vendors: 'Vendors', staff: 'Staff', security: 'Security', calendar: 'Calendar', comfort: 'Comfort' },
  parts: { gatePrice: 'Gate price', parkingPrice: 'Parking', wristband: 'Ride wristband' } satisfies Record<PricePart, string>,
  /** How a stepper's buttons name the price they change. */
  spoken: { gatePrice: 'Gate price', parkingPrice: 'Parking price', wristband: 'Wristband price' } satisfies Record<PricePart, string>,
  up: 'up', down: 'down', gateNote: 'An adult ticket at the gate', wristbandNote: 'All the rides for a day. The carnival keeps its share.', yours: 'Your price.',
  scale: { good: 'A good deal', about: 'About what the fair is worth', over: 'More than it is worth' } satisfies Record<Deal, string>,
  reduced: 'Youth and seniors', ahead: 'Bought ahead', free: 'Under six free', freeParking: 'Free',
  buses: 'Park and ride', busesNote: 'Guests park free and ride a bus in. Press a day to change its lots.', off: 'Off', lot: 'lot', lots: 'lots',
  expect: 'What to expect', visitors: 'Visitors this season', money: 'Money before the loan payment', satisfaction: 'Guest satisfaction', nameAfter: "The fair's name after the season", fullDays: 'Days the parking lots fill', notCounted: 'Your orders on the grounds are not counted.', none: 'None', hardly: 'Hardly ever',
  working: 'Working it out.', again: 'Working it out again.', failed: 'The forecast stopped because of an error.', ideas: 'If you change it',
  reset: "Use the manager's prices", theirPrices: "with the manager's prices", theirAll: "with the manager's prices and rate", theirSizes: "with the manager's sizes", theirSecurity: "with the manager's security", theirCalendar: "with the manager's calendar", theirComfort: "with the manager's comfort plan", theirPlan: 'with everything left to the manager', these: 'at these prices', yourPlan: 'with your plan', run: 'Run the season', grounds: 'See the grounds',
  ordersKept: 'The orders you gave on the grounds are part of this season.',
  ordersLeft: 'The orders you gave on the grounds belong to other choices than these, so this season leaves them out. Set them back and they return.',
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

/** What guests think an adult ticket is worth, in dollars. */
export const worthText = (worth: number): string => `Guests think an adult ticket to this fair is worth about ${formatPrice(worth)}.`;

/** The sentence under the scale: how the price sits with what the fair offers, and what that does. */
export function worthLine(price: number, { deal, costs, forgiven, steep }: Pick<Scale, 'deal' | 'costs' | 'forgiven' | 'steep'>): string {
  const at = `At ${formatPrice(price)}`, even = forgiven ? '' : 'even to a fair with a good name, ';
  if (deal === 'good') return `${at} it is a good deal, so more of them come and no points are lost.`;
  // Where guests stay home more steeply, as on hard, the sentence promises no more money this year: a price a tenth over already ends that season with less.
  if (deal === 'over') return `${at} it is more than this fair is worth to them, and they take points off for it. ${steep ? `Fewer guests come, ${even}so it may not pay even this year, and` : `You may take in more this year, but fewer guests come, ${even}and`} it can cost the fair in the seasons after.`;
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

/** One line of a forecast: a name, the figure, and a sentence under it. */
export interface Line { label: string; text: string; note: string }

/** The lines of the forecast: a name, the figure, and how it compares with the manager's plan. `than` is what it is held against. */
export function forecastLines(mine: Forecast, managers: Forecast, own: boolean, than = PLAN_LABELS.theirPrices): Line[] {
  const note = (text: string | null): string => (own ? `${text ? `${text.charAt(0).toUpperCase()}${text.slice(1)} than` : 'About the same as'} ${than}.` : ''), days = Math.round(mine.fullDays) - Math.round(managers.fullDays);
  // The steps between the figures as they are shown, so that the note agrees with what the eye sees.
  const points = (part: 'satisfaction' | 'name'): string => {
    const size = PLAN.forecast.round[part], by = Math.round(mine[part] / size) - Math.round(managers[part] / size), said = Math.abs(by) * (part === 'name' ? size * 100 : size);
    return !own ? '' : by === 0 ? `The same as ${than}.` : note(`about ${formatCount(said)} ${Math.round(said) === 1 ? 'point' : 'points'} ${by > 0 ? 'higher' : 'lower'}`);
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
export const forecastSpoken = (lines: readonly Line[]): string => lines.map(({ label, text, note }) => `${label}: ${text}.${note ? ` ${note}` : ''}`).join(' ');

/** Which choices of a season are the player's own, or null when the manager has set them all. */
export function planLine(plan: Plan | undefined, manager: ManagerId): string | null {
  if (!plan) return null;
  const { gatePrice, parkingPrice, wristband, parkAndRide, commission, staff, security, calendar, comfort }: Plan = plan, days = parkAndRide?.filter((n) => n > 0).length;
  const said = [
    ...(gatePrice === undefined ? [] : [`gate ${formatPrice(gatePrice)}`]), ...(parkingPrice === undefined ? [] : [parkingPrice === 0 ? 'free parking' : `parking ${formatMoney(parkingPrice)}`]),
    ...(wristband === undefined ? [] : [`wristband ${formatMoney(wristband)}`]), ...(days === undefined ? [] : [days === 0 ? 'no bus lots' : `bus lots on ${days} ${days === 1 ? 'day' : 'days'}`]),
    ...(commission === undefined ? [] : [`${rateText(commission)} of food sales`]),
    ...CREWS.flatMap((crew) => (sizeOf(staff, crew) === 'normal' ? [] : [crewName(crew, sizeOf(staff, crew))])),
    ...securityChoices(security), ...calendarChoices(calendar), ...comfortChoices(comfort),
  ];
  return said.length === 0 ? null : `Your choices: ${said.join(', ')}. The ${MANAGERS[manager].toLowerCase()} manager decides the rest.`;
}

/** The simulation's four grades of stands, one of them and several. */
export const GRADE_LABELS: readonly { one: string; many: string }[] = [
  { one: 'pop-up', many: 'pop-ups' }, { one: 'plain trailer', many: 'plain trailers' }, { one: 'polished trailer', many: 'polished trailers' }, { one: 'signature stand', many: 'signature stands' },
];

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** A small whole number as a word, and a larger one in figures. */
const inWords = (n: number): string => NUMBER_WORDS[n] ?? String(n);
const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
const SEASONS = inWords(PLAN.years.seasons);

/** The words on the Vendors tab. */
export const VENDOR_LABELS = {
  rate: "The fair's share of food sales", rateNote: 'The fair keeps it from every sale', spoken: 'Share of food sales', by: `${PLAN.rate.by} points`, row: 'Pick a share', managers: 'manager', managersOwn: "the manager's rate", yours: 'Your rate.', reset: "Use the manager's rate",
  stands: 'Your stands', food: 'Sells', count: 'Stands', lots: { prime: 'Best lots', back: 'Back rows', hall: 'Halls' } satisfies Record<keyof FoodRow['where'], string>,
  now: 'This season', winter: 'After the first winter', later: `After ${SEASONS} seasons`,
  income: 'Money from food sales', menu: 'Menu prices', normal: 'Normal', unhappy: 'Stands unhappy at the end', back: 'Stands that come back', popups: 'Pop-ups left', signature: 'Signature stands', money: `Money over the ${SEASONS} seasons`, ended: 'Ended by the lender', nobody: `The lender ended every run before the ${SEASONS} seasons were over.`,
  trap: 'The slow trap',
};

/** A share of food sales, for example 17.5%. */
export const rateText = (rate: number): string => `${pointsOf(rate)}%`;

/** What a button of the rate stepper is called. */
export const rateStepText = (way: -1 | 1): string => `${VENDOR_LABELS.spoken} ${way > 0 ? PLAN_LABELS.up : PLAN_LABELS.down} ${VENDOR_LABELS.by}`;

/** Whose the rate is. With a rate of the player's own it says what the manager would take. */
export const whoseRate = (rate: number, managers: number, manager: ManagerId): string => (rate === managers ? `The ${MANAGERS[manager].toLowerCase()} manager's rate.` : `${VENDOR_LABELS.yours} The manager's is ${rateText(managers)}.`);

const hundred = (share: number): number => Math.round(share * 100);
const some = (count: number, grade: number): string => `${formatCount(count)} ${count === 1 ? GRADE_LABELS[grade]!.one : GRADE_LABELS[grade]!.many}`;

/** What the simulation's rules say about the rate for this fair, one sentence or two for each. `name` is the fair's name as it opens. */
export function rateNotes({ floor, signatureTop, signatureName, halls, leaving }: RateRules, name: number): string[] {
  const top = PLAN.rate.most / 100, flat = leaving.filter((l) => hundred(l.high) - hundred(l.low) <= 1), moved = leaving.filter((l) => !flat.includes(l));
  const lows = [...new Set(moved.map((l) => hundred(l.low)))].sort((a, b) => a - b);
  return [
    `${rateText(floor)} is the least any stand pays.${halls.count > 0 ? ` The ${formatCount(halls.count)} stands in the halls pay ${rateText(halls.rate)}.` : ''}`,
    `Above ${rateText(signatureTop)} no new signature stand comes to any fair. At that rate or less they come only to a fair with a name above ${formatPercent(signatureName)}, and yours is ${formatPercent(name)}.`,
    ...flat.map((l) => `${capital(GRADE_LABELS[l.grade]!.many)} take any rate here: after a normal year about ${hundred(l.high)} in 100 leave, at ${rateText(floor)} and at ${rateText(top)} alike.`),
    ...(moved.length > 0 ? [`After a normal year at ${rateText(top)}, ${listed(moved.map((l) => `about ${hundred(l.high)} in 100 ${GRADE_LABELS[l.grade]!.many}`))} would leave. At ${rateText(floor)} it is about ${lows.length > 1 ? `${lows[0]} to ${lows.at(-1)}` : lows[0]} in 100.`] : []),
    'A higher rate also pushes up menu prices.',
  ];
}

/** How many stands the fair opens with, by grade. */
export const standsLine = (lists: readonly GradeList[]): string => `${formatCount(lists.reduce((sum, l) => sum + l.count, 0))} stands: ${listed(lists.map((l) => some(l.count, l.grade)))}.`;

/** What so many pop-ups do to a fair, when the simulation takes points off for them. */
export const shabbyLine = (): string => `Once more than ${formatPercent(TUNABLES.grades.shabbyFrom)} of the stands are pop-ups, guests find the fair shabby and take points off. Yours is past that.`;

/** What the simulation knows of one grade before the fair opens: hookups, and the way up. */
export function gradeLines({ count, noHookup, onTheWay, hookupNext }: GradeList): string[] {
  const { noHookupLeave } = TUNABLES.rv, { streak } = TUNABLES.grades;
  return [
    ...(noHookup === null ? [] : [noHookup === 0 ? 'All of them need a power hookup, and all have one.' : `${formatCount(noHookup)} of the ${formatCount(count)} need a power hookup and have none. For that alone about ${hundred(noHookupLeave)} in 100 of those leave over the winter.`]),
    ...(onTheWay === null ? [] : [`A stand that earns well for ${inWords(streak)} seasons in a row can move up a grade.${hookupNext ? ' It needs a power hookup then.' : ''} ${onTheWay === 0 ? 'None has a good season behind it yet.' : `${formatCount(onTheWay)} ${onTheWay === 1 ? 'has' : 'have'} one behind ${onTheWay === 1 ? 'it' : 'them'}.`}`]),
  ];
}

/** The name of a food at the start of a cell. */
export const foodText = (food: string): string => capital(food);

/** How many stands of a grade the forecast expects to be unhappy on closing day, against all of the grade. */
export const unhappyText = (unhappy: number, count: number): string => (Math.round(unhappy) === 0 ? 'hardly any unhappy at the end' : `about ${Math.round(unhappy)} of ${count} unhappy at the end`);

/** Menu prices against normal ones, where 1 is normal. */
export function menuText(index: number): string {
  const points = Math.round((index - 1) * 100);
  return points === 0 ? VENDOR_LABELS.normal : `about ${Math.abs(points)}% ${points > 0 ? 'above' : 'below'} normal`;
}

/** Everything a forecast says of one share of food sales. */
export interface RateOutlook { rate: number; menu: number; season: Forecast; stands: StandSeason; years: Years }

/** How a whole figure compares with another, for example 3 fewer. Null when both round to the same. */
function moreOf(mine: number, other: number, more = 'more', less = 'fewer'): string | null {
  const by = Math.round(mine) - Math.round(other);
  return by === 0 ? null : `${formatCount(Math.abs(by))} ${by > 0 ? more : less}`;
}
const inPoints = (mine: number, other: number, more = 'higher', less = 'lower'): string | null => { const by = Math.round(mine) - Math.round(other); return by === 0 ? null : `${Math.abs(by)} ${Math.abs(by) === 1 ? 'point' : 'points'} ${by > 0 ? more : less}`; };
const all = (stands: StandSeason): number => stands.unhappy.reduce((sum, n) => sum + n, 0);
const total = (dollars: number): string => `about ${formatMoney(near(dollars, PLAN.years.round.money))}`;
const totalChange = (by: number): string | null => { const size = Math.abs(near(by, PLAN.years.round.money)); return size === 0 ? null : `about ${formatMoney(size)} ${by > 0 ? 'more' : 'less'}`; };

/** What to expect at a rate, in three groups: this season, the first winter and the last season of the forecast. Each line is held against the manager's own rate. */
export function rateLines(mine: RateOutlook, theirs: RateOutlook, lists: readonly GradeList[]): { title: string; lines: Line[] }[] {
  const own = mine.rate !== theirs.rate, V = VENDOR_LABELS, count = lists.reduce((sum, l) => sum + l.count, 0);
  const note = (change: string | null): string => (own ? `${change ? `${capital(change)} than` : 'About the same as'} at the manager's ${rateText(theirs.rate)}.` : '');
  const by = (of: (grade: number) => number): string => `${capital(lists.map((l) => `${GRADE_LABELS[l.grade]!.many} ${of(l.grade)}`).join(', '))}.`, joined = (...notes: string[]): string => notes.filter((n) => n !== '').join(' ');
  const unhappy = Math.round(all(mine.stands)), { last } = mine.years, other = theirs.years.last, back = mine.years.back, theirBack = theirs.years.back;
  return [
    { title: V.now, lines: [
      { label: V.income, text: aboutText(mine.stands.commission, 'money'), note: note(changeText(mine.stands.commission - theirs.stands.commission, 'money')) },
      { label: V.menu, text: menuText(mine.menu), note: note(inPoints((mine.menu - 1) * 100, (theirs.menu - 1) * 100)) },
      { label: PLAN_LABELS.satisfaction, text: `about ${Math.round(mine.season.satisfaction)} of 100`, note: note(inPoints(mine.season.satisfaction, theirs.season.satisfaction)) },
      { label: V.unhappy, text: unhappy === 0 ? 'hardly any' : `about ${unhappy} of ${count}`, note: joined(unhappy === 0 ? '' : by((g) => Math.round(mine.stands.unhappy[g]!)), note(moreOf(all(mine.stands), all(theirs.stands)))) },
    ] },
    ...(back === null ? [] : [{ title: V.winter, lines: [
      { label: V.back, text: `about ${hundred(back)} in 100`, note: joined(by((g) => hundred(mine.years.backByGrade[g] ?? 1)), note(theirBack === null ? null : moreOf(back * 100, theirBack * 100))) },
    ] }]),
    { title: V.later, lines: [
      ...(last ? [
        ...(Math.round(last.popups) + Math.round(other?.popups ?? 0) === 0 ? [] : [{ label: V.popups, text: Math.round(last.popups) === 0 ? PLAN_LABELS.none : `about ${Math.round(last.popups)} of ${Math.round(last.stands)}`, note: other ? note(moreOf(last.popups, other.popups)) : '' }]),
        { label: V.signature, text: Math.round(last.signature) === 0 ? 'none, or hardly any' : `about ${Math.round(last.signature)}`, note: other ? note(moreOf(last.signature, other.signature)) : '' },
        { label: PLAN_LABELS.name, text: `about ${formatPercent(last.name)}`, note: other ? note(inPoints(last.name * 100, other.name * 100)) : '' },
      ] : []),
      { label: V.money, text: total(mine.years.money), note: note(totalChange(mine.years.money - theirs.years.money)) },
      ...(mine.years.ended + (own ? theirs.years.ended : 0) === 0 ? [] : [{ label: V.ended, text: `${mine.years.ended} of ${mine.years.runs} runs`, note: joined(last ? '' : V.nobody, own ? `At the manager's ${rateText(theirs.rate)}: ${theirs.years.ended}.` : '') }]),
    ] },
  ];
}

/** Where the figures over the years come from, and what is held in them. */
export const yearsNote = ({ runs, ended }: Years, manager: ManagerId): string =>
  `From ${runs} other fairs, each run for ${SEASONS} seasons by the ${MANAGERS[manager].toLowerCase()} manager. What you set is held in every season. The rest is the manager's to change.${ended > 0 && ended < runs ? ' The figures for the last season are of the runs that got there. The money counts them all.' : ''} The money is before loan payments and winter building. A stand counts as unhappy when its chance of leaving is above about ${100 - TUNABLES.mood.unhappyBelow} in 100.`;

/** The lines about the years at the end of a forecast. `these` is what the player's own plan is called, and `than` the one it is held against. With no plan of the player's own there is nothing to hold them against. */
export function yearsLines(mine: Years, managers: Years, own: boolean, than = PLAN_LABELS.theirPrices, these = PLAN_LABELS.these): string[] {
  const said = ({ last, money }: Years): string => `${last ? `the fair's name about ${formatPercent(last.name)}, about ${formatCount(near(last.visitors, PLAN.years.round.visitors))} visitors in season ${SEASONS}, and ` : ''}${total(money)} in all before loan payments`;
  return [
    `After ${SEASONS} seasons ${own ? these : than}: ${said(mine)}.`,
    ...(own ? [`${capital(than)}: ${said(managers)}.`] : []),
    ...(mine.ended + (own ? managers.ended : 0) === 0 ? [] : [`The lender ended ${mine.ended} of the ${mine.runs} runs before that${own ? `, and ${managers.ended} ${than}` : ''}.`]),
  ];
}

/** What another rate would do, against the one that is chosen: this season in one line, and the last season of the forecast in another. */
export function rateIdeaText(changed: RateOutlook, now: RateOutlook): { title: string; lines: string[] } {
  const { last, ended, runs } = changed.years, other = now.years.last;
  const later = !last ? [] : [
    `about ${some(Math.round(last.popups), 0)}`, `${Math.round(last.signature) === 0 ? 'no' : `about ${Math.round(last.signature)}`} ${Math.round(last.signature) === 1 ? GRADE_LABELS[3]!.one : GRADE_LABELS[3]!.many}`, `a name of about ${formatPercent(last.name)}`,
  ].slice(Math.round(last.popups) + Math.round(other?.popups ?? 0) === 0 ? 1 : 0);
  const money = totalChange(changed.years.money - now.years.money);
  return {
    title: `At ${rateText(changed.rate)}.`,
    lines: [
      `This season: ${changeText(changed.stands.commission - now.stands.commission, 'money') ?? 'about the same money'} from food sales.`,
      last ? `By season ${SEASONS}: ${listed(later)}. ${capital(money ?? 'about the same money')} over the ${SEASONS} seasons.${ended !== now.years.ended ? ` The lender ended ${ended} of ${runs} runs, not ${now.years.ended}.` : ''}` : `${VENDOR_LABELS.nobody} ${capital(money ?? 'about the same money')} in all.`,
    ],
  };
}

/** Whether the forecasts bear out the slow trap between two rates: the higher one brings more this season, and less money and a worse name over the years. A higher rate that ends every run has no name left to compare. */
export function trapHolds(low: RateOutlook, high: RateOutlook): boolean {
  const { money, name } = PLAN.years.round, worse = high.years.last === null || (low.years.last !== null && near(high.years.last.name, name) < near(low.years.last.name, name));
  return high.rate > low.rate && changeText(high.stands.commission - low.stands.commission, 'money') !== null && high.stands.commission > low.stands.commission && near(high.years.money - low.years.money, money) < 0 && worse;
}

/** The slow trap in the forecast's own figures, or null when they do not bear it out. */
export function trapText(low: RateOutlook, high: RateOutlook): string | null {
  if (!trapHolds(low, high)) return null;
  const a = low.years.last, b = high.years.last, against = (mine: string, theirs: string): string => `${mine} against ${theirs}`, signature = Math.round(b?.signature ?? 0);
  const more = changeText(high.stands.commission - low.stands.commission, 'money')!, less = totalChange(high.years.money - low.years.money)!;
  const later = !b ? VENDOR_LABELS.nobody : !a ? '' : `By season ${SEASONS} the fair has ${listed([...(Math.round(a.popups) + Math.round(b.popups) === 0 ? [] : [against(some(Math.round(b.popups), 0), String(Math.round(a.popups)))]), against(signature === 0 ? `no ${GRADE_LABELS[3]!.many}` : some(signature, 3), String(Math.round(a.signature))), against(`a name of ${formatPercent(b.name)}`, formatPercent(a.name))])}.`;
  return `At ${rateText(high.rate)} the fair keeps ${more} from food sales this season than at ${rateText(low.rate)}, because the stands have already signed. They judge the year in winter, and the bill comes then and after. ${later} All ${SEASONS} seasons together leave ${less}.`;
}

/** The words on the Staff tab. */
export const STAFF_LABELS = {
  title: 'Seasonal crews', reset: "Use the manager's sizes", yours: 'Your size.', these: 'with these crews', hardly: 'hardly any', days: 'Day by day', day: 'Day', pay: 'Payroll this season', opening: 'Opening week', of: 'crew size',
  note: `Everyone earns $${TUNABLES.staff.wage.toFixed(2)} an hour for ${NUMBER_WORDS[TUNABLES.staff.hoursPerDay]} hours a day. A size holds for all ${TUNABLES.calendar.seasonDays} days. On the grounds you can still move people from one crew to another.`,
  crews: { gate: 'Gate crew', sanitation: 'Cleaning crew', maintenance: 'Maintenance crew' } satisfies Record<Crew, string>,
  columns: { gate: 'Gate', sanitation: 'Cleaning', maintenance: 'Maintenance' } satisfies Record<Crew, string>,
  sizes: { lean: 'Lean', normal: 'Normal', full: 'Full' } satisfies Record<Size, string>,
  marks: { fine: 'Fine', tight: 'Tight', short: 'Short' } satisfies Record<Mark, string>,
  wait: 'Wait to get in', litter: 'Litter', still: 'Rides standing still', sameRides: 'The same at every crew size this season.',
  ideasNote: 'This season only. What you choose is followed over the years under What to expect.',
};

/** What a crew of some size is called in the middle of a sentence. */
const crewName = (crew: Crew, size: Size): string => `${STAFF_LABELS.sizes[size]} ${STAFF_LABELS.crews[crew]}`.toLowerCase();
const peopleText = (people: number): string => `${formatCount(people)} people`;

/** How many people a crew is and what it costs a day. */
export const crewText = ({ people, day }: { people: number; day: number }): string => `${peopleText(people)}, ${formatMoney(day)} a day`;

/** Whose the size of a crew is. With a size of the player's own it says how many the manager would have. */
export const whoseCrew = (size: Size, managers: number, manager: ManagerId): string => (size === 'normal' ? `The ${MANAGERS[manager].toLowerCase()} manager's size.` : `${STAFF_LABELS.yours} The manager's is ${peopleText(managers)}.`);

/** What too small a crew does, as the simulation has it. `byDay` is whether this fair's rides break down one by one. */
export function fewText(crew: Crew, byDay: boolean): string {
  if (crew === 'gate') return 'Too few: longer waits to get in, and guests take points off for them.';
  if (crew === 'sanitation') return 'Too few: litter builds up. Guests take points off for it, and the nights get tenser.';
  return byDay ? 'Too few: broken rides stand still for longer, and all rides wear faster from year to year.' : 'Too few: rides wear faster from year to year. This season they are out as often at any size.';
}

/** What a year with the maintenance crew does to the wear of the rides, as a share of all the wear there can be. */
export function wearText(change: number): string {
  const points = Math.abs(hundred(change)), said = `about ${points} ${points === 1 ? 'point' : 'points'} of 100`;
  return `A year at this size ${points === 0 ? 'leaves the wear of the rides about where it was' : change < 0 ? `takes ${said} off the wear of the rides` : `adds ${said} to the wear of the rides`}.`;
}

/** What a crew looks after on a day, short enough for a cell: minutes at the gate, and a share for litter and for rides standing still. */
export const figureText = (crew: Crew, figure: number): string => (crew === 'gate' ? `${Math.round(figure)} min` : `${hundred(figure)}%`);

/** What the marks of the twelve days go by, one sentence or two for each crew. */
export function daysNote(byDay: boolean): string[] {
  const { gate, sanitation, maintenance } = PLAN.crews.marks, W = STAFF_LABELS.columns;
  return [
    'How each crew stands up to the crowd on an average of the forecast seasons, with your whole plan.',
    `${W.gate}: the average wait to get in. Tight from ${gate.tight} minutes, short from ${gate.short}.`,
    `${W.sanitation}: litter, from 0% for clean to 100% for as bad as it gets. Tight from ${hundred(sanitation.tight)}%, short from ${hundred(sanitation.short)}%.`,
    byDay ? `${W.maintenance}: ride hours lost to breakdowns. Tight from ${hundred(maintenance.tight)}%, short from ${hundred(maintenance.short)}%.` : `${W.maintenance} has no marks at this fair: its size does not change the rides from one day to the next.`,
  ];
}

const minutes = (x: number): string => (Math.round(x) === 0 ? STAFF_LABELS.hardly : `about ${Math.round(x)} ${Math.round(x) === 1 ? 'minute' : 'minutes'}`);
const percent = (x: number): string => (hundred(x) === 0 ? STAFF_LABELS.hardly : `about ${hundred(x)}%`);
const ofTime = (x: number): string => (hundred(x) === 0 ? STAFF_LABELS.hardly : `${percent(x)} of the time`);
/** The worst of the twelve days for something, and how bad it is. */
const worstDay = (of: readonly number[]): { day: number; figure: number } => { const figure = Math.max(...of); return { day: of.indexOf(figure), figure }; };

/** What the crews' part of a forecast needs. */
export interface CrewOutlook { season: Forecast; crews: CrewSeason }

/** What to expect with the crews as they are: getting in, litter, rides, and then the score and the money as the other tabs have them. */
export function staffLines(mine: CrewOutlook, theirs: CrewOutlook, own: boolean): Line[] {
  const than = PLAN_LABELS.theirSizes, against = (text: string, other: string): string => (!own ? '' : text === other ? `The same as ${than}.` : `${capital(than)}: ${other}.`), joined = (...notes: string[]): string => notes.filter((n) => n !== '').join(' ');
  const worst = (name: string, list: readonly number[], said: (x: number) => string): string => { const { day, figure } = worstDay(list); return said(figure) === STAFF_LABELS.hardly ? '' : `${name} on ${dayText(day).long}: ${said(figure)}.`; };
  const { days, wait, litter, still } = mine.crews, byDay = days.every((d) => d.maintenance !== null), shared = forecastLines(mine.season, theirs.season, own, than);
  return [
    { label: STAFF_LABELS.wait, text: minutes(wait), note: joined(worst('Longest', days.map((d) => d.gate), minutes), against(minutes(wait), minutes(theirs.crews.wait))) },
    { label: STAFF_LABELS.litter, text: percent(litter), note: joined(worst('Worst', days.map((d) => d.sanitation), percent), against(percent(litter), percent(theirs.crews.litter))) },
    { label: STAFF_LABELS.still, text: ofTime(still), note: byDay ? against(percent(still), percent(theirs.crews.still)) : STAFF_LABELS.sameRides },
    ...[PLAN_LABELS.satisfaction, PLAN_LABELS.money].map((label) => shared.find((line) => line.label === label)!),
  ];
}

/** Where the Staff tab's forecast comes from, and what happens to the sizes over the years. */
export const staffNote = (season: Forecast, manager: ManagerId, orders = false): string => `${forecastNote(season, manager, orders)} Over the years a crew keeps the size you give it, and its head count follows the size of the crowd.`;

/** The season's payroll, crew by crew and in all, to the dollar as the books have it. */
export function payrollLines(mine: Payroll, theirs: Payroll, own: boolean): Line[] {
  const note = (part: Crew | 'all'): string => {
    const by = Math.round(mine[part] - theirs[part]);
    return !own || by === 0 ? '' : `${formatMoney(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than ${part === 'all' ? PLAN_LABELS.theirSizes : "at the manager's size"}.`;
  };
  return [
    ...CREWS.map((crew) => ({ label: STAFF_LABELS.crews[crew], text: formatMoney(mine[crew]), note: note(crew) })),
    { label: `Everyone else, ${peopleText(mine.otherPeople)}`, text: formatMoney(mine.others), note: '' },
    { label: 'All seasonal staff', text: formatMoney(mine.all), note: note('all') },
  ];
}

const repairText = (crews: number): string => `${inWords(crews)} repair ${crews === 1 ? 'crew' : 'crews'}`;

/** How many repair crews the maintenance crew makes in opening week, and what the next one takes. It says nothing of what is on the list. */
export const openingText = ({ people, crews, next }: { people: number; crews: number; next: number }): string =>
  `In opening week the maintenance crew also works the To fix list on the grounds. ${peopleText(people)} make ${repairText(crews)}. It takes ${formatCount(next)} to make ${inWords(crews + 1)}.`;

/** A forecast with one crew at some size: how many people that is, the repair crews and the wear by the simulation's rules. */
export interface CrewIdeaOutlook extends CrewOutlook { people: number; repair: number; wear: number }

/** What one crew does at another size, against the size it has: the pay and the money, and then what that crew looks after. */
export function crewIdeaText({ crew, size }: CrewIdea, changed: CrewIdeaOutlook, now: CrewIdeaOutlook): { title: string; lines: string[] } {
  const pay = Math.round(changed.crews.pay.all - now.crews.pay.all), money = changeText(changed.season.money - now.season.money, 'money');
  const goes = (from: string, to: string): string => (from === to ? `${to}, as now` : `from ${from} to ${to}`), worst = (of: (crews: CrewSeason) => number[], said: (x: number) => string): string => `On the worst day: ${goes(said(worstDay(of(now.crews)).figure), said(worstDay(of(changed.crews)).figure))}.`;
  const work = {
    gate: () => [`Average wait: ${goes(minutes(now.crews.wait), minutes(changed.crews.wait))}. ${worst((c) => c.days.map((d) => d.gate), minutes)}`],
    sanitation: () => [`${STAFF_LABELS.litter}: ${goes(percent(now.crews.litter), percent(changed.crews.litter))}. ${worst((c) => c.days.map((d) => d.sanitation), percent)}`],
    maintenance: () => [
      `${STAFF_LABELS.still}: ${goes(ofTime(now.crews.still), ofTime(changed.crews.still))}. ${wearText(changed.wear)}`,
      ...(changed.repair === now.repair ? [] : [`It makes ${repairText(changed.repair)} in opening week, not ${inWords(now.repair)}.`]),
    ],
  }[crew]();
  return {
    title: `${capital(crewName(crew, size))}, ${peopleText(changed.people)}.`,
    lines: [`${pay < 0 ? `Saves ${formatMoney(-pay)}` : `Costs ${formatMoney(pay)} more`} in pay. The season leaves ${money ?? 'about the same money'}.`, ...work],
  };
}

/** The four kinds of night in the simulation's order, for the head of a column and in full. */
export const NIGHT_LABELS: readonly { short: string; long: string }[] = [{ short: 'Mon to Thu', long: 'Monday to Thursday' }, { short: 'Fri', long: 'Friday' }, { short: 'Sat', long: 'Saturday' }, { short: 'Sun', long: 'Sunday' }];

const { nightStart: NIGHT, firstHour: FIRST, seasonDays: NIGHTS } = TUNABLES.calendar, LEVELS = TUNABLES.tension;
const EVENING = formatHour(FIRST + NIGHT);

/** The words on the Security tab. Trouble at night is told as groups with nobody to supervise them that gather in a crowd, and by place and time. It is never told as anything about who people are. Only the rules that are about age, the teen event, the chaperone rule and the teen curfew, name one, in their own name and line. Officers are the fair's own staff who stand, walk and are seen. */
export const SECURITY_LABELS = {
  day: 'Day patrol', dayNote: `Officers on the grounds from ${formatHour(FIRST)} to ${EVENING}, every day.`, daySpoken: 'Officers on the day patrol', dayLess: 'Fewer officers on the day patrol', dayMore: 'More officers on the day patrol',
  dayFew: 'Too few: guests take points off for it, and the nights start tenser.',
  night: `Night plan, from ${EVENING}`, zone: 'Zone', set: 'Your number', packed: 'A packed Saturday', all: 'Officers a night', cost: 'Cost a night', less: 'One officer fewer', more: 'One officer more', managers: 'manager',
  weights: { own: "The manager's own", even: 'Even on every night', busy: "The balanced manager's", heavy: 'Weight to busy nights' } satisfies Record<Weighting, string>, weighting: 'How the nights are weighted', theirs: "The manager's way.",
  marks: { calm: MOOD_LABELS.calm, restless: MOOD_LABELS.restless, tense: MOOD_LABELS.tense },
  tableNote: [
    'Your number for a zone is 100%. The weighting puts more or fewer of them on each kind of night. The simulation counts parts of a shift, so a column can be an officer off its sum.',
    `The marks are from the forecast seasons, with your whole plan. A zone has the mark that at least half of those nights reach: ${MOOD_LABELS.restless.toLowerCase()} from a tension of ${LEVELS.amber}, ${MOOD_LABELS.tense.toLowerCase()} from ${LEVELS.red}.`,
    'A packed Saturday is the fuller one of each season. With full cover nothing goes wrong in a zone while the fair is open, however tense it gets.',
    'After closing, a zone that had too few officers that evening can be broken into, damaged or left in a mess.',
  ],
  rules: 'Night rules', rulesNote: `Set before the season. They hold for all ${NIGHTS} days and cannot be changed on the grounds.`, on: 'On', off: 'Off', free: 'No charge', curfew: 'Teen curfew', chaperoneAt: 'The chaperone rule starts at', curfewAt: 'The curfew starts at',
  bill: 'Security this season', fixed: 'Command post, medics and radios', fixedNote: 'Fixed. The fair pays it even with no officers at all.', total: 'All security',
  top: 'Highest tension', restless: 'Nights a zone gets restless', tense: 'Nights a zone gets tense', found: 'Nights with something found', foundNote: 'Theft, damage or a mess after closing.', zoneClosed: 'A zone had to close', groundsClosed: 'The grounds had to close',
  wrong: 'How a night goes wrong', wrongNote: `Every zone has a tension from 0 to 100, counted from ${EVENING}. It rises where unsupervised groups gather in a crowd, and with crowding, litter, long food lines, poor light, late beer, a hot day and too small a day patrol. Officers in the zone bring it down. It goes in this order.`,
  can: 'What you can still do that night, on the grounds', actions: [[CHANGE_LABELS.officers, 'More officers calm a tense zone. A change also holds for the days after.'], [CHANGE_LABELS.zones, CHANGE_LABELS.zonesNote], [CHANGE_LABELS.grounds, CHANGE_LABELS.groundsNote]],
  ideasNote: 'This season only. What you choose is followed over the years under What to expect.', these: 'with this security', reset: "Use the manager's security", open: 'Open the gates on Wednesday',
};

const officersText = (n: number): string => `${formatCount(n)} ${Math.round(n) === 1 ? 'officer' : 'officers'}`;
const managerOf = (manager: ManagerId): string => `The ${MANAGERS[manager].toLowerCase()} manager's`;

/** Whose the day patrol is. With a number of the player's own it says how many the manager would send. */
export const whosePatrol = (officers: number, managers: number, manager: ManagerId): string => (officers === managers ? `${managerOf(manager)} number.` : `Your number. The manager's is ${formatCount(managers)}.`);

/** Whose the night plan is. */
export const whoseNight = ({ night, weight }: Pick<FullSecurity, 'night' | 'weight'>, managers: Pick<FullSecurity, 'night' | 'weight'>, manager: ManagerId): string =>
  (weight === managers.weight && night.every((n, zone) => n === managers.night[zone]) ? `${managerOf(manager)} night plan.` : 'Your night plan.');

/** What a way of weighting the nights is called under a manager, who has one of his own. */
export const weightName = (weight: Weighting, managers: Weighting): string => SECURITY_LABELS.weights[weight === managers && weight !== 'even' ? 'own' : weight];

/** What each way of weighting the nights does. */
export const weightNote = (weight: Weighting): string => ({ own: 'Fewer on quiet nights, more on busy ones.', even: 'The same officers on every night.', busy: 'Fewer on quiet nights, more on busy ones.', heavy: 'The largest share on Saturday.' })[weight];

/** How big the day patrol has to be on the fullest day, by the simulation's own measure. */
export const dayPatrolNote = ({ dayNeed }: Pick<NightSeason, 'dayNeed'>): string => `On the fullest day of a season about ${formatCount(dayNeed)} are enough. More officers than that do nothing more.`;

/** An hour counted from opening, as people say it. */
export const atHour = (hour: number): string => formatHour(FIRST + hour);

const complaintsText = (per: number): string => `about ${formatCount(per)} complaints for every 10,000 guests in the evening`;

/** One rule for the night: its name, its price, and what it does and what guests think of it, in the simulation's own numbers. */
export function nightRuleText(rule: NightRule, teens: TeenRules = USUAL_TEENS): { name: string; price: string; text: string } {
  const P = TUNABLES.policies, cost = ruleCost(rule, teens), { early } = PLAN.security, at = atHour, { chaperoneHour, curfew } = teens, after = TUNABLES.nights;
  const price = rule === 'lateActivity' ? `${formatMoney(P.activityCostPerNight)} a night, ${formatMoney(cost)} in all` : cost === 0 ? SECURITY_LABELS.free : formatMoney(cost);
  const [name, text] = ({
    // The simulation has it dark from its hour 12 on.
    lights: ['Better lighting', `The zones are brighter, so tension rises less from ${at(12)} on. The light also takes up to ${hundred(after.lights)}% off the chance of theft and damage after closing.`],
    cameras: ['Cameras', `They take ${LEVELS.cameras} points off the tension in every zone, every hour of the night, and up to ${hundred(after.cameras)}% off the chance of theft and damage after closing.`],
    lateActivity: ['Teen evening event', `The fair runs a staffed evening event for teens. It draws about ${hundred(LEVELS.activityTeens)}% of the unsupervised groups out of the crowd, and turns nobody away.${curfew === null ? '' : ` Once the curfew starts at ${at(curfew)} it does nothing more, and it is still paid for.`}`],
    beerCutoff: [`Beer sales stop at ${at(early.beerCutoff)}`, `Beer usually stops at ${at(USUAL.beerCutoff)}. The late hours are a little calmer, and the stands sell fewer drinks.`],
    bagChecks: ['Bag checks at the gates', `The gates let guests in ${hundred(TUNABLES.staff.bagCheckSlowdown)}% slower, and there are ${complaintsText(P.complaints.bagChecks)}. The checks do not lower the tension. A zone or the grounds have to close ${hundred(1 - TUNABLES.incidents.bagCheckSerious)}% less often when something does go wrong.`],
    chaperone: [`Chaperone rule after ${at(chaperoneHour)}`, heldHours(teens).chaperone === null ? 'The curfew takes its place.' : `After ${at(chaperoneHour)}, teens need an adult with them. That takes up to ${hundred(P.chaperoneCut)}% of the unsupervised groups out of the crowd. It works in full with ${TUNABLES.balance.chaperoneOfficers} officers on duty for every 100,000 guests of the day, less with fewer, and not at all with none. Some guests may stay away, and there are ${complaintsText(ruleComplaints({ chaperone: true, ...teens }) - ruleComplaints({ chaperone: false, curfew }))}. A later hour has a lower price and calms less.`],
    closeHour: [`Close at ${at(early.closeHour)}`, `An hour earlier than ${at(USUAL.closeHour)}. Officers are paid for an hour less, sales stop an hour sooner, and there are ${complaintsText(P.complaints.earlyClose)}.`],
  } satisfies Record<NightRule, [string, string]>)[rule];
  return { name, price, text };
}

/** The teen curfew: its price, and what it does and what guests think of it, for its hour or for any while there is none. */
export function curfewText({ curfew }: Pick<TeenRules, 'curfew'>): { name: string; price: string; text: string } {
  const costs = TEEN_HOURS.map((hour) => curfewCost({ curfew: hour })), complaints = complaintsText(ruleComplaints({ chaperone: false, curfew: curfew ?? TEEN_HOURS[0]! })), off = TUNABLES.nights.curfew.quiet, quiet = curfew === null ? Math.max(...off) : off[TEEN_HOURS.indexOf(curfew)]!;
  return {
    name: SECURITY_LABELS.curfew, price: curfew === null ? `${formatMoney(Math.min(...costs))} to ${formatMoney(Math.max(...costs))}` : formatMoney(curfewCost({ curfew })),
    text: `From ${curfew === null ? 'the hour you pick' : atHour(curfew)}, teens go home. The evenings can get calmer, but some families leave too, sales fall and there are ${curfew === null ? 'up to ' : ''}${complaints}. Fewer people are left at closing, which takes up to ${hundred(quiet)}% off the chance of theft and damage after closing. It needs as many officers as the chaperone rule, and does less with fewer. A later hour has a lower price and calms less.`,
  };
}

/** How the chaperone rule and the curfew go together, from the hours that the simulation has them hold. Empty unless both are on. */
export function bothRulesText({ rules, chaperoneHour, curfew }: Pick<FullSecurity, 'rules' | 'chaperoneHour' | 'curfew'>): string {
  if (!rules.chaperone || curfew === null) return '';
  const held = heldHours({ chaperoneHour, curfew });
  if (held.chaperone === null) return `Only the curfew counts, because it starts ${curfew < chaperoneHour ? 'first' : 'at the same hour'}. The chaperone rule does nothing and costs nothing.`;
  return `Both rules hold, each for its own part of the evening: teens need an adult from ${atHour(held.chaperone)} and go home at ${atHour(curfew)}. The curfew can also make theft and damage after closing rarer. The chaperone rule costs less, because it ends when the curfew starts.`;
}

/** A name as it reads in the middle of a sentence. */
const inside = (text: string): string => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

/** What the player set of security, for the line on the season page. */
function securityChoices({ day, night, weight, rules, chaperoneHour, curfew }: Security = {}): string[] {
  const zones = night?.filter((n) => n !== null).length ?? 0;
  const said = [
    ...(day === undefined ? [] : [`${formatCount(day)} on day patrol`]), ...(zones === 0 ? [] : [`night officers in ${zones} ${zones === 1 ? 'zone' : 'zones'}`]),
    ...(weight === undefined || weight === 'own' ? [] : [{ even: 'even on every night', busy: "weighted like the balanced manager's", heavy: 'weighted to busy nights' }[weight]]),
    ...RULES.flatMap((rule) => { const on = rules?.[rule], name = inside(rule !== 'chaperone' ? nightRuleText(rule).name : on && chaperoneHour !== undefined ? nightRuleText(rule, { chaperoneHour, curfew: null }).name : 'Chaperone rule'); return on === undefined ? [] : [on ? name : `no ${name}`]; }),
    ...(curfew === undefined ? [] : [curfew === null ? `no ${inside(SECURITY_LABELS.curfew)}` : `${inside(SECURITY_LABELS.curfew)} from ${atHour(curfew)}`]),
  ];
  return said.length === 0 ? [] : [`security (${said.join(', ')})`];
}

/** What stands beside the mark of a zone on a packed Saturday: how often it got that far, and the officers of full cover when there are fewer. Nothing for a zone that never did. */
export function coverText({ restless, tense, need }: Packed, officers: number): string {
  if (restless === 0) return '';
  const often = tense > 0 ? `${SECURITY_LABELS.marks.tense} in ${tense}` : `${SECURITY_LABELS.marks.restless} in ${restless}`;
  return `${often} of ${PLAN.forecast.played} seasons.${Math.round(officers) < Math.round(need) ? ` Full cover is about ${formatCount(need)}.` : ''}`;
}

/** The warnings of a night in the order they come, and what can follow them, in the words of the grounds page. */
export const warningSteps = (): string[] => [
  `${MOOD_LABELS.restless}, from ${LEVELS.amber}. The zone is getting restless. This is the first warning, and nothing goes wrong yet.`,
  `${MOOD_LABELS.tense}, from ${LEVELS.red}. More officers there would help.`,
  'A tense zone without full cover can go wrong. Something is broken there, a fight closes the zone or, rarely, a crowd panic closes the grounds. That can come in the same hour that it turns tense, so act on the first warning.',
];

/** What the Security tab needs of a forecast. */
export interface SecurityOutlook { season: Forecast; nights: NightSeason }

const outOf100 = (tension: number): string => `about ${formatCount(tension)} of 100`;
const seasonsText = (n: number, of: number): string => (n === 0 ? 'in none' : `in ${n} of ${of} seasons`);

/** What to expect with security as it is: the tension, the nights at each warning, what had to close, and then the score and the money as the other tabs have them. */
export function securityLines(mine: SecurityOutlook, theirs: SecurityOutlook, own: boolean): Line[] {
  const S = SECURITY_LABELS, than = PLAN_LABELS.theirSecurity, a = mine.nights, b = theirs.nights, shared = forecastLines(mine.season, theirs.season, own, than);
  const against = (text: string, other: string): string => (!own ? '' : text === other ? `The same as ${than}.` : `${capital(than)}: ${inside(other)}.`), joined = (...notes: string[]): string => notes.filter((n) => n !== '').join(' ');
  const line = (label: string, of: (nights: NightSeason) => string, ...notes: string[]): Line => ({ label, text: of(a), note: joined(...notes, against(of(a), of(b))) }), closes = (label: string, of: (nights: NightSeason) => number): Line => { const said = (n: NightSeason): string => seasonsText(of(n), n.seasons); return { ...line(label, said), ...(of(a) + of(b) === 0 ? { note: '' } : {}) }; };
  return [
    { label: S.top, text: outOf100(a.top), note: joined(`In the ${ZONE_LABELS[a.where]!}. In the worst of the ${a.seasons} seasons: ${formatCount(a.worst)}.`, against(outOf100(a.top), outOf100(b.top)).replace(' of 100.', '.')) },
    line(S.restless, (n) => fullDaysText(n.restless), `Tension of ${LEVELS.amber} or more.`), line(S.tense, (n) => fullDaysText(n.tense), `Tension of ${LEVELS.red} or more.`), line(S.found, (n) => fullDaysText(n.found), S.foundNote),
    closes(S.zoneClosed, (n) => n.zoneClosed), closes(S.groundsClosed, (n) => n.groundsClosed),
    ...[PLAN_LABELS.satisfaction, PLAN_LABELS.money].map((label) => shared.find((l) => l.label === label)!),
  ];
}

/** Where the Security tab's forecast comes from, and what happens to the plan over the years. */
export const securityNote = (season: Forecast, manager: ManagerId, orders = false): string => `${forecastNote(season, manager, orders)} Over the years a number you set stays as it is. The manager's follow the size of the crowd.`;

/** What security costs the season, line by line, to the dollar as the books of the forecast seasons have it. */
export function securityBill(mine: SecurityBill, theirs: SecurityBill, now: Pick<FullSecurity, 'rules' | 'chaperoneHour' | 'curfew'>, own: boolean): Line[] {
  const S = SECURITY_LABELS, note = (a: number, b: number): string => { const by = Math.round(a - b); return !own || by === 0 ? '' : `${formatMoney(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than ${PLAN_LABELS.theirSecurity}.`; };
  return [
    { label: S.day, text: formatMoney(mine.day), note: note(mine.day, theirs.day) }, { label: 'Night officers', text: formatMoney(mine.night), note: note(mine.night, theirs.night) },
    { label: S.fixed, text: formatMoney(mine.fixed), note: S.fixedNote },
    ...RULES.filter((rule) => now.rules[rule]).map((rule) => ({ label: nightRuleText(rule, now).name, text: ruleCost(rule, now) === 0 ? S.free : formatMoney(mine.rules[rule]), note: '' })),
    ...(now.curfew === null ? [] : [{ label: `${S.curfew} from ${atHour(now.curfew)}`, text: formatMoney(mine.curfew), note: '' }]),
    { label: S.total, text: formatMoney(mine.all), note: note(mine.all, theirs.all) },
  ];
}

/** What one change to security would do this season, against the plan as it stands: the money and the score, and then the nights. */
export function securityIdeaText({ id, security, zone }: SecurityIdea, changed: SecurityOutlook, now: SecurityOutlook): { title: string; lines: string[] } {
  const S = SECURITY_LABELS, a = changed.nights, b = now.nights, money = changeText(changed.season.money - now.season.money, 'money'), points = inPoints(changed.season.satisfaction, now.season.satisfaction);
  const title = { day: `${S.day} of ${formatCount(security.day)}, half of now.`, zone: `${officersText(security.night[zone]!)} in the ${ZONE_LABELS[zone]!}.`, rule: `${nightRuleText('chaperone', security).name}, ${(security.rules.chaperone ? S.on : S.off).toLowerCase()}.` }[id];
  const goes = (from: string, to: string): string => (from === to ? `${to}, as now` : `from ${from} to ${to}`)
  const closed = ([[S.zoneClosed, 'zoneClosed'], [S.groundsClosed, 'groundsClosed']] as const).filter(([, k]) => a[k] !== b[k]).map(([label, k]) => `${label}: from ${b[k] === 0 ? 'none' : `${b[k]} of ${b.seasons} seasons`} to ${a[k] === 0 ? 'none' : `${a[k]} of ${a.seasons} seasons`}.`);
  return {
    title,
    lines: [
      `The season leaves ${money ?? 'about the same money'}. Satisfaction: ${points ?? 'about the same'}.`,
      `${S.top}: ${goes(outOf100(b.top), outOf100(a.top)).replace(' of 100 to', ' to')}. ${S.tense}: ${goes(inside(fullDaysText(b.tense)), inside(fullDaysText(a.tense)))}.`,
      ...(closed.length === 0 ? [] : [closed.join(' ')]),
    ],
  };
}

/** The names of the theme cards. */
export const THEME_LABELS: Record<CardId, string> = {
  family: 'Family Discount Day', senior: 'Senior Day', kids: 'Kids Day', college: 'College Student Day', veterans: 'Veterans and Military Day', charity: 'Charity Drive Day', freeMorning: 'Free Morning', sensory: 'Sensory Friendly Morning', cause: 'Cause Day',
  seniorMorning: 'Senior Day with a free morning',
};

/** The closing shows, as a choice and as a mark on a day. */
export const SHOW_LABELS: Record<ShowKind, string> = { none: 'No show', fireworks: 'Fireworks', drones: 'Drone show' };

const { themes: THEMES, dealDay: DEAL, show: SHOW } = TUNABLES;

/** The words on the Calendar tab. A theme day is an offer to a group of guests, and is named as its card is. Of an evening they say only that it is calmer or busier. */
export const CALENDAR_LABELS = {
  title: `The ${NIGHTS} days`, note: 'Press a day to give it a theme. The guests under each day are about how many the forecast seasons had, with your whole plan. A number with a plus or a minus is the change from the manager\'s calendar.', guests: 'guests',
  none: 'No theme', noneNote: 'A day like any other.', themeFor: 'Theme for',
  deal: 'Food deal days', dealNote: 'Press the days on which every food stand sells a small portion at a low price.', dealPrice: 'Deal price', dealPriceNote: 'For the small portion, at every stand', dealSpoken: 'Deal price', dealLess: 'Lower deal price', dealMore: 'Higher deal price', dealOn: 'Deal', off: 'Off',
  show: `Closing show, at ${atHour(SHOW.hour)}`, showKind: 'Kind of show', showNights: 'Show nights', showOn: 'Show', crew: 'Traffic crew on show nights', crews: { none: 'None', half: 'Half', full: 'Full' },
  bill: 'The calendar this season', reset: "Use the manager's calendar", clear: 'Clear themes, deals and shows', these: 'with this calendar', ideasNote: 'This season only. What you choose is followed over the years under What to expect.',
  themes: 'Setting up the themes', themesNote: 'What cheaper tickets cost the gate is in the money above.', shows: 'Closing shows', deals: 'Food deal days', dealsNote: 'The fair pays nothing for them. The stands carry the cost.', all: 'The whole calendar', free: 'No charge',
  held: 'Shows that go up', crowd: 'Guests at the show',
};

/** What holds for all the theme days of a fair, in the simulation's own numbers and on its level. */
export function themeNotes({ level, older, freshDays, days, fewer, costlier }: ThemeFacts): string[] {
  const on = onLevel(level);
  return [
    ...(costlier.length > 0 ? [`Theme days cost more ${on}. With ${inWords(costlier.length)} of the ${inWords(Object.keys(THEME_LABELS).length - 1)} the fair is left with less than on the other levels: they cost more to set up, cut the ticket price by more, or bring fewer guests who pay.`] : []),
    `A day has room for one theme. The second time the same one runs in a season it brings about ${hundred(THEMES.repeat)}% of the guests and points of the first time, and the third time about ${hundred(THEMES.repeat ** 2)}%.${older ? ` A ${THEME_LABELS.freeMorning} brings as many guests every time.` : ''}`,
    ...(older ? [] : [`On a Friday to Sunday about as many extra guests come, which is a smaller share of the bigger crowd. With more than ${inWords(freshDays)} theme days in a season each one brings a few fewer: about ${hundred(fewer)}% fewer with ${days}.`]),
    `All the themes of a season together add no more than ${THEMES.goodwillCap} points, counted over their days.`,
    'On a day when the parking lots fill anyway, a theme brings few extra guests, and cheaper tickets mostly go to people who would have come at the usual price. More guests can also mean longer lines, which take points off.',
  ];
}

/** The price of a food deal: whole dollars, or with its cents. */
export const dealText = (price: number): string => (Number.isInteger(price) ? formatMoney(price) : formatPrice(price));

const inTen = (share: number): string => `${inWords(Math.round(share * 10))} in ten`;
const pointsText = (points: number): string => `${points.toFixed(1)} ${points.toFixed(1) === '1.0' ? 'point' : 'points'}`;
const off = (pays: number): number => hundred(1 - pays);

/** How many paying guests come along, in whole people: about three for every two, for example. */
function companyText(each: number): string {
  const seniors = Array.from({ length: 10 }, (_, i) => i + 1).find((n) => Math.abs(each * n - Math.round(each * n)) < 1e-6 && each * n > 0.5) ?? 10, along = Math.round(each * seniors);
  return `For every ${seniors === 1 ? 'one' : inWords(seniors)} who ${seniors === 1 ? 'comes' : 'come'} for it, about ${inWords(along)} paying ${along === 1 ? 'guest comes' : 'guests come'} along.`;
}

/** What a theme offers and to whom, and what else it changes, in the numbers this fair plays the card by. */
function offerText({ card, rules, ticket, free }: CardFacts): string {
  const { rides, bring, heatRisk = 1, quietRides, pays } = rules, others = pays.slice(1).map(off).sort((a, b) => a - b), average = `That takes about ${hundred(ticket)}% off the average ticket.`, noon = TUNABLES.promotions;
  return ({
    family: `Families pay about ${off(pays[0]!)}% less to get in, and other guests ${others[0]}% to ${others.at(-1)}% less. The ride wristband costs about ${off(rides?.price ?? 1)}% less until ${atHour(rides?.to ?? 0)}. Families go home a little earlier in the evening.`,
    senior: `Seniors get in free. ${companyText(bring?.per ?? 0)} On a hot day the risk of heat illness is about ${hundred(heatRisk - 1)}% higher.`,
    kids: `Rides cost families about ${off(rides?.price ?? 1)}% less from ${atHour(rides?.from ?? 0)} to ${atHour(rides?.to ?? 0)}.`,
    college: `Students with ID pay less to get in. ${average} Guests come later in the day and want more food and drinks in the evening, and the evening is busier.`,
    veterans: `Veterans and service members with ID get in free. ${average} The evening is calmer.`,
    charity: `A donation at the gate makes the second ticket free. ${average}`,
    freeMorning: `About ${hundred(free)} in 100 of the guests who come before ${formatHour(FIRST + noon.freeMorningHours).replace('12 PM', 'noon')} get in free, and some come earlier for it.`,
    sensory: `Rides run without lights and sound until ${atHour(quietRides?.to ?? 0)}. Thrill rides take in about ${off(quietRides?.spend ?? 1)}% less until then.`,
    cause: 'Booths for a good cause. Every ticket keeps its usual price.',
  } satisfies Record<Card, string>)[card];
}

/** A theme card as the list has it: its name, its price, the offer, and what it brings. */
export function cardText(facts: CardFacts): { name: string; price: string; offer: string; brings: string } {
  const { card, cost, guests, weekday, points, moves } = facts, more = hundred(guests), rides = card === 'kids' ? ' with the rides for small children that this fair has' : '';
  const come = guests === 0 ? 'It brings no extra guests.' : more === 0 ? 'It brings hardly any extra guests.' : `Up to about ${more}% more guests${rides}, on a ${weekday ? 'Monday to Thursday' : 'day'} with room to park.${moves ? ` About ${inTen(THEMES.shifted)} of them would have come on another day.` : ''}`;
  return { name: THEME_LABELS[card], price: cost === 0 ? CALENDAR_LABELS.free : formatMoney(cost), offer: offerText(facts), brings: `${come} The day's score gets up to ${pointsText(points)} for it.` };
}

/** What a food deal day does at its price, in the simulation's own numbers: the guests, what they buy, the stands, and what too many of them do. `leaving` is how many more of each grade leave for one deal day too many. */
export function dealLines({ price, days, guests, foods, smaller, slower, thin, points }: DealFacts, leaving: readonly number[]): string[] {
  const { tolerated, freshDays } = DEAL, most = leaving.indexOf(Math.max(...leaving)), grades = GRADE_LABELS.filter((_, i) => leaving[i]! > 0).map((g) => g.many);
  return [
    `At ${dealText(price)}, up to about ${hundred(guests)}% more guests come on a deal day with room to park. They do not come from your other days.`,
    `Guests want about ${hundred(foods)}% more foods, and the average sale is about ${hundred(smaller)}% smaller. A small portion is a lot of work for its price, so a kitchen can sell about ${hundred(slower)}% less in an hour and the food lines can get longer. For trying more stands guests give the day about ${pointsText(points)}.`,
    `The fair keeps its usual share of every sale and pays nothing. The stands carry the cost: about ${(thin * 100).toFixed(1)} cents more on every dollar they sell that day.`,
    `${days > freshDays ? `You have ${inWords(days)}. ` : ''}With more than ${inWords(freshDays)} in a season each one brings fewer guests, and more ${listed(grades)} leave in the winter. For each one past ${inWords(tolerated)}, about ${hundred(leaving[most]!)} in 100 more of the ${GRADE_LABELS[most]!.many} go.`,
  ];
}

/** What each show costs a night, for its button. */
export const showPrice = (kind: ShowKind): string => (kind === 'none' ? CALENDAR_LABELS.free : `${formatMoney(SHOW.cost[kind])} a night`);

/** The name and the price of a size of the traffic crew. */
export function trafficText(crew: number): { name: string; price: string } {
  const { crews } = CALENDAR_LABELS;
  return { name: crew === 0 ? crews.none : crew === 1 ? crews.full : crew === 0.5 ? crews.half : formatPercent(crew), price: crew === 0 ? CALENDAR_LABELS.free : `${formatMoney(SHOW.exitCrewCost * crew)} a night` };
}

/** What a closing show does, in the simulation's own numbers: who stays and comes, the evening, the weather, and more nights than a few. */
export function showLines({ stay, weekend, week }: ShowFacts, kind: ShowKind): string[] {
  return [
    `About ${hundred(stay)}% of the guests who would have gone home from ${atHour(SHOW.stayFrom)} on stay for it. From ${atHour(SHOW.arrivalsFrom)} about ${hundred(weekend)}% more arrive on a Friday or Saturday, and about ${hundred(week)}% more on other nights.`,
    'More guests stay late and the evening is busier. The night plan is on the Security tab.',
    `Those who see it give points for it, up to ${SHOW.bonus[1]} on the day's score. While it runs, stands and rides take in less, because people watch.`,
    `Rain or a storm calls it off. The fair still pays ${hundred(SHOW.cancelShare)}% of the show and all of the traffic crew, and guests who waited take points off.${kind === 'drones' ? ` Wind also grounds the drones on about ${hundred(SHOW.droneWind)} nights in 100.` : ''}`,
    ...(kind === 'fireworks' ? [`Fireworks are loud, and bring about ${SHOW.noise.fireworks} complaints a show. Drones make no noise.`] : []),
    `With more than ${inWords(SHOW.freshNights)} show nights in a season each one pulls less.`,
  ];
}

/** What the traffic crew does for the drive home, in the simulation's own numbers. */
export const trafficLine = ({ exits }: ShowFacts): string =>
  `After a show everyone leaves at once. The exits clear about ${listed([...exits].reverse().map(({ crew, guests }) => `${formatCount(guests)} guests with ${crew === 0 ? 'no crew' : crew === 1 ? 'the full crew' : `${crew === 0.5 ? 'half' : formatPercent(crew)} of it`}`))} before a line forms. For a longer line guests take points off.`;

/** Why no show runs, when the grounds close before it could start. Empty otherwise. */
export const noShowText = (closes: boolean, booked: number): string => (closes && booked > 0 ? `No show runs, and none is paid for: "${nightRuleText('closeHour').name}" is on in the Security tab, and the show starts at ${atHour(SHOW.hour)}.` : '');

/** What is on a day, as the marks under its name: the theme, the food deal, the show, the concert and the parade. Without a bill of the player's the concert is one of the manager's sizes, from `concerts`. */
export function dayMarks({ themes, dealDays, dealPrice, show, bill, parade }: FullCalendar, day: number, closes = false, concerts: readonly ConcertTier[] = []): { kind: 'theme' | 'deal' | 'show' | 'act' | 'parade'; text: string }[] {
  const card = themes[day], act = bill?.[day], size = bill ? 'none' : concerts[day] ?? 'none';
  return [
    ...(card ? [{ kind: 'theme' as const, text: THEME_LABELS[card] }] : []), ...(dealDays.includes(day) ? [{ kind: 'deal' as const, text: `${dealText(dealPrice)} food` }] : []),
    ...(show.kind !== 'none' && show.days.includes(day) && !closes ? [{ kind: 'show' as const, text: SHOW_LABELS[show.kind] }] : []),
    ...(act ? [{ kind: 'act' as const, text: actName(act.act) }] : size === 'none' ? [] : [{ kind: 'act' as const, text: SIZE_LABELS[size] }]),
    ...(parade?.days.includes(day) ? [{ kind: 'parade' as const, text: `Parade, ${paradeTimeText(parade.time).at}` }] : []),
  ];
}

/** About how many guests a day has, and how many more or fewer that is than with the manager's calendar. */
export function dayGuests(guests: number, managers: number): { guests: string; change: string } {
  const { guests: size } = SCHEDULE.round, by = near(guests, size) - near(managers, size);
  return { guests: formatCount(near(guests, size)), change: by === 0 ? '' : `${by > 0 ? '+' : '\u2212'}${formatCount(Math.abs(by))}` };
}

const nothingOn = ({ themes, dealDays, show, bill, parade }: FullCalendar): boolean => themes.every((card) => card === null) && dealDays.length === 0 && show.days.length === 0 && !bill && !parade;

/** What a calendar has on, in a few words, with the nights of the manager's concerts. */
const calendarSays = ({ themes, dealDays, show }: FullCalendar, concerts: number): string => {
  const on = themes.filter((card) => card !== null).length;
  return listed([
    ...(on === 0 ? [] : [times(on, 'theme day')]), ...(dealDays.length === 0 ? [] : [`food deals on ${times(dealDays.length, 'day')}`]),
    ...(show.days.length === 0 ? [] : [`${inside(SHOW_LABELS[show.kind])} on ${times(show.days.length, 'night')}`]), ...(concerts === 0 ? [] : [`concerts on ${times(concerts, 'night')}`]),
  ]);
};

/** Whose the calendar is, what a manager's has on, and that it is empty when it is, but for the concerts he has on so many nights. `now` is the calendar as it stands, for one of the player's with no theme, food deal or show left. */
export function whoseCalendar(own: boolean, managers: FullCalendar, manager: ManagerId, concerts = 0, now: FullCalendar = managers): string {
  const but = concerts === 0 ? '' : ` but for concerts on ${times(concerts, 'night')}`, empty = nothingOn(managers);
  if (own) return `Your calendar${nothingRuns(now) && !empty ? `: ${NOTHING_RUNS}` : ''}. The manager's ${empty ? `is empty${but}` : `has ${calendarSays(managers, concerts)}`}.`;
  return `${managerOf(manager)} calendar${empty ? ` is empty${but}: no theme, no food deal${but ? ', no closing show and no parade' : ' and no closing show'}` : `: ${calendarSays(managers, concerts)}`}.`;
}

/** A calendar with no theme, food deal or show on it, in words. */
const NOTHING_RUNS = 'no theme day, no food deal and no closing show';

const times = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** What the player set of the calendar, for the line on the season page. */
function calendarChoices({ themes = {}, dealDays, dealPrice, show, crew, bill, parade }: Calendar = {}): string[] {
  const price = dealPrice === undefined ? '' : `${dealText(dealPrice)} `, traffic = crew === undefined ? '' : crew === 0 ? 'no traffic crew' : crew === 1 ? 'the full traffic crew' : `${crew === 0.5 ? 'half' : formatPercent(crew)} the traffic crew`, booked = bill?.filter((b) => b !== null).length ?? 0;
  const bare = Object.entries(themes).flatMap(([day, card]) => (card === null ? [dayText(Number(day)).short] : []));
  const said = [
    ...Object.entries(themes).flatMap(([day, card]) => (card === null ? [] : [`${THEME_LABELS[card]} on ${dayText(Number(day)).short}`])),
    ...(bare.length === 0 ? [] : [`no theme on ${listed(bare)}`]),
    ...(dealDays === undefined ? (price ? [`${price}food deal`] : []) : [dealDays.length === 0 ? 'no food deal' : `${price}food deal on ${times(dealDays.length, 'day')}`]),
    ...(show === undefined ? [] : [show.days.length === 0 ? 'no closing show' : `${inside(SHOW_LABELS[show.kind])} on ${times(show.days.length, 'night')}`]), ...(traffic ? [traffic] : []),
    ...(bill ? [booked === 0 ? 'no concerts' : `your own acts on ${times(booked, 'night')}`] : []), ...(parade ? [parade.days.length === 0 ? 'no parade' : `${parade.time} parade on ${times(parade.days.length, 'day')}`] : []),
  ];
  return said.length === 0 ? [] : [`calendar (${said.join(', ')})`];
}

/** What the Calendar tab needs of a forecast. */
export interface CalendarOutlook { season: Forecast; calendar: CalendarSeason }

/** What to expect with the calendar as it is: the same lines as for the prices, and then how the shows go. */
export function calendarLines(mine: CalendarOutlook, theirs: CalendarOutlook, own: boolean): Line[] {
  const { booked, held, crowd, points, traffic } = mine.calendar, C = CALENDAR_LABELS;
  return [
    ...forecastLines(mine.season, theirs.season, own, PLAN_LABELS.theirCalendar),
    ...(booked === 0 ? [] : [{ label: C.held, text: `${held} of ${booked}`, note: `Counted over the ${PLAN.forecast.played} forecast seasons.${held < booked ? ' Weather called off the rest.' : ''}` }]),
    ...(held === 0 ? [] : [{ label: C.crowd, text: `about ${formatCount(near(crowd, SCHEDULE.round.guests))} a night`, note: `The day's score gets about ${pointsText(points)} for the show and loses ${traffic < 0.05 ? 'nothing' : `about ${pointsText(traffic)}`} for the traffic going home.` }]),
  ];
}

/** Where the Calendar tab's forecast comes from, and what happens to the calendar over the years. */
export const calendarNote = (season: Forecast, manager: ManagerId, orders = false): string => `${forecastNote(season, manager, orders)} Over the years the calendar runs again every season.`;

/** What the calendar costs the fair in a season, line by line, on average as the books of the forecast seasons have it. With `stage` the concerts and the parade have their lines, and their part of the sum. */
export function calendarBill(mine: CalendarBill, theirs: CalendarBill, now: FullCalendar, own: boolean, stage?: { mine: StageSeason; theirs: StageSeason }): Line[] {
  const C = CALENDAR_LABELS, S = STAGE_LABELS, costs = (s: StageSeason | undefined): number => (s ? s.booking + s.paradeCost : 0), all = mine.all + costs(stage?.mine), by = Math.round(all - theirs.all - costs(stage?.theirs));
  return [
    { label: C.themes, text: formatMoney(mine.themes), note: now.themes.some((card) => card !== null) ? C.themesNote : '' },
    { label: C.deals, text: now.dealDays.length === 0 ? PLAN_LABELS.none : C.free, note: now.dealDays.length === 0 ? '' : C.dealsNote },
    { label: C.shows, text: formatMoney(mine.shows), note: '' }, { label: C.crew, text: formatMoney(mine.crew), note: '' },
    ...(stage ? [
      { label: S.booked, text: formatMoney(stage.mine.booking), note: stage.mine.booking === 0 ? '' : `${S.inFull} Tickets bring in ${aboutText(stage.mine.income, 'money')}.` },
      { label: S.parade, text: stage.mine.parades === 0 ? PLAN_LABELS.none : formatMoney(stage.mine.paradeCost), note: stage.mine.floats === 0 ? '' : `The sponsors of the floats pay the fair ${formatMoney(stage.mine.floats)}.` },
    ] : []),
    { label: C.all, text: formatMoney(all), note: !own || by === 0 ? '' : `${formatMoney(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than ${PLAN_LABELS.theirCalendar}.` },
  ];
}

/** What one change to the calendar would do this season, against the plan as it stands. */
export function calendarIdeaText({ id, calendar, day, card }: CalendarIdea, changed: CalendarOutlook, now: CalendarOutlook): { title: string; lines: string[] } {
  const title = {
    deal: `Food deals at ${dealText(calendar.dealPrice)} on both Thursdays.`, show: `${SHOW_LABELS[calendar.show.kind]} on both Saturdays.`, theme: card ? `${THEME_LABELS[card]} on ${dayText(day!).long}.` : '', crew: `${calendar.crew === 0 ? 'No' : 'A full'} traffic crew on show nights.`, clear: 'No theme days, no food deals and no closing shows.',
  }[id];
  return { title, lines: [seasonChange(changed.season, now.season)] };
}

/** What a change does to a season in one line: visitors, money and the guests' score. */
function seasonChange(changed: Forecast, now: Forecast): string {
  const visitors = changeText(changed.visitors - now.visitors, 'visitors') ?? 'about as many visitors', money = changeText(changed.money - now.money, 'money') ?? 'about the same money', points = inPoints(changed.satisfaction, now.satisfaction);
  return `${capital(visitors)} and ${money}. Satisfaction: ${points ?? 'about the same'}.`;
}

/** What the report of a day says of its theme, its food deal and its closing show, from the day's own figures. */
export function dayCalendarLines(result: DayResult, on: OnTheDay = {}): string[] {
  const { theme, dealPrice } = on, { show, exitQueue, dealDay } = result.satisfactionLines, each = result.visitors > 0 ? result.foodItems / result.visitors : 0, cost = formatMoney(result.showCost);
  return [
    ...(theme ? [`${THEME_LABELS[theme.card]}: it cost ${result.themeCost === 0 ? 'nothing' : formatMoney(result.themeCost)} to set up, and the day's score got ${pointsText(theme.points)} for it. The gate took in ${formatPrice(result.visitors > 0 ? result.gate / result.visitors : 0)} for each guest.`] : []),
    ...(dealPrice === undefined ? [] : [`Food deal at ${dealText(dealPrice)}: guests bought about ${Math.round(each * 10)} foods for every ten of them, and the day's score got ${pointsText(dealDay)} for it.`]),
    ...(result.show === 'on' ? [`The closing show cost ${cost} in all. The day's score got ${pointsText(show)} for it and lost ${-exitQueue < 0.05 ? 'nothing' : pointsText(-exitQueue)} for the traffic going home.`] : []),
    ...(result.show === 'cancelled' ? [`The cancelled closing show still cost ${cost}, and the day's score lost ${pointsText(-show)} for it.`] : []),
  ];
}

/** What was on a day, in a few words under its name: the theme, the food deal, the act of a bill and the parade. */
export const onText = ({ theme, dealPrice, act, parade }: OnTheDay): string => [...(theme ? [THEME_LABELS[theme.card]] : []), ...(dealPrice === undefined ? [] : [`${dealText(dealPrice)} food`]), ...(act ? [actName(act.act)] : []), ...(parade ? ['parade'] : [])].join(', ');

/** What a season's calendar came to, for the season page: how many theme days and what they cost to set up, the food deals, and how many of the shows went up, or that there was nothing of the kind. */
export function seasonCalendarLine({ days, costs }: Pick<SeasonResult, 'days' | 'costs'>, { calendar, dealDays }: Pick<Policy, 'calendar' | 'dealDays'>): string {
  const themes = calendar.filter((card) => card !== null).length, booked = days.filter((d) => d.show !== 'none').length, held = days.filter((d) => d.show === 'on').length;
  const said = [
    ...(themes === 0 ? [] : [`${times(themes, 'theme day')} for ${formatMoney(costs.themes)}`]), ...(dealDays.length === 0 ? [] : [times(dealDays.length, 'food deal day')]),
    ...(booked === 0 ? [] : [`${times(booked, 'closing show')} for ${formatMoney(costs.show)} (${held} went up)`]),
  ];
  return `The calendar: ${said.length === 0 ? NOTHING_RUNS : listed(said)}.`;
}

const { concerts: HALL, acts: ACT_RULES, later: { parade: PARADE } } = TUNABLES;

/** The manager's concerts, which are sizes and have no name. */
export const SIZE_LABELS: Record<ConcertTier, string> = { none: 'No concert', local: 'Small act', mid: 'Mid-size act', top: 'Big act' };

const ACT_LEVELS: Record<ActLevel, string> = { local: 'Local act', regional: 'Regional act', national: 'National act', headliner: 'Headliner' };

/** The words for the concerts and the parade. An act is told by its name, its level, who buys its tickets and its numbers. What it does to an evening is told only by how many guests are there. */
export const STAGE_LABELS = {
  concerts: 'Concerts', concertsNote: 'One show a night in the concert hall. A ticket includes admission to the fair.',
  start: 'Book the acts yourself', startNote: "It starts with the acts nearest the manager's sizes, night for night. From then on your bill stands for all twelve nights.", back: "Use the manager's concerts",
  pick: 'Press a night to change its act or its ticket price.', price: 'Ticket price', priceSpoken: 'Ticket price', less: 'Lower ticket price', more: 'Higher ticket price', dark: 'No concert on this night', acts: 'Pick an act', actsNote: 'The figures are for this night at the usual price of each act, with the rest of your bill as it is.',
  figures: 'Averages over the forecast seasons for this day alone. What it does to the other days is in the forecast.',
  parade: 'Parade', none: 'No parade', noneNote: 'No charge', days: 'Parade days', on: 'Parade', off: 'Off', floats: 'Floats', floatsSpoken: 'Number of floats', fewer: 'One float fewer', another: 'One float more',
  booked: 'Booking the acts', inFull: 'Paid in full at the fair in this first season.', sold: 'Concert tickets sold', left: 'Ticket income less booking prices', ran: 'Parades that go out',
  sells: (tickets: number): string => `${capital(aboutTickets(tickets))} sold.`,
};

/** A ticket price, or that there is none to pay. */
export const ticketText = (price: number): string => (price === 0 ? 'Free' : formatMoney(price));

/** One of the older sizes of act as the manager books it: what it is, and its price. */
export const sizeText = (size: ConcertTier): { name: string; price: string } => ({ name: SIZE_LABELS[size], price: size === 'none' ? '' : `${formatMoney(HALL.tiers[size].cost)} to book, tickets at ${formatMoney(HALL.tiers[size].price)}` });

/** Whose the concerts are, and that a bill of the player's takes the place of all the manager's. It says so too while the bill is still the one it started as. */
export function billWhose(bill: Bill | undefined, concerts: readonly ConcertTier[], manager: ManagerId): string {
  const nights = (bill ?? concerts.map((size) => (size === 'none' ? null : size))).filter((b) => b !== null).length;
  if (!bill) return `${managerOf(manager)} concerts, on ${times(nights, 'night')}. They are sizes of act without a name.`;
  const start = writeBill(bill) === writeBill(billLike(concerts)) ? "Your bill. It starts with the acts nearest the manager's sizes, night for night, at their usual prices." : nights === 0 ? 'Your bill has no concert on it.' : `Your bill, with acts on ${times(nights, 'night')}.`;
  return `${start} It stands for all twelve nights: none of the manager's concerts play, and a night without an act is dark.`;
}

const aboutMoney = (x: number): string => `about ${formatMoney(near(Math.abs(x), SCHEDULE.stage.money))}`;
const aboutTickets = (n: number): string => `about ${formatCount(near(n, SCHEDULE.stage.tickets))}`;
/** What a night comes to against a dark hall. */
const comesTo = (all: number): string => (near(all, SCHEDULE.stage.money) === 0 ? 'about the same' : `${aboutMoney(all)} ${all > 0 ? 'more' : 'less'}`);

/** An act as the list has it: its name, its level, who buys its tickets and its booking price, and, once they are worked out, its tickets and what its night comes to at the usual price. */
export function actText(id: string, night?: Evening): { name: string; level: string; audience: string; booking: string; sells: string; comes: string } {
  const { level, audience, booking, price } = actOf(id);
  return {
    name: actName(id), level: ACT_LEVELS[level], audience: `${capital(audience)} buy its tickets.`, booking: `${formatMoney(booking)} to book`,
    sells: night ? `${capital(aboutTickets(night.tickets))} tickets at ${formatMoney(price)}.${night.full === night.seasons ? ' The hall is full.' : ''}` : '', comes: night ? `The night comes to ${comesTo(night.all)} ${near(night.all, SCHEDULE.stage.money) === 0 ? 'as' : 'than'} with a dark hall.` : '',
  };
}

/** Whether a ticket price is under, inside or over what the act's fans take as fair, and what it does to how many of them want one. */
export function actPriceLine(booking: Booking): string {
  const { act: { band: [least, most], price: usual }, where, more } = ticketFacts(booking), by = hundred(Math.abs(more)), many = `${by}% ${more > 0 ? 'more' : 'fewer'}`;
  if (booking.price === 0) return `Free with admission. It sells no tickets, and whoever comes for it pays at the gate like any other guest. About ${many} people want to see it than at the usual ${formatMoney(usual)}.`;
  const at = `Its fans take ${formatMoney(least)} to ${formatMoney(most)} as fair. ${formatMoney(booking.price)} is ${where} that`;
  if (booking.price === usual) return `${at}, and is the usual price.`;
  return `${at}. ${by === 0 ? 'About as many' : `About ${many}`} of them want a ticket ${by === 0 ? 'as' : 'than'} at the usual ${formatMoney(usual)}.`;
}

/** What a booked night comes to, line by line: the tickets, what they bring in against the booking price, what the day takes in more at the gate and inside, and the sum. */
export function nightLines({ price }: Booking, night: Evening): Line[] {
  const { hall, tickets, income, booking, gate, inside, clean, all, late, full, seasons, points } = night, size = SCHEDULE.stage, guests = near(late, size.guests);
  const signed = (x: number): string => (near(x, size.money) === 0 ? 'about the same' : `${aboutMoney(x)} ${x > 0 ? 'more' : 'less'}`), seats = `${formatCount(HALL.seats)} seats`;
  return [
    { label: price === 0 ? 'In the hall' : 'Tickets', text: price === 0 ? `${aboutTickets(hall)} people` : `${aboutTickets(tickets)} at ${formatMoney(price)}`, note: full === 0 ? `The hall does not fill. It has ${seats}.` : `The hall is full in ${full === seasons ? 'all' : `${full} of`} ${seasons} forecast seasons. It has ${seats}.` },
    { label: 'Ticket income', text: price === 0 ? PLAN_LABELS.none : aboutMoney(income), note: near(income - booking, size.money) === 0 ? 'About the booking price.' : `${capital(aboutMoney(income - booking))} ${income > booking ? 'over' : 'short of'} the booking price.` },
    { label: 'Booking price', text: formatMoney(booking), note: `${STAGE_LABELS.inFull} The act is paid whatever the weather.` },
    { label: 'Gate and parking', text: signed(gate), note: gate < 0 ? 'People who come for the concert take parking spaces, so fewer guests who pay at the gate get in.' : price === 0 ? 'From those who come for the show, and the friends and family they bring.' : 'A ticket includes admission. This is from the friends and family who come along, and from parking.' },
    { label: 'Inside the fair', text: signed(inside), note: "The fair's share of food, rides and the rest." },
    { label: 'Cleaning and utilities', text: near(clean, size.money) === 0 ? 'about the same' : `${aboutMoney(clean)} ${clean > 0 ? 'more to pay' : 'less to pay'}`, note: '' },
    { label: 'What the night comes to', text: comesTo(all), note: `Against a dark hall. ${guests === 0 ? `About as many guests are there at ${atHour(size.late)}` : `The evening is ${guests > 0 ? 'busier' : 'calmer'}, with about ${formatCount(Math.abs(guests))} ${guests > 0 ? 'more' : 'fewer'} guests at ${atHour(size.late)}`}, and the day's score gets ${pointsText(points)} for the show.` },
  ];
}

/** How bookings, deposits, many concerts and big names go, in the simulation's own numbers. */
export const concertNotes = (): string[] => [
  `The hall has ${formatCount(HALL.seats)} seats. On a night that would sell more tickets than that, the rest find it full.`,
  `This first season has no winter before it, so every act is paid in full at the fair. From the second season on ${ACT_RULES.deposit === 0.5 ? 'half' : formatPercent(ACT_RULES.deposit)} of each booking price is paid the winter before. An act that the fair has no money for then is not booked, and its night is dark. The manager's concerts need no deposit.`,
  `With more than ${inWords(HALL.freshNights)} concerts in a season each one sells fewer tickets. With more than ${inWords(ACT_RULES.freshStars)} headliners, each headliner sells fewer too.`,
  'National acts and headliners also bring a few more guests on every day of the season. The bigger the names on the bill, the more guests think the gate is worth.',
];

/** What a bill does to what guests think the gate is worth. Empty when it does nothing that shows. */
export const worthOfBill = (mine: number, theirs: number): string => (formatPrice(mine) === formatPrice(theirs) ? '' : `With these concerts guests think an adult ticket is worth about ${formatPrice(mine)}. With the manager's it is about ${formatPrice(theirs)}. Your gate price does not follow by itself.`);

/** What the forecast seasons say of the concerts and the parade. */
export function stageLines(mine: StageSeason, theirs: StageSeason, own: boolean): Line[] {
  const S = STAGE_LABELS, against = (a: string, b: string): string => (!own ? '' : a === b ? ` The same as ${PLAN_LABELS.theirCalendar}.` : ` ${capital(PLAN_LABELS.theirCalendar)}: ${b}.`), left = ({ income, booking }: StageSeason): string => { const by = near(income - booking, PLAN.forecast.round.money); return by === 0 ? 'about even' : `${aboutText(Math.abs(by), 'money')} ${by > 0 ? 'over' : 'short'}`; };
  return [
    { label: S.sold, text: aboutTickets(mine.tickets), note: `${mine.nights === 0 ? 'No concerts.' : `On ${times(mine.nights, 'night')}. The hall is full on ${mine.full === 0 ? 'none' : mine.full} of the ${mine.played} concerts in all the forecast seasons.`}${against(aboutTickets(mine.tickets), aboutTickets(theirs.tickets))}` },
    { label: S.left, text: left(mine), note: `Without what the concerts bring at the gate and inside, which is in the money above.${against(left(mine), left(theirs))}` },
    ...(mine.parades === 0 ? [] : [{ label: S.ran, text: `${mine.ran} of ${mine.parades}`, note: `Counted over the ${PLAN.forecast.played} forecast seasons.${mine.ran < mine.parades ? ' Storms called off the rest.' : ''}` }]),
  ];
}

/** What the followed fairs could not book for want of a deposit. Empty when every act was booked. */
export function droppedLine({ runs, dropped }: Pick<Years, 'runs' | 'dropped'>): string {
  if (!dropped || dropped.fairs === 0) return '';
  return `In ${dropped.fairs === runs ? 'all' : `${dropped.fairs} of the`} ${runs} fairs there was no money for a deposit in some winter. Together ${dropped.acts === 1 ? '1 act was not booked, and its night was dark' : `${formatCount(dropped.acts)} acts were not booked, and their nights were dark`}.`;
}

/** What one change to the concerts or the parade would do this season, against the plan as it stands. `own` says that the player has a bill already. */
export function stageIdeaText({ id, act, day }: StageIdea, changed: { season: Forecast }, now: { season: Forecast }, own: boolean): { title: string; lines: string[] } {
  const on = day === undefined ? '' : dayText(day).long, name = act ? actName(act) : '';
  const title = {
    start: "The acts nearest the manager's sizes, night for night.", bigger: `${own ? '' : 'The same acts, but with '}${name} on ${on}.`,
    free: `${own ? 'A' : 'The same acts, and a'} free show by ${name} on ${on}.`, parade: 'A parade on both weekends.',
  }[id];
  return { title, lines: [seasonChange(changed.season, now.season)] };
}

const paradeCosts = (days: number): number => days * PARADE.cost, floatPay = (days: number, floats: number): number => (floats * PARADE.floatPay * days) / NIGHTS;

/** One time of day for the parade: its name, its hour, and what it does there, in the simulation's own numbers. */
export function paradeTimeText(time: ParadeTime): { name: string; at: string; text: string } {
  const { hour, route, satisfaction, lingerFrom } = PARADE.times[time], stands = `Guests along the route buy about ${hundred(route)}% more food in the hour before and the hour after`, score = `The day's score gets ${pointsText(satisfaction)}.`;
  const [name, text] = ({
    morning: ['Morning', `Some families and older guests come before noon who would have come later. It brings no more guests in all. ${stands}. ${score}`],
    afternoon: ['Afternoon', `${stands}, the most of the three. ${score}`],
    dusk: ['Dusk', `From ${atHour(lingerFrom)} on families stay a little longer, and the evening is a little busier. ${stands}. ${score}`],
  } satisfies Record<ParadeTime, [string, string]>)[time];
  return { name, at: atHour(hour), text };
}

/** What a parade is, costs and does whatever its time, what floats bring, and what a storm does to it. */
export const paradeLines = (): string[] => [
  `Nothing has to be bought or built for it. It goes along ${ZONE_LABELS[PARADE.zone]!} and costs ${formatMoney(PARADE.cost)} a day.`,
  `About ${inTen(PARADE.watchers)} guests go to watch. While it passes, guests everywhere else buy about ${hundred(PARADE.elsewhere)}% less food.`,
  `A sponsor pays the fair ${formatMoney(floatPay(1, 1))} a parade day for each float, and there is room for ${inWords(MOST_FLOATS)}. Floats bring that money and change nothing else.`,
  `A storm at its hour calls it off. The fair still pays the ${formatMoney(PARADE.cost)}, the sponsors still pay for their floats, and the day gets no points for it.`,
];

/** What the parades of a season cost, and what their floats bring in. */
export function floatText({ days: { length: days }, floats }: Pick<Parade, 'days' | 'floats'>): string {
  return `${times(days, 'parade')} ${days === 1 ? 'costs' : 'cost'} ${formatMoney(paradeCosts(days))}, and ${floats === 0 ? 'no float brings in money' : `the floats bring in ${formatMoney(floatPay(days, floats))}`}.`;
}

/** What the report of a day says of its concert, from the day's own figures. Null for a dark night. An act has its name only on a bill of the player's. */
export function dayConcertLine(result: DayResult, on: OnTheDay = {}): string | null {
  const { concertTickets: tickets, concertRevenue: income, concertCost: cost, hallGuests } = result, name = on.act ? actName(on.act.act) : 'The concert', full = sold(result) ? ' The hall was full.' : '';
  if (cost === 0) return null;
  const played = on.act?.price === 0 ? `played free with admission to ${formatCount(hallGuests)} people` : `sold ${formatCount(tickets)} tickets at ${formatMoney(tickets > 0 ? income / tickets : on.act?.price ?? 0)} and took in ${formatMoney(income)}`;
  return `${name} ${played}.${full} Booking the act cost ${formatMoney(cost)}.`;
}

/** What the report of a day says of its parade. Null for a day without one. */
export function dayParadeLine(result: DayResult, { parade }: OnTheDay = {}): string | null {
  if (!parade || !result.extras) return null;
  const { at } = paradeTimeText(parade), cost = formatMoney(result.extras.paradeCost);
  return result.extras.parade ? `The parade went out at ${at}. It cost ${cost}, and the day's score got ${pointsText(PARADE.times[parade].satisfaction)} for it.` : `The parade at ${at} was called off. It still cost ${cost}.`;
}

/** What the concerts of a season came to, for the season page. Null for a season without one. */
export function seasonConcertLine({ days }: Pick<SeasonResult, 'days'>): string | null {
  const shows = days.filter((d) => d.concertCost > 0), all = (of: (d: DayResult) => number): number => shows.reduce((sum, d) => sum + of(d), 0);
  return shows.length === 0 ? null : `Concerts on ${times(shows.length, 'night')}: ${formatCount(all((d) => d.concertTickets))} tickets took in ${formatMoney(all((d) => d.concertRevenue))}, and booking the acts cost ${formatMoney(all((d) => d.concertCost))}.`;
}

/** What the parades of a season came to, for the season page. Null for a season without one. */
export function seasonParadeLine({ days, extras }: Pick<SeasonResult, 'days' | 'extras'>): string | null {
  const booked = days.filter((d) => (d.extras?.paradeCost ?? 0) > 0), floats = extras?.income.floats ?? 0;
  return booked.length === 0 ? null : `The parade went out on ${booked.filter((d) => d.extras!.parade).length} of ${times(booked.length, 'day')}. It cost ${formatMoney(extras!.costs.parade)}${floats === 0 ? '' : `, and the sponsors of its floats paid ${formatMoney(floats)}`}.`;
}

const { cooling: COOL, restrooms: ROOMS, shade: SHADE, weather: { hotShiftHours: HEAT } } = TUNABLES;

/** The words on the Comfort tab. The heat is told plainly: how long guests stay, and how many needed help. */
export const COMFORT_LABELS = {
  cooling: 'Cooling stations', coolingNote: 'A misting tent with free water. Set how many each zone has.', runs: 'When the stations run', hotOnly: 'Hot days only', daily: 'Every day', station: 'station', stations: 'stations',
  less: 'One cooling station fewer', more: 'One cooling station more', indoors: 'Indoors', outdoors: 'Outdoors', managers: 'manager',
  restrooms: 'Restrooms', restroomsNote: 'Portable units are rented for the whole season.', zone: 'Zone', units: 'Portable units', week: 'Weekdays', weekend: 'Weekend days', peak: 'Longest wait', fewerUnits: 'Fewer portable units', moreUnits: 'More portable units', noWait: 'No wait',
  marks: { short: 'Short', some: 'Slow', long: 'Long' } satisfies Record<ReturnType<typeof waitMark>, string>,
  attendants: 'Restroom attendants', kinds: { week: 'Weekdays, Monday to Friday', weekend: 'Saturdays and Sundays' } satisfies Record<DayKind, string>, fewer: 'fewer attendants', extra: 'more attendants',
  hotDays: 'Hot days in a season', stay: 'How long a guest stays on a hot day', heat: 'Points off for the heat on a hot day', help: 'Guests who needed help in the heat', wait: 'Longest restroom wait at weekends', left: 'Guests who go home over restroom lines', clean: 'How clean the restrooms are',
  bill: 'Comfort this season', setup: 'Setting up the stations', running: 'Running the stations', all: 'All of it', ideasNote: 'This season only. What you choose is followed over the years under What to expect.', these: 'with this comfort plan', reset: "Use the manager's comfort plan",
};

/** What a cooling spot on the map is called, or null for one without a station. */
export const coolingText = (state: 'none' | 'off' | 'on' | null | undefined): string | null => (state === 'on' ? COMFORT_LABELS.cooling : state === 'off' ? `${COMFORT_LABELS.cooling}, ${COMFORT_LABELS.hotOnly.toLowerCase()}` : null);

/** What a cooling station costs and does, and what the shade of a fair does beside it, in the simulation's own numbers. */
export function coolingLines({ shade }: Pick<ComfortFacts, 'shade'>): string[] {
  const places = shade ? shade.reduce((a, b) => a + b, 0) : 0, most = shade ? shade.indexOf(Math.max(...shade)) : 0;
  return [
    `A station costs ${formatMoney(COOL.setup)} to set up for the season and ${formatMoney(COOL.dailyCost)} for each day it runs.`,
    `On a hot day it takes about ${hundred(COOL.maxRelief)}% of the heat off up to ${formatCount(COOL.guestsPerStation)} guests in its zone at a time. They stay longer, fewer need help in the heat, and they take fewer points off. A second station in a zone helps only while more guests than that are there.`,
    `Its water is free, so on a hot day the guests it serves buy about ${hundred(COOL.drinkLoss)}% fewer drinks.`,
    'On any other day it does nothing for guests, so stations that run every day only cost more.',
    ...(shade ? [`Shade does part of the same work for nothing. This fair has ${formatCount(places)} shaded places, most of them in ${ZONE_LABELS[most]!}, and from ${atHour(HEAT[0])} to ${atHour(HEAT[1])} on a hot day about ${inTen(SHADE.seek)} guests outdoors look for one. They feel less of the heat but buy less while they rest. Shade and a station in the same zone help less than the two would apart.`] : []),
  ];
}

/** What stands under the name of a zone in the list of stations: whether it is indoors, and its shaded places where the simulation counts them. */
export function zoneCover(zone: number, { shade }: Pick<ComfortFacts, 'shade'>): string {
  if (TUNABLES.zones.indoor[zone]) return COMFORT_LABELS.indoors;
  return shade ? `${COMFORT_LABELS.outdoors}, ${formatCount(shade[zone]!)} shaded places` : COMFORT_LABELS.outdoors;
}

/** The hot days that the forecast seasons had. */
export const hotDaysLine = ({ hot: { days, seasons, least, most } }: Pick<ComfortSeason, 'hot'>): string =>
  `The ${seasons} forecast seasons had ${formatCount(days)} hot days between them, from ${least === 0 ? 'none' : least} to ${most} in a season.`;

/** Whose the stations, the units or the attendants are. */
export const whoseComfort = (own: boolean, what: 'stations' | 'units' | 'attendants', manager: ManagerId): string => (own ? `Your ${what}.` : `${managerOf(manager)} ${what}.`);

/** The restroom buildings of a zone. */
export const buildingsText = ({ open, all }: { open: number; all: number }): string => (all === 0 ? 'No restroom building' : `${open} of ${all} restroom ${all === 1 ? 'building' : 'buildings'} open`);

/** What a portable unit costs and does, how the lines go and how they are read, in the simulation's own numbers. */
export function restroomLines({ open, all }: Pick<ComfortFacts, 'open' | 'all'>): string[] {
  const { some: slow, long } = RELIEF.wait;
  return [
    ...(open < all ? [`${formatCount(all - open)} of the fair's ${formatCount(all)} restroom buildings are closed. Reopening one is work for a winter.`] : []),
    `A portable unit costs ${formatMoney(ROOMS.unitRent)} for the season. In each zone at least one in ${Math.round(1 / ROOMS.accessibleShare)} has to be an accessible unit, at ${formatMoney(ROOMS.accessibleRent)}. Those are counted in your number.`,
    `A unit serves about ${ROOMS.visitsPerPortable} visits an hour, and a restroom building about ${formatCount(ROOMS.fixtures * ROOMS.visitsPerFixture)}. Guests like a clean building better than any unit, so more units than the lines need cost points as well as money.`,
    `When a zone is full, guests walk to the zones next to it, so units in one zone can shorten the lines in others. They stand in line for up to ${ROOMS.patience} minutes. Then they give up, and about ${hundred(ROOMS.goHome)} in 100 of those go home.`,
    `A wait is the walk to another zone and the line, in the worst hour of a day, on average over the forecast seasons with your whole plan. The last column is the day and hour at which it is longest. A wait is slow from ${slow} minutes and long from ${long}.`,
  ];
}

/** At a fair whose restrooms the simulation does not look at: that they are all open, and that there is nothing to set. */
export const noRestroomsText = ({ open, all }: Pick<ComfortFacts, 'open' | 'all'>): string =>
  `${open === all ? 'All' : `${formatCount(open)} of the`} ${formatCount(all)} restroom buildings of this fair are open. The game counts no restroom lines here, so there are no units to rent and no attendants to set.`;

/** How many units are rented in all, and for how much. */
export const unitsText = ({ units, accessible, rent }: { units: number; accessible: number; rent: number }): string => (units === 0 ? 'No portable units.' : `${formatCount(units)} units, ${accessible} of them accessible: ${formatMoney(rent)} for the season.`);

const waitMinutes = (x: number): string => (Math.round(x) === 0 ? COMFORT_LABELS.noWait : `${Math.round(x)} min`);

/** The waits of a zone as its cells have them: on a weekday, on a weekend day, and the longest of the season with its day and hour. */
export function waitCells({ week, weekend, peak }: ZoneWait): { minutes: number; text: string; when: string }[] {
  return [{ minutes: week, when: '' }, { minutes: weekend, when: '' }, { minutes: peak.minutes, when: Math.round(peak.minutes) === 0 ? '' : `${dayText(peak.day).short}, ${atHour(peak.hour)}` }].map((cell) => ({ ...cell, text: waitMinutes(cell.minutes) }));
}

/** What an attendant costs and does. */
export const attendantLines = (): string[] => [
  `An attendant costs ${formatMoney(TUNABLES.staff.wage * TUNABLES.staff.hoursPerDay)} a day. Together they keep all the open restroom buildings clean, not those of one zone. Units are cleaned as part of their rent.`,
  'Their pay is in the books under Restrooms, not under Wages.',
  'With too few the buildings get dirty, and guests take points off. Once every building stays clean, more attendants do nothing.',
];

const cleanText = (clean: number): string => `about ${hundred(clean)} of 100`;

/** How clean the restrooms were in the forecast seasons on each kind of day. */
export const conditionLine = ({ condition: { week, weekend } }: NonNullable<ComfortSeason['restrooms']>): string => `In the forecast the buildings are at ${cleanText(week)} on weekdays and ${cleanText(weekend)} on weekend days, where 100 is spotless. That is counted for the whole fair.`;

/** How many attendants work on a day, and what they cost. */
export const attendantsText = (people: number, pay: number): string => `${formatMoney(pay)} a day${people === 0 ? '. Nobody cleans the restrooms' : ''}.`;

/** Hours as people say them, to the nearest five minutes, for example about 3 hours 45 minutes. */
export function hoursText(hours: number): string {
  const all = Math.round(hours * 12) * 5, h = Math.floor(all / 60), m = all % 60;
  return `about ${h} ${h === 1 ? 'hour' : 'hours'}${m === 0 ? '' : ` ${m} minutes`}`;
}

/** What the player set of comfort, for the line on the season page. */
function comfortChoices({ stations, daily, units, attendants }: Comfort = {}): string[] {
  const zones = (list: readonly (number | null)[]): string => times(list.filter((n) => n !== null).length, 'zone'), people = (kind: DayKind, when: string): string[] => { const n = attendants?.[kind]; return n ? [`${formatCount(Math.abs(n))} ${n > 0 ? 'more' : 'fewer'} restroom ${Math.abs(n) === 1 ? 'attendant' : 'attendants'} ${when}`] : []; };
  const said = [
    ...(stations ? [`cooling stations set in ${zones(stations)}`] : []), ...(daily === undefined ? [] : [daily ? 'cooling every day' : 'cooling on hot days only']),
    ...(units ? [`portable restroom units set in ${zones(units)}`] : []), ...people('week', 'on weekdays'), ...people('weekend', 'at weekends'),
  ];
  return said.length === 0 ? [] : [`comfort (${said.join(', ')})`];
}

/** What the Comfort tab needs of a forecast. */
export interface ComfortOutlook { season: Forecast; comfort: ComfortSeason }

const waitText = (x: number): string => (Math.round(x) === 0 ? 'none' : `about ${Math.round(x)} ${Math.round(x) === 1 ? 'minute' : 'minutes'}`);
const helpText = (n: number): string => (n < 0.5 ? 'hardly any' : `about ${formatCount(n)}`);

/** What to expect with comfort as it is: the hot days, what the heat does on them, the restrooms where the simulation counts them, and then the score and the money as the other tabs have them. */
export function comfortLines(mine: ComfortOutlook, theirs: ComfortOutlook, own: boolean): Line[] {
  const C = COMFORT_LABELS, than = PLAN_LABELS.theirComfort, a = mine.comfort, b = theirs.comfort, rooms = a.restrooms, others = b.restrooms, shared = forecastLines(mine.season, theirs.season, own, than), size = RELIEF.round.left;
  const line = (label: string, text: string, other: string, note = ''): Line => ({ label, text, note: [note, !own ? '' : text === other ? `The same as ${than}.` : `${capital(than)}: ${other}.`].filter((n) => n !== '').join(' ') }), leftText = (n: number): string => (near(n, size) === 0 ? 'hardly any' : `about ${formatCount(near(n, size))}`);
  return [
    { label: C.hotDays, text: `about ${(a.hot.days / a.hot.seasons).toFixed(1).replace('.0', '')}`, note: `From ${a.hot.least === 0 ? 'none' : a.hot.least} to ${a.hot.most} in the forecast seasons.` },
    line(C.stay, hoursText(a.stay), hoursText(b.stay)), line(C.heat, pointsText(a.heat), pointsText(b.heat)), line(C.help, `${helpText(a.help)} a season`, `${helpText(b.help)} a season`, `Each time costs the fair about ${formatMoney(COOL.illnessCost)}.`),
    ...(rooms && others ? [
      line(C.wait, waitText(rooms.zones[rooms.worst]!.weekend), waitText(others.zones[others.worst]!.weekend), Math.round(rooms.zones[rooms.worst]!.weekend) === 0 ? '' : `${capital(ZONE_NAMES[rooms.worst]!.in)}, in the worst hour.`), line(C.left, leftText(rooms.left), leftText(others.left)),
      line(C.clean, cleanText(rooms.condition.all), cleanText(others.condition.all), `Worst on ${dayText(rooms.condition.low.day).long}: ${cleanText(rooms.condition.low.clean)}.`),
    ] : []),
    ...[PLAN_LABELS.satisfaction, PLAN_LABELS.money].map((label) => shared.find((l) => l.label === label)!),
  ];
}

/** Where the Comfort tab's forecast comes from, and what happens to the plan over the years. */
export const comfortNote = (season: Forecast, manager: ManagerId, orders = false): string => `${forecastNote(season, manager, orders)} Over the years a number you set stays as it is. The rest is the manager's to change.`;

/** What comfort costs the season, line by line, on average as the books of the forecast seasons have it. */
export function comfortBill(mine: ComfortBill, theirs: ComfortBill, { daily, stations }: Pick<FullComfort, 'daily' | 'stations'>, own: boolean): Line[] {
  const C = COMFORT_LABELS, note = (a: number, b: number): string => { const by = Math.round(a - b); return !own || by === 0 ? '' : `${formatMoney(Math.abs(by))} ${by > 0 ? 'more' : 'less'} than ${PLAN_LABELS.theirComfort}.`; };
  return [
    { label: C.setup, text: formatMoney(mine.setup), note: note(mine.setup, theirs.setup) },
    { label: C.running, text: formatMoney(mine.running), note: [stations.every((n) => n === 0) ? '' : daily ? `On all ${NIGHTS} days.` : 'It follows the number of hot days.', note(mine.running, theirs.running)].filter((n) => n !== '').join(' ') },
    ...(mine.units === null || mine.attendants === null ? [] : [{ label: C.units, text: formatMoney(mine.units), note: note(mine.units, theirs.units ?? 0) }, { label: C.attendants, text: formatMoney(mine.attendants), note: note(mine.attendants, theirs.attendants ?? 0) }]),
    { label: C.all, text: formatMoney(mine.all), note: note(mine.all, theirs.all) },
  ];
}

/** What one change to comfort would do this season, against the plan as it stands: visitors, money and score, and then the figure that it is there to move. */
export function comfortIdeaText({ id, zone, more }: ComfortIdea, changed: ComfortOutlook, now: ComfortOutlook): { title: string; lines: string[] } {
  const a = changed.comfort, b = now.comfort, goes = (from: string, to: string): string => (from === to ? `${to}, as now` : `from ${from} to ${to}`), where = ZONE_NAMES[zone]!.in;
  const heat = `${COMFORT_LABELS.heat}: ${goes(pointsText(b.heat), pointsText(a.heat))}.`;
  const title = { every: 'A cooling station in every zone.', none: 'No cooling stations.', units: `${more} more portable units ${where}.`, attendants: `${more} more attendants on weekend days.` }[id];
  const moved = { every: () => heat, none: () => heat, units: () => `Longest wait there on a weekend day: ${goes(waitText(b.restrooms!.zones[zone]!.weekend), waitText(a.restrooms!.zones[zone]!.weekend))}.`, attendants: () => `How clean the restrooms are then: ${goes(cleanText(b.restrooms!.condition.weekend).replace(' of 100', ''), cleanText(a.restrooms!.condition.weekend))}.` }[id]();
  return { title, lines: [seasonChange(changed.season, now.season), moved] };
}

/** What the report of a day says of the heat and of the restrooms, from the day's own figures. Each only where the simulation counts it. */
export function dayComfortLines({ weather, heatEvents, coolingCost, satisfactionLines: { heat }, grounds }: DayResult): string[] {
  const { left: size, exits } = RELIEF.round, rooms = grounds?.restrooms, waits = rooms?.waits.map((hours) => Math.max(...hours)) ?? [], minutes = Math.max(0, ...waits), zone = waits.indexOf(minutes);
  const early = near(grounds?.heatExits ?? 0, exits), left = near(rooms?.leftEarly ?? 0, size);
  return [
    ...(weather === 'hot' ? [`It was a hot day. ${early > 0 ? `About ${formatCount(early)} guests went home early because of the heat. ` : ''}Guests who needed help in the heat: ${helpText(heatEvents)}. ${coolingCost > 0 ? `Cooling cost ${formatMoney(coolingCost)}. ` : ''}The day's score lost ${pointsText(-heat)} for the heat.`] : []),
    ...(!rooms ? [] : [`${minutes < RELIEF.wait.some ? 'No long lines at the restrooms.' : `The longest wait for a restroom was about ${Math.round(minutes)} minutes, ${ZONE_NAMES[zone]!.in} at ${atHour(rooms.waits[zone]!.indexOf(minutes))}.`}${left > 0 ? ` About ${formatCount(left)} guests went home over the restroom lines.` : ''} The restroom buildings were at ${cleanText(rooms.condition)}, where 100 is spotless.`]),
  ];
}

/** What a season's heat and restrooms came to, for the season page. */
export function seasonComfortLine({ days, costs }: Pick<SeasonResult, 'days' | 'costs'>): string {
  const hot = days.filter((d) => d.weather === 'hot'), left = near(days.reduce((sum, d) => sum + (d.grounds?.restrooms?.leftEarly ?? 0), 0), RELIEF.round.left);
  return [
    hot.length === 0 ? 'No day was hot.' : `${times(hot.length, 'hot day')}. Guests who needed help in the heat: ${helpText(hot.reduce((sum, d) => sum + d.heatEvents, 0))}.`, ...(costs.cooling > 0 ? [`Cooling cost ${formatMoney(costs.cooling)}.`] : []), ...(costs.restrooms > 0 ? [`Restroom units and attendants cost ${formatMoney(costs.restrooms)}.`] : []),
    ...(left > 0 ? [`About ${formatCount(left)} guests went home over restroom lines.`] : []),
  ].join(' ');
}
