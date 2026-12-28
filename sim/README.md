# State Fair Tycoon simulation core

A headless simulation of one season-by-season state fair, starting with Ohio. It has no graphics and no runtime dependencies. The same seed always gives the same result.

## Run it

Needs Node 22.18 or newer, which runs TypeScript directly.

```
npm install
npm test                 # type check, unit tests, then one test per balance target
npm run experiments      # writes results/*.csv and results/REPORT.md (about 15 minutes)
npm run experiments 200  # a quicker, rougher run. It overwrites the results folder
npm run calibrate        # prints the default season beside the anchors
```

`npm test` takes about 10 minutes. `TARGET_SEEDS=1000 npm test` checks the targets with as many seeds as the report. The default is 500. A target that misses fails the test unless its reason is listed in `KNOWN_MISSES` in `src/runners/targets.ts`.

## Two starts

`newFair(seed)` gives the game's default start, `rundown`: a neglected fair with half its food lots shut, mostly pop-up stands, a small old carnival, one half-used exhibit hall and tired landmarks. `defaultPolicy('rundown')` gives the settings that go with it.

`newFair(seed, 'today')` gives the real 2026 fair as first modeled. It is the calibration reference for targets 1 to 14. Vendor grades, food and ride variety, exhibit halls and sponsor deals are held neutral there. `newFair(seed, 'today', true)` switches them on. Ride lines come on with them. `newFair(seed, 'today', true, false)` leaves the lines out, and season one is then identical to the plain start, with later seasons drifting.

Food deal days, closing shows, theme cards and the bill of concert acts are off in both starts until the policy asks for them. A policy with no `bill` keeps the three original concert tiers.

## How it is organized

| Path | What it does |
|---|---|
| `src/tunables.ts` | Every constant, each marked ANCHOR, DERIVED, spec or design choice |
| `src/core/types.ts` | The data: policy, fair state, day and season results |
| `src/core/context.ts` | Weather and luck for each day. Depends only on seed and year |
| `src/core/day.ts` | One day in 14 hourly steps: demand, parking, zones, food, rides, night tension, satisfaction. `beginDay`, `advanceHour`, `finishDay` and the changes a player can make between hours |
| `src/core/vendors.ts` | Vendor contracts, grades, sales split, winter decisions, applicants, RV hookups, the fair's own stands |
| `src/core/site.ts` | What is open: lots, halls, landmarks, repairs, and how running costs follow |
| `src/core/items.ts` | Food variety: 21 items, duplicates, new-item bump |
| `src/core/rides.ts` | Ride classes, copies, age, height limits, carnival contracts |
| `src/core/halls.ts` | Exhibit booths: ten categories, rent, saturation, applicants |
| `src/core/sponsors.ts` | Sponsor offers and deals |
| `src/core/events.ts` | Food deal days and the closing show |
| `src/core/themes.ts` | Theme cards, repeats, shifted visits. The cards are data in `tunables.ts` |
| `src/core/lines.ts` | Ride capacity: who wants which ride, who waits and who gives up |
| `src/core/mood.ts` | Vendor mood by day, its causes, and warnings. A readout. Nothing uses it |
| `src/core/acts.ts` | The concert bill: demand, ticket price, bookings and deposits |
| `src/data/ohio_rides.ts` | Ohio's 2026 ride list with height limits and riders an hour. Swappable, the names are not final |
| `src/data/acts.ts` | The 24 concert acts by id. Display names belong in a separate file, never here |
| `src/core/season.ts` | Twelve days and the profit and loss |
| `src/core/offseason.ts` | Loan, reputation, parcels, ride wear |
| `src/core/run.ts` | Plays several seasons with a manager |
| `src/bots.ts` | The five scripted managers. `EVENT_BOTS` adds deal days and shows, `THEME_BOTS` adds theme cards. `moodBot` answers vendor warnings |
| `src/runners/` | Experiments, targets and the report. The only code that reads or writes files |

## Using the core in the game

1. `newFair(seed)` makes the starting state and `defaultPolicy('rundown')` the starting settings.
2. `simulateSeason(state, policy)` plays 12 days in one call. To stop between hours, see below.
3. `collectLoan` takes the payment after closing day.
4. `winter` pays deposits on next year's acts, then runs repairs, vendor decisions, reputation, land purchases, the carnival contract, booth lets and sponsor deals, and returns next year's state.

All of these return new data and leave their inputs alone. Each random stream is named, so changing a policy never changes the weather.

Vendor mood is separate: `seasonMood(state, policy, daysSoFar)` gives every vendor's mood, the causes and any warnings after the days played. Call it whenever the player looks.

## Step a day hour by hour

```ts
import { newFair } from './src/core/offseason.ts';
import { defaultPolicy } from './src/core/policy.ts';
import { advanceHour, dayOver } from './src/core/day.ts';
import { beginSeason, closeDay, finishSeason, openDay } from './src/core/season.ts';

const state = newFair(1), policy = defaultPolicy('rundown');
let season = beginSeason(state, policy);

while (season.days.length < season.contexts.length) {
  let day = openDay(state, policy, season);     // 9:00, nothing played yet
  while (!dayOver(day)) {
    // day.now holds the crowd, tension by zone, incidents and so on. day.now.hour is the next hour, 0 is 9:00.
    const worried = day.now.hour >= 9 && Math.max(...day.now.tension) > 40;
    day = advanceHour(day, worried ? { officers: [10, 12, 25, 6, 6, 10] } : undefined);
  }
  season = closeDay(season, day);               // books the day, carries bad press into tomorrow
}
const result = finishSeason(state, policy, season);
```

With no changes this gives exactly what `simulateSeason` gives. For a single day outside a season, use `beginDay`, `advanceHour` and `finishDay`.

`advanceHour` takes a second argument with any of these: `officers` by zone, `moveStaff` between departments, `parkAndRide` lots, `openCoolRooms`, `closeZones`, `closeHour`. The day passed in is not changed, so keeping it is an undo. `day` and `season` are plain data: save them with `JSON.stringify` between any two hours. Don't edit the policy during the season. The game's mid-day choices go through `advanceHour`.

## Rules for new data

- An act in `src/data/acts.ts` has an id, a level, an audience, a draw, a booking price, a reference price and a price band. It has no name and no kind of music. What a concert does to the night comes only from the size and age mix of its crowd.
- The same goes for the night in general: trouble comes from unsupervised teens and crowding, never from who people are.

Nothing here is copied from OpenRCT2. Parcel and landmark names are placeholders until licensing is settled.
