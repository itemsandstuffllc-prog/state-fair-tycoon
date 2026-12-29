import { BOTS } from '@sim/bots.ts';
import { advanceHour, dayOver, playThrough } from '@sim/core/day.ts';
import type { DayState } from '@sim/core/day.ts';
import { beginSeason, openDay } from '@sim/core/season.ts';
import type { SeasonState } from '@sim/core/season.ts';
import type { DayContext, DayResult, FairState, Policy } from '@sim/core/types.ts';
import { crowdIn } from '../crowd/numbers.ts';
import type { HourCrowd } from '../crowd/numbers.ts';
import { bookDay, openFair } from '../season-run.ts';
import type { PlayedDay } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { FAIR_HOURS, hoursDue, inHour, newClock, tickClock } from './clock.ts';
import type { DayClock } from './clock.ts';
import { canGive, give, keyOf, standing, toChange, valueNow } from './orders.ts';
import type { Given, Order } from './orders.ts';
import { booksSoFar, easeReading, readHour } from './readings.ts';
import type { Reading } from './readings.ts';
import { storyOf } from './story.ts';
import { effectsOf } from './weather-effects.ts';
import { easeZone, zonesIn } from './zone-hour.ts';
import type { ZoneHour } from './zone-hour.ts';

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
  private readonly opening: FairState;
  private readonly policy: Policy;
  /** The season as it stood before each day, untouched by anything done here. */
  private readonly before: SeasonState[];
  /** The day at 9:00 and after each hour played. */
  private states: DayState[] = [];
  /** The day's books at the end of the last hour played. */
  private books: DayResult | null = null;
  private readonly step: typeof advanceHour;

  /** Sets up the season the settings give. `step` plays an hour, and is there so a test can watch it. */
  constructor(settings: Settings, step: typeof advanceHour = advanceHour) {
    this.step = step;
    this.opening = openFair(settings);
    this.policy = BOTS[settings.manager].policy(this.opening, null);
    this.before = [beginSeason(this.opening, this.policy)];
    this.contexts = this.before[0]!.contexts;
    this.open(0);
  }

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

  /** Goes to 9:00 of a day and waits there. The days before it are played through untouched first. */
  open(day: number): void {
    while (this.before.length <= day) {
      const season = this.before.at(-1)!;
      this.before.push(bookDay(season, playThrough(openDay(this.opening, this.policy, season))).progress);
    }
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
    const now = standing(this.state), old = this.queue.find((q) => q.key === keyOf(order));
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
      const orders = this.queue, change = orders.length > 0 ? toChange(orders.map((q) => q.order), this.state) : undefined;
      this.states.push(change ? this.step(this.state, change) : this.step(this.state));
      this.queue = [];
      this.done = [...this.done, ...orders];
      this.version++;
      const was = this.states.at(-2)!, books = booksSoFar(this.states, this.before[this.day]!), reading = readHour(this.states, this.before[this.day]!, books), { inputs, now } = this.state, crowd = crowdIn(was, this.state);
      this.readings.push(reading);
      this.crowds.push(crowd);
      this.zones.push(zonesIn(was, this.state, crowd, reading, { before: this.books, after: books }));
      this.books = books;
      this.stories.push(storyOf({
        reading, before: this.readings.at(-2) ?? null, weather: this.context, concert: inputs.hallGuests, show: now.show, closeHour: now.closeHour,
        changes: orders, incidents: now.incidents.filter((i) => i.hour === reading.hour), effects: effectsOf(was, this.state, crowd, change),
      }));
    }
    if (dayOver(this.state) && !this.report) this.report = bookDay(this.before[this.day]!, this.state).played;
    return due > from;
  }
}
