# Addendum 9: opening Wednesday is a shakedown day

Status: proposal, December 28, 2026. The designer accepted the idea ("3. yes"). The numbers below are first guesses and nothing here is in the simulation yet.

## Where it comes from

The designer, on why the real fair opens midweek: "The ohio state fair opens on a Wednesday, I think they do this to finish setting up and workout issues before the weekend rush." And on how he wants to play a day: "I would like to micro manage while the fair is running and make changes."

So Day 1 becomes the day the player finds out what is not ready, and decides what to fix first.

## 1. A smaller crowd

Day 1 draws fewer people than an ordinary Wednesday.

- Run-down fair (name 0.80): 70% of an ordinary Wednesday.
- It rises in a straight line with the fair's name to 90% at 1.20.

A fair people trust gets a real opening day. A tired one gets a trickle.

## 2. Things that are not ready

At 9:00 on Day 1 the game draws a list of faults. The player sees the list on the day panel, each with where it is and what it costs while it lasts.

| Fault | What it does while open | What fixes it |
|---|---|---|
| A ride is not signed off | The ride is closed | An inspector, 2 hours |
| A stand arrived late | The stand opens at 1 p.m. | Nothing. It ends by itself |
| A stand failed its first check | The stand is closed | Cleaning crew, 1 hour |
| Staff did not show | One department is 15% short all day | Moving staff from another department, or paying a call-in bonus of $1,500 |
| A restroom block has no water | The block is closed, lines grow at the others | Maintenance crew, 2 hours |
| Card readers are down at a gate | That gate's line doubles | Maintenance crew, 1 hour |
| A generator trips on the midway | One row of rides stops | Maintenance crew, 1 to 3 hours |

How many:

- Run-down fair: 6 to 8.
- A fair in good order: 2 or 3.
- Each ride, stand or building that is new this season adds a 20% chance of one more.

## 3. What the player does about it

- A crew or inspector fixes one thing at a time. The player sets the order, and can change it while the day runs.
- More maintenance staff means more crews. The run-down fair starts with one crew and one inspector.
- Paying overtime on Wednesday night ($4,000) gives each crew four more hours of fixing after the gates close.

## 4. Why it matters by Friday

- A fault fixed on Wednesday or Thursday is gone for the season.
- A fault still open at 9:00 on Friday stays through the weekend. Its cost doubles, because the crowd is three times the size, and each one takes half a point off satisfaction on Saturday and Sunday.
- An open fault has a 30% chance each day of setting off a second one of the same kind.

## 5. A clean weekend

If the list is empty at 9:00 on Friday: one extra point of satisfaction on Saturday and Sunday, and 0.005 on the fair's name at the end of the season.

## 6. How it is switched on

One switch, `balance.shakedown`, off by default, like the other balance fixes. With it off every results table stays byte for byte the same.

## 7. What the simulation should show before it is turned on

| Target | Wanted |
|---|---|
| Day 1 income compared with now | 25% to 35% lower |
| The balanced manager clears the whole list by Thursday night, run-down fair | 70% to 85% of seasons |
| A manager who ignores the list, weekend income | 3% to 6% lower |
| A clean weekend, season net | $40,000 to $90,000 better than ignoring the list |
| Faults at a fair in good order | Cleared by Wednesday night in 9 seasons of 10 |

## 8. Open choices for the designer

1. Is 70% the right opening crowd for the run-down fair?
2. Should the list be shown in full at 9:00, or should some faults only turn up when the first guest reaches them?
3. Should a second-season player get a "walk the grounds on Tuesday" action that finds some faults a day early, for a price?
