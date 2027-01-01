# Playable Ohio season: build plan

Status: proposed, waiting for the designer's approval. No game code is written until then.
Date: December 27, 2026. Written by Claude as the project's planner.

## The goal

One 12-day season at the run-down Ohio fair, playable in a desktop browser, on the real map, driven by the simulation that already exists.

**Done means two things:**

1. A season played in the game gives exactly the same numbers as the same season run in the headless simulation with the same seed and choices.
2. A new player can say why attendance moved, from the day report alone.

**Not in this phase:** winters and the multi-year loop, buying land, the board, the event deck, sound, phones, other fairs, final art.

## What already exists

| Piece | State |
|---|---|
| Simulation core | Built and tested. A day can be stepped hour by hour and saved between hours |
| Map of the grounds | `assets/data/ohio/map.json`, north-up, seven zones, lots and buildings placed |
| Names | Invented names for places, stands, rides, sponsors and acts |
| Look | 3D style test with graphics levels, a clothed crowd and theme outfits |
| Performance | High holds its frame rate on a mid-grade card with room to spare |

## Decisions I need from you

Each has a default. If you skip one, the default applies.

1. **Art for this phase.** Buildings and props built in code, as in the style test, with modeled animals and landmarks added later if the model research supports it. Default: yes.
2. **Starting point.** The run-down fair, season one, with a hidden switch to load today's fair for testing. Default: yes.
3. **Zones.** The simulation runs on six zones. The map has seven. Keep the six in the simulation for now and show seven on screen, using the mapping already in the map file. Default: yes, and move the simulation to seven in the next phase.
4. **Names.** Invented names in every build. Default: yes.
5. **The template.** Follow its folder layout and standards (code in `src/`, tests in `tests/unit/`, screenshots kept as evidence, a pull request for each milestone). Use its guided skills only where they help. Default: yes.

## Milestones

Each one ends with something you can open and judge. Each is one pull request.

| # | Milestone | You can | Main risk |
|---|---|---|---|
| 0 | **Project setup.** A web app in `src/` that loads the simulation core, with tests and a free preview site | Open a page that runs a season and prints the day reports | Moving the simulation without changing a single number |
| 1 | **The grounds.** The real map drawn in the 3D style: ground, zones, paths, simple buildings, landmarks, camera turns and zoom | Fly around the real fair | Many more buildings than the test scene. Draw calls must stay low |
| 2 | **A day.** The clock runs hour by hour. Guests arrive, move between zones and leave in the numbers the simulation gives. Weather shows. The day report explains itself | Watch a day and read why it went the way it did | Making a few hundred visible guests stand for the real crowd numbers |
| 3 | **Your choices.** Screens for gate and parking price, commission, staff, security by zone, cooling stations, theme cards, deal days and the closing show. A panel for every stand | Set up a day your way and see the result change | Too many screens. Start with the six that move the numbers most |
| 4 | **Night.** Tension by zone, the security chief's notes, and live responses between hours: move officers, close a zone, close early | Get a tense night under control, or fail to | Making warnings clear before trouble, never after |
| 5 | **A season.** Twelve days in a row, settlement, the loan payment, a season report, and saving to a file | Play season one start to finish | The match test against the headless core |
| 6 | **Playtest.** Three to five people play season one without help. Fix what confuses them | Read what they did and where they got stuck | Finding testers |

## Screens

**Always on screen:** day, time, weather, cash, guests, rating, speed controls, alerts.

**Before opening**

- Prices: gate, parking, ride wristband
- Vendors: the list of stands, commission, each stand's grade and mood
- Staff: gate, cleaning, maintenance
- Security: officers by zone and by night, the policy ladder
- Calendar: theme cards, deal days, closing shows, concerts
- Comfort: cooling stations, park and ride, the trolley

**During the day**

- Zone panel: crowd, lines, mood, tension
- Stand panel: sales, line, commission, mood and its causes
- Ride panel: riders, wait, breakdowns
- Night panel: tension by zone, officers to move

**After**

- Day report: what changed and why, in order of size
- Season report: money, crowd, vendors, incidents, the loan
- Save and load, and the graphics setting

## How the work runs

- I plan each milestone as a short list of jobs with a test for each, and you approve it.
- The build model writes the code. I check it, run the tests myself and look at the screens before you see anything.
- Screenshots of every screen touched are kept in the repo as evidence.
- Nothing is committed or pushed without your say.
- Hosting stays a free static site. No server.

## What could change this plan

- **The model research.** If good licensed models exist at a low price, milestone 1 uses them for landmarks and animals from the start.
- **The path finding pass.** How guests move in the style test carries straight into milestone 2.
- **Your answers** to the open questions in the concept doc, mainly late officers at night and how acts are priced.

## First step once approved

Milestone 0, project setup. It is small and it proves the simulation gives the same numbers inside the app.
