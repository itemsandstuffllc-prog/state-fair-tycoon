# Addendum 10: charging more than the fair is worth

Status: built into the balance simulation on December 29, 2026, and measured. It sits behind a switch that is off, and the game does not play with it yet. The tables are in Part 10 of `sim/results/REPORT.md`, and the formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The game got a screen where the player sets the admission price before opening. Its forecast showed that charging too much pays at the run-down fair. The designer saw the numbers and decided: "it should hurt more". Asked when it should hurt, he chose "Both": a smaller gain in the first season, and a loss over six.

**Why it paid.** A poor season lowers the fair's name, and a lower name draws fewer people. The run-down fair starts with its name at 80%, which is as low as a name can go. So there was nothing left to lose.

## 1. The rule in plain words

- **What a ticket is worth.** Guests judge it by the food, the shows and how fresh the fair is. At the run-down fair that is about $10. Up to 25 cents over it, nobody minds.
- **Right away.** Past that, more guests stay home the same season. The dearer the ticket, the more each extra dollar costs. This is at its hardest at a fair with a poor name and gone at a fair with a name of 95% or better.
- **Later.** If the name is on its floor and cannot fall, the anger over the price stays with the public instead. Some guests stay away the next season. That fades by about a third each winter, and another dear season adds to it.
- **Fair prices are left alone.** At or under the worth, or within 25 cents over it, not one number changes.

**A sentence for the player:** "Charge more than the fair is worth and guests stay home, and some of them will still be staying away a few seasons from now."

## 2. What was tried

Run-down fair, balanced manager, a quarter over the worth and held, against his own price. 200 seeds.

| Right away | Later | 50 cents over, first season | A quarter over, first season | A quarter over, six seasons |
|---|---|---|---|---|
| nothing (as it is now) | nothing | $99,000 | $336,000 | $0.87M |
| nothing | a grudge | $99,000 | $336,000 | $0.19M |
| nothing | the name climbs more slowly | $99,000 | $336,000 | $0.41M |
| a squared penalty | a grudge | $93,000 | -$45,000 | -$2.62M |
| a steeper line at every fair | a grudge | $57,000 | -$23,000 | -$3.21M |
| a steeper line that fades with a good name | nothing | $57,000 | -$23,000 | -$2.21M |
| a steeper line that fades with a good name | the name climbs more slowly | $57,000 | -$23,000 | -$2.39M |
| **a steeper line that fades with a good name** | **a grudge** | **$57,000** | **-$23,000** | **-$3.20M** |

**Right away, three candidates:**

- **A squared penalty** barely touches a small overcharge, so 50 cents too much still earned $93,000 more. The goal was $60,000 at most.
- **A steeper line at every fair** meets the goals at the run-down fair. At today's fair it is too hard: 50 cents over the manager's price lost about $1.1M over six seasons, where it loses $0.3M now (60 seeds). It would also cost the honest manager there, who already charges 50 cents too much by his own rule.
- **A steeper line that fades with a good name** meets the goals at both fairs. **Kept.** A healthy fair already pays for a dear ticket with its name. The run-down one could not.

**Later, two candidates:**

- **The name climbs more slowly** after a dear season, until it has made up what the floor hid. It says nothing while the name stays on the floor, so it costs a fair that keeps overcharging the least. That is the wrong way round.
- **A grudge** acts from the very next season and grows while the price stays dear. **Kept.**

Neither of the two later halves is enough on its own. The first half does most of the work, and the grudge is what makes one dear season last.

## 3. The numbers

Every one is a design choice of this addendum.

| Number | Value | Why |
|---|---|---|
| Nobody minds up to | 25 cents over | The price moves in steps of 50 cents, so a manager who aims at the worth can be this far off by rounding |
| Extra steepness of the price curve | 0.32 | 0.30 is the least at which 50 cents too much earns under $60,000 more, and only just. This leaves a little room. The curve starts at 0.26 today, so it becomes about twice as steep |
| Name at which guests forgive it | 95% | The name the next fair asks for, so the game already calls it good. At 100% the rule cost today's fair another $0.16M over six seasons at 50 cents over |
| Grudge | 0.3 of what the floor hid | A quarter over leaves about 2 guests in 100 staying away the next season. Held, it reaches about 2.4 |
| Left of a grudge a year later | 70% | A third of it is still there after three winters. The loss of crowd after an ordinary poor season halves each year |

## 4. What it does

Balanced manager, the game's rules, 1,000 seeds. The price is worked out from the first season's worth and held for six seasons, and he moves everything else himself. That is what the game's forecast plays. Money is before the loan payment.

**The run-down fair**

| | Rule | 10% over ($11.00) | A quarter over ($12.50) | Half over ($15.00) | His own price ($10.00 at first) |
|---|---|---|---|---|---|
| Visitors, season one | off | 565,000 | 531,000 | 457,000 | 583,000 |
| | on | 552,000 | 494,000 | 394,000 | 583,000 |
| Money, season one | off | $324,000 | $477,000 | $411,000 | $143,000 |
| | on | $204,000 | $121,000 | -$301,000 | $143,000 |
| Satisfaction, season one | off | 54.0 | 48.9 | 46.0 | 57.5 |
| | on | 54.3 | 49.6 | 46.7 | 57.5 |
| Name after season one | both | 80% | 80% | 80% | 80% |
| Name after six seasons | off | 91% | 86% | 80% | 90% |
| | on | 90% | 82% | 80% | 90% |
| Visitors, season six | off | 833,000 | 698,000 | 496,000 | 816,000 |
| | on | 819,000 | 622,000 | 331,000, in the few runs that last | 816,000 |
| Money, six seasons | off | $7.00M | $7.84M | $5.75M | $6.94M |
| | on | $6.35M | $3.86M | -$0.63M | $6.94M |
| Lender ends the run | off | 5.0% | 3.0% | 8.5% | 8.6% |
| | on | 9.6% | 33.2% | 100% | 8.6% |

- **A small overcharge still pays a little in the first season.** 10% over earns $62,000 more than his own price, where it earned $181,000. Over six seasons it now loses $0.59M.
- **A quarter over earns nothing extra in the first season** and loses $3.08M over six.
- **One dear season and then a fair price** costs $1.36M over six seasons, where it earned $0.57M more. The lender ends 19.6% of those runs, against 6.4%.
- **A quarter over each season's own worth,** every season, costs $4.62M, where it earned $0.54M more. The lender ends 47.2% of runs, against 3.0%.

**Today's fair, a quarter over ($16.00), held**

| | Rule off | Rule on |
|---|---|---|
| First season against his own price | $484,000 more | $484,000 more |
| Six seasons against his own price | $3.29M less | $4.06M less |
| Lender ends the run | 62.2% | 72.1% |

The first season there does not change, because its name starts at 100%. The rule comes in once the price has pulled the name under 95%.

## 5. The goals

| Goal | Wanted | Measured | |
|---|---|---|---|
| Honest managers at the run-down fair | nothing changes | 0 of 600 runs of ten seasons | hit |
| Honest managers at today's fair | nothing changes | 21 of 600 runs changed, and on average the balanced manager lost about $1,000 over ten seasons | missed |
| A quarter over, run-down, first season | at most a third of the gain now | $22,000 less than his own price, where it was $334,000 more | hit |
| The same, six seasons | at least $0.5M less than his own price | $3.08M less | hit |
| 50 cents over his price, first season | within $60,000 | $57,000 more | hit |
| The same every season, six seasons | at most $0.3M worse | $0.22M better | hit |
| The first season's price plus 50 cents, held for six | at most $0.3M worse | $1.17M worse, and $1.00M worse with the rule off | missed |
| The cost grows with the overcharge | no cliff | $41,000, $119,000, $356,000 and $712,000 at 50 cents, 10%, a quarter and half over | hit |
| A quarter under | unchanged to the dollar | 0 of 2,000 runs | hit |
| Today's fair, a quarter over | no gentler than now | the same in season one, $0.77M harder over six | hit |
| Today's fair, 50 cents over his price | costs little | $144,000 more in season one, $0.27M less over six, the same as now | hit |

**The two misses:**

- **Today's fair.** The balanced manager holds $13.50 there and the default settings hold $13, whatever the fair is worth. So they charge too much by their own rule in 90% and 17% of seasons. The cautious manager does so in 38%. The rule meets them only when their name has slipped under 95%, which changed 13, 8 and none of 200 runs. The rule was not bent to hide that.
- **Holding a price for six seasons.** The manager raises his own price from $10 to about $12 as the fair gets better. $10.50 held for good falls behind that with or without the rule. A better goal would be to compare with $10.00 held as well, or with 50 cents over his price every season, which is hit.

The brief did not put a number on "costs little" for today's fair. The same limits as at the run-down fair were used: $60,000 in the first season and $0.3M over six.

## 6. The greedy manager

He charges 30% over the default price, takes 30% commission and has no officers. 200 seeds.

| | Run-down, rule off | Rule on | Today's fair, rule off | Rule on |
|---|---|---|---|---|
| First season | $994,000 | $623,000 | $2,187,000 | $2,187,000 |
| Misses the first payment | 0% | 0.5% | 0% | 0% |
| Fired by year 3 | 8.5% | 42.5% | 72% | 80% |
| Fired by year 4 | 56.5% | 92.5% | 98.5% | 99.5% |

He was gone within ten seasons in every run before, and still is. At the run-down fair he now goes about a year sooner.

## 7. How it is switched on

One switch, `balance.overcharge`, off by default and not in `GAME_RULES`. With it off every older table stays byte for byte the same.

It has a type of its own in the simulation, `TrialSwitch`, because the game keeps a label for every rule it knows, and this one has none yet. To put it into the game: move the name into `BalanceSwitch`, add it to `GAME_RULES`, and give it a label in the game's rule list.

## 8. For the designer

1. **Is a quarter over too hard now?** It ends one run in three within six seasons, against one in twelve at the manager's own price. The goal was only $0.5M less over six seasons, and it is $3.08M less. The goal for 50 cents over is what forces it: a gentler rule would let a small overcharge earn more than $60,000 extra.
2. **Should a dear first season hurt at today's fair as well?** It still brings $484,000 more there, and the bill comes later. The rule leaves that as it is, because the lender already ends six runs in ten.
3. **Switch it on?** It changes nothing for a player who charges what the fair is worth.
