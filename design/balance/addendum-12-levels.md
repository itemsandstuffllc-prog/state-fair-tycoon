# Addendum 12: three difficulty levels

Status: built into the balance simulation on December 30, 2026, and measured. The game has no screen for it yet, so every fair is on standard. The tables are in Part 12 of `sim/results/REPORT.md`, and the formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The designer, on December 30, 2026: "We can have different difficulty levels". There are three, picked when a fair is started, and standard is the game as it was. He agreed to the list for easy and hard, and added for hard: "maybe higher interest. More unrest. More pain from stuff breaking."

**A level changes numbers and no rule.** It is the same game, kinder or harsher. The level holds for the whole run of a fair. The luck is the same on every level: the same weather, the same faults, the same summer. Starting cash and the weather were left alone.

## 1. What each level changes

| | Easy | Standard | Hard |
|---|---|---|---|
| Missed loan payments that are forgiven | 2 | 1 | 1 |
| Interest a year | 8% | 8% | **12%** |
| Tension in the evening builds | as usual | as usual | **30% faster** |
| Rides are down | as usual | as usual | **40% more of the time** |
| A repair of 5 crew hours takes | 5 | 5 | **6** |
| The bill for damage found in the morning | $12,000 to $34,000 | the same | **$18,000 to $51,000** |
| Chance of a find after closing | **half** | as usual | **half as much again** |
| A price over what the fair is worth goes unnoticed up to | **$1.00** | $0.30 | $0.30 |
| Guests forgive overcharging for the season at a name of | 95% | 95% | **no name** |

**Easy.** A second miss is a restructure like the first, with the same tenth added to the loan. The third ends the run.

**Hard, "higher interest".** The first payment is $555,000 and not $501,000. The rate counts everywhere the loan is worked out again.

**Hard, "more unrest".** What adds to the tension adds more, and what calms it stays. With enough officers the evenings stay calm. It gets no story of its own.

**Hard, "more pain from stuff breaking".** Three things break in this game, and each takes some of it:

| What breaks | What hard changes | Why this one |
|---|---|---|
| Rides, on any day | how often: down 40% more of the time | It is the only breakage that lasts all season, and it reaches ticket sales, lines and the score |
| The faults of opening week | how long: a crew needs a fifth longer, in whole hours | The list is harder to clear by Friday. The same faults turn up, so the player is not simply handed more of them |
| Damage after closing | what it costs, half as much again, and a fifth longer until it is open | The player can prevent this one, so it can cost the most |

The rare serious ride accident was left alone. It is pure luck, and more of it would not be fair.

**Hard, overcharging.** On standard a fair with a name of 95% pays nothing extra in the first season for a high price. On hard it does.

No number was added beyond the designer's lists.

## 2. What was tried for hard

Run-down fair, balanced manager. The lender ends 10% of his runs on standard.

| Interest | Tension | Rides down | Repair time | Lender ends the run | First payment not missed | Seeds |
|---|---|---|---|---|---|---|
| 11% | 1.25 | 1.5 | 1.4 | 21% (8% on standard) | 77% | 100 |
| 11% | 1.4 | 1.2 | 1.2 | 17% (8.5% on standard) | 81.5% | 200 |
| 12% | 1.3 | 1.3 | 1.2 | 21.7% | 79.5% | 1,000 |
| **12%** | **1.3** | **1.4** | **1.2** | **23.6%** | **79.2%** | **1,000** |

The other numbers were those that were kept, but for the first row, where a find was 1.3 times as likely.

- **Rides down half as often again** did most of the work of hard by itself, so interest took over a part of it.
- **Repairs 40% longer** left only about half the lists empty by Friday at the run-down fair, where four in five are on standard. Now it is two in three.
- **Tension 40% faster** was tried too. It is hardly felt by a careful manager at the run-down fair and strongly at today's, so it stayed at 30%.

## 3. What it does

The game's rules, ten seasons, 1,000 seeds for the balanced manager and 200 for the others. Money is before the loan payment. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.

**The run-down fair**

| Manager | Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|---|
| balanced | easy | $136,000 | $7.28M | 0.8% | 97% | 90% |
| | standard | $128,000 | $6.66M | 10.0% | 89% | 83% |
| | hard | $90,000 | $4.68M | 23.6% | 73% | 39% |
| cautious | easy | $14,000 | $3.84M | 7.5% | 63% | 0.5% |
| | standard | $12,000 | $3.11M | 29.0% | 63% | 0.5% |
| | hard | -$18,000 | $1.80M | 58.5% | 32% | 0% |
| default settings | easy | $186,000 | $2.30M | 25.5% | 39% | 0% |
| | standard | $181,000 | $1.68M | 52.0% | 36% | 0% |
| | hard | $136,000 | $0.79M | 85.5% | 12% | 0% |
| greedy | easy | $679,000 | -$2.40M | 100% | 0% | 0% |
| | standard | $532,000 | -$1.40M | 100% | 0% | 0% |
| | hard | $155,000 | -$1.70M | 100% | 0% | 0% |
| no security | easy | $4,000 | $3.12M | 23.5% | 59% | 0% |
| | standard | -$82,000 | $0.98M | 73.0% | 24% | 0% |
| | hard | -$546,000 | -$1.10M | 100% | 0% | 0% |

**Today's fair, balanced manager**

| Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|
| easy | $1,070,000 | $3.88M | 25.2% | 80% | 20% |
| standard | $1,055,000 | $3.72M | 33.4% | 78% | 18% |
| hard | $912,000 | $1.99M | 60.3% | 54% | 2% |

**Each part by itself,** balanced manager: how many more runs the lender ends than on standard, in points.

| | Run-down | Today's |
|---|---|---|
| Hard: higher interest | 5.7 | 3.0 |
| more unrest | 0.1 | 7.0 |
| things that break | 5.7 | 11.8 |
| thin security after closing | 0.5 | 1.6 |
| overcharging | 0 | 2.6 |
| all of hard | 13.6 | 26.9 |
| Easy: one more miss forgiven | -9.0 | -6.8 |
| fewer finds | -0.8 | -2.1 |
| more room for the price | 0 | 0 |
| all of easy | -9.2 | -8.2 |

**What a careless plan costs in a first season,** against the manager's own plan on the same level (300 seeds):

| | Easy | Standard | Hard |
|---|---|---|---|
| Run-down: half his night officers | $44,000 | $18,000 | -$81,000 |
| Run-down: no night officers | -$182,000 | -$266,000 | -$627,000 |
| Run-down: a price a quarter over the worth | $184,000 | $117,000 | $125,000 |
| Today's: half his night officers | -$122,000 | -$170,000 | -$448,000 |
| Today's: no night officers | -$761,000 | -$818,000 | -$1,357,000 |
| Today's: a price a quarter over the worth | $486,000 | $488,000 | $233,000 |
Three things to read from this:

- **Interest is felt in the money, breakage in the name as well.** With rides down more often the score drops, so the name climbs more slowly and the next fair comes later.
- **More unrest punishes thin cover.** With enough officers at the run-down fair it costs $1,000 in the first season. With none it takes $255,000 of the $399,000 that hard costs that season (side test, 300 seeds).
- **At the run-down fair neither level changes overcharging for an honest manager,** and hard does not make it cost more in the first season either: its name is at the floor, where the rule is already whole on standard. The hard rule is felt at a fair with a good name. At today's fair the first-season gain of a quarter over falls from $488,000 to $233,000. It is still a gain.

## 4. The goals

| | Goal | Wanted | Measured | |
|---|---|---|---|---|
| 113 (L1) | Standard named against no level said | nothing changes | 0 of 200 seeds | hit |
| 114a (L2) | Money over six seasons, five managers, both fairs | easy over standard over hard, all ten | 7 of 10 | missed |
| 114b (L2) | How often the lender ends the run, the same | in order, a tie counts | 10 of 10 | hit |
| 114c (L2) | Money in the first season, the same | in order | 10 of 10 | hit |
| 115a (L3) | Easy: the lender ends the run | at most half as often as on standard | 0.8% against 10.0% | hit |
| 115b (L3) | The same for the default settings | at most two thirds as often | 25.5% against 52.0% | hit |
| 116 (L4) | Easy: greedy and no security against balanced | clearly worse, most greedy runs ended | -$2.40M and $3.12M against $7.28M. Ended 100% and 23.5% against 0.8% | hit |
| 117 (L5) | Hard: the lender ends the run | two to four times as often, at most 35% | 23.6%, 2.4 times | hit |
| 118a (L6) | Hard: the loan is paid by season six | at least 40% | 73% | hit |
| 118b (L6) | Hard: the next fair within ten seasons | at least a third as often as on standard | 39% against 83% | hit |
| 119 (L7) | Each part of hard by itself | none over half of the extra endings | interest 42%, things that break 42%, after closing 4%, unrest 1%, overcharging 0% | hit |
| 120 (L8) | Hard: the first loan payment is not missed | at least 85% | 79%. On standard 87% | missed |
| 121 (L9) | Today's fair | no goal | the table above | |

"Clearly worse" in 116 was read as $1.0M over six seasons. 114c was added to show what 114a cannot. A payment that the storm clause puts off, about 8% of first seasons on every level, counts as not missed in 120.

**The two misses.**

- **114a.** The three are managers who lose money every year: greedy at both fairs, and no security at today's. A run that the lender ends keeps the seasons it had. On easy the lender waits a year longer, and that year loses money too, so the total is lower. In the first season, which every run plays, easy is kinder for all ten.
- **120.** On standard 13% of runs already miss the first payment, so hard could add hardly any. But the lender ends a run only after a miss, so 117 needs more misses. Both cannot hold. Hard was not softened for it: a first miss is a costlier loan and not the end, and three runs in four still pay the loan off by season six.

**Reads wrong?** Today's fair on hard is very hard: the lender ends 60% of the runs, and 2% reach the next fair. It already ends a third of them on standard. It is the reference fair and not the start the game is built around, so nothing was tuned for it.

## 5. What the player can be told

| Level | Sentence |
|---|---|
| Easy | "The lender forgives a second missed payment, the nights are quieter, and guests mind a high price less." |
| Standard | "The fair as it was meant to be played." |
| Hard | "The loan costs more, evenings get tense faster, things break more often and cost more, and thin security and overcharging hurt from the first season." |

## 6. What the screens will need

- **Where it is picked.** Beside the choice of the fair, before the season is opened. After that it is shown and cannot be changed. Without a choice it is standard.
- **The address.** The level has to be in the settings and in the address, or a shared link plays another season. Left out it means standard, so old links keep working.
- **One line of code to pass on.** `openFair` in `src/season-run.ts` hands the level to `newFair` as its seventh argument. The day, the season and the winter carry it from there. The forecast opens its fairs with the same `openFair` and other seeds, so it follows as long as it is given the settings with the level in them.
- **The interest.** `src/season-run.ts` works out what the storm clause moved with `TUNABLES.loan.rate`, and `src/labels.ts` names that rate in a sentence. Both should use `loanRate(state)` from `sim/src/core/levels.ts`, or they are wrong on hard.
- **Words that name a number of standard.** Any text that says a second miss ends the run, that a repair takes 5 hours, or how much a price may be over the worth. `levelOf(state)` has the numbers. The To fix list needs nothing: its hours come from the list itself.
- **Records.** A result should say its level, so that two runs can be compared.

## 7. For the designer

1. **Is hard hard enough, or too hard?** The balanced manager loses about one run in four, against one in ten on standard.
2. **Should an easy fair also be kinder in the evening or with breakdowns?** Your list left them out, and more room for the price does nothing for a manager who charges what the fair is worth. Easy is felt almost only through the forgiven payment.
3. **Should today's fair be offered on hard?** The lender ends 60% of those runs.
4. **Should overcharging on hard lose money in the first season, and not only gain less?** At a fair with a good name a quarter over still brings $233,000 more.
