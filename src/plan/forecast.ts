import { playSeason } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { PLAN, heldPrice, writePlan } from './plan.ts';
import type { Prices } from './plan.ts';

// A forecast plays the same few seasons for every plan, none of them the player's own, and gives their average. So it can tell what a price does, and nothing about
// the season to come: not its weather, and not what is on the list of opening week.

/** What the forecast seasons came to on average. */
export interface Forecast {
  visitors: number;
  /** What the season leaves before the loan payment. */
  money: number;
  /** The least and the most money among the seasons played. */
  least: number; most: number;
  /** The guests' score for the season, out of 100. */
  satisfaction: number;
  /** The fair's name going into the next season, as a share of one. */
  name: number;
  /** Days on which the parking lots were full. */
  fullDays: number;
}

/** One change to a plan that the page tells the player about. */
export interface Idea { id: 'gateUp' | 'parking' | 'freeParking' | 'saturday'; prices: Prices }

/** The seeds a forecast plays. The player's own is never among them, and there is one to spare so that there are always as many. */
export const forecastSeeds = (own: number): number[] => PLAN.forecast.seeds.filter((seed) => seed !== own).slice(0, PLAN.forecast.played);

/** What some prices are known by, so that the same ones are not worked out twice. */
export const keyOf = (prices: Prices): string => writePlan(prices);

/** Plays the forecast seasons with some prices, with everything else left to the manager of the settings. `pause` is awaited after every day, and a signal stops it there. */
export async function forecast(settings: Settings, prices: Prices, pause?: () => Promise<void>, signal?: AbortSignal): Promise<Forecast> {
  const seeds = forecastSeeds(settings.seed), sum = { visitors: 0, money: 0, satisfaction: 0, name: 0, fullDays: 0 }, mean = (total: number): number => total / seeds.length;
  let least = Infinity, most = -Infinity;
  for (const seed of seeds) {
    const { season, reputationAfter } = await playSeason({ ...settings, seed, plan: prices }, { pause: async () => { signal?.throwIfAborted(); await pause?.(); } });
    sum.visitors += season.visitors; sum.money += season.net; sum.satisfaction += season.satisfaction; sum.name += reputationAfter;
    sum.fullDays += season.days.filter((d) => d.capUsed >= 1).length;
    least = Math.min(least, season.net); most = Math.max(most, season.net);
  }
  return { visitors: mean(sum.visitors), money: mean(sum.money), satisfaction: mean(sum.satisfaction), name: mean(sum.name), fullDays: mean(sum.fullDays), least, most };
}

/** The changes the page tells about, from the plan as it stands. One that would change nothing is left out. */
export function ideasFor(prices: Prices): Idea[] {
  const { gateUp, parking, saturdays } = PLAN.ideas, day = saturdays.find((d) => prices.parkAndRide[d]! < PLAN.lots);
  const all: Idea[] = [
    { id: 'gateUp', prices: { ...prices, gatePrice: Math.max(prices.gatePrice, heldPrice('gatePrice', prices.gatePrice * (1 + gateUp))) } },
    { id: 'parking', prices: { ...prices, parkingPrice: parking } },
    { id: 'freeParking', prices: { ...prices, parkingPrice: 0 } },
    ...(day === undefined ? [] : [{ id: 'saturday' as const, prices: { ...prices, parkAndRide: prices.parkAndRide.map((n, d) => (d === day ? n + 1 : n)) } }]),
  ];
  return all.filter((idea) => keyOf(idea.prices) !== keyOf(prices));
}

/** A pause that lets the page answer taps once a slice of work has run long enough, and costs nothing before that. */
export function inSlices(slice = PLAN.forecast.slice, now: () => number = () => performance.now()): () => Promise<void> {
  let from = now();
  return async () => {
    if (now() - from < slice) return;
    await new Promise((done) => { setTimeout(done, 0); });
    from = now();
  };
}
