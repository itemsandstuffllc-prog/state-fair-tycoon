# Addendum 16: restrooms and shade that count at today's fair

Status: built into the balance simulation on December 31, 2026, and measured. The tables are in Part 16 of `sim/results/REPORT.md`, and the rules are in the last section of `sim/SPEC.md`.

**Two warnings first.**

1. **The rule costs today's fair 8% of its first season, not under 3%.** The balanced manager ends it with $1,170,000 where it was $1,274,000. No plan that keeps guests from going home comes under 3% by the rules of the run-down fair: see section 4.
2. **Today's fair gets a good deal harder over the years.** On standard the lender ends 29% of his runs within ten seasons, where it was 17%, and on hard 68%, where it was 48%. No goal of the levels went from hit to missed, because none of them speaks of that.

**Corrected on December 31, 2026, later the same day.** The designer answered the first question of section 8 with yes: set today's fair right for what it already had, before restrooms and shade go into the game. So its usual 46 attendants now come out of the payroll it has (`todaysGrounds.onPayroll`), and its score starts 1.2 points higher (`todaysGrounds.startsAt`), as much as the new lines and the shade take. The branch also has the game stalls of Addendum 15 now, which raise the money in both columns. The balanced manager at today's fair, the mean of 1,000 seeds over ten seasons:

| | Easy | Standard | Hard |
|---|---|---|---|
| First season without the rule | $1,416,000 | $1,337,000 | $1,088,000 |
| With it, corrected | $1,358,000, 4.1% less | $1,282,000, 4.1% less | $1,036,000, 4.8% less |
| Six seasons, without and with | $7.38M, $6.99M | $6.19M, $5.83M | $3.19M, $2.90M |
| Lender ends the run, without and with | 6.5%, 7.8% | 14.2%, 16.6% | 44.9%, 48.7% |
| Loan paid by season six, without and with | 94.6%, 93.7% | 90.9%, 89.3% | 68.2%, 65.6% |
| Next fair within ten, without and with | 70.8%, 66.4% | 56.7%, 51.6% | 13.0%, 10.1% |

The aim of under 3% for the first season is still missed. What is left is the rent of his 45 portable units, about $28,000, and what guests spend less while they rest in the shade, about $24,000. Of the 26 older goals that speak of today's fair 22 are hit, the same ones as without the rule. The greedy manager, who pays no attendants, now ends his first season $26,500 better off than without the rule, because the wages he saves were counted before.

**The two warnings above and the money in the sections below are from before the correction,** and tell why it was made. What holds now is in Part 16 of `sim/results/REPORT.md` and in tables 127 to 136, all measured again with the correction.

## Where it comes from

The game has two fairs to start from. At the run-down fair restrooms and shade count. At today's fair the simulation left both out, so nobody ever waited for a restroom there, and the Comfort tab offered only cooling. The designer was asked on December 31, 2026: "Should restrooms and shade count at today's fair too? The Comfort tab only offers cooling there." He answered:

> "Yes"

It is one new rule, `todaysGrounds`, in the game's rules after `games`. It is off in every older run, and every older table came out the same. **Every number below is a design choice,** which the designer can change. They are in `todaysGrounds` in `sim/src/tunables.ts`.

## 1. The rule

With it, a fair that starts as today's has its restrooms and its shade counted, **by the same rules and numbers as the run-down fair**. Guests need restrooms, walk to the next zone when theirs are full, wait up to 12 minutes, and then some go home. Buildings get dirty with use and attendants clean them. On a hot day guests rest in the shade, feel the heat less and spend less while they rest.

The chairlift, the butter display and the dairy counter stay as they were. Nothing changes at the run-down fair.

Two things follow by themselves. A restroom without water in opening week, or one damaged overnight, now makes lines at today's fair too. And trees can be planted there in winter.

## 2. What today's fair has

| Zone | Restroom buildings, all open | At the run-down fair | Depth of shade, 0 to 1 | Shaded places | At the run-down fair |
|---|---|---|---|---|---|
| Gate Plaza | 3 | 2 | 0.35 | 700 | 700 |
| Food Row | 0 | 0 | 0.25 | 500 | 500 |
| Midway | 0 | 0 | 0.2 | 300 | 300 |
| Kiddieland and Park | 3 | 2 | 0.9 | 4,500 | 2,250 |
| Barns and Exhibits | 15 | 10 | indoors | | |
| Concert Hall | 2 | 1 | indoors | | |
| **In all** | **23** | **15** | | **6,000** | **3,750** |

- **Buildings.** Switching the part on gave today's fair all 23, and that is right for a fair that does well. `shut` says so by zone, and is where to change it.
- **Their state.** A building has none of its own that lasts. Each starts the day clean, and use and attendants do the rest. So good repair here means that none is shut.
- **Shade.** The numbers were set for today's fair in the first place, and the run-down one has half the park's places. So they stay as they are.
- **Food Row and the Midway have no building.** That is how the 23 of the map fall into the six zones, at both fairs. It is why the longest waits are there.

## 3. The managers

No manager had a plan for restrooms before, at either fair. They all had a full crew of attendants every day and no units.

| Manager | Portable units | Attendants, weekdays and weekends | Trees | Units and wages, a season |
|---|---|---|---|---|
| Balanced, and no security | 45: 20 on Food Row, 20 on the Midway, 5 in Kiddieland | 46 and 55 | Food Row, Gate Plaza, Midway, one each winter | $81,200 |
| Cautious | 10: 5 on Food Row, 5 on the Midway | 46 and 46 | none | $56,600 |
| Greedy | none | none | none | $0 |
| Default settings | none | 46 and 46, as they always had | none | $49,900 |

46 attendants are a full crew for 23 buildings.

- **Balanced.** 40 units bring the guests who go home to 1 in 206, and 45 to 1 in 220. Where the units stand matters little, because full zones send their guests to the next one, so they stand where no building does. Nine more attendants at weekends are the cheapest points there are: 0.5 points for $3,300. With 55 on weekdays too he would be $0.1M better off after six seasons and $6,000 worse off after the first. The trees bring him next to nothing in six seasons, and he plants them for the years after.
- **Cautious.** Thrifty, but not foolish. With 37 attendants on weekdays he would save $7,000 a season and end about $0.3M behind over six.
- **Greedy.** He pays for none of it, as he pays for no officers.

**Tried for the balanced manager** (200 seeds, six seasons on standard, table 135):

| Plan | First season | Gone home | Six seasons | Lender ends it |
|---|---|---|---|---|
| Nothing at all | $1,324,000 | 1 in 122 | $2.19M | 35.5% |
| 23 attendants and his units | $1,272,000 | 1 in 219 | $2.89M | 29.5% |
| 46 and no units | $1,275,000 | 1 in 122 | $4.09M | 20.5% |
| 46 and his units | $1,247,000 | 1 in 219 | $4.04M | 19.5% |
| 55 every day and his units | $1,237,000 | 1 in 219 | $4.46M | 19.5% |
| **His own** | **$1,243,000** | **1 in 219** | **$4.35M** | **20.0%** |
| His own with 100 units | $1,211,000 | 1 in 516 | $4.22M | 19.5% |

**The attendants are what counts.** Without them the first season looks better, and six seasons bring half as much.

## 4. What it costs, and why it cannot be under 3%

First season on standard, the mean of 1,000 seeds:

| What counts and what he does | Against the fair without the rule | Gone home | Satisfaction |
|---|---|---|---|
| Only the shade | -$23,600, 1.9% | none | 72.4 |
| Both, no units and no attendants | -$25,000, 2.0% | 1 in 123 | 67.4 |
| Both, 40 units and no attendants | -$47,900, **3.8%** | 1 in 206 | 67.8 |
| Both, his attendants and no units | -$78,200, 6.1% | 1 in 123 | 71.1 |
| **His own plan** | **-$104,400, 8.2%** | **1 in 220** | **71.2** |

Without the rule his guests score 72.3.

- **The shade costs $24,000,** because a guest who rests in it spends 65% of what the others do.
- **The attendants cost $53,000.** They pay it back through the fair's name in later seasons and not in the first.
- **The units cost $28,000.** They keep about 3,700 guests a season from going home.

The aim asks for under 3% and for fewer than 1 guest in 200 going home. Those two alone need the 40 units, and that is 3.8% before one attendant is paid.

Behind this is that **today's fair was tuned before restrooms and shade counted.** Its payroll of 800 and its food sales were set to real figures, and a real fair has attendants and shade already. So the rule most likely counts them a second time. And both new lines of the score can only take points off, so a fair that was right at 72.3 is now 1.1 points lower.

## 5. What comes of it

**The waits.** The longest hour of a day in minutes, his plan and then no units and no attendants:

| Zone | Monday to Friday | Weekends | The two Saturdays |
|---|---|---|---|
| Gate Plaza | 0.5, 0.6 | 5.7, 6.2 | 8.9, 9.1 |
| Food Row | 3.4, 5.8 | 11.3, 12.7 | 12.5, 13.1 |
| Midway | 3.6, 6.1 | 11.4, 12.6 | 12.6, 13.1 |
| Kiddieland and Park | 1.2, 2.4 | 9.0, 10.4 | 11.1, 11.8 |
| Barns and Exhibits | 0, 0 | 0, 0 | 0, 0 |
| Concert Hall | 2.7, 4.0 | 8.7, 9.2 | 12.0, 12.0 |

Even with his plan the busiest hour of a Saturday is close to as long as anybody will wait. On those evenings the whole fair is short of restrooms, and 45 units add only a tenth to what the buildings can serve.

**A hot Saturday,** with the shade today's fair has and with none:

| | Points for the heat | Satisfaction | Leave for the heat | The day's money |
|---|---|---|---|---|
| With his cooling stations | -1.98 against -2.00 | 70.85 against 70.88 | 2,622 against 2,665 | $1,080,000 against $1,094,000 |
| With no cooling station | -5.68 against -6.00 | 67.88 against 67.72 | 7,733 against 8,557 | $1,070,000 against $1,081,000 |

**The shade does little at today's fair,** and beside cooling stations nothing that counts: guests on their way to it make the lines for food and restrooms as much longer as it takes off the heat.

**The managers,** first season on standard:

| Manager | Longest wait at weekends | Gone home | State of the buildings | Satisfaction, before and now | First season, before and now |
|---|---|---|---|---|---|
| Balanced | 11.4 minutes | 4,759, 1 in 220 | 93% | 72.3, 71.2 | $1,274,000, $1,170,000 |
| Cautious | 11.8 | 4,920, 1 in 208 | 82% | 74.0, 72.4 | $484,000, $403,000 |
| Greedy | 10.3 | 2,577, 1 in 350 | 11% | 50.3, 45.7 | $1,983,000, $1,960,000 |
| No security | 10.1 | 4,004, 1 in 249 | 93% | 64.5, 63.4 | $227,000, $149,000 |
| Default settings | 12.1 | 6,242, 1 in 164 | 81% | 73.5, 71.9 | $497,000, $430,000 |

Fewer guests of the greedy manager go home because he has fewer guests. What he saves shows in the state of his buildings.

**Six seasons on standard,** 200 seeds, before and now:

| Manager | Money | The fair's name | Visitors in season six | Lender ends it |
|---|---|---|---|---|
| Balanced | $5.91M, $4.35M | 100.3%, 98.9% | 1,011,000, 996,000 | 11.5%, 20.0% |
| Cautious | $2.51M, $1.09M | 101.4%, 99.6% | 1,017,000, 998,000 | 36.5%, 55.5% |
| Greedy | -$11.44M, -$11.53M | 80.0%, 80.0% | no run gets there | 100%, 100% |
| No security | -$3.78M, -$3.99M | 81.8%, 81.6% | no run gets there | 100%, 100% |
| Default settings | $2.12M, $0.86M | 100.0%, 98.6% | 1,012,000, 990,000 | 39.5%, 61.5% |

## 6. The aims

| | Aim | Measured | |
|---|---|---|---|
| T1 (186a) | The first season's money within 3%, standard and easy | -8.2% and -8.0% | **missed** |
| T1 (186b) | Visitors within 2% | 0.0% on both | hit |
| T2 (187) | Fewer than 1 guest in 200 goes home over the lines | 1 in 220 | hit |
| T3 (188a) | With no units and no attendants the Saturdays have waits that guests notice, and are visibly worse | 13.1 minutes, 2,905 gone home a day against 1,935, 3.9 points less | hit |
| T3 (188b) | A hot day is better with the shade, with his cooling stations | 0.03 points worse | **missed** |
| T3 (188c) | The same with no cooling station | 0.16 points better | hit |
| T4 (189) | The managers come out in character | $81,000, $57,000 and nothing spent, 1.3, 1.7 and 4.7 points lost | hit |
| T5 (190) | Six seasons, measured only | $4.35M against $5.91M, name 98.9% against 100.3%, visitors 996,000 against 1,011,000 | no goal |
| T6 (191) | With the rule off nothing moves | 0 of 30 groups of runs changed | hit |
| T6 (192) | The run-down fair is what it was under the rule | 0 of 600 runs changed, 2,797 seasons | hit |
| T7 | The older goals that speak of today's fair | below | |

**T7. The goals of Addenda 12 and 13 again,** 1,000 seeds. 26 of the 41 speak of today's fair. They are in table 136, old and new side by side. The run-down fair's numbers in them are those of Addendum 14, because nothing moves there. **None went from hit to missed or the other way.** No level number was changed. What moved, for the balanced manager at today's fair over ten seasons:

| | Easy | Standard | Hard |
|---|---|---|---|
| First season | $1,354,000, now $1,246,000 | $1,274,000, now $1,170,000 | $1,026,000, now $924,000 |
| Six seasons | $6.99M, now $5.35M | $5.79M, now $4.26M | $2.83M, now $1.61M |
| Lender ends the run | 7.3%, now 15.3% | 16.9%, now 29.0% | 48.3%, now **67.7%** |
| Loan paid by season six | 93.6%, now 88.0% | 89.2%, now 81.5% | 64.9%, now 48.5% |
| Next fair within ten | 66.2%, now 42.9% | 51.1%, now 25.7% | 9.4%, now **1.8%** |

On easy the lender now ends 51% of the cautious manager's runs, where it was 28%, and 51% of those with the default settings, where it was 32%.

## 7. What the page needs

**Done on January 1, 2027** (item 142 of the concept). The Staff tab needed a change too: its "Everyone else" counted the 46 attendants.

- **The Comfort tab follows by itself.** It reads whether a fair counts its restrooms and its shade, so at today's fair it shows the table of restrooms with the buildings, the waits and the units by zone, the attendants, the shaded places, and the rent and wages. "The game counts no restroom lines here" is gone.
- **The house rules line** needs a sentence for `todaysGrounds`. When it has one, the name belongs in the type `BalanceSwitch`, and `TODAYS_GROUNDS_RULE` in `sim/src/core/balance.ts` can become a plain string.
- **A plan saved for today's fair** keeps its units and attendants now, where they were dropped before.

## 8. For the designer

1. **Is it right that today's fair gets harder?** The rule takes about $100,000 from a first season and $1.6M from six. If not, the cleanest way is to set today's fair right again for what it already had: pay for its usual 46 attendants out of the payroll it has, which would give back $50,000 a season, and lift its starting score by about a point, for the points the two new lines take. Neither is built or measured.
2. **Hard at today's fair is very hard now.** The lender ends 68% of runs, and 2% reach the next fair. You wanted about one in four ended at the run-down fair, which holds. Should today's fair have a goal of its own?
3. **Should shade cost money?** A guest who rests spends 65% of what others do. At today's fair that is $24,000 a season for next to nothing in return. The number is shared with the run-down fair, so changing it moves that one too.
4. **Should Food Row and the Midway have restroom buildings?** They have none at either fair, and the longest lines. A new one costs $150,000 and serves as many guests as 22 units, which rent for about $14,000 a season.
5. **Are waits of 12 minutes on a Saturday evening right for a fair that does well?** 100 units bring the guests who go home down to 1 in 516, and cost $32,000 more in the first season.
