import { advanceHour, dayOver } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { beginSeason } from '@sim/core/season.ts';
import type { SeasonState } from '@sim/core/season.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import type { BalanceSwitch, DayContext, DayResult, FairState, FaultBoard, Policy } from '@sim/core/types.ts';
import { crowdIn } from '../crowd/numbers.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { beforeMorning, morningBill } from '../day-report.ts';
import { ACCIDENT_YESTERDAY, NOTHING_FOUND, QUIET_NIGHT, brokenText, foundText, shortText } from '../labels.ts';
import { bookDay, foundAfter, openFair, policyFor } from '../season-run.ts';
import type { PlayedDay } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { writeOrders } from './address.ts';
import { AS_PLANNED, carriedWords, openAt, playDay } from './carry.ts';
import type { Stand } from './carry.ts';
import { FAIR_HOURS, hoursDue, inHour, newClock, tickClock } from './clock.ts';
import type { DayClock } from './clock.ts';
import { boardOf, coreOrders, isFaultOrder, listOf, matters, newsOf, offersOf, previewOf } from './faults.ts';
import type { FaultOrder, FixList, KeptOrder, Offers, Preview } from './faults.ts';
import { faultsIn, queued, toChange } from './orders.ts';
import type { Given, Order } from './orders.ts';
import { booksSoFar, easeReading, readHour } from './readings.ts';
import type { Reading } from './readings.ts';
import { calledOff } from './show.ts';
import { standsInZones } from './fault-places.ts';
import { placeStands } from './stand-lots.ts';
import type { PlacedStand, StandLots } from './stand-lots.ts';
import { standBook } from './stands.ts';
import type { StandBook } from './stands.ts';
import { stallsIn, stallsNow } from './stalls.ts';
import type { StallInfo, StallNow } from './stalls.ts';
import { storyOf } from './story.ts';
import { effectsOf } from './weather-effects.ts';
import { easeZone, zonesIn } from './zone-hour.ts';
import type { ZoneHour } from './zone-hour.ts';

/** What a controller can be told beside the settings: other rules than the game's, for a test, and the orders that the page's address carries. */
export interface DayOptions { rules?: readonly BalanceSwitch[]; orders?: readonly KeptOrder[] }

/** Orders by the time they take hold. Those of the same hour stay as they were given. */
const inOrder = (orders: readonly KeptOrder[]): KeptOrder[] => [...orders].sort((a, b) => a.day - b.day || a.hour - b.hour);

/** Runs one day of the fair on a clock, an hour at a time, with the simulation's own steps. It draws nothing. */
export class DayController {
  /** The twelve days of the season, with their weekday and weather. */
  readonly contexts: readonly DayContext[];
  /** The day being played, 0 is opening day. */
  day = 0;
  clock: DayClock = newClock();
  /** A reading for each hour played so far. */
  readings: Reading[] = [];
  /** Who was where in each hour played so far, for the figures on the grounds. */
  crowds: HourCrowd[] = [];
  /** The numbers of each zone for each hour played so far, in the simulation's order. */
  zones: ZoneHour[][] = [];
  /** One or two sentences for each hour played so far. */
  stories: string[][] = [];
  /** Orders waiting for the next hour. They can still be taken back. */
  queue: Given[] = [];
  /** Orders that have taken hold today, oldest first. */
  done: Given[] = [];
  /** Goes up whenever the day, its hour or its orders change. */
  version = 0;
  /** The finished day, as the season page reports it but for what the next morning finds: nobody knows that yet. What its own morning found is with it as a bill. Null until 23:00. */
  report: PlayedDay | null = null;
  /** Where every food stand of the fair stands and what it is called. */
  readonly lots: StandLots;
  /** The outdoor ones by the simulation's zone, for the names on the To fix list. */
  readonly standZones: readonly (readonly PlacedStand[])[];
  private asked: Settings;
  private readonly opening: FairState;
  private policy: Policy;
  /** The orders that have taken hold, on this day and the days before it, and those of the address that are still to come. */
  private kept: KeptOrder[];
  /** The season as it stood before each day, with the days before it played as the player had them. */
  private before: SeasonState[];
  /** What the player had changed about people before each of those days. */
  private stands: Stand[] = [AS_PLANNED];
  /** The orders that the days before each of those were played with. */
  private readonly playedWith: string[] = [''];
  /** The day at 9:00 and after each hour played. */
  private states: DayState[] = [];
  /** The day's books at the end of the last hour played. */
  private books: DayResult | null = null;
  /** The books an hour before those. */
  private booksWere: DayResult | null = null;
  /** The stands as they were last worked out, until an hour is played or the day ends. */
  private standsNow: { over: boolean; book: StandBook } | null = null;
  /** The game stalls as they were last worked out, until an hour is played. */
  private stallsAt: { hours: number; stalls: StallNow[] } | null = null;
  /** The game stalls of this fair, for whoever draws them. */
  readonly stalls: readonly StallInfo[];
  private readonly step: typeof advanceHour;

  /** Sets up the season the settings give. `step` plays an hour, and is there so a test can watch it. */
  constructor(settings: Settings, step: typeof advanceHour = advanceHour, { rules = GAME_RULES, orders = [] }: DayOptions = {}) {
    this.step = step;
    this.asked = settings;
    this.kept = [...orders];
    this.opening = openFair(settings, rules);
    this.lots = placeStands(this.opening);
    this.stalls = stallsIn(this.opening);
    this.standZones = standsInZones(this.lots);
    this.policy = policyFor(settings, this.opening);
    this.before = [beginSeason(this.opening, this.policy)];
    this.contexts = this.before[0]!.contexts;
    this.start(0);
  }

  /** The settings of the season, with the ride inspection as it stands. */
  get settings(): Settings { return this.asked; }

  /** The fair as the season opens: what is let, built and repaired. */
  get fair(): Readonly<FairState> { return this.opening; }

  /** True once every hour has been played and the clock stands at 23:00. */
  get over(): boolean { return this.clock.hour >= FAIR_HOURS; }

  /** True from the moment the day leaves 9:00 until it ends, paused or not. */
  get started(): boolean { return this.clock.hour > 0 && !this.over; }

  /** The hours that the clock has passed whole. The numbers of the hour that is under way are known already, so those count one more. */
  get hoursDone(): number { return Math.floor(this.clock.hour); }

  /** The day as the simulation has it now. */
  get state(): DayState { return this.states.at(-1)!; }

  /** The day's weather and weekday. */
  get context(): DayContext { return this.contexts[this.day]!; }

  /** The last hour's reading, or null at 9:00. */
  get reading(): Reading | null { return this.readings.at(-1) ?? null; }

  /** The numbers to show at this moment, on their way from the last hour to this one. Null at 9:00. */
  get shown(): Reading | null { const now = this.reading; return now && easeReading(this.readings.at(-2), now, inHour(this.clock.hour)); }

  /** The numbers of a zone to show at this moment, in step with those of the whole fair. Null at 9:00. */
  zoneShown(zone: number): ZoneHour | null { const now = this.zones.at(-1)?.[zone]; return now ? easeZone(this.zones.at(-2)?.[zone], now, inHour(this.clock.hour)) : null; }

  /** Every food stand as the player may know it after the last hour played. It is worked out when somebody asks, and stays the same until the next hour, or the end of the day. A night is in it from the morning after. */
  get foodStands(): StandBook {
    const { over } = this;
    if (this.standsNow?.over !== over) this.standsNow = { over, book: standBook({ opening: this.opening, policy: this.policy, days: this.before[this.day]!.days, books: this.books, was: this.booksWere, crowd: this.crowds.at(-1) ?? null, over, board: boardOf(this.state), lots: this.lots }) };
    return this.standsNow.book;
  }

  /** Every game stall of the fair as the player may know it after the last hour played. It is worked out when somebody asks, and stays the same until the next hour. */
  get gameStalls(): StallNow[] {
    const hours = this.readings.length;
    if (this.stallsAt?.hours !== hours) this.stallsAt = { hours, stalls: stallsNow({ opening: this.opening, days: this.before[this.day]!.days, books: this.books, hours }) };
    return this.stallsAt.stalls;
  }

  /** The list of opening week as it will stand with the orders that are waiting, or null when the rules have none. */
  private get planned(): FaultBoard | null { return boardOf(this.state, coreOrders(this.waiting(), this.state)); }

  /** The orders about the list that wait for the next hour. */
  private waiting(): FaultOrder[] { return faultsIn(this.queue); }

  /** The list as the player may see it, in words, with the waiting orders counted in. Null on days when it does not matter. */
  get list(): FixList | null { const b = this.planned; return b && matters(b) ? listOf(this.placed(b), this.standZones) : null; }

  /** A board with the zone of every restroom that was damaged overnight, as its morning told it. The simulation leaves the zone out at a fair whose restrooms it does not run one by one. */
  private placed(b: FaultBoard): FaultBoard {
    const zones = (day: number): number[] => foundAfter(this.before[day]!).filter((f) => f.shut && f.what === 'building').map((f) => f.zone), nights = b.faults.filter((f) => f.overnight && f.kind === 'water');
    return { ...b, faults: b.faults.map((f) => (nights.includes(f) && f.zone === null ? { ...f, zone: zones(f.showed!.day)[nights.filter((x) => x.showed!.day === f.showed!.day).indexOf(f)] ?? null } : f)) };
  }

  /** What an order about the list would change, on top of those that are waiting. Nothing is ordered. */
  preview(order: FaultOrder): Preview { return previewOf(this.state, this.waiting(), order, this.standZones); }

  /** The list as it stood after an hour of today, or null when the rules have none. */
  boardAfter(hour: number): FaultBoard | null { const s = this.states[hour + 1]; return s ? boardOf(s) : null; }

  /** What still holds this morning of the days before, in a line or two of plain words. Empty when nothing does. */
  get carried(): string[] { return carriedWords(this.stands[this.day]!, this.states[0]!, this.kept.filter((o) => o.day === this.day - 1).map((o) => o.order)); }

  /** What the night before left, in a sentence for each thing, at 9:00 and through the first hour. Empty after a quiet night and later in the day. */
  get found(): string[] { return this.readings.length > 1 ? [] : foundAfter(this.before[this.day]!).map((f) => { const stand = f.kind === 'stand' && this.lots.stands.find((s) => s.id === f.stand); return stand ? brokenText(stand.name, f.cost) : foundText(f); }); }

  /** What the morning tells of the night before, at 9:00 and through the first hour: what was found, or that nothing was. After an evening with trouble or a ride accident it does not call the night quiet, and the accident comes first. Last come the zones that were short of officers that evening, those in which something was found first. Empty on day one, later in the day and where the rules have no nights. */
  get morning(): string[] {
    const { days, accident, accidentDay } = this.before[this.day]!, last = days.at(-1), hurt = accident && accidentDay === this.day - 1;
    if (this.readings.length > 1 || !last?.overnight) return [];
    const { found } = this, short = shortText(last.overnight.short, found.length === 0, last.overnight.finds.map((f) => f.zone));
    return [...(hurt ? [ACCIDENT_YESTERDAY] : []), ...(found.length > 0 ? found : [hurt || last.incidents.length > 0 ? NOTHING_FOUND : QUIET_NIGHT]), ...(short ? [short] : [])];
  }

  /** Every order up to now, with its day and hour, the waiting ones too, and those of the address for later. This is what the page's address carries. */
  get orders(): KeptOrder[] { return inOrder([...this.kept, ...this.queue.map(({ order }) => ({ day: this.day, hour: this.state.now.hour, order }))]); }

  /** Whether the rides can still be inspected: before the gates open on day one. */
  get canInspect(): boolean { return this.day === 0 && this.clock.hour === 0 && this.readings.length === 0 && this.opening.balance.shakedown === true; }

  /** The choices before the gates open on day one, in words, or null once they have. */
  get offers(): Offers | null { return this.canInspect ? offersOf(this.state, this.asked.inspection === true) : null; }

  /** Books the ride inspection for the season, or not after all. False once the gates are open. */
  inspect(on: boolean): boolean {
    if (!this.canInspect) return false;
    const { inspection: _, ...rest } = this.asked;
    this.asked = on ? { ...rest, inspection: true } : rest;
    this.policy = policyFor(this.asked, this.opening);
    this.before = [beginSeason(this.opening, this.policy)];
    this.start(0);
    return true;
  }

  /**
   * Goes to 9:00 of a day and waits there. The days before it are played through first with every order that was given on them, and staff,
   * officers and crews start with the player's changes. Going on to a later day keeps every order. Going back, or to the same day, starts that day afresh: its own
   * orders are gone and those of the other days stay, unless they are all to be kept because the page's address brought them. Later orders about the list go
   * too when that day had some: they name a place on the list, and it holds other things once the earlier ones are not done.
   */
  open(day: number, keep = false): void {
    // What was still waiting for its hour was ordered too.
    this.kept = this.orders;
    if (!keep && day <= this.day) {
      const list = this.kept.some((o) => o.day === day && isFaultOrder(o.order));
      this.kept = this.kept.filter((o) => o.day < day || (o.day > day && !(list && isFaultOrder(o.order))));
    }
    this.start(day);
  }

  /** Opens a day with the orders that are kept. */
  private start(day: number): void {
    // Days that were played with other orders than these have to be played again.
    const written = (d: number): string => writeOrders(this.kept.filter((o) => o.day < d));
    while (this.before.length > 1 && this.playedWith[this.before.length - 1] !== written(this.before.length - 1)) this.before.pop();
    while (this.before.length <= day) { 
      const d = this.before.length, season = this.before[d - 1]!, { state, stand } = playDay(this.opening, this.policy, season, this.stands[d - 1]!, this.kept);
      this.playedWith[d] = written(d);
      this.stands[d] = stand;
      this.before.push(bookDay(season, state).progress);
    }
    this.day = day;
    this.clock = { ...newClock(), speed: this.clock.speed };
    this.states = [openAt(this.opening, this.policy, this.before[day]!, this.stands[day]!)];
    this.readings = [];
    this.crowds = [];
    this.zones = [];
    this.books = this.booksWere = null;
    this.standsNow = this.stallsAt = null;
    this.stories = [];
    this.queue = [];
    this.done = [];
    this.version++;
    this.report = null;
    this.bringUp();
  }

  /** Puts the orders of the address among those that wait, when the next hour is theirs. */
  private bringUp(): void {
    const due = this.kept.filter((o) => o.day === this.day && o.hour === this.state.now.hour);
    if (due.length === 0) return;
    this.kept = this.kept.filter((o) => !due.includes(o));
    for (const { order } of due) this.wait(order);
  }

  /** Puts the same day back to 9:00 without its own orders. */
  again(): void { this.open(this.day); }

  /** Starts the clock, or lets it run on. */
  play(): void { if (!this.over) this.clock = { ...this.clock, playing: true }; }

  /** Holds the clock. */
  pause(): void { this.clock = { ...this.clock, playing: false }; }

  /** Sets how many times normal speed the clock runs. */
  speed(times: number): void { this.clock = { ...this.clock, speed: times }; }

  /** Lets some real seconds pass, and plays every hour the clock enters, each one once. Tells whether an hour was played. */
  tick(seconds: number): boolean {
    this.clock = tickClock(this.clock, seconds);
    return this.catchUp();
  }

  /** Puts a waiting clock at an hour of the day, counted from opening. Going back starts the day again. */
  goTo(hour: number): void {
    if (hour < this.clock.hour) this.again();
    this.clock = { ...this.clock, hour: Math.min(FAIR_HOURS, Math.max(0, hour)), playing: false };
    this.catchUp();
  }

  /** Gives an order for the next hour. One for the same thing takes its place, and staff moved the same way add up. False if it could do nothing. */
  order(order: Order): boolean {
    // Orders of the address about the list, for later today or the days after, were meant for a list without this one.
    if (isFaultOrder(order)) this.kept = this.kept.filter((o) => !isFaultOrder(o.order) || o.day < this.day || (o.day === this.day && o.hour < this.state.now.hour));
    return this.wait(order);
  }

  /** Puts an order among those that wait for the next hour. */
  private wait(order: Order): boolean {
    const queue = queued(this.queue, order, this.state, this.standZones);
    if (!queue) return false;
    this.queue = queue;
    this.version++;
    return true;
  }

  /** Takes back an order that has not taken hold yet. */
  takeBack(key: string): void {
    this.queue = this.queue.filter((q) => q.key !== key);
    this.version++;
  }

  private catchUp(): boolean {
    const due = hoursDue(this.clock.hour), from = this.readings.length;
    while (this.readings.length < due) {
      const orders = this.queue, hour = this.state.now.hour, change = orders.length > 0 ? toChange(orders.map((q) => q.order), this.state) : undefined;
      this.states.push(change ? this.step(this.state, change) : this.step(this.state));
      this.queue = [];
      this.done = [...this.done, ...orders];
      this.kept = inOrder([...this.kept, ...orders.map(({ order }) => ({ day: this.day, hour, order }))]);
      this.bringUp();
      this.version++;
      const was = this.states.at(-2)!, books = booksSoFar(this.states, this.before[this.day]!), reading = readHour(this.states, this.before[this.day]!, books), { inputs, now } = this.state, crowd = crowdIn(was, this.state);
      this.readings.push(reading);
      this.crowds.push(crowd);
      this.zones.push(zonesIn(was, this.state, crowd, reading, { before: this.books, after: books }));
      this.booksWere = this.books;
      this.books = books;
      this.standsNow = null;
      this.stories.push(storyOf({
        reading, before: this.readings.at(-2) ?? null, weather: this.context, concert: inputs.hallGuests, show: now.show, kind: inputs.policy.show, off: calledOff(this.state), closeHour: now.closeHour,
        changes: orders, incidents: now.incidents.filter((i) => i.hour === reading.hour), effects: effectsOf(was, this.state, crowd, change),
        news: now.shake ? newsOf(boardOf(was)!, boardOf(this.state)!, this.standZones) : null,
      }));
    }
    if (dayOver(this.state) && !this.report) {
      const season = this.before[this.day]!, { played } = bookDay(season, this.state), bill = morningBill(season.days);
      this.report = { ...played, result: beforeMorning(played.result), found: [], ...(bill > 0 ? { bill } : {}) };
    }
    return due > from;
  }
}
