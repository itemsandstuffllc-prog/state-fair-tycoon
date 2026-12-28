# Milestone 2, "A day": plan

*Written December 28, 2026. Amended the same morning with the designer's answers to the four choices, which are taken as his go-ahead. Building starts when the game's build slot is free.*

## What you get

You open the grounds, press play, and watch one day of the fair from 9 in the morning to 11 at night.
Guests come in through the gates, spread over the grounds, eat, ride, rest and go home.
The sky and the light follow the weather and the hour.
A panel tells you, hour by hour, what happened and why.
While the day runs you can pause and change the things a fair manager changes on the day: where officers and staff are, how many buses run, whether a cool room opens, whether a zone or the whole grounds closes early. The manager from the season report page sets everything else. The choices made before opening and in winter come in milestone 3.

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

No choices made before opening or in winter, no night trouble on screen beyond what the panel says, no saving, no season. Each has its own milestone.

## The hard part

A fine Saturday brings about 120,000 visits, with tens of thousands of people on the grounds at the busiest hour. A phone can draw a few thousand.
So one figure on screen stands for many guests, and the count on the panel is the true one.
The risk is that the fair looks empty in the morning or the same all day. The plan is to keep a floor of figures per open zone so no zone ever looks dead, and to let lines at stands and rides show the true crowding.

## Four choices, as answered on December 28

| # | Choice | First proposal | The designer's answer | What is built |
|---|---|---|---|---|
| 1 | How long a day takes at normal speed | 7 minutes | "I think this could be longer, I would like to micro manage while the fair is running and make changes." | About 20 minutes: 90 seconds for each hour of the fair, with pause, 2x and 4x. The length is one number in a data file. You can change things at any moment, paused or not, and a change takes hold at the next hour |
| 2 | Most figures on screen | 800, 1,500, 3,000 | "I think we can do more guest especially since the fairgrounds is going to be much larger" | 1,500 on Low, 3,000 on Medium, 6,000 on High, and 10,000 on a new top level if a strong PC holds its frame rate. The older PC's benchmark has the last word on each |
| 3 | Which day opens first | Day 4, a sunny Saturday | "The ohio state fair opens on a Wednesday, I think they do this to finish setting up and workout issues before the weekend rush." | Day 1, the opening Wednesday, at the run-down fair, with a picker for the other eleven days |
| 4 | Night trouble | Words in the panel only | No change asked | Words in the panel only for now. Showing it on the grounds waits for milestone 4 |

**An idea from answer 3, accepted by the designer on December 28, 2026 ("3. yes"), not built yet:** opening Wednesday as a shakedown day. The crowd is small, and a few things go wrong that a real fair finds on its first day: a ride that is not signed off yet, a stand that arrives late, staff who do not show. What the player fixes on Wednesday and Thursday is fixed before the weekend rush. It goes into the simulation first, after Addendum 8, and then into the choices in milestone 3.

## How it would be built

Four steps, each one you can open and judge:

1. The clock, the sky and the hour panel, on the grounds as they are now, with pause and speeds.
2. Your hands on it: the panel of things you can change while the day runs.
3. Guests walking the real paths in the simulation's numbers. The nature park gets real paths on the map first.
4. Weather, shade, lines and the zone tap.

Tests come first for everything that is plain arithmetic: how many figures a zone gets, where arrivals enter, what the panel says for a given hour.
Speed is checked on the older PC after each step, with the shadow pass and the main pass timed apart from the start.

## What it needed first

- The designer's go and the four choices: given on December 28, as above.
- The map clean-up, so stands and service huts are not on the paths the guests walk: done.
