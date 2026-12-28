# Milestone 2, "A day": plan

*Written December 28, 2026. Not started. It needs your go-ahead and four small choices.*

## What you get

You open the grounds, press play, and watch one day of the fair from 9 in the morning to 11 at night.
Guests come in through the gates, spread over the grounds, eat, ride, rest and go home.
The sky and the light follow the weather and the hour.
A panel tells you, hour by hour, what happened and why.
You make no choices yet. The manager from the season report page runs the fair. Your choices come in milestone 3.

## What already exists

- **The numbers.** The simulation already plays a day one hour at a time and can be asked "what now" after each hour: guests by zone, sales, lines, the weather, tension at night. Nothing in it changes for this milestone.
- **The place.** The real grounds in 3D, with moving rides, the chairlift, the tractor and varied stands (milestone 1).
- **The people.** The style test has clothed guests who walk in groups, queue and find their way round each other. That work moves across.

## What gets built

1. **A clock.** Play, pause, and three speeds. The hour shows on screen. The sun moves, lamps come on at dusk.
2. **Guests on the real grounds.** The simulation says how many people are in each zone each hour. The page shows a share of them, walking the real paths between gates, stands, rides and halls. Entering guests come from the gates in the shares the simulation gives, including park and ride and the tractor.
3. **Weather you can see.** Sun, cloud, rain and storm as light, sky and wet ground. On a hot day guests bunch in shade and at cooling stations, because the simulation already says they do.
4. **An hour-by-hour panel.** Visitors on the grounds, money so far, the longest lines, and one or two plain sentences on what moved the numbers this hour. At the end of the day, the day report from the season page.
5. **Tap a zone** to see its own numbers for the hour.

## What is left out on purpose

No player choices, no night trouble on screen beyond what the panel says, no saving, no season. Each has its own milestone.

## The hard part

A fine Saturday brings about 120,000 visits, with tens of thousands of people on the grounds at the busiest hour. A phone can draw a few thousand.
So one figure on screen stands for many guests, and the count on the panel is the true one.
The risk is that the fair looks empty in the morning or the same all day. The plan is to keep a floor of figures per open zone so no zone ever looks dead, and to let lines at stands and rides show the true crowding.

## Four choices for you

| # | Choice | My default |
|---|---|---|
| 1 | How long a day takes to watch at normal speed | 7 minutes (30 seconds an hour), with 2x and 4x |
| 2 | Most figures on screen | 800 on Low, 1,500 on Medium, 3,000 on High |
| 3 | Which day opens first | Day 4, a sunny Saturday at the run-down fair, with a picker for the other eleven |
| 4 | Night trouble | Words in the panel only for now. Showing it on the grounds waits for milestone 4 |

## How it would be built

Three steps, each one you can open and judge:

1. The clock, the sky and the hour panel, on the grounds as they are now.
2. Guests walking the real paths in the simulation's numbers.
3. Weather, shade, lines and the zone tap.

Tests come first for everything that is plain arithmetic: how many figures a zone gets, where arrivals enter, what the panel says for a given hour.
Speed is checked on the older PC after each step, with the shadow pass and the main pass timed apart from the start.

## What I would need first

- Your "go" and the four choices above, or "use your defaults".
- The map clean-up now under way, so stands and service huts are not on the paths the guests walk.
