# State Fair Tycoon simulation core

A headless simulation of one season-by-season state fair, starting with Ohio. It has no graphics and no runtime dependencies. The same seed always gives the same result.

## Run it

Needs Node 22.18 or newer, which runs TypeScript directly.

```
npm install
npm test                 # type check, unit tests, then one test per balance target
npm run experiments      # writes results/*.csv and results/REPORT.md (about 3 minutes)
npm run experiments 200  # a quicker, rougher run. It overwrites the results folder
npm run calibrate        # prints the default season beside the anchors
```

`TARGET_SEEDS=1000 npm test` checks the targets with as many seeds as the report. The default is 500. A target that misses fails the test unless its reason is listed in `KNOWN_MISSES` in `src/runners/targets.ts`.

## How it is organized

| Path | What it does |
|---|---|
| `src/tunables.ts` | Every constant, each marked ANCHOR, DERIVED, spec or design choice |
| `src/core/types.ts` | The data: policy, fair state, day and season results |
| `src/core/context.ts` | Weather and luck for each day. Depends only on seed and year |
| `src/core/day.ts` | One day in 14 hourly steps: demand, parking, zones, food, rides, night tension, satisfaction |
| `src/core/vendors.ts` | Vendor contracts, sales split, winter decisions, applicants, RV hookups |
| `src/core/season.ts` | Twelve days and the profit and loss |
| `src/core/offseason.ts` | Loan, reputation, parcels, ride wear |
| `src/core/run.ts` | Plays several seasons with a manager |
| `src/bots.ts` | The five scripted managers |
| `src/runners/` | Experiments, targets and the report. The only code that reads or writes files |

## Using the core in the game

1. `newFair(seed)` makes the starting state and `defaultPolicy()` the starting settings.
2. `simulateSeason(state, policy)` plays 12 days. To play one day at a time, call `simulateDay` with each context from `seasonContexts`. Carry bad press between days as `simulateSeason` does.
3. `collectLoan` takes the payment after closing day.
4. `winter` runs vendor decisions, reputation and land purchases, and returns next year's state.

All of these return new data and leave their inputs alone. Each random stream is named, so changing a policy never changes the weather.

Nothing here is copied from OpenRCT2. Parcel and landmark names are placeholders until licensing is settled.
