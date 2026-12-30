# Addendum 12: three difficulty levels

Status: built into the balance simulation on December 30, 2026, and measured. Easy and hard were changed twice later the same day. Section 9 has the last change and the numbers as they are now. Sections 1 and 5 are up to date. Sections 2 to 4 are the first measurements, before either change, and section 8 is the first change. The tables are in Part 12 of `sim/results/REPORT.md`, and the formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The designer, on December 30, 2026: "We can have different difficulty levels". There are three, picked when a fair is started, and standard is the game as it was. He agreed to the list for easy and hard, and added for hard: "maybe higher interest. More unrest. More pain from stuff breaking."

**A level changes numbers and no rule.** It is the same game, kinder or harsher. The level holds for the whole run of a fair. The luck is the same on every level: the same weather, the same faults, the same summer. Starting cash and the weather were left alone.

## 1. What each level changes

| | Easy | Standard | Hard |
|---|---|---|---|
| Missed loan payments that are forgiven | 2 | 1 | 1 |
| Interest a year | 8% | 8% | **12%** |
| Tension in the evening builds | **15% less** | as usual | **30% faster** |
| Rides are down | **25% less of the time** | as usual | **40% more of the time** |
| A repair of 5 crew hours takes | 5 | 5 | **6** |
| The bill for damage found in the morning | $12,000 to $34,000 | the same | **$18,000 to $51,000** |
| Chance of a find after closing | **half** | as usual | **half as much again** |
| A price over what the fair is worth goes unnoticed up to | **$1.00** | $0.30 | $0.30 |
| Guests forgive overcharging for the season at a name of | 95% | 95% | **no name** |
| Past that price guests stay home | as usual | as usual | **2.8 times as steeply** |

**Easy.** A second miss is a restructure like the first, with the same tenth added to the loan. The third ends the run. What adds to the tension of an evening adds 15% less, and what calms it stays, so the same evening gets tense less easily. Rides are down a quarter less of the time.

**Hard, "higher interest".** The first payment is $555,000 and not $501,000. The rate counts everywhere the loan is worked out again.

**Hard, "more unrest".** What adds to the tension adds more, and what calms it stays. With enough officers the evenings stay calm. It gets no story of its own.

**Hard, "more pain from stuff breaking".** Three things break in this game, and each takes some of it:

| What breaks | What hard changes | Why this one |
|---|---|---|
| Rides, on any day | how often: down 40% more of the time | It is the only breakage that lasts all season, and it reaches ticket sales, lines and the score |
| The faults of opening week | how long: a crew needs a fifth longer, in whole hours | The list is harder to clear by Friday. The same faults turn up, so the player is not simply handed more of them |
| Damage after closing | what it costs, half as much again, and a fifth longer until it is open | The player can prevent this one, so it can cost the most |

The rare serious ride accident was left alone. It is pure luck, and more of it would not be fair.

**Hard, overcharging.** On standard a fair with a name of 95% pays nothing extra in the first season for a high price. On hard it does. More guests stay home there for each dollar past the grace too, so a price a tenth over the worth loses money in the first season at both fairs, and a higher one loses more. A price within the grace costs nothing, as on standard.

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
| Easy | "The lender forgives a second missed payment, evenings stay calmer, rides break down less often, less is stolen or broken after closing, and guests mind a high price less." |
| Standard | "The fair as it was meant to be played." |
| Hard | "The loan costs more, evenings get tense faster, rides break down more often and repairs take longer. Thin security costs more, and a price well over what the fair is worth loses money that season." |

## 6. What the screens will need

- **Where it is picked.** Beside the choice of the fair, before the season is opened. After that it is shown and cannot be changed. Without a choice it is standard.
- **The address.** The level has to be in the settings and in the address, or a shared link plays another season. Left out it means standard, so old links keep working.
- **One line of code to pass on.** `openFair` in `src/season-run.ts` hands the level to `newFair` as its seventh argument. The day, the season and the winter carry it from there. The forecast opens its fairs with the same `openFair` and other seeds, so it follows as long as it is given the settings with the level in them.
- **The interest.** `src/season-run.ts` works out what the storm clause moved with `TUNABLES.loan.rate`, and `src/labels.ts` names that rate in a sentence. Both should use `loanRate(state)` from `sim/src/core/levels.ts`, or they are wrong on hard.
- **Words that name a number of standard.** Any text that says a second miss ends the run, that a repair takes 5 hours, or how much a price may be over the worth. `levelOf(state)` has the numbers. The To fix list needs nothing: its hours come from the list itself.
- **Records.** A result should say its level, so that two runs can be compared.

## 7. For the designer

All four were decided on December 30, 2026.

1. **Is hard hard enough, or too hard?** The balanced manager loses about one run in four, against one in ten on standard. **Decided: yes, that is right.** Hard stays where it is for a manager who plays well.
2. **Should an easy fair also be kinder in the evening or with breakdowns?** Your list left them out, and more room for the price does nothing for a manager who charges what the fair is worth. Easy is felt almost only through the forgiven payment. **Decided: yes, kinder in both.** It is built, see section 8.
3. **Should today's fair be offered on hard?** The lender ends 60% of those runs. **Decided: yes, it is offered.**
4. **Should overcharging on hard lose money in the first season, and not only gain less?** At a fair with a good name a quarter over still brings $233,000 more. **Decided: yes, it should lose money.** It is built, see section 8.


## 8. December 30, 2026, later the same day

### The four answers

1. Hard loses about 1 run in 4 to the lender. Is that right? **Yes.**
2. Should easy be kinder in more ways, like calmer evenings and fewer breakdowns? **Yes.**
3. Should hard be offered at today's fair? **Yes.**
4. On hard, overcharging at a fair with a good name still gains money in season one. Should it lose money? **Yes.**

### What changed

| | Number | Old | New |
|---|---|---|---|
| Easy | `unrest`, times what adds to the tension of an evening | 1 | **0.8** |
| Easy | `breakdowns`, times how long rides are down | 1 | **0.75** |
| Hard | `stayHome`, new: times how steeply guests stay home for a price past the grace | 1 | **2.1** |

Everything else is as it was, and so is standard, to the cent. `trusted` on hard was left at 0.35.

### Easy: what was tried

First season, 300 seeds, and the run-down fair over six seasons, 200 seeds. The two numbers do not touch each other: breakdowns do not move the evenings.

| Tension | Fewer nights with a restless zone, the least of four cases | The same, a tense zone | No security: six seasons | Lender ends it |
|---|---|---|---|---|
| 0.9 | 17% | 27% | $4.58M | 10% |
| **0.8** | **36%** | **56%** | **$5.76M** | **3%** |
| 0.7 | 56% | 78% | $6.66M | 0.5%, as often as the balanced manager |

The four cases are the manager's own night officers and half of them, at both fairs. 0.9 falls short of the fifth that was wanted at today's fair with half the officers. With 0.7 the lender ends a fair with no security no more often than a well run one. So 0.8 stays.

| Rides down | Balanced manager, six seasons | Next fair within ten | Hours that broken rides stand still |
|---|---|---|---|
| 0.85 | $7.61M | 94.5% | 8% fewer |
| **0.75** | **$7.83M** | **96%** | **14% fewer** |
| 0.65 | $8.07M | 97.5% | 21% fewer |

Nothing in the aims asks for more than a quarter, so 0.75 stays.

### Hard: what was tried

First season against the manager's own price, 1,000 seeds.

| `stayHome` | Today's fair, 10% over the worth | A quarter over | Run-down fair, 10% over | A quarter over |
|---|---|---|---|---|
| 1, as before | $174,000 | $239,000 | $115,000 | $124,000 |
| 1.5 | $118,000 | $98,000 | $81,000 | $18,000 |
| 2 | $62,000 | -$40,000 | $46,000 | -$86,000 |
| **2.1** | **$51,000** | **-$68,000** | **$40,000** | **-$107,000** |
| 2.2 | $40,000 | -$96,000 | $33,000 | -$127,000 |
| 2.5 | $8,000 | -$179,000 | $13,000 | -$188,000 |
| 2.7 | -$14,000 | -$234,000 | -$1,000 | -$228,000 |

2.1 is the gentlest, in steps of a tenth, that takes at least $50,000 off a quarter over at today's fair. `trusted` alone could not do it: at the run-down fair the rule is already whole at that name, and a quarter over would still gain.

"A quarter over" is over what the fair is worth, which is the case the $233,000 came from (that was 300 seeds, and it is $239,000 with 1,000). At today's fair that is $16, and the manager's own price is $13.50. A quarter over his own price is $17, and loses $262,000 where it gained $165,000.

### What it does

**The run-down fair.** Old and new where a number moved.

| Manager | Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|---|
| balanced | easy | $136,000, now $146,000 | $7.28M, now $7.80M | 0.8%, now 0.5% | 97%, now 98% | 90%, now 96% |
| | standard | $128,000 | $6.66M | 10.0% | 89% | 83% |
| | hard | $90,000 | $4.68M | 23.6% | 73% | 39% |
| cautious | easy | $14,000, now $25,000 | $3.84M, now $4.30M | 7.5%, now 3.5% | 63%, now 70% | 0.5%, now 5.5% |
| | standard | $12,000 | $3.11M | 29.0% | 63% | 0.5% |
| | hard | -$18,000 | $1.80M | 58.5% | 32% | 0% |
| default settings | easy | $186,000, now $198,000 | $2.30M, now $2.56M | 25.5%, now 19.0% | 39%, now 51% | 0% |
| | standard | $181,000 | $1.68M | 52.0% | 36% | 0% |
| | hard | $136,000 | $0.79M | 85.5% | 12% | 0% |
| greedy | easy | $679,000, now $819,000 | -$2.40M, now -$2.18M | 100% | 0% | 0% |
| | standard | $532,000 | -$1.40M | 100% | 0% | 0% |
| | hard | $155,000, now -$59,000 | -$1.70M, now -$1.97M | 100% | 0% | 0% |
| no security | easy | $4,000, now $211,000 | $3.12M, now $5.76M | 23.5%, now 3.0% | 59%, now 93% | 0% |
| | standard | -$82,000 | $0.98M | 73.0% | 24% | 0% |
| | hard | -$546,000 | -$1.10M | 100% | 0% | 0% |

**Today's fair, balanced manager**

| Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|
| easy | $1,070,000, now $1,109,000 | $3.88M, now $4.61M | 25.2%, now 20.3% | 80%, now 85% | 20%, now 30% |
| standard | $1,055,000 | $3.72M | 33.4% | 78% | 18% |
| hard | $912,000, now $889,000 | $1.99M, now $1.80M | 60.3%, now 64.1% | 54%, now 51% | 2%, now 1% |

**Hard moved at today's fair, for the balanced manager too.** He holds $13.50 there and the fair is worth $13.00, so his own price is 20 cents past the grace in every run. The lender now ends 64% of his runs and not the 60% that the designer was told.

### The aims

| | Aim | Measured | |
|---|---|---|---|
| 122a (E1) | Easy: restless and tense nights each a fifth fewer, both fairs, his own officers and half | 36% to 88% fewer restless, 56% to 100% fewer tense | hit |
| 122b (E1) | Rides are down for about a quarter less of the time | 25% at both fairs | hit |
| 122c (E1) | The same in the hours that broken rides stand still, run-down fair | 14% fewer | missed |
| 123 (E2) | Greedy and no security at least $1.0M under the balanced manager on easy, and ended more often | $9.98M and $2.04M under. Ended 100% and 3.0% against 0.5% | hit |
| 124 (E3) | 114b, 114c, 115a and 115b stay hit, 114a gets no worse | 4 of 4, and 114a stays at 7 of 10 | hit |
| 125 (E4) | Today's fair on easy | no goal, the table above and table 90b | |
| 126 (H1) | Hard, today's fair, a quarter over: $50,000 to $300,000 less in the first season | $68,000 less | hit |
| 127 (H2) | The same at the run-down fair: no gain | $107,000 less, where it gained $124,000 | hit |
| 128 (H3) | One 50 cent step over the worth costs under $40,000 | it still earns $57,000 at the run-down fair and $134,000 at today's. The new number took $22,000 and $23,000 of that | hit |
| 129 (H4) | 10%, a quarter and half over: each ends worse than the lower price | first season $40,000, -$107,000, -$617,000 and $51,000, -$68,000, -$1,066,000. Six seasons -$0.23M, -$2.96M, -$5.71M and -$1.62M, -$4.34M, -$8.40M | hit |
| 130 (H5) | The greedy manager on hard | the table above. At today's fair $490,000 and not $843,000 in the first season, -$12.31M and not -$11.08M over six, ended 100% as before | |
| 131 (H6) | Nothing moves where the price never passes the grace | 0 of 1,000 runs of the balanced manager and 0 of 600 of the cautious one, the default settings and no security, all at the run-down fair | hit |

**The miss.** 122c: a ride breaks once a day at most, and at the run-down fair about 19 of 26 do on standard. On easy it is about 17. A quarter less wear puts many breakdowns off to a later hour and prevents only some. Ride sales and the score go by the share of the time that rides are down, and that falls by the whole quarter.

**Read 129 with care.** A price 10% over the worth still ends the first season $40,000 to $51,000 ahead of the manager's own on hard. It loses over six seasons. With 2.7 the first season would be behind as well, by $1,000 and $14,000. That was not done: the aim was a price well over the worth, and the gentlest numbers for it.

### For the designer

1. **Is no security on easy too good?** It pays off the loan by season six in 93% of runs now, where it was 59%, and the lender ends 3%. In the first season it even brings more than the balanced plan, $211,000 against $168,000 on the same 200 seeds. Over six seasons it is $2.0M behind and it never reaches the next fair. Half the night officers does better than the manager's own number on easy at the run-down fair, by $56,000 in the first season. It did before this change too, by $44,000. With the evenings 15% calmer and not 20%, no security would end $2.7M behind over six seasons, the lender would end 6%, and its first season would be level with the balanced plan ($166,000 against $168,000).
2. **Today's fair on hard is a little harder than you were told.** The lender ends 64% of the runs there and not 60%, because the manager's own price is already slightly over what that fair is worth.


## 9. December 30, 2026, in the afternoon

### The three answers

1. Easy with no security earns too much in season one. Should the evenings be slightly less calm? **Yes.**
2. Hard at today's fair is 64% lost and not 60%, because the manager's own $13.50 there is 20 cents over the line. Is that fine? **Yes.**
3. On hard, a tenth over still gains $40,000 to $51,000 in season one and only loses over six seasons. Should it lose right away too? **Yes.**

### What changed

| | Number | This morning | Now |
|---|---|---|---|
| Easy | `unrest`, times what adds to the tension of an evening | 0.8 | **0.85** |
| Hard | `stayHome`, times how steeply guests stay home for a price past the grace | 2.1 | **2.8** |

Everything else is as it was, and so is standard, to the cent.

### Hard: what was tried

First season against the manager's own price, 1,000 seeds.

| `stayHome` | Run-down fair, 10% over the worth | A quarter over | Today's fair, 10% over | A quarter over |
|---|---|---|---|---|
| 2.1, as before | $40,000 | -$107,000 | $51,000 | -$68,000 |
| 2.6 | $6,000 | -$208,000 | -$3,000 | -$206,000 |
| 2.7 | -$1,000 | -$228,000 | -$14,000 | -$234,000 |
| **2.8** | **-$8,000** | **-$248,000** | **-$26,000** | **-$260,000** |
| 2.9 | -$14,000 | -$268,000 | -$37,000 | -$286,000 |

2.8 is the gentlest, in steps of a tenth, with which a tenth over loses at least $5,000 at both fairs. The run-down fair decides it.

### What it does

**The run-down fair.** This morning's number and the new one where it moved. Standard did not move and is in section 8.

| Manager | Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|---|
| balanced | easy | $146,000 | $7.80M | 0.5% | 98% | 96% |
| | hard | $90,000 | $4.68M | 23.6% | 73% | 39% |
| cautious | easy | $25,000 | $4.30M | 3.5% | 70% | 5.5% |
| | hard | -$18,000 | $1.80M | 58.5% | 32% | 0% |
| default settings | easy | $198,000 | $2.56M, now $2.55M | 19.0% | 51% | 0% |
| | hard | $136,000 | $0.79M | 85.5% | 12% | 0% |
| greedy | easy | $819,000, now $790,000 | -$2.18M, now -$2.21M | 100% | 0% | 0% |
| | hard | -$59,000, now -$202,000 | -$1.97M, now -$2.04M | 100% | 0% | 0% |
| no security | easy | $211,000, now $166,000 | $5.76M, now $5.17M | 3.0%, now 6.0% | 93%, now 88% | 0% |
| | hard | -$546,000 | -$1.10M | 100% | 0% | 0% |

**Today's fair, balanced manager**

| Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|
| easy | $1,109,000 | $4.61M, now $4.60M | 20.3% | 85% | 30% |
| standard | $1,055,000 | $3.72M | 33.4% | 78% | 18% |
| hard | $889,000, now $875,000 | $1.80M, now $1.68M | 64.1%, now 66.3% | 51%, now 50% | 1% |

### The aims

| | Aim | Measured | |
|---|---|---|---|
| 132 (A1) | Easy: no security ends the first season at most $25,000 above the balanced manager, on the same 200 seeds | $166,000 against $168,000 | hit |
| 133 (A2) | The same over six seasons: at least $2.0M under him, and ended more often | $2.65M under. Ended 6.0% against 0.5% | hit |
| 122a (A3) | Easy: restless and tense nights each a fifth fewer, both fairs, his own officers and half | 27% to 73% fewer restless, 42% to 88% fewer tense | hit |
| A4 | 114b, 114c, 115a, 115b and 116 stay hit. The misses 114a and 122c get no worse | 5 of 5. 114a stays at 7 of 10, and 122c at 14% fewer | hit |
| 121 (A5) | Today's fair on easy | no goal, the table above | |
| 134 (B1) | Hard: a tenth over loses at least $5,000 in the first season at both fairs | $8,000 at the run-down fair and $26,000 at today's | hit |
| 129 (B2) | A tenth, a quarter and half over: each ends worse than the lower price, run-down and today's fair | first season -$8,000, -$248,000, -$881,000 and -$26,000, -$260,000, -$1,473,000. Six seasons -$0.50M, -$4.05M, -$6.22M and -$1.97M, -$4.59M, -$8.04M | hit |
| 128 (B3) | One 50 cent step over the worth costs under $40,000 | it still earns $42,000 at the run-down fair and $119,000 at today's. `stayHome` takes $37,000 and $38,000 of what it earned without it | hit |
| 131 (B4) | Nothing moves where the price never passes the grace | 0 of 1,000 runs of the balanced manager and 0 of 600 of the cautious one, the default settings and no security, all at the run-down fair. 117 to 120 keep their values | hit |
| 121 (B5) | The balanced manager at today's fair on hard | the lender ends 66.3% of his runs, where it was 64.1% | |
| 130 (B6) | The greedy manager on hard | first season -$202,000 and not -$59,000 at the run-down fair, $257,000 and not $490,000 at today's. Over six -$2.04M and -$12.76M. Ended 100% as before | |

The three known misses are the ones from before: 114a, 120 and 122c.

**Where the line is on hard.** A price up to 30 cents over the worth costs nothing. One step of 50 cents over still gains in the first season at the run-down fair, and a tenth over, which is a dollar there, loses. A quarter over now loses about a quarter of a million dollars at both fairs.

### For the designer

1. **Today's fair on hard went up once more, from 64% to 66%.** It is the same cause that you said was fine: the manager's own price is 20 cents over the line there, and the line is steeper now.
2. **Half the night officers still does a little better than the manager's own number on easy at the run-down fair,** by $55,000 in the first season, where it was $56,000. It was so before easy was changed at all. At today's fair half now does $14,000 worse, where it did $7,000 better this morning.
