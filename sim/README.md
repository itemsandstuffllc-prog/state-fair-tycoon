# State Fair Tycoon simulation core

A headless simulation of one season-by-season state fair, starting with Ohio. It has no graphics and no runtime dependencies. The same seed always gives the same result.

## Run it

Needs Node 22.18 or newer, which runs TypeScript directly.

```
npm install
npm test                 # type check, unit tests, then one test per balance target
npm run experiments      # writes results/*.csv and results/REPORT.md (about 8 minutes)
npm run experiments 200  # a quicker, rougher run. It overwrites the results folder
npm run calibrate        # prints the default season beside the anchors
```

`npm test` takes about 7 minutes. `TARGET_SEEDS=1000 npm test` checks the targets with as many seeds as the report. The default is 500. A target that misses fails the test unless its reason is listed in `KNOWN_MISSES` in `src/runners/targets.ts`.

## Two starts

`newFair(seed)` gives the game's default start, `rundown`: a neglected fair with half its food lots shut, mostly pop-up stands, a small old carnival, one half-used exhibit hall and tired landmarks. `defaultPolicy('rundown')` gives the settings that go with it.

`newFair(seed, 'today')` gives the real 2026 fair as first modeled. It is the calibration reference for targets 1 to 14. Vendor grades, food and ride variety, exhibit halls and sponsor deals are held neutral there. `newFair(seed, 'today', true)` switches them on. Season one is then identical and later seasons drift.

Food deal days, closing shows and theme cards are off in both starts until the policy asks for them.

## How it is organized

| Path | What it does |
|---|---|
| `src/tunables.ts` | Every constant, each marked ANCHOR, DERIVED, spec or design choice |
| `src/core/types.ts` | The data: policy, fair state, day and season results |
| `src/core/context.ts` | Weather and luck for each day. Depends only on seed and year |
| `src/core/day.ts` | One day in 14 hourly steps: demand, parking, zones, food, rides, night tension, satisfaction |
| `src/core/vendors.ts` | Vendor contracts, grades, sales split, winter decisions, applicants, RV hookups, the fair's own stands |
| `src/core/site.ts` | What is open: lots, halls, landmarks, repairs, and how running costs follow |
| `src/core/items.ts` | Food variety: 21 items, duplicates, new-item bump |
| `src/core/rides.ts` | Ride classes, copies, age, height limits, carnival contracts |
| `src/core/halls.ts` | Exhibit booths: ten categories, rent, saturation, applicants |
| `src/core/sponsors.ts` | Sponsor offers and deals |
| `src/core/events.ts` | Food deal days and the closing show |
| `src/core/themes.ts` | Theme cards, repeats, shifted visits. The cards are data in `tunables.ts` |
| `src/data/ohio_rides.ts` | Ohio's 2026 ride list with height limits. Swappable, the names are not final |
| `src/core/season.ts` | Twelve days and the profit and loss |
| `src/core/offseason.ts` | Loan, reputation, parcels, ride wear |
| `src/core/run.ts` | Plays several seasons with a manager |
| `src/bots.ts` | The five scripted managers. `EVENT_BOTS` adds deal days and shows, `THEME_BOTS` adds theme cards |
| `src/runners/` | Experiments, targets and the report. The only code that reads or writes files |

## Using the core in the game

1. `newFair(seed)` makes the starting state and `defaultPolicy('rundown')` the starting settings.
2. `simulateSeason(state, policy)` plays 12 days. To play one day at a time, call `simulateDay` with each context from `seasonContexts`. Carry bad press and shifted visits between days, and use the deal-day market on deal days, as `simulateSeason` does.
3. `collectLoan` takes the payment after closing day.
4. `winter` runs repairs, vendor decisions, reputation, land purchases, the carnival contract, booth lets and sponsor deals, and returns next year's state.

All of these return new data and leave their inputs alone. Each random stream is named, so changing a policy never changes the weather.

Nothing here is copied from OpenRCT2. Parcel and landmark names are placeholders until licensing is settled.
