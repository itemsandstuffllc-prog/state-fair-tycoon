# Addendum 9: opening Wednesday is a shakedown day

Status: built into the balance simulation on December 28, 2026, behind a switch that is off. The designer has settled the three open choices (section 9). The ride inspection is a proposal. The numbers are the first ones, now measured. Section 8 says which should change before the switch goes on. The tables are in Part 9 of `sim/results/REPORT.md`.

## Where it comes from

The designer, on why the real fair opens midweek: "The ohio state fair opens on a Wednesday, I think they do this to finish setting up and workout issues before the weekend rush." And on how he wants to play a day: "I would like to micro manage while the fair is running and make changes."

So Day 1 becomes the day the player finds out what is not ready, and decides what to fix first.

## 1. A smaller crowd

Day 1 draws fewer people than an ordinary Wednesday.

- Run-down fair (name 0.80): 70% of an ordinary Wednesday. **Decided.**
- It rises in a straight line with the fair's name to 90% at 1.20.

A fair people trust gets a real opening day. A tired one gets a trickle.

Measured: 29,700 visitors at the run-down fair in place of 46,300. The day takes in $302,600 in place of $468,300.

## 2. Things that are not ready

Faults are not listed at 9:00. **Decided:** each one turns up when the first guest reaches it. Until then nobody knows about it, it costs nothing, and no crew can start on it.

| Fault | Turns up | What it does while open | What fixes it |
|---|---|---|---|
| Staff did not show | 9:00, the first shift | One department is 15% short all day | Moving staff from another department, or paying a call-in bonus of $1,500 |
| Card readers are down at a gate | 9:00, the first sale | That gate works half as fast | Maintenance crew, 1 hour |
| A stand arrived late | 10:00, the first hungry guests | The stand opens at 1 p.m. | Nothing. It ends by itself |
| A restroom block has no water | 10:00, its first use | The block is closed, lines grow at the others | Maintenance crew, 2 hours |
| A ride is not signed off | 11:00, the midway opens | The ride is closed | An inspector, 2 hours |
| A stand failed its first check | 11:00, before the lunch rush | The stand is closed | Cleaning crew, 1 hour |
| A generator trips on the midway | 20:00, the lights come on | One row of rides stops, a fifth of them | Maintenance crew, 1 to 3 hours |

How many:

- Run-down fair: 6 to 8.
- A fair in good order: 2 or 3.
- Each ride, stand or building that is new this season adds a 20% chance of one more.

Measured: 7.1 in the first season, 10.4 in the second because so much is new, and 6.3 at a fair in good order.

## 3. What the player does about it

- A crew or inspector fixes one thing at a time. The player sets the order, and can change it while the day runs.
- More maintenance staff means more crews: one for each 45 people on the ground. The run-down fair starts with one crew, one cleaning crew and one inspector.
- Paying overtime on Wednesday night ($4,000) gives each crew four more hours of fixing after the gates close.

## 4. Before opening

**The Tuesday walk-through. Decided,** from the second season on. For $2,500 the player walks the grounds the day before. It finds half of what can be found, and crews start on those things at 6:00 on Wednesday. A late stand or a missing worker cannot be seen on Tuesday.

**A ride safety inspection. Proposed,** in any season. For $150 a ride an outside inspector checks and signs off every ride before opening. That is $3,900 at the run-down fair and $8,300 at full size. No ride is then closed in front of guests for want of a sign-off, and rides break down 25% less often through the first Sunday. It does not touch the rare serious accident.

| One season, five balance fixes on | Price | Brings, second season | Brings, good order |
|---|---|---|---|
| Walk-through | $2,500 | $1,000 | $700 |
| Ride inspection | $4,000 and $8,300 | $4,700 | $7,300 |
| Both | $6,500 and $10,800 | $5,500 | $7,800 |

Neither makes the other pointless. The walk-through is not worth its price while repairs are this quick. With the longer repairs of section 8 it brings about $3,400 more than it costs. The inspection also helps the fair's name, and comes out about $350,000 ahead over ten seasons.

## 5. Why it matters by Friday

- A fault fixed on Wednesday or Thursday is gone for the season.
- A fault still open at 9:00 on Friday stays through the weekend and is fixed on Monday morning. Its cost doubles, and each one takes half a point off satisfaction on Saturday and Sunday.
- An open fault has a 30% chance each night of setting off a second one of the same kind, once.

## 6. A clean weekend

If the list is empty at 9:00 on Friday: one extra point of satisfaction on Saturday and Sunday, and 0.005 on the fair's name at the end of the season.

## 7. How it is switched on

One switch, `balance.shakedown`, off by default, like the other balance fixes. With it off every results table stays byte for byte the same.

## 8. What the simulation shows

| Target | Wanted | Measured | |
|---|---|---|---|
| Day 1 income compared with now | 25% to 35% lower | 35.4% | just missed |
| The balanced manager clears the whole list by Thursday night, run-down fair | 70% to 85% of seasons | 98.5% | missed |
| A manager who ignores the list, weekend income | 3% to 6% lower | 3.6% | hit |
| A clean weekend, season net | $40,000 to $90,000 better than ignoring the list | $73,100 | hit |
| Faults at a fair in good order | Cleared by Wednesday night in 9 seasons of 10 | 100% | hit |

The careless manager ends the first season $73,100 lower than one whose crews work, misses the first payment more often (22.5% against 16.5%), and is fired within ten seasons in 37% of runs against 12%. With no shakedown the first payment is missed in 9.5% of runs. So a careless first season is usually hurt and not lost.

**Not ready to switch on as it stands.** The smaller crowd takes about $150,000 out of a first season that nets $235,000, every year, and more at a large fair. The list itself is too easy. The advice, all of it measured together:

1. Keep the 70%, and let those who stay away on Wednesday come on a later day (`crowd.back` from 0 to 1). The loss in the first season falls to $64,000.
2. Longer repairs: ride 5 hours, failed check 3, water 5, card readers 3, generator 3 to 6. The list is then clean by Friday in 79% of first seasons, and in 91% with overtime.
3. 5% for each new thing in place of 20%.
4. Ask for a fair in good order to be clear by Thursday night, not Wednesday night. A generator that trips at 20:00 cannot be fixed the same evening once repairs take longer.
5. Turn on the five balance fixes first.

## 9. The designer's choices

1. *Is 70% the right opening crowd for the run-down fair?* **Decided December 28, 2026:** "Yes".
2. *Should the list be shown in full at 9:00, or should some faults only turn up when the first guest reaches them?* **Decided December 28, 2026:** "when first reach them".
3. *Should a second-season player get a "walk the grounds on Tuesday" action that finds some faults a day early, for a price?* **Decided December 28, 2026:** "Yes walk thru. Maybe even a ride safety inspection".

Still open:

1. Does the ride safety inspection go in, as described in section 4?
2. Do the people who stay away on opening Wednesday come later in the season?
