# Balance audit of the Ohio simulation

December 27, 2026. Independent review. No simulation file was changed.

## Verdict

Not ready to tune further one system at a time. The night, food deal, gate price and weather systems hold up well. The long game does not. The cost of running the fair rises as fast as the crowd between about 860,000 and 1,000,000 visitors, so most of the rebuild earns nothing, and repairing the grounds loses money. Then the cost stops rising at today's crowd, and every visitor past it is worth $7 to $10. That cliff also breaks the main slider: the lowest commission now wins every long run. The loan tests weather more than skill. The 120 targets do not catch this, because the commission target runs with vendor grades switched off, and no target checks what a repair earns. Five fixes were tried on a copy. Together they repair all five problems, but leave a good player with too much cash after season six.

## How to read the numbers

- Scripts and outputs are in `/home/claude/checks/balance/`. Each output has the script's number, such as `06.out`.
- **Code version.** The restrooms, chairlift and shade work (Addendum 6) reached the working tree at 23:23, during this audit. The main numbers come from the version before it, commit `dd964f6`, frozen in `frozen/`. I reran findings 1 to 4 and the crash (finding 6) on the newer tree, and all of them still hold (`22_live_recheck.out`; commission and crowd cost were compared on screen and not saved).
- **Mature fair** means the `today` start with grades, halls, sponsors and lines on, no loan, weighted officers. **Run-down** means the default start with the loan.
- **Balanced** is the scripted manager with deal days, shows and cards, unless noted. "Net" leaves out the loan and the price of land and repairs.
- Changes are paired on the same seeds. "+-" is one standard error. Totals from different seed counts differ slightly, so compare within a row or table.

## Findings, worst first

| # | What | Evidence | Why it matters to a player | Proposed fix | Expected effect | Effort |
|---|---|---|---|---|---|---|
| 1 | **Rebuilding does not pay, and growth has a dead zone then a cliff** | A visitor adds $2.69 at 640,000, loses $1.11 at 980,000 and adds $9.80 at 1,240,000 (`06`). All repairs: -$2.17M +-0.26 over ten seasons, before their price. One landmark: -$1.40M. All 67 lots: -$4.09M. Only halls pay, +$2.41M (`05`) | The core fantasy is the wrong move. Balanced net falls from $1.41M in season 5 to $0.65M in season 8 while the crowd grows from 817,000 to 999,000 (`04`) | Straight-line crowd cost with no cap. Smaller site cost for lots and landmarks (fix 1) | All repairs go to +$8.67M. A visitor is worth $0.80 to $1.90 at every size tested (`17`) | Medium |
| 2 | **The lowest commission wins every long run** | Mature, ten seasons: $11.71M at the 8% floor, $10.59M at 10%, $5.64M at 15%, $4.00M at 17.5%. Signature stands reach 66.7 at the floor and 55.6 at 10%, against 14 at the start (`02`). With grades off, 15% still wins | The main slider has one answer. The concept's "go low, then raise it" is not true with all systems on | Limit signature stands to 20. Floor of 10% on the slider (fix 2) | From 8% to 17.5%, totals fall within 16% of each other with all fixes on (`21`) | Small |
| 3 | **The loan is a weather test** | Balanced is fired in 2% of runs with no storm days in seasons 1 and 2, 34% with three, 52% with four or more. 49 of 54 firings come by season 4 (`09`, 400 seeds) | A sound player loses early for reasons outside their control. A bold one is safe in good weather | Storm clause: one delayed payment per loan (fix 3) | Alone, balanced fired 13% to 6%, 120 seeds. All five fixes, 4% (`07`, `21`) | Small |
| 4 | **The chaperone rule replaces officers** | Run-down, no officers at all: fired 41%. Add the $45,000 rule: 7%, better than the full officer plan at 13%. Mature, the rule is worth $9.91M more with no officers than its own effect predicts (`07`, `10`) | The safest opening is to dismiss all security. It empties the night system and sends the wrong message | The rule works only as far as officers are there to check (fix 4) | No officers plus the rule: fired 47%. At the proposed level, targets 9a to 9c keep their values (`19`, `24`) | Small |
| 5 | **Booth rent up to 35% over market is free money** | +$0.52M +-0.01 over six seasons, no change in mood or crowd. At +60% it turns to -$1.46M (`12`, `03`) | A hidden cliff, not a choice. The best setting never changes | High rent leaves some booths empty (fix 5) | Market rent becomes best: 1.35 goes to -$0.23M (`23`) | Small |
| 6 | **Zero gate staff breaks the numbers** | All 22 of 60 seasons with a storm end with satisfaction as "not a number". The next season's money is broken too (`16`) | A corrupt save | In `playHour`, count no gate line when nobody arrives. Hold every staff level at 0.25 or more | No broken values | Small |
| 7 | **Guest-pleasing booths are always right** | +$0.37M +-0.02 mature. +$0.10M +-0.05 run-down (`12`) | One mix for every fair | Let the best mix follow the crowd: families, seniors and rain days should want different halls. Keep the 20% rule the same for all | Not tested | Medium |
| 8 | **Free switches** | Letting trailers replace pop-ups: turning it off costs $3.13M and lifts firing from 13% to 37%. Asking for the major carnival has no price, and a signed contract never drops. The variety switch does nothing measurable, +$0.01M (`12`) | Three settings with no decision | Remove the first two as switches. Give the major carnival a yearly guarantee, or a smaller share for the fair | Not tested | Small to medium |
| 9 | **Caution is punished more than neglect** | The cautious manager is fired in 57% of runs, the one who changes nothing in 52% (`04`). Doubling officers lifts balanced firing from 13% to 69%, with serious incidents already near zero (`07`) | Careful new players lose and cannot see why | Show coverage by zone and mark the point where more officers add nothing. Warn when next season's plan cannot cover the payment | Not tested | Small |
| 10 | **Cooling and extra upkeep are near-automatic at a mature fair** | One station in five zones: +$0.65M +-0.04. Two in five zones: +$0.36M. Maintenance at 1.5: +$0.42M +-0.01. At the run-down fair both are about zero (`12`, `01`) | Set once, never revisited | Let stations share staff or power, or serve a smaller crowd each | Not tested | Medium |

### The three suspected easy answers

| Choice | Mature, 6 seasons | Run-down, 10 seasons | Verdict |
|---|---|---|---|
| Fair-run stands at market price | Four: +$0.25M +-0.05. Eight: +$0.05M +-0.07 | Four from the start: +$0.88M +-0.19 | Still right early in a rebuild. Already limits itself later. Cap at four |
| Guest-pleasing hall mix | +$0.37M +-0.02 | +$0.10M +-0.05 | Confirmed. See finding 7 |
| Exclusive drink deal | $0.00M +-0.04 | -$0.02M +-0.08 | No longer an easy answer with all systems on. Leave it |

All from `12_suspects.ts`.

### Extremes that were tried

| Extreme | Result at the mature fair, six seasons unless noted |
|---|---|
| No security | -$10.95M. Punished |
| Triple night officers | -$3.18M. Punished, with nothing gained in safety |
| Commission 0 and 60% | +$2.51M (finding 2) and -$27.97M |
| Free gate, $20, $40 | -$42.48M, -$10.51M, -$47.42M |
| Deal day every day at $3 | -$3.60M. A 10% commission does not rescue it, -$3.01M |
| Fireworks every night | -$0.05M against +$0.57M for weekends |
| A card on all 12 days, nine different ones | +$0.11M. A picked set of seven card days earns +$0.80M |
| Senior Day every day | -$4.70M |
| Cheapest act 12 times, dearest act 12 times | -$2.07M, -$22.35M |
| All rent-chasing booths | -$2.08M |
| Park and ride: weekends, always | -$0.11M +-0.20, -$0.34M +-0.24. No clear effect |
| All 12 days hot, no cooling, one season | -$0.53M net, against -$0.45M with one station in five zones |
| All staff at a quarter, one season | +$0.40M that year, satisfaction 73.4 to 57.0. A last-season trick |

Sources: `01`, `03`, `08`, `11`.

### Dead choices

- **Bag checks:** -$1.79M mature. In the run-down start they lift firing from 13% to 38% (`01`, `07`).
- **Closing at 22:00:** -$1.28M. **Better lights:** +$0.03M +-0.18 (`01`).
- **Changing the wristband price:** $30 and $60 both cost about $1.1M. $45 gives +$0.09M (`01`).
- **Three-year sponsor deals:** -$0.15M +-0.02 (`03`).
- **Free concerts:** a free regional act on ten nights costs $6.82M (`03`).
- **Three parcels:** ten-season gains of -$0.01M for Armory Lot, $0.06M for the shuttle lot and $0.19M for the food frontage, against prices of $0.18M, $0.26M and $0.90M (`05`).

## Progression over ten seasons

As built, run-down start, 200 seeds (`04`).

| Player | Fired | Missed a payment | Loan paid by season 6 | Net, season 1 | Season 5 | Season 8 | Season 10 | Median cash, season 10 |
|---|---|---|---|---|---|---|---|---|
| Careless: changes nothing | 52% | 73% | 46% | $0.18M | $0.70M | $0.53M | $0.48M | $3.29M |
| Careless: greedy | 100% | 100% | 0% | $1.02M | -$1.00M | none left | none left | none left |
| Sensible: balanced | 14% | 43% | 88% | $0.19M | $1.41M | $0.65M | $1.06M | $1.78M |
| Skilled, 15% commission | 14% | 47% | 88% | $0.14M | $1.46M | $0.68M | $1.33M | $1.22M |
| Skilled, 8% commission | 4% | 46% | 95% | -$0.05M | $1.74M | $2.00M | $2.87M | $6.34M |

- **A careless player can fail,** and often does. **A sensible one can too,** mostly through storms.
- **Skill barely shows** unless it includes low commission. That is findings 1 and 2.
- **Loan pressure is real for about three seasons.** The sensible player's median payoff is season 4. After that, only repairs and land give money a use.
- **Never repairing or buying land is nearly as good.** That player nets $7.09M over ten seasons against $7.87M, without paying for any of it.

## Sensitivity

Each number was moved 10% up and down in the run-down start, 60 seeds (`13`). Swing is the high run less the low run, over ten seasons.

| Decides the outcome | Swing | Barely matters | Swing |
|---|---|---|---|
| Reputation's reference score | -$12.82M | Loan rate | $0.03M |
| Year-round overhead | -$11.64M | Loan principal | -$0.29M |
| Starting satisfaction | $10.40M | Deal day draw | -$0.06M |
| Crowd share of running costs | -$10.39M | Theme goodwill cap | $0.05M |
| Site share of running costs | -$9.47M | Food variety strength | $0.01M |
| Base daily draw | $8.84M | Hall satisfaction points | -$0.01M |
| Offseason rentals | $4.63M | Sponsor reputation power | $0.02M |

Fixed costs and the reputation anchor decide the game. The parts a player touches move it far less. Expect any later tuning of cards, halls or items to be hidden behind the first group. Swings under about $0.3M are within noise.

## Systems in combination

Mature fair, 40 seeds, 55 pairs (`10`).

- **Most good things overlap instead of stacking.** Low commission, deal Thursdays, weekend fireworks, cards, a national bill and cooling add $5.84M one by one and $3.98M together. That is healthy.
- **Raising two prices at once hurts more than their sum:** $15 gate with $15 parking is $0.73M worse. That is right too.
- **The one bad pair** is no officers with the chaperone rule (finding 4).
- **A smaller vendor lot helps by accident.** 60 hookups instead of 90 add $1.59M +-0.09, because signature stands claim pads first and climb to 39.0. The limit in fix 2 cuts this to $0.42M (`20`, `21`).

## What a player could not explain

1. **Net falls while the crowd grows.** No line says that running costs follow the size of the crowd. Show "cost of a bigger crowd" and "cost of open grounds" as two lines.
2. **A restored landmark costs $148,302 a year. A reopened lot costs $12,912** (`06`). The repair price is all the player sees. Show the yearly cost before they buy.
3. **Fewer RV pads bring more signature stands.**
4. **Booth rent does nothing, then empties the hall.**
5. **Officers past full coverage add nothing,** with no sign of where that point is.

## Top five fixes, ready to build

The working prototype is `proto.patch`, 120 lines against `dd964f6`. All results below are from it. The all-fixes runs used 60 for the chaperone rule. Fix 4 explains why 35 is better. Names are from `src/tunables.ts`.

### Fix 1. Straighten the running cost curve

**Change.**
- `site.costFloor`: 0 to **-0.1759**. `costSite`: 0.42 to **0.30**. `costCrowd`: 0.58 to **0.77**. `costCrowdPower`: 2 to **1**.
- `site.weights`: `lots` 0.35 to **0.25**, `landmarks` 0.15 to **0.03**. Leave `booths` and `carnival` at 0.25. The weights then add up to 0.78, on purpose.
- In `siteEffects`, hold the cost at 0.25 or more.
- In `winter`, remove the cap of 1 on `seen`, so `crowdIndex` can pass 1.

The opening cost factor stays at 0.38. With every system on, the full site at today's crowd falls from 1.00 to 0.83, about $2.0M a year. That is the profit the rebuild was missing. The plain `today` start is not touched.

**Tests.**
1. At seven crowd sizes from 0.6 to 1.2 of today, with `crowdIndex` settled, each added visitor is worth between $0.50 and $4. Measured: $0.80 to $1.90.
2. Run-down, no loan, ten seasons, 40 seeds: all repairs in winter 1 beat no repairs by at least $3M. Measured with all five fixes on: $8.67M +-0.16. No single landmark loses more than $0.2M. Measured: +$0.12M +-0.05.
3. Season-one net at the run-down fair stays inside target 16b.

**Side effect.** Money becomes plentiful. Balanced ends season 10 with a median $10.11M in cash instead of $1.78M (200 seeds). Pair this with the board's targets or dearer late projects. A tighter version, floor -0.258, site 0.33, crowd 0.84 and the old weights, ends at $4.97M, but single landmarks still lose $0.84M each (`15`).

### Fix 2. Limit signature stands

**Change.** Add `vendors.maxIconic: 20`. In `climb`, a grade 3 stand cannot step up when 20 grade 4 stands are staying. In `hireByGrade`, skip a grade 4 applicant when stays plus hires already hold 20. Set the commission slider's floor to 10% and raise `vendors.minRate` to match. Tell the player "all 20 signature spots are taken". A later parcel could add spots.

**Tests.**
1. Run-down, 8%, ten seasons: never more than 20 grade 4 stands.
2. With fix 1 on, ten-season net at 10%, 12.5%, 15% and 17.5% stays within 10% of the best of them. Measured: $16.64M, $17.26M, $17.53M, $16.25M (200 seeds).
3. Target 19c still holds: at least 8.0 grade 4 stands in season 6. Measured 8.1 with all fixes, so watch it.

The limit alone does most of the work: 8% falls from $15.63M to $9.70M, against $8.12M for balanced (`14`). The 10% floor was not run as a floor. 10% was run as a setting.

### Fix 3. Storm clause on the loan

**Change.** Add `loan.stormDays: 3` and a `deferred` flag on the loan. In `collectLoan`, before the miss is counted: if the payment cannot be met, the season had at least three storm days and the flag is not set, then pay what cash allows, add the rest to the balance at the normal 8%, set the flag, work out the payment again over the years left, and do not count a miss. No 10% penalty and no land sale. It works once per loan.

**Tests.**
1. A unit test: three storm days and $100,000 in cash gives no miss, a higher balance and the flag set. The same case a second time counts as a miss.
2. Run-down, balanced, 120 seeds or more: fired in at most 8% of runs. Measured: 6% alone, 4% with all fixes.
3. Greedy is still fired in every run by season 10. Measured: 100%.

**Conflict.** With all five fixes, greedy is fired by season 4 in 51.0% of run-down runs, under target 18c's 60%. As built it is 67.5%. Either move that target to season 5 and measure it, or deny the clause to a fair whose reputation is on its floor and shrinking. Neither was tested.

### Fix 4. The chaperone rule needs people at the gate

**Change.** Add `policies.chaperoneOfficers: 35`, in officers per 100,000 visitors wanted that day. In `beginDay`:

`staffed = min(1, officers tonight / (35 x sum(want) / 100,000))`, then `cut = chaperoneCut x staffed`. Use `cut` in place of `chaperoneCut` in the two lines below it.

Officers tonight is the sum of `security.night` times the night's `byDay` value. Show the player how well the rule is being enforced.

**Use 35, not the 60 in the all-fixes runs.** At 60 the short-staffed Saturday behind target 9c goes from a tension drop of 95 to 45 down to 95 to 71. At 35 it stays 95 to 45 (`24`).

**Tests.**
1. No officers with the rule on gives the same tension as no officers with it off.
2. Run-down, 120 seeds: no officers plus the rule is fired at least twice as often as the normal plan. Measured at 35: 47% against 13%.
3. Targets 9a to 9c still pass. Measured at 35 in a smaller check of 150 seeds: 59.2% fewer unsupervised teens, 4.7% less evening crowd, tension 95 to 45.

**What is left.** A quarter of the normal officers plus the rule is still a little safer than the full plan, 7% fired against 13%, but it earns $0.48M less over ten seasons. Playtest it before going further.

The rule stays about unsupervised groups only. It says nothing about who anyone is.

### Fix 5. Rent over market leaves booths empty

**Change.** Add `halls.vacancy: 1.0`. In `winterBooths`, multiply each category's wanted booths by `clamp(1 - vacancy x max(0, boothRent - 1), 0, 1)` and round, before the limit on applicants. The number is the same for every category.

**Test.** Mature fair, 40 paired seeds, six seasons: no rent from 0.8 to 1.6 beats market rent by more than $0.05M. Measured: 0.9 is -$0.15M, 1.1 is -$0.05M, 1.2 is -$0.13M, 1.35 is -$0.23M.

## Healthy, leave alone

- **Gate price.** $13 to $14 is best at the mature fair, and both sides lose money (`01`, `20`).
- **Parking price.** Best around $12 to $15, with a real cost to reputation.
- **Weighted officers.** The plan beats flat staffing by $0.70M, and no security is clearly punished at the mature fair.
- **Deal days.** Two pay, twelve ruin. The low commission trick does not get around it.
- **Closing shows.** Weekends beat every night, and going without an exit crew loses money.
- **Theme cards.** Placement and choice matter. Cause and sensory days are harmless: 12 cause days add only $0.02M, so they need no limit yet.
- **The concert bill.** A spread bill beats both extremes. The all-national bill is slightly best, +$1.40M +-0.17 against +$1.02M +-0.19 for the mixed bill, which is worth a playtest.
- **Heat.** One station a zone is right in a heat wave, and more is wasted.
- **Greed.** It still pays for one season and then ends the run.

## Not assessed

- **Restrooms, chairlift, dairy counter and shade.** Only the reruns named above used that code. Its own choices were not reviewed.
- **The full set of 120 targets with the fixes on.** Only the loan and growth targets were measured, with 200 seeds (`18`, `21`).
- **Live play between hours.** Every run used plans set before the season. Moving officers mid-evening may make low staffing safer than shown.
- **A best possible player.** "Skilled" is a hand-written plan, not a search. Real exploits may be stronger.
- **Fun, pacing and whether warnings are noticed.** That needs people.
- **Proposed systems with no code,** such as the board and event cards. The late-game money question depends on them.
- **Grandstand Field with a bill of named headliners** over a full run.
