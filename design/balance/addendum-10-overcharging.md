# Addendum 10: charging more than the fair is worth

**Switched on in the game on December 29, 2026.**

Status: built into the balance simulation on December 29, 2026, measured, and softened once the same day. It sits behind a switch that is off by default in the simulation and on in the game. The tables are in Part 10 of `sim/results/REPORT.md`, and the formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The game got a screen where the player sets the admission price before opening. Its forecast showed that charging too much pays at the run-down fair. The designer saw the numbers and decided: "it should hurt more". Asked when it should hurt, he chose "Both": a smaller gain in the first season, and a loss over six.

**Why it paid.** A poor season lowers the fair's name, and a lower name draws fewer people. The run-down fair starts with its name at 80%, which is as low as a name can go. So there was nothing left to lose.

## 1. The rule in plain words

- **What a ticket is worth.** Guests judge it by the food, the shows and how fresh the fair is. At the run-down fair that is about $10. Up to 30 cents over it, nobody minds.
- **Right away.** Past that, more guests stay home the same season. The higher the price, the more each extra dollar costs. This is at its hardest at a fair with a poor name and gone at a fair with a name of 95% or better.
- **Later.** If the name is on its floor and cannot fall, the anger over the price stays with the public instead. A few guests stay away the next season, about 2 in 1,000 after one season a quarter over. That fades by about a third each winter, and another overpriced season adds to it.
- **Fair prices are left alone.** At or under the worth, or within 30 cents over it, not one number changes.

**A sentence for the player:** "You may take in more this year, but fewer guests come, and it can cost the fair in the seasons after." The Prices screen shows it only where its scale reads "More than it is worth", which is more than 5% over. Closer to the worth than that, the rule takes little, and 50 cents over still earns more over six seasons (target 101b), so the screen gives no warning there.

## 2. First numbers, and why they were softened

The first version of the rule was much harder than the designer chose. He asked for a smaller gain in the first season and a loss over six. At the run-down fair, 1,000 seeds, against the manager's own price:

| | Rule off | First numbers | Now |
|---|---|---|---|
| A quarter over, held: first season | $334,000 more | $22,000 less | $110,000 more |
| The same, six seasons | $0.90M more | $3.08M less | $1.04M less |
| The same, the lender ends the run (8.6% at his own price) | 3.0% | 33.2% | 13.6% |
| One season a quarter over, then his own prices, six seasons | $0.57M more | $1.36M less | $0.48M less |
| The same, the lender ends the run | 6.4% | 19.6% | 12.6% |

**The mistake was in a goal, not in the rule.** Target 101a said that 50 cents over must bring "within $60,000 of the manager's price". It was meant to say that the rule should cost little there. It read as a cap on the gain as well. With no rule at all 50 cents over earns $98,000 more, so the rule had to take $38,000 from the smallest overcharge there is. That forced a price curve steep enough to wipe out the whole gain at a quarter over. The goal now says that the rule may take at most $25,000 there.

The shape of the rule is the same. Three of its five numbers changed: 25 cents became 30, the extra steepness went from 0.32 to 0.203, and the grudge from 0.3 to 0.04.

## 3. What was tried

This was measured with the first numbers. It is why the rule has the shape it has. The goal for 50 cents over was still $60,000 then.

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

- **A squared penalty** barely touches a small overcharge, so 50 cents too much still earned $93,000 more. It also hits the biggest overcharges very hard.
- **A steeper line at every fair** works at the run-down fair. At today's fair it is too hard: 50 cents over the manager's price lost about $1.1M over six seasons, where it loses $0.3M now (60 seeds). It would also cost the honest manager there, who already charges 50 cents too much by his own rule.
- **A steeper line that fades with a good name** works at both fairs. **Kept.** A healthy fair already pays for an overpriced ticket with its name. The run-down one could not.

**Later, two candidates:**

- **The name climbs more slowly** after an overpriced season, until it has made up what the floor hid. It says nothing while the name stays on the floor, so it costs a fair that keeps overcharging the least. That is the wrong way round.
- **A grudge** acts from the very next season and grows while the price stays too high. **Kept.**

Neither of the two later halves is enough on its own. The first half does most of the work.

## 4. The numbers

Every one is a design choice of this addendum.

| Number | Value | Why |
|---|---|---|
| Nobody minds up to | 30 cents over | The price moves in steps of 50 cents, so a manager who aims at the worth can be 25 cents off by rounding. With 25 cents here the rule took a little over $25,000 at 50 cents over. The other 5 cents bring it down to $21,000 |
| Extra steepness of the price curve | 0.203 | The gentlest that brings the first-season gain at a quarter over down to a third. The curve starts at 0.26 today, so it becomes 78% steeper |
| Name at which guests forgive it | 95% | The name the next fair asks for, so the game already calls it good. At 100% the first numbers cost today's fair another $0.16M over six seasons at 50 cents over |
| Grudge | 0.04 of what the floor hid | About 2 guests in 1,000 stay away the next season after a quarter over. Held, it reaches about 3. More than this, and one overpriced season costs over $0.5M |
| Left of a grudge a year later | 70% | A third of it is still there after three winters. The loss of crowd after an ordinary poor season halves each year |

**The grudge is small now.** Of the $1.04M lost at a quarter over it is $0.10M, and of the $0.48M after one overpriced season $0.05M (side test, 1,000 seeds with the grudge off). The rest comes from the first season. With less extra money the first loan payments and the repairs are harder to pay for, and the poor season costs crowd the next year by the older rules.

## 5. What it does

Balanced manager, the game's rules, 1,000 seeds. The price is worked out from the first season's worth and held for six seasons, and he moves everything else himself. That is what the game's forecast plays. Money is before the loan payment.

**The run-down fair**

| | Rule | 10% over ($11.00) | A quarter over ($12.50) | Half over ($15.00) | His own price ($10.00 at first) |
|---|---|---|---|---|---|
| Visitors, season one | off | 565,000 | 531,000 | 457,000 | 583,000 |
| | on | 557,000 | 508,000 | 416,000 | 583,000 |
| Money, season one | off | $324,000 | $477,000 | $411,000 | $143,000 |
| | on | $253,000 | $253,000 | -$49,000 | $143,000 |
| Satisfaction, season one | off | 54.0 | 48.9 | 46.0 | 57.5 |
| | on | 54.2 | 49.3 | 46.5 | 57.5 |
| Name after season one | both | 80% | 80% | 80% | 80% |
| Name after six seasons | off | 91% | 86% | 80% | 90% |
| | on | 90% | 84% | 80% | 90% |
| Visitors, season six, runs still going | off | 833,000 | 698,000 | 496,000 | 816,000 |
| | on | 827,000 | 661,000 | 431,000 | 816,000 |
| Money, six seasons | off | $7.00M | $7.84M | $5.75M | $6.94M |
| | on | $6.70M | $5.90M | $0.97M | $6.94M |
| Lender ends the run | off | 5.0% | 3.0% | 8.5% | 8.6% |
| | on | 7.2% | 13.6% | 73.0% | 8.6% |

- **An overpriced ticket still brings more in the first season,** $110,000 at 10% over and the same at a quarter over. Beyond that it falls.
- **Over six seasons it loses,** $0.24M at 10% over, $1.04M at a quarter and $5.97M at half.
- **One overpriced season and then a fair price** costs $0.48M over six seasons. The lender ends 12.6% of those runs, 4 points more than for a manager who never does it.
- **A quarter over each season's own worth,** every season, costs $2.15M, where it earned $0.54M more. The lender ends 17.6% of runs, against 3.0% with the rule off.

**Today's fair, a quarter over ($16.00), held**

| | Rule off | Rule on |
|---|---|---|
| First season against his own price | $484,000 more | $484,000 more |
| Six seasons against his own price | $3.29M less | $3.79M less |
| Lender ends the run | 62.2% | 68.1% |

The first season there does not change, because its name starts at 100%. The rule comes in once the price has pulled the name under 95%.

## 6. The goals

| | Goal | Wanted | Measured | |
|---|---|---|---|---|
| 98a | Honest managers at the run-down fair | nothing changes | 0 of 600 runs of ten seasons | hit |
| 98b | Honest managers at today's fair | nothing changes | 15 of 600 runs changed. On average the balanced manager lost about $900 over ten seasons | missed |
| 99 | A quarter over, held, first season | a gain, at most a third of the gain with the rule off | $110,000 more, where the most allowed is $111,000 | hit |
| 100a | The same, six seasons | $0.5M to $1.5M less | $1.04M less | hit |
| 100b | The same, the lender ends the run | at most 10 points more | 5.0 points more | hit |
| 100c | One season a quarter over, six seasons | $0.1M to $0.5M less | $0.48M less, give or take $0.06M | hit, just |
| 100d | The same, the lender ends the run | at most 5 points more | 4.0 points more | hit |
| 100e | 10% over, held, six seasons | $0 to $0.5M less | $0.24M less | hit |
| 100f | Half over against a quarter over | worse in season one and over six | $192,000 less against $110,000 more, $5.97M less against $1.04M less | hit |
| 101a | 50 cents over his price, what the rule takes in season one | at most $25,000 | $21,000 | hit |
| 101b | 50 cents over his price every season, six seasons | at most $0.3M worse | $0.48M better | hit |
| 101c | His first price plus 50 cents, held, against his first price held | at most $0.3M worse | $1.54M better | hit |
| 101d | What the rule takes grows with the overcharge | no cliff | $21,000, $71,000, $224,000 and $460,000 at 50 cents, 10%, a quarter and half over | hit |
| 102 | A quarter under | unchanged to the dollar | 0 of 2,000 runs | hit |
| 103a | Today's fair, a quarter over | no gentler than with the rule off | the same in season one, $0.50M harder over six | hit |
| 103b | Today's fair, 50 cents over his price | costs little | $144,000 more in season one, $0.27M less over six, the same as with the rule off | hit |

**The one miss, 98b.** The balanced manager holds $13.50 at today's fair and the default settings hold $13, whatever the fair is worth. So they charge too much by their own rule in 89% and 9% of seasons. The cautious manager does so in 25%. The rule meets them only when their name has slipped under 95%, which changed 12, 3 and none of 200 runs. The rule was not bent to hide that.

**The two tight ones, 99 and 100c, pull against each other.** The more of the first-season gain the rule takes, the harder one overpriced season is to recover from. The gain is as large as 99 allows, and one overpriced season then costs close to the $0.5M that 100c allows. A run that the lender ends early moves the average a lot, so another set of seeds could land on either side: the first 500 seeds alone give $0.56M. That is why these prices are always played at 1,000 seeds or more.

The brief did not put a number on "costs little" for today's fair. $60,000 in the first season and $0.3M over six were used.

## 7. The greedy manager

He charges 30% over the default price, takes 30% commission and has no officers. 200 seeds.

| | Run-down, rule off | Rule on | Today's fair, rule off | Rule on |
|---|---|---|---|---|
| First season | $994,000 | $760,000 | $2,187,000 | $2,187,000 |
| Misses the first payment | 0% | 0.5% | 0% | 0% |
| Fired by year 3 | 8.5% | 25% | 72% | 78% |
| Fired by year 4 | 56.5% | 80.5% | 98.5% | 99.5% |

He was gone within ten seasons in every run before, and still is.

## 8. How it is switched on

One switch, `balance.overcharge`, off by default in the simulation and on in the game, where it is one of `GAME_RULES` since December 29, 2026. With it off every older table stays byte for byte the same.

The tables of this addendum play the rule off and on over the game's rules as they were before it. Those are kept in `RULES_BEFORE_OVERCHARGE`, so the tables stay as they are whatever joins the game's rules later. The season page names the rule in its house rules: "overcharging keeps guests away".

## 9. For the designer

1. **Switch it on?** Done on December 29, 2026. It changes nothing for a player who charges what the fair is worth.
2. **Should an overpriced first season hurt at today's fair as well?** It still brings $484,000 more there, and the bill comes later. The rule leaves that as it is, because the lender already ends six runs in ten.
