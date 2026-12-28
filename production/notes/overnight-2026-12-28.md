# Overnight notes, December 27 to 28, 2026

Everything you picked for the night is done, checked and pushed. Nothing is merged, nothing was spent, and nothing was posted anywhere.

## Where to look

- **3D style test** (private page): https://claude.ai/artifact/NiVDEScht3MumzxYVmJg8q
- **The game so far** (private page): https://claude.ai/artifact/NryAwTYq2y2JP8JyRXZqT5. Press "Run season", then "See the grounds".
- **Pull request 3**: https://github.com/itemsandstuffllc-prog/state-fair-tycoon/pull/3. It gained 30 commits tonight. Say "merge it" when you have had a look.
- **Drive**, folder "State Fair Tycoon": 13 new files, this one included. Nothing there was changed or deleted.

## What was done

### 3D style test: four rounds, and now frozen

1. **People.** Guests walk in groups, queue together and hold children's hands. People, strollers, scooters and balloons cast real shadows at High. The chairlift has its finished look, boarded at ground level with a slope up and down.
2. **Gate, pavilion, signs.** A grand gate with the fair's name in separate letters, six ticket windows with clerks and lines. One historic open pavilion that guests walk through. Bulb marquees are kept on three things only. The slide has no outside stairs.
3. **Vendor kit.** Fifteen plots. Every stand is built from parts: trailers, trucks, tents, carts and built stands, in four grades from plain and faded to bright with a rooftop topper. The run-down fair has its own cheap vendors and five empty plots. Four game stalls, two ticket booths, and a real restroom building beside the portable units.
4. **Livestock and night.** An open barn with pens, five outdoor pens and a show ring. Seventy animals chew, flick ears, swish tails, graze, walk and lie down. At night light strips follow the shape of every ride and the drop tower is the peak of the skyline.

On your older PC (Radeon RX 5500) it holds 57 frames a second in every row of the benchmark. The heaviest case, High with 6,000 guests by day, uses 82% of the frame budget.

### The game itself

- **Milestone 0.** A web app that runs a season of the simulation and shows the day reports.
- **Milestone 1.** The real Ohio grounds in 3D from the map data: zones, paths, 31 buildings, the main gate on the north side, the chairlift, rides that turn, a tractor and hay wagon in the north lot, 120 food stands in four body types with six kinds of sign and invented names, twelve game stalls, restroom buildings, open barns with animals, and rides lit at night.
- On the older PC the grounds run at 57 to 58 frames a second, day and night, with about 30 draw calls.

### Simulation

- **Photo ideas, built and tuned:** restroom buildings and portable units, chairlift crews and tickets, the butter display, the dairy counter, shade and shade trees.
- **Balance review.** It found that rebuilding loses money, the lowest commission always wins, and the loan is mostly a weather test.
- **Nine fixes, built as switches, all off.** The pick list says which to take and what each breaks. Nothing in the game changes until you pick.
- A crash was fixed: no gate staff on a storm day.

### Map and names

- Buildings shrunk to their published sizes. They were one and a half to two times too long and wide.
- Your answers are in: the main gate on the north side, the slide's direction, the nature park's gate, bird house, butterfly house and big red bird.
- Food stands and service huts no longer sit on the paths, and a check keeps it that way.
- No real ride or plot name is left in anything that ships, and the build now checks every file for them.

### Documents

- **Art bible:** the approved look, with the real colour and light values, and a list of where the game still differs.
- **Balance fixes pick list.**
- **Milestone 2 plan.**
- **Third-party notices.**
- Concept doc v3, simulation report v3, building references, building sizes, benchmarks.

## Waiting on you

1. **Look at the two pages**, then say "merge it" for pull request 3.
2. **Pick the balance fixes.** My advice is the first six on the list. With the first five on, a sound manager is fired in 5.5% of runs instead of 17.5%. The catch: players end up with more money than the late game has a use for yet.
3. **Milestone 2, "a day".** Say go, and pick four small things or say "use your defaults": how long a day takes to watch, how many figures on screen, which day opens first, and how night trouble shows.
4. **Five model files.** The model site blocks downloads from here with a robot check. If you download the cow, pig, sheep, horse and golf cart and attach them, I can try modeled animals in place of the code-built ones.
5. **Photos still wanted:** the dairy building from outside, one livestock barn, the fine arts building as it looks now, a food truck, a game stall from the front, the butterfly house.
6. **Two small look questions.** Guests walk under the gate letters, which stand on the canopy. Is that what you meant by walking through them? And the slide has five mixed-colour lanes in the style test and ten yellow lanes in the game: which do you want?
7. **Yes or no on three housekeeping jobs:** rewrite the pull request's description (it still describes its first four commits), add automatic checks on GitHub for every push (uses your free Actions minutes), and get a legal read on names, fonts and a license for the game's own code.

## Calls I made on my own

- **Froze the style test** after round four. The template's own scope check said to stop adding to it and build the game.
- **Changed how the benchmark times a frame.** After the gate round it read 2 ms slower by day. Twelve test runs on your PC showed no geometry was to blame: a 12-triangle box read the same. The single timer was counting a wait between the shadow pass and the main pass. Timed apart, that round cost 0.3 ms. Medium and Low were reading about 2 ms too high all along.
- **Restroom doors say "Restroom" and "Family restroom".** A guest's look is random, so it must not decide which door they use.
- **Renamed two plots** that were named after real streets: Bluebell Campground and Firefly Food Frontage.
- **Fixed fifteen invented ride names** that had slipped out of step with the ride list, so a kiddie ride carried a thrill ride's name.
- **Kept the word "Kiddieland"** for the simulation's zone. It is a common word, but it is also on the real map. The game map shows "Little Acorn Land".
- **Updated the build tool** for a security fix in its development server.
- **In the game:** the tractor stops only at the main gate, the bus stop is the shuttle's inside stop, motion starts off for people whose system asks for less motion, and the gate's name reads from both sides.
- **Did not start Milestone 2,** did not turn on any balance fix, did not edit the pull request's description, and did not add automatic checks on GitHub.

## Rough edges I know about

- **Style test:** seven stands and one game face away from the start view. Bulbs look like small diamonds up close. The drop tower often leaves with a few empty seats. Bleachers thin out over time. Only about five of the seventy animals are walking at any moment.
- **Game:** no guests yet. Signs use system fonts. All stands are grade 2. Barns are much bigger than in the style test, so from above you mostly see roof. Ride lights are thin from the whole-grounds view. On a very small phone (320 wide) the camera buttons overlap the zones box.
- **Map:** the north end of the west food row has stands on one side only. One midway food row backs onto the ride area.
- **Balance:** season one still looks flat for a sound manager, and discount days lose money over the long run.
- **Not tested:** Safari, Firefox, a real phone on the newer pages, and the game with all balance fixes on.

## What went wrong overnight, and what was done about it

- The session's worker restarted once more, the fifth time. Agents were resumed from their saved work and nothing was lost.
- The simulation's biggest test was killed twice for lack of memory. It now needs about a third of the memory.
- The model download was blocked by a robot check. I did not go around it.
- A benchmark read 2 ms too high. See above.

## Numbers

| | |
|---|---|
| Commits tonight | 30, all on the feature branch |
| Web app tests | 190 pass |
| Simulation tests | 284: 281 pass, 3 mark targets that miss with fixes switched off |
| Balance targets | 142 of 145 hit |
| Style test, heaviest case on the older PC | 13.7 ms of 16.7 ms |
| Game grounds on the older PC | 57 to 58 frames a second |
