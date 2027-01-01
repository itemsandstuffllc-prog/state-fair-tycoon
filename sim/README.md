# State Fair Tycoon simulation core

A headless simulation of one season-by-season state fair, starting with Ohio. It has no graphics and no runtime dependencies. The same seed always gives the same result.

## Run it

Needs Node 22.18 or newer, which runs TypeScript directly. Run `npm install` in the main folder of the repo too: some tests read the map with the game's own code, which needs its packages.

```
npm install
npm test                 # type check and unit tests (about 6 minutes on two cores)
npm run goals:1          # one test per balance target, part 1. The others are 2a, 2b, 3, 4, 5 and 6 (about 21 minutes on a free core)
npm run goals:2a         # part 2a (about 27 minutes)
npm run goals:2b         # part 2b (about 27 minutes)
npm run goals:3          # part 3 (about 37 minutes)
npm run goals:4          # part 4 (about 1 minute)
npm run goals:5          # part 5, Addendum 16 (about 5 minutes)
npm run goals:6          # part 6, Addendum 17 (about 30 minutes)
npm run experiments      # writes results/*.csv and results/REPORT.md (about an hour)
npm run experiments 200  # a quicker, rougher run. It overwrites the results folder
node src/runners/addendum10.ts               # only Addendum 10, put into the results that are there (about 15 minutes)
node src/runners/addendum11.ts               # the same for Addendum 11 (about 45 minutes). Run it after addendum10.ts, which cuts off the parts that follow its own
node src/runners/addendum12.ts               # the same for Addendum 12 (about 40 minutes).
node src/runners/addendum13.ts               # the same for Addendum 13 (about 80 minutes).
node src/runners/addendum14.ts               # the same for Addendum 14 (about 85 minutes, nearly all of it for the older goals)
node src/runners/addendum15.ts               # the same for Addendum 15, and as long unless it is handed the older goals. Run it last
node src/runners/goal_pieces.ts 1000 goals.json levels   # those older goals in pieces, then again with prices, cards and calendars. Hand goals.json to both of the two above, as in addendum15.ts 1000 goals.json
node src/runners/foot_traffic.ts             # what the map gives for the foot traffic past each game stall, beside the numbers in use
node src/runners/addendum16.ts               # the same for Addendum 16, nearly all of it for the older goals, which its first lines say how to play in two commands. Run it before addendum17.ts
node src/runners/addendum17.ts               # Addendum 17, in pieces that can run side by side. Its first lines say how (about 2 hours on three cores). Run it last
npm run calibrate        # prints the default season beside the anchors
node src/runners/switched.ts costCurve 300   # checks every earlier target with a balance switch on
```

`npm test` leaves the goals out. They are the long part, over two hours in all, so they are in seven parts. **Run the parts one at a time, each as a command of its own, and all seven before a change is done.** Each takes up to 2 GB of memory, and twice the time when other jobs hold the cores. What is in each is in `src/runners/goal_parts.ts`, and the fast `test/goal_parts.test.ts` fails if a row of `results/targets.csv` is in no part or in two. `TARGET_SEEDS=1000 npm run goals:1` checks the targets with as many seeds as the report. The default is 500. The scripts cap memory at about 1.3 GB, and at 2.6 GB for the goals. A target that misses fails the test unless its reason is listed in `KNOWN_MISSES` in `src/runners/targets.ts`.

## Two starts

`newFair(seed)` gives the game's default start, `rundown`: a neglected fair with half its food lots shut, mostly pop-up stands, a small old carnival, one half-used exhibit hall and tired landmarks. `defaultPolicy('rundown')` gives the settings that go with it.

`newFair(seed, 'today')` gives the real 2026 fair as first modeled. It is the calibration reference for targets 1 to 14. Vendor grades, food and ride variety, exhibit halls and sponsor deals are held neutral there. `newFair(seed, 'today', true)` switches them on. Ride lines come on with them. `newFair(seed, 'today', true, false)` leaves the lines out, and season one is then identical to the plain start, with later seasons drifting. That comparison also needs the parts of Addendum 6 off, see below.

Restrooms, the chairlift, the butter display, the dairy counter and shade follow the newer systems too: on in `rundown`, off in the plain `today`, on in `newFair(seed, 'today', true)`. A fifth argument sets them apart. `false` turns all five off, and a list such as `['restrooms', 'shade']` turns on only those. `src/runners/earlier.ts` holds the starts that each earlier addendum was measured with.

A sixth argument turns on balance fixes from Addendum 7, see below.

Food deal days, closing shows, theme cards and the bill of concert acts are off in both starts until the policy asks for them. A policy with no `bill` keeps the three original concert tiers.

## Balance switches

Addendum 7 holds nine fixes from the balance review, each with its own switch in `FairState.balance`. All of them are off. `newFair(seed, 'rundown', true, true, true, ['costCurve', 'stormClause'])` turns on the two that it names. To make one part of the game, add its name to `balance.on` in `src/tunables.ts`. Every new fair then starts with it, and the fingerprints in `test/regression.test.ts` have to be taken again.

**The game plays with the first five on, with `shakedown` from Addendum 9 and with `overcharge` from Addendum 10.** They are `GAME_RULES` in `src/core/balance.ts`, which the game hands to `newFair`. Change that list to change the game's rules. The simulation's own default stays empty, so the tables that compare switches keep their meaning.

| Switch | What it does |
|---|---|
| `costCurve` | Running costs follow the crowd in a straight line with no cap, and lots and landmarks cost less to keep open |
| `signatureLimit` | At most 20 signature stands, and no commission under 10% |
| `stormClause` | One loan payment can wait a year after a season with three storm days or more |
| `chaperoneNeedsOfficers` | The chaperone rule works only as far as officers are there to check |
| `rentVacancy` | Booth rent over market leaves the same share of every category empty |
| `readouts` | Records security coverage in `coverage` on each day. `loanWarning(state, policy)` in `src/core/readouts.ts` works with or without it. No outcome changes |
| `hallsByCrowd` | Which booths guests like depends on who came and on rain |
| `carnivalGuarantee` | The two larger carnivals cost a yearly guarantee and can be lost after a poor season |
| `coolingCapacity` | A cooling station serves 3,000 guests in a zone and needs staff |

The numbers behind each are in `../design/balance/fix-pick-list.md` and Part 7 of the report.

A tenth switch, `shakedown`, comes from Addendum 9. It is off by default as well, and on in the game since the opening Wednesday screen was built. It has to be named: `true` means the nine above.

An eleventh, `overcharge`, comes from Addendum 10: a ticket priced over what the fair is worth keeps more guests at home the same season, and at a fair whose name cannot fall any further it leaves a grudge for some seasons after. It is off by default as well, and on in the game since December 29, 2026. It has to be named, like `shakedown`. The tables of Addendum 10 play it off and on over `RULES_BEFORE_OVERCHARGE`, the game's rules as they were before. The rule is in `src/core/overcharge.ts` and section K of `SPEC.md`, the results in Part 10 of the report.

A twelfth, `nights`, comes from Addendum 11: theft and damage after closing where a zone had too few officers, an hour to choose for the chaperone rule (`Policy.chaperoneHour`) and a teen curfew (`Policy.curfew`). It is off by default, and on in the game since December 29, 2026. It has to be named as well. Its tables play it off and on over `RULES_BEFORE_NIGHTS`. The rules are in `src/core/nights.ts` and section L of `SPEC.md`, the results in Part 11 of the report.

A thirteenth, `calendar`, comes from Addendum 13 and a fourteenth, `games`, from Addendum 14. Both are off by default, are on in the game, and have to be named, by `CALENDAR_RULE` and `GAMES_RULE`. With `games` on the carnival's game stalls take plays and money, `games` on each day and on the season has the books of every stall, and `revenue.games` is the fair's share. `src/core/games.ts` has the functions that read them. Its tables play it off and on over `RULES_BEFORE_GAMES`. The rules are in section O of `SPEC.md`, the results in Part 14 of the report.

A sixteenth, `todaysGrounds`, comes from Addendum 16: restrooms and shade count at a fair that starts as today's has. It is off by default, is on in the game, and has to be named, by `TODAYS_GROUNDS_RULE`. `newFair` then switches those two parts of Addendum 6 on for a `today` start and does nothing at a `rundown` one, where they count already. The managers' plans for them are `todaysGrounds.plans` in the tunables. Its tables play it off and on over `RULES_BEFORE_TODAYS_GROUNDS`. The rules are in section Q of `SPEC.md`, the results in Part 16 of the report.

A seventeenth, `levelsAgain`, comes from Addendum 17: some numbers of the levels standard and hard set again. It is off by default, is on in the game, and has to be named, by `LEVELS_AGAIN_RULE`. `levelOf` then puts the numbers of `levelsAgain` in the tunables in the place of the older ones in `levels`. Its tables play it off and on over `RULES_BEFORE_LEVELS_AGAIN`. The rules are in section R of `SPEC.md`, the results in Part 17 of the report.

## Difficulty levels

A seventh argument of `newFair` starts a fair on `'easy'`, `'standard'` or `'hard'` for its whole run. Left out it is standard, which is the game as it always was. A level changes numbers and no rule, and all of them are in `levels` in `src/tunables.ts`. `levelOf(state)` and `loanRate(state)` in `src/core/levels.ts` read them. How they act is in section M of `SPEC.md`, the results are in Part 12 of the report.

## Opening week

With `shakedown` on, opening Wednesday draws a smaller crowd and some things are not ready. The rules are in `src/core/shakedown.ts`, the numbers in `shakedown` in `src/tunables.ts`, and the results in Part 9 of the report.

- **The list** is read with `faultBoard(day)`, which leaves out whatever has not turned up. What it holds is in section J6 of `SPEC.md`. `day.now.shake` has everything, the hidden faults too, so a screen should not read it.
- **Before the season,** in `Policy.shakedown`: `walk` for the Tuesday walk-through (second season on), `inspection` for the ride inspection, `overtime` and `callIn` as standing orders, `crews: false` to leave everything alone.
- **Between hours,** in `faults` in the second argument of `advanceHour`: `first` for the ids to fix first, `send` to send a crew now, `callIn` for the no-shows to pay the bonus for, `overtime` for tonight.
- **Afterwards,** `shakedown` on the day and on the season, `faults` in the satisfaction lines, and the `shakedown` cost line. All of them are left out while the switch is off.
- **`SHAKEDOWN_BOTS`** holds the six managers that Part 9 compares.

## Things to buy

Addendum 8 gives late money a use. None of it acts until a manager buys or pledges it, and a fair with nothing bought plays exactly as before. The rules are in `src/core/later.ts`, the numbers in `later` in `src/tunables.ts`, and the results in Part 8 of the report.

- **Bought once, in winter,** in the last argument of `winter`: `big` for the five building projects, `ownRides`, `buses`, and `unlock` to pay for the next fair. They are kept in `FairState.bought`.
- **Paid season by season,** in `Policy.extras`: `pledges`, `parade`, `glassFee`, `hallRate`, `office` and `insurance`.
- **`unlockCheck(state)`** says which of the three conditions for the next fair hold. Call it after `collectLoan`.
- **A day's part** is in `extras` on the day, and a season's books are in `extras` on the season. All of these are left out when nothing is in use.
- **`LATER_BOTS`** holds the four managers that use it: saver, builder, giver and showman.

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
| `src/core/grounds.ts` | Addendum 6 in one place: the five switches and what each part starts a day with |
| `src/core/restrooms.ts` | Restroom visits, the walk to other zones, lines, condition, attendants, portable units |
| `src/core/chairlift.ts` | Chairlift tickets, the crew at each station and the line at each |
| `src/core/butter.ts` | The butter display's theme, its lift and its sponsor |
| `src/core/dairy.ts` | The counter beside the butter display |
| `src/core/shade.ts` | Shaded places, who rests in them on a hot day, and trees |
| `src/core/balance.ts` | Addendum 7: the list of switches, and the commission floor |
| `src/core/later.ts` | Addendum 8: the next fair, projects, pledges, the parade, owned rides and buses, rentals, insurance |
| `src/core/shakedown.ts` | Addendum 9: the opening crowd, the faults, the crews, the walk-through and the ride inspection |
| `src/core/overcharge.ts` | Addendum 10: who stays home from an overpriced ticket, and the grudge it leaves |
| `src/core/nights.ts` | Addendum 11: what the morning finds after a night with too few officers, the hour of the chaperone rule, and the teen curfew |
| `src/core/levels.ts` | Addendum 12: the numbers of the three difficulty levels, and the lender's rate |
| `src/runners/calendar.ts` | Addendum 13: experiments 97 to 108, theme days and the calendars of the managers. Their numbers are `themes.now` in the tunables and `CALENDARS` in `src/bots.ts` |
| `src/core/games.ts` | Addendum 14: the game stalls, their plays by the hour and their books |
| `src/runners/games.ts` | Addendum 14: experiments 109 to 115, the stalls and closing shows called off |
| `src/runners/goals_again.ts` | Addenda 14 and 15: tables 116 and 126, the goals of Addenda 12 and 13 with the game stalls on. Only `addendum14.ts`, `addendum15.ts` and `goal_pieces.ts` play it |
| `src/runners/stalls_full.ts` | Addendum 15: experiments 117 and 119 to 125, stalls that get full and differ by where they stand |
| `src/runners/foot_traffic.ts` | Addendum 15: table 118, the foot traffic past each stall, from the page's own map |

| `src/runners/todays_grounds.ts` | Addendum 16: experiments 127 to 135, restrooms and shade at today's fair |
| `src/runners/goals_today.ts` | Addendum 16: table 136, those of the same goals that speak of today's fair, with its restrooms and shade counted. Only `addendum16.ts` plays it |
| `src/runners/levels_again.ts` | Addendum 17: experiments 137 to 140, overcharging and hard with the new level numbers |
| `src/runners/addendum17.ts` | Addendum 17: puts those into the results, and measures the older goals again for table 141 |
| `src/core/readouts.ts` | The loan warning. It reads and changes nothing |
| `src/core/landmarks.ts` | Condition of one landmark, before and after its project |
| `src/data/ohio_restrooms.ts` | Restroom buildings by zone, which are shut in `rundown`, and which zones are neighbors. Swappable |
| `src/data/ohio_rides.ts` | Ohio's 2026 ride list with height limits and riders an hour. Swappable, the names are not final |
| `src/data/acts.ts` | The 24 concert acts by id. Display names belong in a separate file, never here |
| `src/core/season.ts` | Twelve days and the profit and loss |
| `src/core/offseason.ts` | Loan, reputation, parcels, ride wear |
| `src/core/run.ts` | Plays several seasons with a manager |
| `src/bots.ts` | The five scripted managers. `EVENT_BOTS` adds deal days and shows, `THEME_BOTS` adds theme cards. `moodBot` answers vendor warnings. `LATER_BOTS` buys what Addendum 8 offers. `SHAKEDOWN_BOTS` deals with opening week |
| `src/runners/` | Experiments, targets and the report. The only code that reads or writes files |

## Using the core in the game

1. `newFair(seed)` makes the starting state and `defaultPolicy('rundown')` the starting settings.
2. `simulateSeason(state, policy)` plays 12 days in one call. To stop between hours, see below.
3. `collectLoan` takes the payment after closing day.
4. `winter` pays deposits on next year's acts, then runs repairs, vendor decisions, reputation, land purchases, the carnival contract, booth lets and sponsor deals, and returns next year's state.

All of these return new data and leave their inputs alone. Each random stream is named, so changing a policy never changes the weather.

Winter work goes in the last argument of `winter`: lots and projects as before, plus `reopenRestrooms` and `buildRestrooms` by zone and `plantTrees` for one outdoor zone. The policy handed to `winter` decides whether the butter display gets a new theme. In the policy, `portables`, `attendants`, `chairlift` and `dairy` hold the rest of Addendum 6. A day's results for these parts are in `grounds` on the day, which is left out when all five are off.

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

`advanceHour` takes a second argument with any of these: `officers` by zone, `moveStaff` between departments, `parkAndRide` lots, `openCoolRooms`, `closeZones`, `closeHour`, `chairliftCrew` (Kiddieland, then the Cardinal Gate), `faults` (see Opening week). The day passed in is not changed, so keeping it is an undo. `day` and `season` are plain data: save them with `JSON.stringify` between any two hours. Don't edit the policy during the season. The game's mid-day choices go through `advanceHour`.

## Rules for new data

- An act in `src/data/acts.ts` has an id, a level, an audience, a draw, a booking price, a reference price and a price band. It has no name and no kind of music. What a concert does to the night comes only from the size and age mix of its crowd.
- The same goes for the night in general: trouble comes from unsupervised teens and crowding, never from who people are.
- Tastes in exhibit booths are by the four existing age groups, as for rides. Saturation and vacancy have one number for every booth category.
- Restroom visit rates have one number for each existing guest group and differ only by age-linked need. Nothing else about a guest may enter them.

Nothing here is copied from OpenRCT2. Parcel and landmark names are placeholders until licensing is settled.
