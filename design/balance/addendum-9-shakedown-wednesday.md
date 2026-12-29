# Addendum 9: opening Wednesday is a shakedown day

Status: built into the balance simulation with all the numbers the designer decided on December 28, 2026, and measured with them. He has said yes to switching it on once the opening Wednesday screen is built. Until then the switch is off. The tables are in Part 9 of `sim/results/REPORT.md`, and what the screen can read and order is in section J6 of `sim/SPEC.md`.

## Where it comes from

The designer, on why the real fair opens midweek: "The ohio state fair opens on a Wednesday, I think they do this to finish setting up and workout issues before the weekend rush." And on how he wants to play a day: "I would like to micro manage while the fair is running and make changes."

So Day 1 becomes the day the player finds out what is not ready, and decides what to fix first.

## 1. A smaller crowd

Day 1 draws fewer people than an ordinary Wednesday.

- Run-down fair (name 0.80): 70% of an ordinary Wednesday. **Decided.**
- It rises in a straight line with the fair's name to 90% at 1.20.

A fair people trust gets a real opening day. A tired one gets a trickle.

Those who stay away come on a later day of the same season. **Decided.** That is everybody today's busy opening day would have had, and not only the part up to an ordinary Wednesday. **Decided.** They are spread over the other eleven days as those days usually draw. No visit is lost and none is counted twice. Tickets that the concert hall does not sell that night stay unsold.

Measured: 29,700 visitors at the run-down fair in place of 46,300. The day takes in $301,700 in place of $468,300. The season has as many visitors as before.

**Why that is a little more than 35% less.** Today's opening day is a busy one. It draws 110% of an ordinary Wednesday. A crowd of 70% of an ordinary Wednesday is 36% smaller than that, because 70 is 64% of 110, and the income falls about as much. So 70% of the crowd and "at most 35% less income" cannot both hold to the last point. The 70% was decided, so the income gives way.

## 2. Things that are not ready

Faults are not listed at 9:00. **Decided:** each one turns up when the first guest reaches it. Until then nobody knows about it, it costs nothing, and no crew can start on it.

| Fault | Turns up | What it does while open | What fixes it |
|---|---|---|---|
| Staff did not show | 9:00, the first shift | One department is 15% short all day. Agency workers fill in at $250 an hour | Moving staff from another department, or paying a call-in bonus of $1,500 |
| Card readers are down at a gate | 9:00, the first sale | That gate works half as fast, and 20 guests an hour get in without paying | Maintenance crew, 3 hours |
| A stand arrived late | 10:00, the first hungry guests | The stand opens at 1 p.m. | Nothing. It ends by itself |
| A restroom block has no water | 10:00, its first use | The block is closed, lines grow at the others, and portable units cost $120 an hour | Maintenance crew, 5 hours |
| A ride is not signed off | 11:00, the midway opens | The ride is closed | An inspector, 5 hours |
| A stand failed its first check | 11:00, before the lunch rush | The stand is closed | Cleaning crew, 3 hours |
| A generator trips on the midway | 20:00, the lights come on | One row of rides stops, a fifth of them | Maintenance crew, 3 to 6 hours |

The repair hours are **decided**, about 2.5 times the first ones. That a no-show, dead card readers and a dry restroom cost something is **decided** too. Their prices were set by the simulation.

What each one costs at the run-down fair if nobody does anything:

| Fault | Opening Wednesday | Friday to Sunday |
|---|---|---|
| Staff did not show | $3,500 | Over by Thursday |
| Card readers are down | $1,600 | $9,900 |
| A restroom has no water | $1,600 | $11,200 |
| A ride is not signed off | $500 | $7,600 |
| A stand failed its first check | $300 | $3,000 |
| A stand arrived late | under $100 | Over by 1 p.m. |
| A generator trips | $600 | $35,900 |

How many:

- Run-down fair: 6 to 8.
- A fair in good order: 2 or 3.
- Each ride, stand or building that is new this season adds a 5% chance of one more. **Decided.**

Measured, with the second faults of section 5 counted in: 7.3 in the first season, 8.2 in the second, and 3.5 at a fair in good order.

## 3. What the player does about it

- A crew or inspector fixes one thing at a time. The player sets the order, and can change it while the day runs.
- More maintenance staff means more crews: one for each 45 people on the ground. The run-down fair starts with one crew, one cleaning crew and one inspector.
- The call-in bonus gets a no-show's people in an hour later and ends the agency's bill. Paid in the morning it saves about half of the $3,500. From 16:00 it no longer pays.
- Moving staff from another department into the gap ends the agency's bill as well.
- Paying overtime on Wednesday night ($4,000) gives each crew four more hours of fixing after the gates close.

## 4. Before opening

**The Tuesday walk-through. Decided,** from the second season on. For $2,500 the player walks the grounds the day before. It finds half of what can be found, and crews start on those things at 6:00 on Wednesday. A late stand or a missing worker cannot be seen on Tuesday.

**A ride safety inspection. Decided,** in any season. For $150 a ride an outside inspector checks and signs off every ride before opening. That is $3,900 at the run-down fair and $8,300 at full size. No ride is then closed in front of guests for want of a sign-off, and rides break down 25% less often through the first Sunday. It does not touch the rare serious accident.

| One season, five balance fixes on | Price | Brings, second season | Brings, good order |
|---|---|---|---|
| Walk-through | $2,500 | $6,700 | $8,000 |
| Ride inspection | $4,500 and $8,300 | $5,700 | $7,200 |
| Both | $7,000 and $10,800 | $12,000 | $15,200 |

Neither makes the other pointless, and the walk-through is worth its price.

**The inspection saves 25% of breakdowns. Decided.** The other choice was 10%:

| After its price | First season | Second season | Good order | Ten seasons |
|---|---|---|---|---|
| **25% fewer breakdowns** | $600 ahead | $1,200 ahead | $1,000 behind | $299,000 ahead |
| 10% fewer breakdowns, not taken | $1,900 behind | $1,600 behind | $5,200 behind | $29,000 ahead, or nothing |

At 25% it about pays for itself in the year, and the fair's better name does the rest.

## 5. Why it matters by Friday

- A fault fixed on Wednesday or Thursday is gone for the season.
- A fault still open at 9:00 on Friday stays through the weekend and is fixed on Monday morning. Its cost doubles, and each one takes half a point off satisfaction on Saturday and Sunday.
- An open fault has a 30% chance each night of setting off a second one of the same kind, once.

## 6. A clean weekend

If the list is empty at 9:00 on Friday: one extra point of satisfaction on Saturday and Sunday, and 0.005 on the fair's name at the end of the season.

## 7. How it is switched on

One switch, `balance.shakedown`, off by default, like the other balance fixes. With it off every results table stays byte for byte the same.

## 8. What the simulation shows

**What was first proposed, and first measured.** People who skipped the day were lost to the season. A sign-off took 2 hours, a failed check 1, water 2, card readers 1, a generator 1 to 3. Each new thing had a 20% chance of a fault. With those numbers the first season lost $150,000 of $235,000. The list was clean by Friday in 98.5% of first seasons, so overtime and the walk-through had nothing to do. A sound manager missed the first payment in 17.9% of runs.

**What was decided,** December 28, 2026: people who skip the day come on a later one, today's extra opening crowd as well. Repairs take about 2.5 times as long. New things have a 5% chance of a fault. A no-show, dead card readers and a dry restroom cost money. The ride inspection is in, at 25% fewer breakdowns. The five balance fixes are on in the game.

**What is measured now,** with the five fixes on:

| | Shakedown off | Shakedown on |
|---|---|---|
| First season before the loan | $235,200 | $205,000, which is $30,200 less |
| List clean by Friday, first season | | 78.5%, and 91% with overtime |
| A sound manager misses the first payment | 10.0% | 11.0% |
| A sound manager is fired within ten seasons | 4.8% | 6.8% |
| A careless manager misses the first payment | | 17.0% |
| A careless manager is fired within ten seasons | | 23.6% |

| Target | Wanted | Measured | |
|---|---|---|---|
| Day 1 income compared with now | 25% to 35% lower | 35.6% | just missed, see section 1 |
| The balanced manager clears the whole list by Thursday night, run-down fair | 70% to 85% of seasons | 78.5% | hit |
| A manager who ignores the list, weekend income | 3% to 6% lower | 3.9% | hit |
| A clean weekend, season net | $40,000 to $90,000 better than ignoring the list | $102,800 | missed |
| Faults at a fair in good order | Cleared by Thursday night in 9 seasons of 10 | 92% | hit |

The fourth one is missed because three faults were given a cost after that goal was written. Without it the number is $64,100. Nobody has to ignore the list.

Two yardsticks changed on the simulation's advice. **The designer was not asked about them,** because they are our own targets and not rules of the game:

- A fair in good order is asked to be clear by Thursday night. It was Wednesday night. A generator that trips at 20:00 now takes 3 to 6 hours, so nobody can fix it before the gates close.
- A little more than 35% off the opening day's income is accepted. The target keeps its range and stays on the list as a known miss.

## 9. The designer's choices

1. *Is 70% the right opening crowd for the run-down fair?* **Decided December 28, 2026:** "Yes".
2. *Should the list be shown in full at 9:00, or should some faults only turn up when the first guest reaches them?* **Decided December 28, 2026:** "when first reach them".
3. *Should a second-season player get a "walk the grounds on Tuesday" action that finds some faults a day early, for a price?* **Decided December 28, 2026:** "Yes walk thru. Maybe even a ride safety inspection".
4. *Should people who skip opening Wednesday come on a later day?* **Decided December 28, 2026:** Yes.
5. *Repairs about 2.5 times as long, and a 5% fault chance for new things?* **Decided December 28, 2026:** Yes.
6. *Does the ride inspection go in?* **Decided December 28, 2026:** Yes. He did not pick a strength then.
7. *Keep the ride inspection at 25% fewer breakdowns?* **Decided December 28, 2026:** Yes.
8. *Should the 10% that opening day draws over an ordinary Wednesday come back later in the season too?* **Decided December 28, 2026:** Yes.
9. *Should a no-show, dead card readers and a dry restroom cost more?* **Decided December 28, 2026:** Yes.
10. *Build the opening Wednesday screen and then switch the day on?* **Decided December 28, 2026:** Yes.

Still open:

1. Is ignoring the whole list, at about $103,000 in a first season, the right punishment for a careless manager?
