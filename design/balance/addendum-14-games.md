# Addendum 14: game stalls with books of their own

Status: built into the balance simulation on December 31, 2026, and measured. The tables are in Part 14 of `sim/results/REPORT.md`, and the rules and formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

The page draws game stalls on the midway, and the simulation had none: no plays, no sales, no books. The designer was asked on December 30, 2026 whether every stand should get a place on the map, and answered:

> "Yes, could we see sales of each vendor and game booth - p and l statement."

Food stands have books already. Game stalls needed rules first. **Every number below is a design choice, overseer's proposal of December 30,** which the designer can change. They are in `games` in `sim/src/tunables.ts`.

It is one new rule, `games`, in the game's rules after `calendar`. It is off in every older run, and every older table came out the same.

## 1. The rules

1. **The carnival runs the stalls** as part of its contract with the fair. The player decides nothing about them.
2. **Guests in a stall's zone want to play:** teens the most, then families and adults, and seniors the least. More in the evening, half as much in the rain, nothing while a storm closes the grounds and nothing after they close.
3. **What they want is split over the stalls of the zone** by how much each kind pulls that group. A stall that is full loses the rest. They walk on, and there is no line.
4. **Money.** Out of a stall's sales come the prizes, the crew's pay and the fair's share, 35%, the share the contract gives the fair for rides. The carnival keeps the rest.
5. **It is new spending.** It takes nothing from rides or food, and a stall changes nobody's mood and no evening.

Four things the brief left open, and how they are set:

- **A crew is paid through a storm.** It waits at the stall.
- **On the day after a ride accident** the carnival's rides stay shut, and so do its stalls. Nobody plays and no crew is paid.
- **During a closing show** people play as much less as they ride less, 60%.
- **A missing stall does not send its players to the others.** With half the stalls guests pass half as many and play about half as much.

## 2. How many stalls

Today's fair has the 13 stalls that the page draws, in the page's order. A smaller carnival brings as large a share of each ride area's list as it has rides, of the 55 that the biggest one has, rounded, and at least one. It brings the first of each list, so the page can leave out the last ones.

| Carnival | Rides | midway-main | midway-small | little-acorn-land | In all |
|---|---|---|---|---|---|
| Budget: the run-down fair | 26 | water-race, balloons, bottles | pony-dash | duck-pond, star-toss | **6** |
| Regional | 40 | the same and three-games | the same and balloons | the same and bottles | **9** |
| Major: today's fair | 55 | the same and duck-pond, star-toss | the same and prize-patch | the same and pony-dash | **13** |

All three ride areas are open at every fair the simulation has. The page draws 13 stalls whatever the fair, so at the run-down fair it draws 7 too many.

## 3. The kinds

| Kind | A play | At once | Minutes a round | Most plays an hour | Prizes, of sales | Crew | Why |
|---|---|---|---|---|---|---|---|
| star-toss | $2 | 6 | 1.5 | 240 | 12% | 1 | the quick cheap game |
| bottles | $5 | 3 | 5 | 36 | 35% | 1 | the slow game with a big prize: every shelf has to be set up again |
| duck-pond | $4 | 8 | 3 | 160 | 35% | 1 | small children play it, with a prize every time |
| prize-patch | $5 | 4 | 1.5 | 160 | 40% | 1 | a pulled peg says which prize, so everybody gets one |
| water-race | $5 | 10 | 4 | 150 | 18% | 2 | ten play and one wins |
| pony-dash | $4 | 7 | 4 | 105 | 18% | 1 | the same with seven, and families like it |
| balloons | $5 | 4 | 2 | 120 | 20% | 1 | the plain one |
| three-games | $5 | 6 | 3 | 120 | 22% | 2 | three small games under one roof |

The players at once of the water race and the pony dash are the lanes that the page draws. A crew gets the seasonal wage, $11.30 an hour.

How much a kind pulls each group, against the others in its zone:

| Kind | Families | Adults | Seniors | Teens |
|---|---|---|---|---|
| water-race | 1.3 | 0.9 | 0.6 | 1.2 |
| balloons | 0.8 | 1.1 | 0.7 | 1.2 |
| bottles | 0.6 | 1.1 | 0.6 | 1.1 |
| three-games | 0.9 | 1.0 | 0.8 | 1.2 |
| duck-pond | 1.6 | 0.2 | 0.7 | 0.1 |
| star-toss | 1.0 | 1.0 | 1.0 | 1.2 |
| pony-dash | 1.4 | 0.7 | 0.9 | 0.8 |
| prize-patch | 1.0 | 0.5 | 0.9 | 0.5 |

**The rates.** Plays an hour wanted by 100 guests in the zone, with all of today's stalls there: 1.6 for families and adults, 0.7 for seniors, 3 for teens. They were set last, to land the sizes. By the hour they are times 0.6 at 9:00, 0.8 at 10:00, 1 from 11:00, 1.1 at 17:00, 1.4 at 18:00, 1.6 at 19:00, 1.7 at 20:00 and 21:00, and 1.5 at 22:00. On a rainy day they are times 0.5, and on a day with a storm times 0.7 outside its hours.

## 4. What comes of it

The balanced manager on standard, first season, the mean of 1,000 seeds.

| | Run-down fair | Today's fair |
|---|---|---|
| Plays | 9,500 | 33,800 |
| Sales | $39,400 | $141,100 |
| Prizes | $9,500 | $34,600 |
| Crews | $13,300 | $28,400 |
| **The fair's share** | **$13,800** | **$49,400** |
| Lowest and highest season | $4,800 to $17,300 | $17,300 to $61,500 |
| The carnival keeps | $2,900 | $28,700 |
| Plays for every 100 guests | 1.6 | 3.2 |

By kind, plays and sales in the season:

| Kind | Run-down fair | Today's fair |
|---|---|---|
| water-race | 1,670, $8,300 | 2,970, $14,800 |
| balloons | 1,570, $7,900 | 5,590, $27,900 (two stalls) |
| bottles | 1,430, $7,200 | 4,650, $23,300 (two) |
| three-games | none | 2,780, $13,900 |
| duck-pond | 1,800, $7,200 | 4,490, $18,000 (two) |
| star-toss | 1,720, $3,400 | 5,880, $11,800 (two) |
| pony-dash | 1,350, $5,400 | 5,820, $23,300 (two) |
| prize-patch | none | 1,640, $8,200 |

- **Busiest:** the water race at both fairs, $8,300 and $14,800.
- **Quietest:** the star toss at the run-down fair, $3,400, and the duck pond in the big ride area at today's, $5,300. **Those two cost the carnival a little:** $70 and $300 a season.
- **Full:** only the bottles in the big ride area at today's fair, for 17 of its 165 open hours, all of them between 18:00 and 22:00. It loses about 150 plays. Nothing is ever full at the run-down fair.
- **Over six seasons** the run-down fair's share grows from $13,900 to $38,400 as better carnivals come. At today's fair it stays near $48,000 (200 seeds).

## 5. The aims

| | Aim | Measured | |
|---|---|---|---|
| G1 (172a) | $10,000 to $15,000 at the run-down fair | $13,800 | hit |
| G1 (172b) | $45,000 to $60,000 at today's | $49,400 | hit |
| G1 (172c) | No stall over a quarter of all game sales | 21.2% and 10.5% | hit |
| G1 (172d) | No stall full over a third of its open hours | 0% and 10.6% | hit |
| G2 (173) | The books add up to the fair's line | 1,453 seasons of all managers, levels and fairs, no gap of half a cent | hit |
| G3 (174) | Nothing else moves in a first season | 2,844 of 3,000 the same in every other figure. The other 156 had a closing show called off, see below, and nothing else | hit |
| G4 (175) | With the rule off nothing moves | 0 of 30 groups of runs, five seeds and three seasons each | hit |
| G5 | The older goals again | below | |

**G5. The goals of Addenda 12 and 13, measured again** with the game stalls on, 1,000 seeds. All 41 are in table 116, old and new side by side. They are no rows of `targets.csv`, so the long test of the goals does not play them again. **35 are hit, as before, and the same six are missed.** None went from one to the other. No level number was changed.

**In 16 of the 41 a figure moved by more than a tenth of its value,** all because the fair has a little more money. The ones that matter:

| Goal | Before | Now |
|---|---|---|
| 142, 151. On hard the lender ends the balanced manager's run, run-down fair, ten seasons | 22.8% | **20.4%** |
| 149. On easy he ends the default settings' run, and on standard | 19.0% and 52.0% | 17.0% and 46.5% |
| 155. The first season on hard, run-down fair | $96,000 | $110,000 |
| 156. Today's fair on hard, six seasons | $2.55M | $2.83M |
| 156. Today's fair reaches the next fair, standard and hard | 46.4% and 7.8% | 51.1% and 9.4% |
| 140. The lender ends the run within six seasons, today's fair on standard | 13.3% | 11.7% |
| 160. On easy, the first season with no security | $83,000 | $97,000 |
| 162. Today's fair on easy: the lender ends the cautious manager's run | 34.5% | 28.0% |

The rest are figures close to zero, or parts of the same ones. On hard a price a tenth over the worth now loses $1,000 and $2,000 in the first season where it came out level, which is still short of the $5,000 asked for (171).

## 6. A closing show after the grounds have closed

If the crowd had to be sent home at 21:00, the show at 22:00 was still booked as gone up, at the full price, with nobody there. These are all the ways the grounds can close before the show's hour:

| Way | Before | Now |
|---|---|---|
| The manager's plan closes them by 22:00 | no show, no cost | the same |
| The player closes them early during the day | called off | the same |
| The crowd has to be sent home | booked as gone up | **called off** |
| The player closes every zone | booked as gone up | **called off** |
| Every zone is closed by fights, or by fights and the player together | booked as gone up | **called off** |

A show called off costs what the rule says for rain: half the show and the whole traffic crew. With fireworks that is $6,000 less than before, and nobody complains of the noise. A storm calls a show off for the whole day already.

**It is behind the new rule.** On its own it would move older tables: 7 of the 30 groups of older runs changed when it was tried without the rule, most of them those of the manager with no security. Of 3,000 first seasons 156 had such an evening, 149 of them his. The last way in the table never came up in 19,200 evenings with a show.

## 7. What the page needs

- **`games` on each day and on the season** has the books of every stall. `gameStalls(state)` in `sim/src/core/games.ts` says which stalls a fair has, `stallsSoFar(day)` reads a day in progress, and `stallHour(stall, hour)` one hour.
- **A stall's `id`** is its ride area and its number in it, as in midway-main-1, counted in the order of `stallsOf(map)`.
- **The run-down fair** has 6 of the 13 stalls.
- **The day report** needs a line for the fair's share of the day's game sales, or its lines no longer add up to the day's net.
- **The season page** needs a name for the new income line, `revenue.games`, and the house rules line a sentence for `games`. The two types that ask for them, `RevenueLines` and `BalanceSwitch`, do not have the name yet, so that the game's own code still passes its check.

## 8. For the designer

1. **Is this the right size?** The fair gets $13,800 at the run-down fair and $49,400 at today's. That is a small thing: only 3 plays for every 100 guests at today's fair, and about 1 in 60 at the run-down one. One stall takes about $900 a day at today's fair. If the stalls should look busy in their books, the rates have to go up by several times, and the fair's income with them, or the fair's share has to come down.
2. **Hard is a little easier.** The lender ends 20.4% of runs at the run-down fair, where it was 22.8%. The goal is 20% to 30%, so it only just holds. `levels.hard` has the numbers that would bring it back.
3. **Should the run-down fair have only 6 stalls,** and today's all 13?
4. **Two stalls hardly pay for the carnival.** Is that fine, as a stall that is there for the children, or should every one earn?
5. **Should the player get a say?** More stalls, another share, or stalls in other places.
6. **Should guests like them?** Now a stall brings money and nothing else.
