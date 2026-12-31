import { GAME_RULES } from '@sim/core/balance.ts';
import { playSeason } from '../season-run.ts';
import type { SeasonRun } from '../season-run.ts';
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

/** The game's own rules, and the simulation's record of how many officers each zone had and needed. The record changes no result. */
const RECORDED = [...GAME_RULES, 'readouts'] as const;

/** Plays the forecast seasons with some prices, with everything else left to the manager of the settings. `pause` is awaited after every day, and a signal stops it there. */
export async function playForecast(settings: Settings, prices: Prices, pause?: () => Promise<void>, signal?: AbortSignal): Promise<SeasonRun[]> {
  const runs: SeasonRun[] = [];
  for (const seed of forecastSeeds(settings.seed)) runs.push(await playSeason({ ...settings, seed, plan: prices }, { pause: async () => { signal?.throwIfAborted(); await pause?.(); } }, RECORDED));
  return runs;
}

/** What some seasons came to on average. */
export function averageOf(runs: readonly SeasonRun[]): Forecast {
  const mean = (of: (run: SeasonRun) => number): number => runs.reduce((sum, run) => sum + of(run), 0) / runs.length, money = runs.map((r) => r.season.net);
  return {
    visitors: mean((r) => r.season.visitors), money: mean((r) => r.season.net), satisfaction: mean((r) => r.season.satisfaction), name: mean((r) => r.reputationAfter),
    fullDays: mean((r) => r.season.days.filter((d) => d.capUsed >= 1).length), least: Math.min(...money), most: Math.max(...money),
  };
}

/** The average of the forecast seasons with some prices. */
export const forecast = async (settings: Settings, prices: Prices, pause?: () => Promise<void>, signal?: AbortSignal): Promise<Forecast> => averageOf(await playForecast(settings, prices, pause, signal));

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
