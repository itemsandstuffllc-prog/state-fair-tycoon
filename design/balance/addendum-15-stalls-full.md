# Addendum 15: game stalls that get full, and differ by where they stand

Status: built into the balance simulation on December 31, 2026, and measured. The tables are in Part 15 of `sim/results/REPORT.md`, and the rules and formulas are in the last section of `sim/SPEC.md`.

## Where it comes from

Addendum 14 gave every game stall plays, sales and books. The designer saw the result on December 31, 2026 and was asked two things.

- "Is the game booths' size right? It works out to about 3 plays per 100 guests, and stalls are almost never full." He answered:

> "they should get full probably"

- "Should two stalls of the same game in one area get different sales? Today they are identical." He answered:

> "They could get different sales, maybe placement if they're getting more foot traffic past them."

This changes the numbers of the rule `games`, which is in the game already, and adds two things to it: foot traffic, and guests who try another stall. **Every number below is a design choice, the simulation job's proposal, which the designer can change.** They are in `games` in `sim/src/tunables.ts`.

## 1. The rules

1. **More guests want to play,** about two and a half times as many as before, and a bigger part of them in the evening.
2. **Most rounds take longer,** and two stalls have fewer places. So a stall takes fewer plays an hour, and fills up when the grounds are busy.
3. **Each stall has a number for the foot traffic past it.** A usual stall has 1. A stall with 1.25 gets a quarter more of the players that its game would draw at a usual place.
4. **Half of the guests who find a stall full try one other stall** of the same zone that has room. They choose as everybody does, by the game and by the foot traffic. The other half walk on. If the second stall fills up too, those who are over walk on as well. Nobody tries a third.
5. **Nothing else changes.** Prices, prizes, crews and the fair's share of 35% are as they were. A stall still changes nobody's mood, no evening, and nothing at the rides or the food.

**Why half?** Somebody who wants to burst balloons does not always want to toss stars instead, so not everybody can go on. But a crowd with money in its hand does not all go home either. It also makes the quick cheap game useful: it has room when the others do not, and at today's fair 3,200 of its 20,700 plays are by guests who found another stall full.

**Why one zone?** The next stall has to be in sight. The children's rides are a long walk from the Midway.

## 2. The thirteen foot-traffic numbers

They come from the map: how far the stall stands from the main walk, whether a row of food stands hides it, how near the wristband hut is where guests start, and how big a ride stands beside it. `node src/runners/foot_traffic.ts` in `sim/` works them out from the page's own layout and prints them beside the numbers in use. If a stall moves, run it again and copy the new number. A test fails until that is done.

| Stall | Game | Foot traffic | Why |
|---|---|---|---|
| midway-main-1 | water race | **1.25** | the north end of Firefly Avenue, front row, by the big wheel and near a wristband hut |
| midway-main-2 | balloons | **0.8** | the south end, right by a hut, but behind the avenue's food stands |
| midway-main-3 | bottles | **0.7** | behind the same food stands, one place further from the hut |
| midway-main-4 | three games | **0.55** | behind them too, further in, no ride close by |
| midway-main-5 | duck pond | **0.55** | the last of that hidden row, the furthest from the hut, a show tent beside it |
| midway-main-6 | star toss | **1.15** | the very north end, front row, by the big wheel |
| midway-small-1 | pony dash | **1.15** | the front row across the avenue, the closest of the three to the walk, by the fun house |
| midway-small-2 | balloons | **1.1** | the middle of that row |
| midway-small-3 | prize patch | **1.05** | the end of that row, furthest from the walk |
| little-acorn-land-1 | duck pond | **1.25** | where Snack Street bends round the children's rides, right at its edge |
| little-acorn-land-2 | star toss | **1.1** | at the edge of the street too, but far from the hut |
| little-acorn-land-3 | bottles | **1.25** | the way in to the children's rides, near the hut |
| little-acorn-land-4 | pony dash | **0.75** | set back from the street and far from the hut |

They run from 0.55 to 1.25 and their mean is 0.97. How each is made up is in table 118.

## 3. The numbers

Before and now. Where only one is shown it did not change.

| Kind | At once | Minutes a round | Most plays an hour | Pull: families, adults, seniors, teens | Why |
|---|---|---|---|---|---|
| bottles | 3 | 5, now 4.5 | 36, now 40 | 0.6, 1.1, 0.6, 1.1, now **0.5, 1.3, 0.6, 1.3** | the slow game with the big prize draws grown-ups and teens, and is full first |
| pony-dash | 7 | 4, now **8** | 105, now 52.5 | 1.4, 0.7, 0.9, 0.8 | its lanes stay, and a race waits until they are taken |
| water-race | 10 | 4, now **8** | 150, now 75 | 1.3, 0.9, 0.6, 1.2 | the same, with ten |
| duck-pond | 8 | 3, now **6** | 160, now 80 | 1.6, 0.2, 0.7, 0.1, now 1.6, **0.4**, 0.7, **0.5** | small children take their time, and somebody older plays along |
| balloons | 4 | 2, now **3.5** | 120, now 69 | 0.8, 1.1, 0.7, 1.2 | the plain one |
| prize-patch | 4, now **3** | 1.5, now **3** | 160, now 60 | 1, 0.5, 0.9, 0.5 | choosing the prize takes a while |
| three-games | 6, now **3** | 3 | 120, now 60 | 0.9, 1, 0.8, 1.2 | one player at each of its three games |
| star-toss | 6 | 1.5, now **2** | 240, now 180 | 1, 1, 1, 1.2 | the quick cheap game, rarely full |

A round counts from one to the next: calling the players in, taking the money, the game and the prize.

- **Plays an hour wanted by 100 guests** in the zone, with all of today's stalls there: 4 for families (was 1.6), 4.3 for adults (1.6), 1.8 for seniors (0.7) and 7.9 for teens (3). Set last, to land the sizes.
- **By the hour,** times 1.5 at 18:00 (was 1.4), 1.8 at 19:00 (1.6), 2 at 20:00 and 21:00 (1.7) and 1.6 at 22:00 (1.5). The hours before are as they were. A busier evening is what lets a stall be full on a Saturday night and have room on a Tuesday morning.
- **Guests who try another stall:** 0.5 of those who found one full.

## 4. What comes of it

The balanced manager on standard, first season, the mean of 1,000 seeds.

| | Run-down fair, before | Now | Today's fair, before | Now |
|---|---|---|---|---|
| Plays | 9,500 | 26,600 | 33,800 | 81,300 |
| Plays for every 100 guests | 1.6 | 4.5 | 3.2 | 7.8 |
| Sales | $39,400 | $108,000 | $141,100 | $319,800 |
| **The fair's share** | $13,800 | **$37,800** | $49,400 | **$111,900** |
| Lowest and highest season | $4,800 to $17,300 | $13,300 to $46,700 | $17,300 to $61,500 | $41,900 to $134,400 |
| **Open hours a stall is full** | 0% | **9.5%** | 0.8% | **25.3%** |

**How each kind fills:**

| Kind | Run-down fair, full | Today's fair, full | Wanted there and lost, today's | On a dry Saturday at today's, half of the time first full by |
|---|---|---|---|---|
| bottles | 15.3% | **41.0%** | 19.6% | 14:00 |
| pony-dash | 15.5% | 32.8% | 14.9% | 16:00 |
| water-race | 14.1% | 27.4% | 21.9% | 17:00 |
| duck-pond | 3.2% | 25.0% | 6.8% | 17:00 |
| balloons | 8.7% | 24.1% | 17.2% | 18:00 |
| prize-patch | not there | 20.4% | 7.5% | 18:00 |
| three-games | not there | 19.5% | 6.1% | 18:00 |
| star-toss | never | **8.1%** | 0.4% | 18:00 |

- **Fullest stall:** the bottles by the children's rides, 53% of its open hours. **Least full** at today's fair: the star toss there, 3.9%.
- **On a Saturday at today's fair** about 10 or 11 of the 13 stalls are full in each hour from 18:00 to 21:59, rainy ones counted in. On a dry one 12.9 are full for two hours or more.
- **On the Tuesday** none is full before 13:00. From 18:00 about 7 or 8 are.
- **The two balloon stalls** are the only two of a kind in one zone. The one in the front row sells $30,900 and the one behind the food stands $26,200. That is 18% more on average, and from 16% to 33% in single seasons.
- **Every stall now earns the carnival money.** Two cost it a little before.

## 5. The aims

| | Aim | Measured | |
|---|---|---|---|
| F1 (176a) | Full in 8% to 25% of open hours, run-down fair | 9.5% | hit |
| F1 (176b) | 15% to 35%, today's | 25.3% | hit |
| F1 (177a) | No stall over 60% | 15.5% and 53.2% | hit |
| F1 (177b) | None under 3% at today's | 3.9% | hit |
| F2 (178) | Saturday 18:00 to 22:00, at least half the stalls full in two hours or more | 10.7 of 13 on average. Half or more on 82.7% of Saturdays, and on 99.9% of the dry ones | hit |
| F2 (179) | Tuesday before noon, at most one full | none on 1,000 Tuesdays | hit |
| F3 (180) | Two of a kind in one zone 10% to 60% apart, in 95% of seasons | 18.2%, inside in 100% | hit |
| F3 (181) | More foot traffic, more plays wanted, kind for kind | 5 of 5 pairs | hit |
| F4 (182a) | $25,000 to $40,000, run-down fair | $37,800 | hit |
| F4 (182b) | $90,000 to $140,000, today's | $111,900 | hit |
| F4 (182c) | No stall over a quarter of all game sales | 24.0% and 12.2% | hit |
| F5 (183) | The books add up | 1,466 seasons of all managers, levels and fairs, no gap of half a cent | hit |
| F6 (184) | Nothing else moves in a first season | 0 of 30 groups changed, twenty seeds each | hit |
| F7 (185) | With the rule off nothing moves | 0 of 30 groups changed | hit |
| F8 | The older goals again | below | **one goal lost** |

Two are close: the busiest stall of the run-down fair, the duck pond, has 24.0% of all game sales where a quarter is the most, and the run-down fair's stalls are full in 9.5% of their hours where 8% is the least.

**F8. One older goal went from hit to missed: hard is now too easy at the run-down fair.** The lender ends the balanced manager's run in 17.1% of runs within ten seasons, where the goal is 20% to 30% (row 142) and Addendum 14 left it at 20.4%. The fair simply has more money. No level number was changed: a later job tunes the levels.

The goals of table 116 were measured again on the same 1,000 seeds, and all 41 are in table 126, old beside new. **34 are hit, where 35 were.** Row 142 is the only one that turned. In 19 of them a figure moved by more than a tenth of its value. The ones that matter:

| Goal | Addendum 14 | Now |
|---|---|---|
| **142. Hard, run-down fair: the lender ends the balanced manager's run, ten seasons** | 20.4%, hit | **17.1%, missed** |
| 151. The same on hard against standard | 20.4% against 6.5% | 17.1% against 5.1%, still hit |
| 149. On easy he ends the default settings' run, and on standard | 17.0% and 46.5% | 11.0% and 39.5% |
| 155. The first season on hard, run-down fair | $110,000 | $134,000 |
| 155. Its loan payment is made (85% is asked for) | 80.3%, missed | 82.2%, still missed |
| 156. Today's fair on hard, six seasons | $2.83M | $3.19M |
| 156. The lender ends the run at today's fair, standard and hard | 16.9% and 48.3% | 14.2% and 44.9% |
| 156. Today's fair reaches the next fair, standard and hard | 51.1% and 9.4% | 56.7% and 13.0% |
| 171. Hard, a price a tenth over the worth (at least $5,000 less is asked for) | $1,000 and $2,000 less, missed | $2,000 and $3,000 less, still missed |

## 6. What moved in Addendum 14

Its tables and target rows were made again. Tables 110 (which stalls a carnival brings) and 115 (shows called off) came out the same, and so did every table before Addendum 14.

- **Table 109:** the numbers of the kinds, as in section 3.
- **Tables 111 to 114:** plays, sales, books and full hours. Section 4 has the totals, and tables 119 and 125 have every stall before and now.
- **Table 116:** the "now" columns, as under F8.

| Row | Its goal | Before | Now |
|---|---|---|---|
| 172a | $10,000 to $15,000, run-down fair | $13,800, hit | $37,800, **missed on purpose** |
| 172b | $45,000 to $60,000, today's | $49,400, hit | $111,900, **missed on purpose** |
| 172c | No stall over a quarter of the sales | 21.2% and 10.5%, hit | 24.0% and 12.2%, hit |
| 172d | No stall full over a third of its hours | 0% and 10.6%, hit | 15.5% and 53.2%, **missed on purpose** |
| 173 | The books add up | 1,453 seasons, hit | 1,466 seasons, hit |
| 174, 175 | Nothing else moves | hit | the same figures, hit |

The three missed rows ask for the quiet stalls that the designer did not want. They keep their old goals and are listed as known misses, and rows 182a, 182b and 177a ask for the new sizes in their place.

## 7. For the designer

1. **Is this full enough?** On a dry Saturday night nearly every stall at today's fair is full from 18:00 on. At the run-down fair four or five of its six are.
2. **The fair earns $24,000 more in a first season at the run-down fair and $63,000 more at today's.** That makes hard too easy at the run-down fair (row 142). Either the level numbers are tuned again, which is the next job, or the fair's share of game sales comes down from 35%.
3. **Is one player in two right for those who try another stall?** With none, more plays are lost. With all of them, the quiet stalls fill up as well, and stalls differ less.
4. **A round of the two races now takes eight minutes,** because the lanes stay as the page draws them. If that sounds slow, the page could draw fewer lanes.
5. **Should the player get a say in where stalls stand?** Foot traffic now makes a place worth something: the same balloons sell $4,700 more in a season in the front row. Moving a stall, or clearing the food stands in front of a row, could become a choice.
