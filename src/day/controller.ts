import { advanceHour, dayOver, playThrough } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { beginSeason, openDay } from '@sim/core/season.ts';
import type { SeasonState } from '@sim/core/season.ts';
import { GAME_RULES } from '@sim/core/balance.ts';
import { faultBoard } from '@sim/core/shakedown.ts';
import type { BalanceSwitch, DayContext, DayResult, FairState, FaultBoard, Policy } from '@sim/core/types.ts';
import { TUNABLES } from '@sim/tunables.ts';
import { crowdIn } from '../crowd/numbers.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { bookDay, openFair, policyFor } from '../season-run.ts';
import type { PlayedDay } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { writeOrders } from './address.ts';
import { FAIR_HOURS, hoursDue, inHour, newClock, tickClock } from './clock.ts';
import type { DayClock } from './clock.ts';
import { coreOrders, isFaultOrder, listOf, matters, newsOf, offersOf, previewOf } from './faults.ts';
import type { FaultOrder, FixList, KeptOrder, Offers, Preview } from './faults.ts';
import { canGive, give, keyOf, standing, toChange, valueNow } from './orders.ts';
import type { Given, Order } from './orders.ts';
import { booksSoFar, easeReading, readHour } from './readings.ts';
import type { Reading } from './readings.ts';
import { storyOf } from './story.ts';
import { effectsOf } from './weather-effects.ts';
import { easeZone, zonesIn } from './zone-hour.ts';
import type { ZoneHour } from './zone-hour.ts';

/** What a controller can be told beside the settings: other rules than the game's, for a test, and the orders about the list that the page's address carries. */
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
  /** The finished day, as the season page reports it. Null until 23:00. */
  report: PlayedDay | null = null;
  private asked: Settings;
  private readonly opening: FairState;
  private policy: Policy;
  /** The orders about the list that have taken hold, on this day and the days before it, and those of the address that are still to come. */
  private kept: KeptOrder[];
  /** The season as it stood before each day, untouched by anything done here. */
  private before: SeasonState[];
  /** The orders that the days before each of those were played with. */
  private readonly playedWith: string[] = [''];
  /** The day at 9:00 and after each hour played. */
  private states: DayState[] = [];
  /** The day's books at the end of the last hour played. */
  private books: DayResult | null = null;
  private readonly step: typeof advanceHour;

  /** Sets up the season the settings give. `step` plays an hour, and is there so a test can watch it. */
  constructor(settings: Settings, step: typeof advanceHour = advanceHour, { rules = GAME_RULES, orders = [] }: DayOptions = {}) {
    this.step = step;
    this.asked = settings;
    this.kept = [...orders];
    this.opening = openFair(settings, rules);
    this.policy = policyFor(settings, this.opening);
    this.before = [beginSeason(this.opening, this.policy)];
    this.contexts = this.before[0]!.contexts;
    this.start(0);
  }

  /** The settings of the season, with the ride inspection as it stands. */
  get settings(): Settings { return this.asked; }

  /** True once every hour has been played and the clock stands at 23:00. */
  get over(): boolean { return this.clock.hour >= FAIR_HOURS; }

  /** True from the moment the day leaves 9:00 until it ends, paused or not. */
  get started(): boolean { return this.clock.hour > 0 && !this.over; }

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

  /** The list of opening week as it will stand with the orders that are waiting, or null when the rules have none. */
  private get planned(): FaultBoard | null { return faultBoard(this.state, coreOrders(this.waiting(), this.state)); }

  /** The orders about the list that wait for the next hour, but for one of them. */
  private waiting(but = ''): FaultOrder[] { return this.queue.flatMap((q) => (q.key !== but && isFaultOrder(q.order) ? [q.order] : [])); }

  /** The list as the player may see it, in words, with the waiting orders counted in. Null on days when it does not matter. */
  get list(): FixList | null { const b = this.planned; return b && matters(b) ? listOf(b) : null; }

  /** What an order about the list would change, on top of those that are waiting. Nothing is ordered. */
  preview(order: FaultOrder): Preview { return previewOf(this.state, this.waiting(), order); }

  /** The list as it stood after an hour of today, or null when the rules have none. */
  boardAfter(hour: number): FaultBoard | null { const s = this.states[hour + 1]; return s ? faultBoard(s) : null; }

  /** Every order about the list up to now, with its day and hour, the waiting ones too. This is what the page's address carries. */
  get orders(): KeptOrder[] { return inOrder([...this.kept, ...this.waiting().map((order) => ({ day: this.day, hour: this.state.now.hour, order }))]); }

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
   * Goes to 9:00 of a day and waits there. The days before it are played through first, untouched but for the orders about the list, which hold from day
   * to day. A day starts afresh, so its own orders and those of later days are gone, unless they are to be kept because the page's address brought them.
   */
  open(day: number, keep = false): void {
    // What was still waiting for its hour was ordered too.
    if (day > this.day) this.kept = this.orders;
    this.kept = this.kept.filter((o) => o.day < day || (keep && o.day === day));
    this.start(day);
  }

  /** Plays one of the days before this one, with the orders about the list that were given on it. */
  private replay(season: SeasonState): SeasonState {
    const orders = this.kept.filter((o) => o.day === season.days.length);
    let state = openDay(this.opening, this.policy, season);
    if (orders.length === 0) state = playThrough(state);
    while (!dayOver(state)) {
      const faults = coreOrders(orders.filter((o) => o.hour === state.now.hour).map((o) => o.order), state);
      state = advanceHour(state, faults && { faults });
    }
    return bookDay(season, state).progress;
  }

  /** Opens a day with the orders that are kept. */
  private start(day: number): void {
    // Days that were played with other orders than these have to be played again.
    const written = (d: number): string => writeOrders(this.kept.filter((o) => o.day < d));
    while (this.before.length > 1 && this.playedWith[this.before.length - 1] !== written(this.before.length - 1)) this.before.pop();
    while (this.before.length <= day) { this.playedWith[this.before.length] = written(this.before.length); this.before.push(this.replay(this.before.at(-1)!)); }
    this.day = day;
    this.clock = { ...newClock(), speed: this.clock.speed };
    this.states = [openDay(this.opening, this.policy, this.before[day]!)];
    this.readings = [];
    this.crowds = [];
    this.zones = [];
    this.books = null;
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

  /** Puts the same day back to 9:00. */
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
    // Orders of the address for later today were meant for a day without this one.
    if (isFaultOrder(order)) this.kept = this.kept.filter((o) => o.day !== this.day || o.hour < this.state.now.hour);
    return this.wait(order);
  }

  /** Puts an order among those that wait for the next hour. */
  private wait(order: Order): boolean {
    const old = this.queue.find((q) => q.key === keyOf(order)), now = standing(this.state);
    if (isFaultOrder(order)) {
      // Taking back what is waiting is all it needs to leave overtime as it stands.
      if (order.kind === 'overtime' && old && now.board?.overtime.booked === order.on) { this.takeBack(old.key); return true; }
      now.board = faultBoard(this.state, coreOrders(this.waiting(old?.key), this.state));
    }
    if (!canGive(order, now)) return false;
    let next = order;
    if (order.kind === 'staff') {
      // Staff already promised elsewhere cannot be sent twice.
      const promised = this.queue.reduce((n, { key, order: o }) => n + (o.kind === 'staff' && o.from === order.from && key !== old?.key ? o.people : 0), 0);
      const people = Math.min(order.people + (old?.order.kind === 'staff' ? old.order.people : 0), Math.floor(now.staff[order.from] - promised));
      if (people <= 0) return false;
      next = { ...order, people };
    }
    const given = give(next, this.state), was = valueNow(order, now);
    // Officers are planned in shares of a shift, so a number counts as unchanged when it reads the same.
    const same = was !== null && 'to' in next && typeof next.to === 'number' && next.to === Math.round(was);
    if (same) this.takeBack(given.key);
    // The orders about the list work on each other, so the newest comes last.
    else if (isFaultOrder(next)) this.queue = [...this.queue.filter((q) => q !== old), given];
    else this.queue = old ? this.queue.map((q) => (q === old ? given : q)) : [...this.queue, given];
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
      this.kept = inOrder([...this.kept, ...orders.flatMap(({ order }) => (isFaultOrder(order) ? [{ day: this.day, hour, order }] : []))]);
      this.bringUp();
      this.version++;
      const was = this.states.at(-2)!, books = booksSoFar(this.states, this.before[this.day]!), reading = readHour(this.states, this.before[this.day]!, books), { inputs, now } = this.state, crowd = crowdIn(was, this.state);
      this.readings.push(reading);
      this.crowds.push(crowd);
      this.zones.push(zonesIn(was, this.state, crowd, reading, { before: this.books, after: books }));
      this.books = books;
      this.stories.push(storyOf({
        reading, before: this.readings.at(-2) ?? null, weather: this.context, concert: inputs.hallGuests, show: now.show, closeHour: now.closeHour,
        changes: orders, incidents: now.incidents.filter((i) => i.hour === reading.hour), effects: effectsOf(was, this.state, crowd, change),
        news: now.shake && this.day < TUNABLES.shakedown.monday ? newsOf(faultBoard(was)!, faultBoard(this.state)!) : null,
      }));
    }
    if (dayOver(this.state) && !this.report) this.report = bookDay(this.before[this.day]!, this.state).played;
    return due > from;
  }
}
