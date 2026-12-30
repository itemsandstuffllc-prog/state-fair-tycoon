# Addendum 11: the nights after closing, and the rules about teens

Status: built into the balance simulation on December 29, 2026, and measured. It sits behind one switch, `nights`, that is off by default in the simulation. The game plays by it since the evening of December 29, 2026, when its screens were built: the two hours on the Security tab, the mornings on the season page and on the grounds, and overnight damage on the To fix list. The tables are in Part 11 of `sim/results/REPORT.md`, and the formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The game got a Security tab with a forecast. It showed that halving the night officers at the run-down fair earns more over six seasons, and that no night rule pays for itself. The designer, on December 29, 2026:

- Asked whether thin security should hurt more there: "Yes".
- Asked whether any night rule should pay for itself: "Could there be random theft or vandalism over night? Calm helps is good too, could help a player who is missing a fundamental."
- On the evening rules: "could also make a curfew or have to be with an adult past a certain time. Or all together." and then "By all together we could ban teens after a certain time too. Yes build".

He approved theft and vandalism after closing. The chance depends on the night officers, the lighting, the cameras and how restless the evening was, and the damage is found in the morning.

## 1. After closing

Each night, once the grounds are shut, something may be stolen or broken. The morning finds it. The game tells what was found and where. The simulation does not know who did it, and says nothing about it.

**What makes it likelier**

- **Too few officers in the evening.** Each zone needs officers for its crowd. The first ones missing cost little. The last ones cost a lot.
- **A tense evening.** A zone that reached the red level adds half as much again.
- **A bigger fair.** A bigger crowd needs more officers, so the same number of them covers less.

**What helps**

- **Lights** take 40% off the chance.
- **Cameras** take 65% off what is left.
- With enough officers in every zone almost nothing happens: about one find in four seasons at the run-down fair, and one in twenty with lights and cameras as well.

**What the morning finds,** never more than two things:

| | How often | What the fair pays | What else |
|---|---|---|---|
| A stand was broken into | 4 of 10 | half of the loss, $7,000 to $19,000 | Its owner's mood falls by about 15 points of 100, and so does the chance that the stand comes back after the winter |
| A ride or a restroom was damaged | 3 or 4 of 10 | repairs, $12,000 to $34,000 | It goes on the To fix list and stays shut until a crew has worked on it for 5 hours |
| A mess | 1 of 4 | $4,000 for cleaners | A tenth of the cleaners are busy with it for the first hours, and guests who see it score the fair lower |

**The To fix list after opening week.** The list used to end on the Monday after opening weekend. Damage goes on it on any day. From Monday on crews work every day, also on the second weekend, and nothing costs double. On the first weekend it waits for Monday and costs double, like the rest of the list. It does not take away the reward for a clean list on Friday, because the player could not have prevented it on the list.

## 2. An hour for the chaperone rule

It started at 6 PM. Now it can start at 6, 8 or 9 PM. From that hour teens need an adult with them. A later hour calms less. It also sends fewer guests home, brings fewer complaints and costs less at the gates: $45,000, $27,000 or $18,000 a season. If no hour is chosen it is 6 PM, and everything is as before.

## 3. A teen curfew

From 6, 8 or 9 PM no teen is on the grounds. This takes the unsupervised groups out of the crowd entirely, and it costs more than the chaperone rule:

- Teens who came with adults go home too. Some families leave with them, and some do not come.
- Some teens do not come for the last two hours before it.
- Ride, food and ticket sales fall, and some concert tickets are not sold.
- There are 15 complaints for every 10,000 evening guests, more than for any other rule. A later hour brings its share of them.
- $55,000, $33,000 or $22,000 a season at the gates.
- The fair's name loses 0.2 points each season.

It needs officers at the gates, 35 for every 100,000 guests of the day, as the chaperone rule does. With fewer it works in part. With none it does nothing. The teen evening event does nothing after the curfew hour and is still paid for.

**The two together.** They cannot start at the same hour. With an adult from 6 PM and nobody after 9 PM each rule holds for its own part of the evening and costs its own part. If the curfew comes first, or at the same hour, only the curfew counts and the chaperone rule costs nothing.

## 4. What was tried

**How thin cover counts.** Run-down fair, balanced manager, six seasons. "Power" is how strongly the share of missing officers counts: 1 would be a straight line.

| Power | Chance for each officer short | His own officers lose | Half against his own | Seeds |
|---|---|---|---|---|
| 1.5 | 0.03 | $0.59M | $0.26M less | 200 |
| 2 | 0.035 | $0.44M | $0.38M less | 1,000 |
| 2.5 | 0.04 | $0.37M | $0.35M less | 1,000 |
| 3 | 0.05 | $0.35M | $0.38M less | 1,000 |
| **3, at most two finds a morning** | **0.043** | **$0.28M** | **$0.24M less** | **1,000** |

- **The manager's own plan is thin on quiet nights.** He has 78% of the officers the zones need. A straight line would have charged him for that as much as it charged the careless.
- **Every early dollar costs over two.** He pays $0.12M for finds over six seasons and ends $0.28M lower. The missing money delays repairs, and the lender ends a few more runs. So the bills had to stay smaller than the $0.3M allowed.
- **At most two finds a morning** was added for a fair with no officers. Without it a bad night could bring one from every zone.
- **How strongly a tense evening counts** started at double and is now half as much again. At double, a fair with no officers was hit a little harder and the other plans hardly changed.
- **Lights and cameras** started at 35% and 45%. Even at 55% cameras came $1,000 short of earning back their $45,000 in a season with half the officers.

**The curfew's side effects** were softened twice. At first a 9 PM curfew took $132,000 from the first season at a calm run-down fair, five times what an adult from 9 PM takes. It now takes $92,000. What is left is mostly the evening the teens would have spent money in, and that comes with the rule.

## 5. The numbers

Every one is a design choice of this addendum.

| Number | Value | Why |
|---|---|---|
| Chance for each officer short | 0.043 | The most that keeps the manager's own plan under $0.3M over six seasons |
| Power of what is missing | 3 | The table above |
| Left with full cover | 1% of the chance with none | Almost none, but never quite |
| Tension that starts to count | 20, whole at the red level of 70 | A calm evening adds nothing |
| Added by a red evening | half | See above |
| Lights, cameras | 40%, 65% | Each earns back its price in a season with half the officers, and does not with full cover |
| Most finds on a morning | 2 | A list the player can take in, and a limit on bad luck |
| Stand, damage, mess | 40%, 35%, 25% | Stands are the easiest to break into |
| What a stand loses | $14,000 to $38,000, the fair pays half | Close to what vandalism in the evening costs now, $8,000 to $30,000 |
| The stand's chance of leaving | 15 points higher | About one stand in seven that was hit leaves over it. It hardly moves the money |
| Repair bill | $12,000 to $34,000 | As above |
| A mess | $4,000, 4 hours, 4 points | The small one of the three |
| Hours for the rules | 6, 8, 9 PM | The brief |
| Price and complaints of a later hour | by the share of the evening | 9 PM holds two of the five evening hours, so it costs two fifths |
| Curfew at the gates | $55,000 for the whole evening | $10,000 more than the chaperone rule at the same hour |
| Curfew: teens who do not come late, families who stay away, families who leave, tickets not sold | 25%, 3%, 3%, 25% | As small as they can be and still be felt |
| Curfew: complaints and name | 15, 0.2 points | The most of any rule. A little off the name |

## 6. What it does

Balanced manager, the game's rules, 1,000 seeds. A share of his officers is his first season's number, held for six seasons, as in the game's forecast. Money is before the loan payment.

**The run-down fair**

| Night officers | Bought | Nights with a find, of 12 | First season against his own officers | Six seasons against his own officers | Lender ends the run |
|---|---|---|---|---|---|
| his own | nothing | 0.9 | | | 10.0% |
| | lights | 0.6 | $19,000 less | $0.23M less | 11.3% |
| | cameras | 0.3 | $35,000 less | $0.45M less | 12.6% |
| | both | 0.2 | $58,000 less | $0.77M less | 14.6% |
| half | nothing | 4.0 | $17,000 more | $0.24M less | 9.6% |
| | lights | 2.6 | $21,000 more | $0.05M less | 9.3% |
| | cameras | 1.6 | $24,000 more | $0.13M more | 8.9% |
| | both | 1.0 | $10,000 more | $0.04M more | 9.3% |
| none | nothing | 10.2 | $270,000 less | $5.07M less | 59.2% |
| | lights | 8.4 | $210,000 less | $4.29M less | 46.5% |
| | cameras | 6.1 | $103,000 less | $2.65M less | 27.1% |
| | both | 4.2 | $74,000 less | $2.08M less | 22.0% |

With the rule off, half the officers earned $0.71M more over six seasons, and none $1.76M less.

**Today's fair**

| Night officers | Bought | Nights with a find, of 12 | First season against his own officers | Six seasons against his own officers | Lender ends the run |
|---|---|---|---|---|---|
| his own | nothing | 2.0 | | | 23.3% |
| half | nothing | 6.9 | $169,000 less | $2.39M less | 53.3% |
| | cameras | 3.2 | $74,000 less | $1.50M less | 40.7% |
| | both | 2.0 | $68,000 less | $1.40M less | 38.9% |
| none | nothing | 11.4 | $801,000 less | $6.38M less | 100% |

With the rule off, half the officers lost $1.82M over six seasons, and none $6.01M.

**What is found in a first season, and what it costs**

| | Stands | Damage | Messes | Share for stands | Repairs | Cleaners | Sales lost to damage | Stands lost, first winter | over six seasons |
|---|---|---|---|---|---|---|---|---|---|
| Run-down, his own | 0.4 | 0.35 | 0.24 | $5,100 | $8,300 | $1,000 | $600 | 0.07 | 0.5 |
| Run-down, half | 1.9 | 1.6 | 1.2 | $25,000 | $37,100 | $4,800 | $2,300 | 0.3 | 2.1 |
| Run-down, none | 6.7 | 5.7 | 4.2 | $87,800 | $132,000 | $16,900 | $8,200 | 1.0 | 3.4 |
| Today's, his own | 0.9 | 0.8 | 0.5 | $11,100 | $17,600 | $2,200 | $1,400 | 0.1 | 0.6 |
| Today's, half | 3.7 | 3.2 | 2.3 | $48,600 | $72,400 | $9,300 | $5,400 | 0.6 | 2.2 |
| Today's, none | 8.5 | 7.3 | 5.3 | $110,800 | $168,000 | $21,300 | $11,700 | 1.3 | 2.6 |

A run that the lender ends has fewer winters in which to lose a stand. The same with lights, cameras and both is in table 86 of the report.

**The rules about teens,** each against the same officers with neither rule. The tension is a night's highest, on average.

| | Run-down, his own: tension | season 1 | six | Run-down, half: tension | season 1 | six | Today's, half: tension | season 1 | six |
|---|---|---|---|---|---|---|---|---|---|
| neither | 11 | | | 26 | | | 53 | | |
| an adult from 9 PM | 11 | -$26,000 | -$0.52M | 23 | -$15,000 | -$0.21M | 46 | $35,000 | $0.44M |
| an adult from 8 PM | 10 | -$46,000 | -$0.88M | 19 | -$27,000 | -$0.34M | 37 | $65,000 | $0.95M |
| an adult from 6 PM | 2 | -$104,000 | -$1.72M | 7 | -$81,000 | -$1.01M | 15 | $24,000 | $0.95M |
| curfew at 9 PM | 10 | -$92,000 | -$1.70M | 21 | -$70,000 | -$1.01M | 42 | -$62,000 | -$0.02M |
| curfew at 8 PM | 8 | -$169,000 | -$2.84M | 17 | -$137,000 | -$1.94M | 31 | -$182,000 | -$0.45M |
| curfew at 6 PM | 0 | -$391,000 | -$5.64M | 2 | -$346,000 | -$4.65M | 1 | -$707,000 | -$2.41M |
| an adult from 6, curfew at 9 PM | 2 | -$166,000 | -$2.81M | 7 | -$137,000 | -$1.95M | 12 | -$137,000 | -$0.24M |

- **The chaperone rule pays at today's fair with half the officers,** at any of its hours. That is a player who is missing a fundamental, and calm helps him.
- **The curfew never pays.** It is a choice for a player who wants calm evenings and accepts the bill.

**The managers when nobody changes anything**

| | First season | Ten seasons | Lender ends the run |
|---|---|---|---|
| Run-down: balanced | $16,000 less | $16.00M to $15.45M | 7.5% to 8.5% |
| cautious | $5,000 less | $8.07M to $7.83M | 27.5% to 29% |
| default settings | $11,000 less | $2.73M to $2.53M | 48.5% to 52% |
| no security | $248,000 less | $9.33M to $2.37M | 22% to 73% |
| Today's: balanced | $33,000 less | $7.06M to $6.52M | 29% to 31.5% |
| cautious | $10,000 less | $2.48M to $2.39M | 57% to 58.5% |
| default settings | $19,000 less | $2.32M to $2.15M | 54.5% to 56.5% |

200 seeds. The greedy manager is gone within ten seasons in every run, as before.

## 7. The goals

| | Goal | Wanted | Measured | |
|---|---|---|---|---|
| 104a | Run-down fair, his own security, first season | a find on at most 2 nights, at most $40,000 | 0.9 nights, $15,000 | hit |
| 104b | The same, six seasons | at most $0.3M | $0.28M | hit, just |
| 105 | Half his night officers, six seasons | $0 to $1.0M less than his own | $0.24M less | hit |
| 106 | No night officers against half | clearly worse | $287,000 worse in season one, $4.84M over six | hit |
| 107a | Lights alone, half the officers, one season | at least $25,000 | $29,000 | hit |
| 107b | Cameras alone, half the officers, one season | at least $45,000 | $52,000 | hit |
| 108a | Today's fair, his own security, one season | at most $60,000 | $32,000 | hit |
| 108b | Today's fair, half his officers | no gentler than before | $169,000 less against $66,000, $2.39M less against $1.82M | hit |
| 109 | The chaperone hours | in order in tension, guests and complaints | in order | hit |
| 110a | Curfew at 9 PM | calmer than an adult from 9 PM | 21 against 23, at today's fair 42 against 46 | hit |
| 110b | The same, first season | costs more | $92,000 against $26,000 | hit |
| 111a | Curfew at 9 PM, calm fair, six seasons | loses | $1.70M less | hit |
| 111b | Curfew at 9 PM, half the officers, six seasons | pays | $1.01M less. Today's fair $0.02M less | missed |
| 111c | Curfew at 9 PM, no officers, six seasons | pays | $0.32M less | missed |
| 112 | What thin cover costs | grows with no cliff | $16,000, $20,000, $30,000, $70,000, $144,000, $244,000 at 100%, 90%, 75%, 50%, 25% and none | hit |

The brief gave no number for "few nights", "clearly worse" and "no cliff". Those used are two nights of twelve, $100,000 in the first season and $1.0M over six, and no step more than 2.5 times as steep as the whole.

**The two misses.**

- **111b.** With half the officers most of the trouble comes after closing, because officers are missing. A curfew does not bring them back. It stops few finds and sends paying guests home. At today's fair, where the evenings themselves are tense, it breaks even. To make it pay at the run-down fair it would have to cost next to nothing, and then it would be no choice.
- **111c.** The curfew needs officers at the gates, so with none it can do nothing. Both goals cannot hold. It should stay as it is: a rule that nobody enforces is money lost, and the player can see why.

If he wants the curfew to pay somewhere, the change that fits is a third effect after closing: fewer finds in the nights that follow it. That is a new rule and was not built.

**The tight one, 104b.** It is $0.02M under its limit. A higher chance would push it over.

## 8. What the game can say

| When | Sentence |
|---|---|
| Morning, a stand | "Overnight a stand on Food Row was broken into. The fair pays $12,000 of the loss, and its owner is less sure to come back." |
| Morning, damage | "Overnight a ride on the Midway was damaged. Repairs cost $23,000, and it stays closed until a crew has fixed it." |
| Morning, a mess | "Overnight the Gate Plaza was left in a mess. Cleaners are on it, and it costs $4,000." |
| Morning, nothing | "A quiet night. Everything is where it was." |
| Under it, when a zone was thin | "Food Row had about half the officers it needed last evening." |
| The chaperone hour | "From this hour teens need an adult with them. A later hour calms less, and fewer guests stay away." |
| The curfew | "From this hour teens go home. The evenings get calmer, but families leave too, sales fall and there are more complaints than for any other rule." |
| Either rule with too few officers | "There are not enough officers at the gates to check everyone, so this works only in part." |

## 9. For the designer

1. **Switch it on?** The rule after closing and the chaperone hours are ready. The curfew works and never pays. The screens for the choices and for the morning come first.
2. **No night officers is now very hard.** The lender ends 59% of those runs at the run-down fair within six seasons, against 16% before. In the first season it is a loss of $142,000. That follows from "thin cover should hurt more" and from the goal for half the officers, and it can be made gentler.
3. **Half the officers and cameras earn $0.13M more over six seasons than his own plan** at the run-down fair. That is a real choice between people and equipment, and a small one. Is it welcome?
4. **Should a curfew ever pay?** See the two misses.
