# Balance fixes: the pick list

December 28, 2026. Every fix from the balance review is built. Each one is a switch, and every switch is off. Nothing in the game has changed until you pick.

## Short answer

| Fix | Pick | Why |
|---|---|---|
| 1. Running cost curve | **Take it** | It is the one that makes rebuilding pay. It also leaves players rich, so the late game needs something to spend on |
| 2. Limit on signature stands | **Take it, only with fix 1** | It ends the race to the lowest commission. On its own it just makes low rates earn less |
| 3. Storm clause on the loan | **Take it** | A sound player is fired by weather less often |
| 4. Chaperone rule needs officers | **Take it** | It closes a loophole and costs nothing else |
| 5. Rent over market leaves booths empty | **Take it** | It closes a loophole and costs nothing else |
| 6. Readouts | **Take it** | They explain two hidden rules and change no result |
| 7. Halls follow the crowd | **Leave it for now** | It works, but Ohio's crowd barely changes, so there is nothing to follow |
| 8. The bigger carnivals have a price | **Leave it for now** | Fair with fix 1. A pure loss without it |
| 9. Cooling stations have a limit | **Leave it** | One station a zone is still the best choice, and it breaks two older targets |

If you take 1 to 6, you get the row "The five fixes" below. The readouts add nothing to it and take nothing away.

To say yes, tell us the numbers. Turning a fix on for good is one line of code, plus new reference numbers for the tests.

## The whole picture

Ten seasons, in millions of dollars. The same 200 runs of weather and luck are used in every row.

- **Net** is before the loan, land and repairs. A fired manager stops earning, so the total covers only the seasons played.
- **Careless** changes nothing. **Balanced** is a sound manager. **Greedy** squeezes everyone.
- **Mature fair** is the full fair with no loan and a sound plan.

| Switch on | Careless: net | fired | Balanced: net | fired | Greedy: net | fired | Mature fair: net |
|---|---|---|---|---|---|---|---|
| None, the game today | $2.66M | 52% | $6.63M | 17.5% | -$1.41M | 100% | $4.34M |
| 1. Running cost curve | $2.93M | 46.5% | $15.90M | 11.5% | -$1.20M | 100% | $21.89M |
| 2. Signature limit | $2.66M | 52% | $6.61M | 17.5% | -$1.41M | 100% | $3.85M |
| 3. Storm clause | $3.22M | 40% | $7.00M | 11.5% | -$1.70M | 100% | $4.34M |
| 4. Chaperone needs officers | no change | no change | no change | no change | no change | no change | no change |
| 5. Rent vacancy | no change | no change | no change | no change | no change | no change | no change |
| 6. Readouts | no change | no change | no change | no change | no change | no change | no change |
| 7. Halls follow the crowd | $2.66M | 52% | $6.63M | 17.5% | -$1.41M | 100% | $4.34M |
| 8. Carnival guarantee | $2.66M | 52% | $6.11M | 17.5% | -$1.41M | 100% | $3.35M |
| 9. Cooling limit | $2.66M | 52% | $6.47M | 17% | -$1.41M | 100% | $4.34M |
| **The five fixes, 1 to 5** | $3.50M | 34% | $16.69M | 5.5% | -$1.43M | 100% | $21.55M |
| **Every switch** | $3.50M | 34% | $15.93M | 5.5% | -$1.43M | 100% | $20.56M |

Fixes 4 and 5 show no change here because none of these managers uses the chaperone rule or raises booth rent. Their own sections test players who do.

A firing rate from 200 runs can be off by about 3 points. The balanced manager's change in net is good to about $0.3M either way in the row for fix 1, and closer in the others.

## What breaks

The model has 132 older targets. With every switch off, all 132 pass. These are the ones that fail with a switch on.

| Switch on | Target that fails | Goal | Before | After |
|---|---|---|---|---|
| 1. Running cost curve | 37c. The real 2026 calendar pays over five seasons | not a loss | +$0.09M | -$0.90M |
| 2. Signature limit | 37c. The same | not a loss | +$0.09M | -$0.19M |
| 3. Storm clause | 18c. Greedy is fired by season 4 | 60% or more | 67.0% | 55.5% |
| 4, 5, 6, 7, 8 | none | | | |
| 9. Cooling limit | 13. Two stations pay for themselves on a hot busy day | a gain | a gain | -$429 on a hot Saturday, -$553 on a hot Tuesday |
| 9. Cooling limit | 41. Two stations bring heat illness on a hot Senior Day back to normal | within 15% of normal | 2.5% above normal | 18% above normal |
| The five fixes | 18c and 37c | as above | 67.0%, +$0.09M | 49.5%, -$1.09M |
| Every switch | 13, 18c, 37c and 41 | as above | as above | as above |

- With the five fixes, target 18b sits right on its line. The careless manager should miss a payment in at least 60% of runs. It was 71.0% and is now 60.0%.
- Five more checks only ask "do all the earlier ones pass?" They fail whenever one of these fails, so they are not listed.
- Three of the new targets also miss. They are named in the sections for fixes 2 and 3.
- Nothing was tuned to hide any of this.

## 1. Running cost curve

**What it changes.** Today, running costs climb faster and faster as the crowd grows, then stop climbing at today's crowd size. With the fix, each extra visitor adds the same cost at any size. Reopened lots and restored landmarks also cost less to keep open.

**Before and after.**

| | Off | On |
|---|---|---|
| One more visitor, at a fair 90% of today's size | loses $1.05 | earns $2.13 |
| One more visitor, at 120% | earns $9.94 | earns $0.95 |
| Doing every repair in the first winter, over ten seasons | -$3.55M | +$8.40M |
| Reopening all 67 lots and nothing else | -$4.78M | -$0.76M |
| Restoring one landmark | -$1.13M | +$0.39M |
| Balanced manager's cash after season ten, middle run | $1.44M | $9.71M |

The price of the repairs is not counted.

**What it costs or breaks.**
- **Players get rich.** After season five or so, money stops being a problem. Nothing in the game uses $9.7M yet.
- **The full fair earns about $2.2M a year.** The real one is close to break-even.
- **The real 2026 calendar loses money (37c).** Discount visitors pay less than they now cost to host. That may be a good lesson, but the target says otherwise.
- Lots on their own still lose a little.

**Recommendation: take it.** Without it, the best way to play a rebuilding game is not to rebuild. Plan a money sink for the late game next, such as the board's demands or dearer late projects.

We also tried two gentler curves on the side. One left the balanced manager with $4.0M and the other with $6.7M. By our arithmetic both make extra visitors to a full-size fair worth little or nothing again, so neither is a clean way out.

## 2. A limit on signature stands

**What it changes.** The fair has 20 spots for its best food stands, and the commission slider stops at 10%. The winter report says how many stands were turned away because the spots were full.

**Before and after.** Mature fair, ten seasons.

| Commission | Off | On | On, with fix 1 |
|---|---|---|---|
| 8% | $10.01M | counts as 10% | counts as 10% |
| 10% | $9.02M | $2.65M | $19.30M |
| 12.5% | $6.36M | $3.61M | $20.80M |
| 15% | $4.38M | $3.96M | $21.72M |
| 17.5% | $3.52M | $3.53M | $21.38M |
| 25% | -$7.72M | -$7.72M | $8.74M |

Signature stands at 8% fall from 68 to 20.

**What it costs or breaks.**
- On its own it makes the generous player poorer and helps nobody.
- It nudges the real calendar into a small loss (37c).
- The goal was that 10%, 12.5%, 15% and 17.5% all land within 10% of each other. The gap is 11.9% from the run-down start and 11.2% at the mature fair. Close, but a miss (74b and 74c).
- Fix 1 alone already does most of this job. In a side test with only fix 1 on, the mature fair does best at 12.5%. From the run-down start 8% still wins, by about $1.2M over 15%.

**Recommendation: take it, only with fix 1.** It is a small, clear rule that a player can see, and it removes the last reason to park the slider at the bottom.

## 3. Storm clause on the loan

**What it changes.** After a season with three or more storm days, the lender lets one payment wait a year. No penalty, no forced land sale, no strike against you. It works once per loan.

**Before and after.** Balanced manager, 400 runs.

| Storm days in the first two seasons | Fired, off | Fired, on |
|---|---|---|
| None | 4.5% | 3.0% |
| 1 | 10.4% | 8.3% |
| 2 | 17.1% | 13.2% |
| 3 | 34.1% | 22.7% |
| 4 or more | 58.0% | 26.0% |
| All runs | 18.3% | 11.3% |

**What it costs or breaks.**
- **It misses its own goal.** The goal was 8% fired or fewer. Alone it reaches 11.3%. With all five fixes it is 5.5%.
- **Greed is punished later (18c).** Greedy is fired by season 4 in 55.5% of runs instead of 67.0%. By season 5 it is 93.2%, and by season 8 every run.

**Recommendation: take it.** Move target 18c from season 4 to season 5. With all five fixes on, greedy is fired by season 5 in 91.4% of runs. That is your call, so the target has not been moved.

## 4. The chaperone rule needs officers

**What it changes.** The rule for unsupervised groups works only as far as there are officers to check it. No officers, no effect. The rule is still only about groups with no adult.

**Before and after.** Balanced manager from the run-down start, 150 runs.

| Officers | Rule | Fired, off | Fired, on |
|---|---|---|---|
| Normal plan | no | 18.0% | 18.0% |
| None | yes | 7.3% | 40.0% |
| A quarter | yes | 10.0% | 10.0% |
| Half | yes | 13.3% | 12.7% |
| Normal plan | yes | 26.7% | 26.7% |

**What it costs or breaks.** Nothing. The three older chaperone targets (9a to 9c) keep their values.

**Still open.** A quarter of the officers with the rule remains safer than the normal plan, 10% fired against 18%. Officers cost a lot in the early years. Playtest that.

**Recommendation: take it.** Today the safest opening is to send all security home and pay $45,000 for a rule.

## 5. Rent over market leaves booths empty

**What it changes.** Charge 20% over market for exhibit booths and 20% of them stand empty. It is the same for every kind of booth.

**Before and after.** Change in six-season net at the mature fair, against market rent.

| Rent | Off | On |
|---|---|---|
| 10% over | +$0.15M | -$0.02M |
| 20% over | +$0.30M | -$0.08M |
| 35% over | +$0.49M | -$0.16M |
| 60% over | -$1.33M | -$1.33M |

Rent under market is the same with the fix on or off.

**What it costs or breaks.** Nothing.

**Recommendation: take it.** Market rent becomes the best setting instead of a hidden 35%.

## 6. Readouts that explain

**What it changes.** Two things to show the player. No result changes.

- **Security cover.** For each zone and hour: officers on duty, how many stop all fights, and the number past which more do nothing.
- **Loan warning.** Before a season: "In a rough summer this plan would not cover the payment."

**How good is the warning?** Three managers, 40 runs each, first five seasons.

| Manager | Warned seasons that ended in a missed payment | Seasons with no warning |
|---|---|---|
| Balanced | 22.9% | 5.1% |
| Cautious | 38.5% | 5.3% |
| Careless | 36.4% | 4.2% |

It speaks up a lot: before about half of the balanced manager's seasons, and most of the others'. Players may start to ignore it.

**What it costs or breaks.** Nothing.

**Recommendation: take it.** It still needs screens in the game. Doubling the officers gets the balanced manager fired in 87% of runs, so players do need to see where the useful number ends.

## 7. The best hall mix follows the crowd

**What it changes.** Families like candy and school displays. Seniors like crafts, cookware and health booths. A rainy crowd likes demos. The best mix of booths depends on who came. The 20% crowding rule stays the same for every kind of booth.

**Before and after.** Change against the default mix.

| Mix | Mature fair, off | On | Run-down start, off | On |
|---|---|---|---|---|
| The old best mix | +$0.36M | +$0.34M | -$0.23M | -$0.21M |
| Best for families | +$0.42M | +$0.40M | -$0.24M | -$0.24M |
| Best for seniors | +$0.36M | +$0.34M | -$0.23M | -$0.21M |

**What it costs or breaks.** Nothing.

**Recommendation: leave it for now.** Whatever the player does in Ohio, families are about 40% of the crowd and seniors about 11%. So the best mix never really moves. Turn it on when a second fair has a different crowd.

## 8. The major carnival has a price

**What it changes.** A regional carnival costs $40,000 a year and a major one $100,000. The carnival steps down one size after a season with too small a crowd, or when you ask for less.

**Before and after.** Change against asking for the budget carnival, ten seasons, balanced manager.

| Ask for | Off | On | On, with the five fixes |
|---|---|---|---|
| Regional | -$0.34M | -$0.62M | +$0.59M |
| Major | -$0.54M | -$1.07M | +$0.64M |

**What it costs or breaks.** No older target. It takes $0.51M from the balanced manager, who always asks for the major one.

**Recommendation: leave it for now.** The surprise is the first column. The major carnival is not free today. It is a trap, because a bigger fair costs more to run. With fix 1 on it pays, and a price then makes sense. Regional and major come out about even, so the choice needs more work before it is a real one.

**The two free settings from the review.** Reported only. Nothing was changed.
- **Letting trailers replace pop-ups:** turning it off costs $2.71M and lifts firing from 20% to 42.5% (40 runs). There is no reason to ever turn it off, so it should not be a setting.
- **Picking newcomers for variety:** turning it off costs $0.31M, give or take $0.16M. Close to nothing.

## 9. Cooling stations have a limit

**What it changes.** A station serves 3,000 guests in a zone instead of 7,000, and needs four staff. A big zone on a hot day has a use for a second one.

**Before and after.** Change against no stations. The mature fair is six seasons. The run-down start is ten.

| Stations in each zone | Mature fair, off | On | Run-down start, off | On |
|---|---|---|---|---|
| 1 | +$0.44M | +$0.17M | +$0.60M | +$0.19M |
| 2 | +$0.16M | +$0.05M | +$0.09M | -$0.09M |
| 3 | -$0.16M | -$0.23M | -$0.44M | -$0.59M |

**What it costs or breaks.** Targets 13 and 41, both about hot days.

**Recommendation: leave it.** One station a zone is still the best answer. The fix only makes it worth less. A better idea is a station that the player moves during a heat wave.

## All together

**The five fixes** take the balanced manager from $6.63M and 17.5% fired to $16.69M and 5.5% fired. A careless player is fired in 34% of runs instead of 52%. A greedy one always is. Repairs, growth and storms then make sense to a player.

**What is still wrong after them.**
1. Too much money after season five. The balanced manager holds about $9.7M at the end.
2. Discount days on the real calendar lose money over the long run.
3. A thin officer plan with the chaperone rule is still a little too safe.

**Adding fixes 7 to 9** takes $0.76M from the balanced manager and gives no new choice worth having.

## Where the numbers come from

- Tables 55 to 65 in `sim/results/`, and Part 7 of `sim/results/REPORT.md`.
- Broken targets: a full check of all 132 at 200 runs, for every switch except 5 and 6. No older target ever changes booth rent, and the readouts are tested to change nothing. At 200 runs target 3b also misses, in every row, because it needs more runs to settle. It uses the plain starting fair, which none of these switches changed there. Loan targets were measured again at 1,000 runs, and the calendar at 400. Those larger runs are the numbers shown here.
- Not tested: a person playing hour by hour. Officers sent home at 18:00 do not weaken the chaperone rule yet.
