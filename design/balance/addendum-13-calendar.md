# Addendum 13: theme days that pay their way, and managers with a calendar

Status: built into the balance simulation on December 30, 2026, and measured. The tables are in Part 13 of `sim/results/REPORT.md`, and the rules and formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

Building the Calendar tab showed two things. The designer answered on December 30, 2026:

1. "Should the manager run a calendar of its own, instead of none?" **"yes"**
2. "Is it right that most theme days lose money in season one?" **"No, especially for easy and medium mode. Hard mode maybe"**

Medium is the level the game calls standard.

Both are one new rule, `calendar`, in the game's rules. It is off in every older run, and every older table came out the same.

## 1. Where things stood

The first season with one card on the Monday against no theme, the balanced manager, 1,000 seeds, before this work:

| Card | Run-down: easy | standard | hard | Today's: easy | standard | hard |
|---|---|---|---|---|---|---|
| Family Discount Day | -$29,500 | -$29,800 | -$31,000 | -$61,100 | -$61,400 | -$62,200 |
| Senior Day | -$23,700 | -$23,900 | -$24,600 | -$52,600 | -$52,500 | -$53,200 |
| Kids Day | -$6,000 | -$6,000 | -$6,200 | $17,400 | $17,300 | $15,700 |
| College Student Day | -$1,000 | -$1,400 | -$3,000 | $3,900 | $4,300 | -$3,000 |
| Veterans and Military Day | -$6,200 | -$6,300 | -$6,600 | -$6,300 | -$5,500 | -$6,200 |
| Charity Drive Day | -$9,000 | -$9,600 | -$11,400 | -$14,000 | -$14,200 | -$21,500 |
| Free Morning | -$11,900 | -$11,900 | -$11,700 | -$22,500 | -$22,300 | -$21,600 |
| Sensory Friendly Morning | -$1,600 | -$1,600 | -$1,700 | -$400 | -$400 | -$500 |
| Cause Day | -$1,000 | -$1,000 | -$1,000 | -$1,000 | -$1,000 | -$1,000 |

Within $2,000 of level counts as level, so 14 of the 36 cases on easy and standard were.

**The weekday.** Every card is measured on the Monday. It has the most room to park and no concert. Table 98 has every card on every weekday: with the new numbers no other weekday is clearly better over the two fairs, but for Kids Day, which earns about $3,000 more on the second Friday at today's fair and $500 less there at the run-down one.

## 2. What changed

| Card | Number | Before | Now |
|---|---|---|---|
| Family Discount Day | families pay, of the full ticket | 70% | **90%** |
| | adults, seniors, teens | 88%, 95%, 92% | **95%, 98%, 97%** |
| Senior Day | paying guests who come along with each extra senior | 0.25 | **1.5** |
| Kids Day | cost to put on | $6,000 | **$1,000** |
| Veterans and Military Day | cost to put on | $5,000 | **$2,000** |
| | off the average ticket | 4.3% | **3.0%** |
| Charity Drive Day | off the average ticket | 12.5% | **8.6%** |
| Free Morning | guests before noon who get in free | 35 in 100 | **23 in 100** |
| Cause Day | extra guests | none | **0.3%** |
| College Student Day, Sensory Friendly Morning | | | unchanged, they were level already |

And for every card:

- **The extra guests come for the card.** There are as many of them on a Saturday as on a Tuesday. Before, a card brought half as many again on a Saturday, because it counted in shares of the day's own crowd.
- **With more than six theme days in a season each one brings a little fewer.** With twelve it is 7% fewer.
- **The new guests of a free morning thin** when it is used again, on a big day and when the lots fill, like those of every other card.

Seniors still get in free, families still pay less, and the points a card gives and what it does to the evening are as they were. Food deal days and the closing show were not touched.

**Easy** plays the same numbers as standard. It did not need kinder ones. **Hard** keeps every card as it was, through one number, `themes`, which is 0 there and 1 on the other two.

### What was tried

- **More guests for the same price cut.** It worked for the first season: Family Discount Day with 44% more families and a 20% cut came out level. But a guest who pays little also costs money to host in that season and the next. Over six seasons at the run-down fair that Family Discount Day lost $218,000, and with the usual guests and a 10% cut it lost $62,000 (100 seeds). So most cards got a milder cut and no more guests.
- **Senior Day** cannot have a milder cut, because free is free. Twice the guests is what it takes: more paying company for each senior, and no more seniors than before.
- **A card's share of a Saturday** had to go, or the cards that earn a little on a Monday would have earned more on a Saturday at the run-down fair, whose lots never fill.
- **Without the thinning past six** the best twelve theme days earned $5,000 more than the best six at today's fair.

### What each card does now

First season on the Monday against no theme, 1,000 seeds:

| Card | Run-down: easy | standard | hard | Today's: easy | standard | hard |
|---|---|---|---|---|---|---|
| Family Discount Day | $2,300 | $2,100 | -$31,000 | $10,800 | $10,400 | -$62,200 |
| Senior Day | $600 | $0 | -$24,600 | $6,400 | $6,000 | -$53,200 |
| Kids Day | -$1,000 | -$1,000 | -$6,200 | $22,400 | $22,300 | $15,700 |
| College Student Day | -$1,000 | -$1,400 | -$3,000 | $3,900 | $4,300 | -$3,000 |
| Veterans and Military Day | $100 | $0 | -$6,600 | $4,100 | $5,000 | -$6,200 |
| Charity Drive Day | $1,400 | $800 | -$11,400 | $9,500 | $9,200 | -$21,500 |
| Free Morning | $700 | $700 | -$11,700 | $6,000 | $6,300 | -$21,600 |
| Sensory Friendly Morning | -$1,600 | -$1,600 | -$1,700 | -$400 | -$400 | -$500 |
| Cause Day | $0 | $0 | -$1,000 | $1,300 | $1,400 | -$1,000 |

**Over six seasons,** one card on every Monday, on standard, 200 seeds:

| Card | Run-down, before | now | Today's, before | now |
|---|---|---|---|---|
| Family Discount Day | -$572,000 | -$67,000 | -$287,000 | $126,000 |
| Senior Day | -$453,000 | -$176,000 | -$198,000 | $145,000 |
| Kids Day | -$39,000 | $34,000 | $154,000 | $175,000 |
| College Student Day | -$64,000 | -$64,000 | $75,000 | $75,000 |
| Veterans and Military Day | -$13,000 | $32,000 | $115,000 | $165,000 |
| Charity Drive Day | -$218,000 | -$45,000 | $40,000 | $156,000 |
| Free Morning | -$225,000 | -$42,000 | -$17,000 | $139,000 |
| Sensory Friendly Morning | $22,000 | $22,000 | $54,000 | $54,000 |
| Cause Day | $15,000 | $16,000 | $20,000 | $32,000 |

## 3. The managers' calendars

| Day | Balanced, and no security | Cautious | Greedy |
|---|---|---|---|
| Wednesday 1 | nothing | nothing | food deal |
| Thursday 2 | Sensory Friendly Morning, food deal | Sensory Friendly Morning | food deal |
| Friday 3 | fireworks | nothing | food deal |
| Saturday 4 | fireworks | nothing | food deal |
| Sunday 5 | nothing | nothing | food deal |
| Monday 6 | College Student Day | Cause Day | food deal |
| Tuesday 7 | Veterans and Military Day | Veterans and Military Day | food deal |
| Wednesday 8 | Kids Day | nothing | food deal |
| Thursday 9 | Cause Day, food deal | food deal | food deal |
| Friday 10 | fireworks | nothing | food deal |
| Saturday 11 | fireworks | nothing | food deal |
| Sunday 12 | nothing | nothing | food deal |

**Balanced.** The two deal Thursdays are as many as the stands put up with, and most of the money. The two cards that hardly move the crowd share those days. The other three have a weekday each. The first Wednesday stays free, because opening day has faults enough. Fireworks go up on both Fridays and Saturdays, as many nights as pull in full. **At the run-down fair the shows do not pay in the first season:** without them he would end it with about $15,000 more. They do over six, through the points and the name. Of the nine cards his five cost a hard fair about the least. Family Discount Day in the place of College Student Day comes out about the same on standard ($7.33M against $7.37M over six seasons at the run-down fair, $5.66M against $5.59M at today's, 200 seeds), and costs a hard fair about $0.4M.

**Cautious.** Three cards that cost next to nothing, one deal day, and no show that the rain could spoil.

**Greedy.** A food deal every day, because the stands pay for it and he does not. It brings him a little more in the first season, and more of his stands leave in the winter. He runs no theme and no show, which he would have to pay for.

**No security.** The balanced manager's calendar, since only his security is different. Busier evenings with no officers cost him: his first season at the run-down fair goes from -$82,000 to -$147,000 on standard.

**The default settings** have no calendar.

## 4. What the calendars do

Before and now. Ten seasons, 1,000 seeds for the balanced manager and 200 for the others.

**The run-down fair**

| Manager | Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|---|
| balanced | easy | $146,000, now $179,000 | $7.80M, now $8.48M | 0.5%, now 0.2% | 98%, now 99% | 96%, now 99% |
| | standard | $128,000, now $158,000 | $6.66M, now $7.30M | 10.0%, now 7.0% | 89%, now 92% | 83%, now 91% |
| | hard | $90,000, now $96,000 | $4.68M, now $4.65M | 23.6%, now 22.8% | 73%, now 73% | 39%, now 59% |
| cautious | easy | $25,000, now $48,000 | $4.30M, now $4.42M | 3.5%, now 3.0% | 70%, now 74% | 5.5%, now 22.5% |
| | standard | $12,000, now $35,000 | $3.11M, now $3.34M | 29.0%, now 24.0% | 63%, now 67% | 0.5%, now 4.0% |
| | hard | -$18,000, now -$2,000 | $1.80M, now $1.91M | 58.5%, now 55.0% | 32%, now 34% | 0% |
| greedy | easy | $790,000, now $826,000 | -$2.21M, now -$3.01M | 100% | 0% | 0% |
| | standard | $532,000, now $560,000 | -$1.40M, now -$2.15M | 100% | 0% | 0% |
| | hard | -$202,000, now -$182,000 | -$2.04M, now -$2.78M | 100% | 0% | 0% |
| no security | easy | $166,000, now $83,000 | $5.17M, now $4.31M | 6.0%, now 10.0% | 88%, now 78% | 0% |
| | standard | -$82,000, now -$147,000 | $0.98M, now $0.47M | 73.0%, now 82.0% | 24%, now 16% | 0% |
| | hard | -$546,000, now -$686,000 | -$1.10M, now -$1.42M | 100% | 0% | 0% |

The default settings did not move: $198,000, $181,000 and $136,000 in the first season.

**Today's fair, balanced manager**

| Level | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair within ten |
|---|---|---|---|---|---|
| easy | $1,109,000, now $1,304,000 | $4.60M, now $6.68M | 20.3%, now 8.0% | 85%, now 93% | 30%, now 63% |
| standard | $1,055,000, now $1,225,000 | $3.72M, now $5.47M | 33.4%, now 18.5% | 78%, now 88% | 18%, now 46% |
| hard | $875,000, now $977,000 | $1.68M, now $2.55M | 66.3%, now 52.1% | 50%, now 61% | 1%, now 8% |

## 5. The aims

| | Aim | Measured | |
|---|---|---|---|
| A1 (135) | Easy and standard: no card costs its first season over $2,000, both fairs | 36 of 36 cases, where it was 14. The lowest is Sensory Friendly Morning, -$1,600 | hit |
| A2 (136) | Hard keeps its theme days | 0 of 80 runs with a full calendar of cards changed | hit |
| A3a (137a) | A card earns less on the second Saturday than on the Monday | all 36 cases. Cause Day at the run-down fair only by about $20 | hit |
| A3b (137b) | Twelve theme days earn no more than the best six | -$8,600 against $2,600 at the run-down fair, $47,000 against $59,000 at today's | hit |
| A3c (137c) | The second run of a card brings fewer guests than a first | 60% to 70% of them | hit |
| A3d (137d) | No card earns over $60,000 | Kids Day at today's fair earns the most, $22,300 | hit |
| A4 (138) | Deal days and shows as they were | 0 of 240 runs changed | hit |
| B1 (139) | The balanced manager's first season with his calendar against none, and the guests | $33,000 and $30,000 more at the run-down fair on easy and standard, $196,000 and $170,000 at today's. Satisfaction 1.3 points up in all four | hit |
| B2 (140) | Six seasons: money, name, visitors in season six, and the lender | all four better or as good, on both levels at both fairs | hit |
| B3 (141) | A cleared calendar is the season of before | 0 of 1,200 runs changed. Against the code from before this work 0 of 3,240 | hit |
| B4 (142) | Hard at the run-down fair: 20% to 30% lost | 22.8% | hit |
| B4 (143a) | Easy at the run-down fair: the first season moves by at most $100,000 | $33,000 | hit |
| B4 (143b) | Easy at today's fair: the same | **$196,000** | missed |

**143b.** About $130,000 of it is the two food deal days, which bring a full fair more guests and cost it nothing. The one number that brings it back is the number of deal days: with none it is $70,000, and with one $134,000 (400 seeds).

**The goals of Addendum 12, measured again** (144 to 171). 23 of 28 are hit, where 25 were. The three older misses are the same three: 114a, 120 and 122c. Two are new:

- **134. On hard a price a tenth over the worth no longer loses money in the first season.** It lost $8,000 at the run-down fair and $26,000 at today's, and now both come out level. A quarter over still loses $240,000 and $207,000. `stayHome` on hard at 2.9, where it is 2.8, brings the loss back: about $8,000 and $17,000 (500 seeds).
- **122a. On easy a fifth fewer restless evenings than on standard.** At today's fair with half the officers it is 18%. The other seven cases hold.

**Overcharging on easy and standard,** looked at beside the goals because the calendars touch it: a price a quarter over the worth, held for six seasons, against the balanced manager's own (200 seeds). It still loses in every case, but at the run-down fair by less than before: on standard $0.51M, where it was $1.02M, and on easy only $0.05M, where it was $0.32M. At today's fair on standard it is $3.3M, where it was $3.8M.

## 6. What the screens will need

- **The Calendar tab reads a card's older numbers until it asks for the new ones.** In `src/plan/events.ts` `cardOf(id)` becomes `cardOf(id, cardRules(opening))`, with `cardRules` from `sim/src/core/themes.ts`. It follows the level too: on hard it gives the older card.
- **Free Morning** has its own numbers now: `card.morning.more` and `card.morning.free`. Without them, on hard, they are still `promotions.freeMorningNew` and `freeMorningEligible`.
- **"Families pay about 30% less"** and the other sentences that read `themes.cards` themselves (`src/labels.ts`) have to read the card of this fair.
- **"Some bring a paying guest along"** on Senior Day is more than some now: three for every two extra seniors, or about 64 for every 100 seniors there.
- **"Up to about 11% more guests"** holds on Monday to Thursday. On a Friday to Sunday it is less, and with more than six theme days a little less again.
- **"It brings no extra guests"** on Cause Day becomes "hardly any", by the tab's own rule.
- **"The manager's calendar is empty"** is true only of the default settings now.
- **The house rules line** has no words for the new rule. When it has, `calendar` belongs in the type `BalanceSwitch`, and `CALENDAR_RULE` in `sim/src/core/balance.ts` can become a plain string.
- **The sentence for hard** could say that theme days cost more there.

## 7. For the designer

1. **Easy at today's fair got a good deal easier.** The first season brings $196,000 more, and 63% of runs reach the next fair where 30% did. It is mostly the food deal days, and it holds on standard too. Is that right for a fair that does well?
2. **On hard the next fair is reached in 59% of runs at the run-down fair, where it was 39%.** The share that the lender ends is where you said it was right, 23%. The shows and themes raise the name, and the name was what held those runs back.
3. **Should a tenth over the worth lose money on hard again?** 2.9 for 2.8 does it.
4. **Two cards still cost a run-down fair about $1,500 in the first season:** Sensory Friendly Morning and College Student Day. They count as level. With a cost of $1,000 for each, where it is $2,500 and $3,000, both would come out at about zero.
5. **Senior Day still loses over the years at a run-down fair,** $176,000 over six seasons, where it lost $453,000. Free entry for many guests is hard to pay for while the ticket is $10. At today's fair it pays.
6. **The shows cost the run-down fair about $15,000 in the first season.** He books them from the start, because they pay over six. Should he wait until the second season?
