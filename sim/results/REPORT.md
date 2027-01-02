# State Fair Tycoon balance report: Ohio, model v0

Written by `npm run experiments` from 1,000 seeds per distribution. Longer side tests use 300 to 600 seeds. Every table is also a CSV in this folder. With 1,000 seeds, a percentage near 50% carries about 1.6 points of sampling error and one near 20% about 1.3.

The report has seventeen parts. Part 1 is the spec and Addendum 1, run in the `today` start with every later system neutral. Parts 2 to 17 are Addenda 2 to 17, each with its own targets tables.

| part | targets | checks hit |
|---|---|---|
| 1. Spec and Addendum 1 | 1 to 14 | 34 of 34 |
| 2. Growth: run-down start, grades, variety, halls, own stands, sponsors | 15 to 24 | 27 of 27 |
| 3. Food deal day and closing show | 25 to 33 | 18 of 18 |
| 4. Themed days | 34 to 44 | 17 of 17 |
| 5. Hourly steps, ride lines, vendor mood and concert acts | 45 to 58 | 24 of 24 |
| 6. Restrooms, chairlift crews, butter display, dairy counter and shade | 59 to 70 | 12 of 12 |
| 7. Balance fixes as switches | 71 to 78 | 10 of 13 |
| 8. Things to buy, giving back and the next fair | 79 to 88 | 7 of 12 |
| 9. Opening Wednesday as a shakedown day | 89 to 97 | 7 of 9 |
| 10. Charging more than the fair is worth | 98 to 103 | 15 of 16 |
| 11. The nights after closing, and the rules about teens | 104 to 112 | 17 of 17 |
| 12. Three difficulty levels | 113 to 134 | 25 of 28 |
| 13. Theme days that pay their way, and managers with a calendar | 135 to 171 | 35 of 41 |
| 14. Game stalls with books of their own | 172 to 175 | 4 of 7 |
| 15. Game stalls that get full, and differ by where they stand | 176 to 185 | 14 of 14 |
| 16. Restrooms and shade at today's fair | 186 to 192 | 8 of 10 |
| 17. Overcharging and hard that bite again | 193 to 200 | 11 of 11 |

Dollar figures come from the model. Only the "real anchor" column and the constants marked ANCHOR in `src/tunables.ts` are real-world numbers.

# Part 1. The spec and Addendum 1

## Result

34 of 34 target checks hit. The nine targets in the spec and the five in Addendum 1 are split into parts below.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 1a | Season attendance | 1,000,000 to 1,050,000 | 1,026,874 | hit |
| 1b | Fine Saturday attendance | 115,000 to 125,000 | 119,828 | hit |
| 1c | Parking cap binds on good Saturdays, not weekdays | fills on most fine Saturdays, never on Mon to Thu | 64.3% of fine Saturdays, 0.0% of weekdays | hit |
| 2a | Food spend per head | $8.50 to $9.50 | $9.09 | hit |
| 2b | Midway spend per head | $3.00 to $3.50 | $3.21 | hit |
| 2c | Gate yield per head | $6.50 to $8.00 | $7.35 | hit |
| 3a | Baseline net before loan | $0.30M to $0.60M | $0.53M | hit |
| 3b | Losing seasons | 20.0% to 35.0% | 21.6% | hit |
| 4a | Five-season net peaks at | 15% to 20% | 17.5% ($2.05M) | hit |
| 4b | 25% and above earn less than the peak | lower | 25%: -$1.88M, 30%: -$10.15M | hit |
| 4c | 10% leaves money behind but lifts reputation | less net, more reputation than 15% | -$1.10M net, +0.018 reputation | hit |
| 4d | Iconic vendors remaining at 30% after two winters | at most 7 of 14 | 1.2 of 14 | hit |
| 5a | No security, packed Saturday: serious incident | at least 60.0% | 62.1% | hit |
| 5b | No security, quiet Tuesday: serious incident | at most 20.0% | 18.5% | hit |
| 5c | Sensible coverage, packed Saturday | at most 8.0% | 0.0% | hit |
| 5d | Sensible coverage, share of expenses | 4.0% to 7.0% | 4.9% | hit |
| 6 | One park-and-ride lot by day | pays Fri to Sun, loses Mon to Thu | Mon -$12,122, Tue -$10,343, Wed -$7,319, Thu -$10,374, Fri $1,148, Sat $16,865, Sun $3,804 | hit |
| 7a | Mid-tier act (Tuesday) | near break-even on tickets, positive overall | $1,431 tickets, $26,702 overall | hit |
| 7b | Top act | loses on tickets, worth it only with spare capacity | -$34,991 tickets; overall Tue $10,022, Sat -$32,338 | hit |
| 8a | balanced pays off by year 5 | at least 70.0% | 75.9% | hit |
| 8b | baseline misses a payment | at least 40.0% | 58.8% | hit |
| 8c | greedy fired by year 4 | at least 60.0% | 100.0% | hit |
| 8d | no_security does clearly worse than balanced | much lower payoff rate | 1.0% against 75.9% | hit |
| 9a | Chaperone rule: fewer unsupervised teens | 55.0% to 65.0% | 59.5% | hit |
| 9b | Chaperone rule: evening attendance lost | 3.0% to 6.0% | 4.7% | hit |
| 9c | Chaperone rule: revenue and tension | modest cost, clear drop | 1.3% of day income; peak tension 95 to 45, serious incidents 31.9% to 0.7% | hit |
| 10a | Hot day: drinks per head against a fine day | 25.0% to 40.0% | 32.3% | hit |
| 10b | Hot day: all food per head | -2.0% to 8.0% | 1.6% | hit |
| 10c | Hot day: attendance | down about 13% | -10.0% against all other days, -15.6% against a fine Saturday | hit |
| 11 | Rain day against a fine day | outdoor stands down 25% or more, indoor up, rides sharply down | outdoor -35.1%, indoor 40.5%, rides -56.8% | hit |
| 12a | Lunch and dinner windows | at least 45% of meal sales | Tue 56.2%, Sat 52.3% | hit |
| 12b | Meal sales lost to queues | 5% to 10% Saturday, almost none weekday | Sat 6.6%, Tue 0.3% | hit |
| 13 | Cooling stations (2) | pay on hot busy days, not on mild days | hot Sat $3,257, hot Tue $1,340, mild Sat -$5,000, mild Tue -$5,000 | hit |
| 14 | Too few RV hookups | clearly lower return of established and iconic vendors | 40 hookups 80.5%, 70 hookups 93.1%, 90 hookups 96.5% | hit |

No two targets conflicted in the end. The hot day target (10c) needs a caveat: the drop is 10.0% against the average of all other days and 15.6% against a fine day. The 13% anchor sits between the two.

## What matters most

1. **Commission is a slow trap.** Raising the rate always pays in year one: $0.53M at 15%, $1.36M at 25%, $1.73M at 30%. Over five seasons the best rate is 17.5% at $2.05M. 25% loses $1.88M in total. At 30%, 1.2 of 14 iconic vendors remain after two winters.
2. **Security needs are uneven across the week.** With no night officers a packed Saturday has a 62.1% chance of a fight or panic and a quiet Tuesday 18.5%. The cheapest tested coverage is 9 officers per zone on Tuesday and 30 on Saturday, once refunds and lost reputation are counted. Placing officers by zone works better: the sensible plan stops nearly all Saturday trouble with 123 officers in all, against 180 spread evenly.
3. **The loan separates managers.** Paid off by year 5: balanced 75.9%, baseline 41.2%, cautious 36.4%, no_security 1.0%, greedy 0.0%. Greedy earns the most cash in year one and is always gone by year 4.
4. **A normal year is thin and weather decides it.** The default fair nets $0.53M on $17.49M of revenue. 21.6% of seasons lose money. With no storm day that falls to 2.4%. With two or more weekend storms it is 88.7%.

## Experiments

### Baseline season profit and loss

Receipts leaving out parking and rentals are $13.39M. Ohio's reported fair revenue was $10.5M to $11.6M in FY2024, when parking was free and the gate was $1 lower. The model runs richer than the real fair, and the reason cannot be pinned down because Ohio does not publish revenue by line.

| line | mean | p10 | p90 | per visitor | real anchor |
|---|---|---|---|---|---|
| Visitors | 1,026,874 | 931,432 | 1,094,278 | 1 | 1,025,190 (Ohio 2026) |
| Gate | 7,543,144 | 6,812,766 | 8,055,350 | 7.35 | Iowa about $10.30 a head on a $16 gate |
| Parking | 1,899,823 | 1,724,481 | 2,024,025 | 1.85 | Iowa $1.07M in all |
| Food commission | 1,428,330 | 1,248,072 | 1,566,286 | 1.39 | Ohio 15% outdoor rate on $9.2M |
| Merchandise booth rent | 487,000 | 487,000 | 487,000 | 0.47 | Ohio booth rates, booth counts assumed |
| Rain gear share | 30,033 | 0 | 72,231 | 0.03 |  |
| Midway share | 1,155,197 | 916,336 | 1,353,254 | 1.12 | 35% (Orange County contract) of $3.3M |
| Concert tickets | 2,190,010 | 2,102,979 | 2,274,145 | 2.13 | Iowa $8.33M on 132,014 seats (2025 and 2026) |
| Sponsorship | 500,000 | 500,000 | 500,000 | 0.49 | Iowa $1.83M with administration |
| Offseason rentals (net) | 2,200,000 | 2,200,000 | 2,200,000 | 2.14 | Iowa $3.14M gross |
| Camping (needs the parcel) | 0 | 0 | 0 | 0 | Iowa $1.97M |
| Vendor RV fees | 54,000 | 54,000 | 54,000 | 0.05 | Ohio $600 per run |
| Total revenue | 17,487,536 | 16,231,713 | 18,434,076 | 17.03 | Ohio agency $17.3M in FY2024, all sources |
| Seasonal wages | 867,840 | 867,840 | 867,840 | 0.85 | 800 staff at $11.30 an hour (Ohio) |
| Security | 858,125 | 858,352 | 858,352 | 0.84 | Iowa $2.6M, 5.8% of expenses |
| Sanitation | 365,375 | 346,286 | 378,856 | 0.36 |  |
| Entertainment | 2,869,000 | 2,869,000 | 2,869,000 | 2.79 | Iowa 20% of expenses |
| Park-and-ride buses | 0 | 0 | 0 | 0 |  |
| Utilities and maintenance | 3,670,155 | 3,598,574 | 3,720,709 | 3.57 | Iowa 23% of expenses |
| Marketing | 425,000 | 425,000 | 425,000 | 0.41 | Ohio about $425,000 |
| Insurance | 580,000 | 580,000 | 580,000 | 0.56 | Texas $1.87M |
| Year-round overhead | 6,790,000 | 6,790,000 | 6,790,000 | 6.61 | Ohio agency payroll less seasonal wages |
| Agriculture premiums | 480,000 | 480,000 | 480,000 | 0.47 | Minnesota 3% of expenses |
| Cooling stations | 0 | 0 | 0 | 0 |  |
| Night policies | 0 | 0 | 0 | 0 |  |
| Incident repairs and refunds | 53,814 | 0 | 109,654 | 0.05 |  |
| Parcel upkeep | 0 | 0 | 0 | 0 |  |
| Total cost | 16,959,309 | 16,864,338 | 17,029,923 | 16.52 | Ohio agency $19.4M operating in FY2024 |
| Net before loan | 528,227 | -681,708 | 1,443,922 | 0.51 | Small loss (Ohio FY2024) |
| Guest food spend | 9,336,995 | 8,149,309 | 10,258,112 | 9.09 | $9.2M, about $9 a head (Ohio 2026) |
| Guest ride spend | 3,300,564 | 2,618,102 | 3,866,439 | 3.21 | $3.3M, about $3.20 a head (Ohio 2026) |

### Attendance by day and weather

A fine Saturday averages 119,828 against the real record of 119,660. The on-site lots fill on 64.3% of them.

| day | weekday | mean | p10 | p90 | fine | normal | hot | rain | storm |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Wed | 80,076 | 71,612 | 88,767 | 87,469 | 83,579 | 73,203 | 79,727 | 41,962 |
| 2 | Thu | 73,104 | 65,922 | 81,496 | 80,155 | 76,462 | 67,109 | 72,744 | 33,371 |
| 3 | Fri | 89,765 | 80,616 | 100,004 | 98,505 | 94,196 | 82,675 | 89,660 | 45,483 |
| 4 | Sat | 109,813 | 98,703 | 121,258 | 119,460 | 115,201 | 100,919 | 109,521 | 56,428 |
| 5 | Sun | 93,724 | 83,785 | 104,251 | 102,336 | 97,481 | 85,480 | 93,019 | 49,093 |
| 6 | Mon | 67,016 | 59,612 | 75,061 | 73,754 | 70,185 | 60,814 | 66,838 | 29,182 |
| 7 | Tue | 72,865 | 65,623 | 81,413 | 79,987 | 76,521 | 67,431 | 72,777 | 33,009 |
| 8 | Wed | 77,097 | 70,093 | 85,799 | 84,513 | 81,123 | 71,515 | 77,412 | 36,607 |
| 9 | Thu | 72,972 | 65,319 | 80,906 | 79,792 | 76,293 | 67,125 | 73,117 | 36,820 |
| 10 | Fri | 90,714 | 81,537 | 100,197 | 98,544 | 94,005 | 82,750 | 89,510 | 44,347 |
| 11 | Sat | 109,637 | 98,264 | 121,232 | 120,219 | 114,892 | 100,867 | 109,524 | 53,851 |
| 12 | Sun | 90,091 | 80,119 | 101,152 | 99,306 | 94,722 | 82,311 | 90,159 | 48,827 |

### Commission rate held for five seasons (all else default, no loan)

Year one looks best at the highest rate because vendors have already signed. They judge last season in the first winter.

| rate | income yr 1 | income yr 5 | vendors back after winter 1 % | vendors yr 5 | iconic after 2 winters | iconic yr 5 | quality yr 5 | food per head yr 5 | satisfaction yr 5 | reputation after yr 5 | visitors yr 5 | net yr 1 | net yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10% | 981,241 | 988,361 | 97.8 | 134 | 15.9 | 17.6 | 0.69 | 9.32 | 75 | 1.02 | 1,032,594 | 79,577 | 160,165 | 690,663 |
| 12.5% | 1,207,433 | 1,190,195 | 97.6 | 134 | 15.2 | 16.1 | 0.69 | 9.2 | 74.3 | 1.01 | 1,018,732 | 306,641 | 217,042 | 1,304,751 |
| 15% | 1,428,330 | 1,373,018 | 97.1 | 134 | 14.3 | 14.3 | 0.68 | 9.07 | 73.5 | 1 | 1,002,504 | 528,227 | 230,512 | 1,791,791 |
| 17.5% | 1,643,636 | 1,527,422 | 96 | 134 | 12.9 | 11.8 | 0.66 | 8.88 | 72.5 | 0.99 | 981,851 | 744,762 | 169,474 | 2,047,844 |
| 20% | 1,852,791 | 1,617,108 | 93.6 | 132 | 9.8 | 7 | 0.63 | 8.55 | 71 | 0.97 | 944,399 | 954,516 | -126,675 | 1,655,177 |
| 22.5% | 2,055,411 | 1,611,927 | 89 | 124 | 7.8 | 4.3 | 0.58 | 7.97 | 68.1 | 0.94 | 892,887 | 1,158,003 | -673,044 | 717,867 |
| 25% | 2,251,042 | 1,384,164 | 80.4 | 95 | 5.2 | 1.7 | 0.52 | 6.81 | 62.7 | 0.88 | 797,923 | 1,355,320 | -1,902,602 | -1,879,026 |
| 30% | 2,619,320 | 768,325 | 47.9 | 36 | 1.2 | 0.2 | 0.43 | 4.19 | 52.5 | 0.8 | 604,415 | 1,726,203 | -4,577,761 | -10,153,822 |

### Adult gate price

A 25% rise costs 8.6% of visitors in year one. Year one rewards a higher price up to about $18. Over five seasons $13 to $14 is best, because an overpriced gate wears down reputation.

| price | visitors yr 1 | gate yr 1 | parking yr 1 | satisfaction yr 1 | net yr 1 | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|
| $9 | 1,105,353 | 5,640,624 | 2,036,662 | 72.4 | -1,136,467 | 0.99 | -6,847,393 |
| $11 | 1,065,783 | 6,636,286 | 1,968,625 | 73.1 | -258,770 | 0.99 | -2,259,010 |
| $12 | 1,046,296 | 7,101,034 | 1,934,441 | 73.4 | 146,709 | 1 | -130,385 |
| $13 | 1,026,874 | 7,543,144 | 1,899,823 | 73.7 | 528,227 | 1 | 1,791,791 |
| $14 | 1,005,046 | 7,942,228 | 1,860,307 | 71 | 860,077 | 0.97 | 1,845,880 |
| $15 | 978,279 | 8,271,437 | 1,811,138 | 68.4 | 1,105,216 | 0.93 | 1,283,509 |
| $16.25 | 938,609 | 8,578,325 | 1,737,765 | 65.1 | 1,283,111 | 0.88 | -406,466 |
| $18 | 873,687 | 8,808,596 | 1,617,569 | 61.3 | 1,297,791 | 0.82 | -3,839,699 |
| $20 | 789,661 | 8,789,263 | 1,462,001 | 61.6 | 993,216 | 0.81 | -7,516,868 |

### Parking price

$12 to $15 beats $10. Free parking brings more visitors but costs more than they are worth.

| price | visitors yr 1 | gate yr 1 | parking yr 1 | satisfaction yr 1 | net yr 1 | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|
| $0 | 1,097,403 | 8,090,898 | 0 | 72.5 | -733,153 | 0.98 | -4,931,303 |
| $5 | 1,061,890 | 7,815,092 | 980,921 | 73.2 | -73,036 | 0.99 | -1,412,104 |
| $10 | 1,026,874 | 7,543,144 | 1,899,823 | 73.7 | 528,227 | 1 | 1,791,791 |
| $12 | 1,010,463 | 7,415,693 | 2,244,208 | 72.7 | 724,877 | 0.99 | 2,208,349 |
| $15 | 976,418 | 7,151,289 | 2,711,554 | 71.4 | 882,993 | 0.97 | 2,102,131 |
| $20 | 898,139 | 6,543,363 | 3,325,682 | 69.2 | 777,864 | 0.93 | -257,137 |
| $25 | 799,985 | 5,781,072 | 3,702,786 | 67.6 | 242,853 | 0.88 | -5,004,829 |

### Park and ride: added visitors and added daily profit after bus cost

The second lot roughly breaks even on Saturday and loses on every other day.

| day | visitors, no lot | extra, 1 lot | extra, 2 lots | riders, 1 lot | profit, 1 lot | profit, 2 lots | second lot alone |
|---|---|---|---|---|---|---|---|
| Mon | 67,183 | 1,189 | 1,844 | 2,282 | -12,122 | -29,249 | -17,127 |
| Tue | 72,963 | 1,408 | 2,183 | 2,599 | -10,343 | -26,596 | -16,253 |
| Wed | 78,625 | 1,758 | 2,724 | 3,040 | -7,319 | -22,063 | -14,744 |
| Thu | 73,062 | 1,405 | 2,178 | 2,594 | -10,374 | -26,647 | -16,272 |
| Fri | 90,263 | 2,764 | 4,285 | 4,231 | 1,148 | -9,111 | -10,260 |
| Sat | 109,767 | 4,733 | 7,790 | 5,324 | 16,865 | 15,359 | -1,505 |
| Sun | 92,231 | 3,048 | 4,722 | 4,507 | 3,804 | -5,618 | -9,421 |

### Night incidents by officers per zone

| night | officers per zone | officers | vandalism % | brawl % | panic % | any serious % | peak tension | night security $ | refunds and repairs $ | lost sales $ | reputation cost $ | total cost $ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Quiet Tuesday | 0 | 0 | 13.8 | 15.6 | 2.9 | 18.5 | 72 | 0 | 25,472 | 1,074 | 48,128 | 74,675 |
| Quiet Tuesday | 3 | 18 | 7.9 | 8.4 | 1.6 | 10 | 63 | 5,940 | 13,956 | 566 | 26,262 | 46,724 |
| Quiet Tuesday | 6 | 36 | 3.7 | 4 | 0.7 | 4.7 | 53 | 11,880 | 6,395 | 218 | 12,082 | 30,574 |
| Quiet Tuesday | 9 | 54 | 1.9 | 1.8 | 0.2 | 2 | 44 | 17,820 | 2,557 | 84 | 4,727 | 25,188 |
| Quiet Tuesday | 12 | 72 | 0.8 | 0.7 | 0 | 0.7 | 35 | 23,760 | 752 | 42 | 1,336 | 25,891 |
| Quiet Tuesday | 16 | 96 | 0.3 | 0.1 | 0 | 0.1 | 26 | 31,680 | 144 | 27 | 232 | 32,083 |
| Quiet Tuesday | 20 | 120 | 0 | 0.1 | 0 | 0.1 | 19 | 39,600 | 85 | 27 | 166 | 39,877 |
| Quiet Tuesday | 25 | 150 | 0 | 0.1 | 0 | 0.1 | 13 | 49,500 | 85 | 27 | 166 | 49,777 |
| Quiet Tuesday | 30 | 180 | 0 | 0 | 0 | 0 | 8 | 59,400 | 0 | 0 | 0 | 59,400 |
| Quiet Tuesday | 40 | 240 | 0 | 0 | 0 | 0 | 6 | 79,200 | 0 | 0 | 0 | 79,200 |
| Packed Saturday | 0 | 0 | 45.1 | 51.7 | 11.7 | 62.1 | 97 | 0 | 95,749 | 14,613 | 180,520 | 290,883 |
| Packed Saturday | 3 | 18 | 42.2 | 44.8 | 10.3 | 54.7 | 97 | 5,940 | 82,372 | 12,508 | 155,341 | 256,161 |
| Packed Saturday | 6 | 36 | 38.4 | 39.9 | 8.8 | 48.6 | 97 | 11,880 | 71,440 | 10,991 | 134,468 | 228,779 |
| Packed Saturday | 9 | 54 | 35.9 | 36.3 | 7.6 | 43.9 | 96 | 17,820 | 63,367 | 9,578 | 119,250 | 210,015 |
| Packed Saturday | 12 | 72 | 32.4 | 30 | 6.9 | 36.9 | 96 | 23,760 | 54,850 | 7,781 | 103,203 | 189,595 |
| Packed Saturday | 16 | 96 | 25.6 | 22.2 | 5.3 | 27.5 | 94 | 31,680 | 41,459 | 5,599 | 77,858 | 156,596 |
| Packed Saturday | 20 | 120 | 18.9 | 17 | 4.3 | 21.3 | 92 | 39,600 | 32,452 | 4,387 | 61,005 | 137,445 |
| Packed Saturday | 25 | 150 | 8.6 | 8.4 | 2.1 | 10.5 | 88 | 49,500 | 15,804 | 2,498 | 29,730 | 97,532 |
| Packed Saturday | 30 | 180 | 3.1 | 3 | 0.6 | 3.6 | 83 | 59,400 | 5,134 | 1,143 | 9,630 | 75,307 |
| Packed Saturday | 40 | 240 | 0 | 0 | 0 | 0 | 70 | 79,200 | 0 | 0 | 0 | 79,200 |

Same number in every zone, five night hours. Reputation cost is one season of lost visitors at the default margin.

### Season security plans

The sensible plan spends slightly less than the flat default and moves officers from quiet nights to busy ones. "No officers" also removes the daytime patrol, which is why its Tuesday risk is higher than target 5b. That target counts night officers only. With no patrols at all, a quiet Tuesday goes over the 20% limit.

| plan | cost | % of expenses | Tuesday serious % | Saturday serious % | serious incidents per season | reputation lost | net yr 1 |
|---|---|---|---|---|---|---|---|
| No officers | 220,000 | 1.3 | 32.7 | 72 | 4.56 | 0.11 | 78,862 |
| Default, same every night | 858,125 | 5.1 | 0 | 8.9 | 0.14 | 0.004 | 528,227 |
| Sensible, weighted to busy nights | 823,133 | 4.9 | 0.4 | 0 | 0.06 | 0.002 | 581,285 |

### Night policies on a packed Saturday with 55% of default night officers

The chaperone rule does the most. With nights otherwise safe it cuts evening attendance 4.7% and day income 1.3%. Detectors lower serious incidents but cost more than they save at this fair. The late teen activity turns nobody away and earns back its cost when security is thin. These five-season gains apply only to a fair that is short of officers.

| policy | season cost $ | peak tension | serious incident % | unsupervised teens % | evening crowd % | day income % | complaints | five-season net change $ |
|---|---|---|---|---|---|---|---|---|
| No policy | 0 | 95 | 31.9 | 0 | 0 | 0 | 0 | 0 |
| Better lighting | 25,000 | 94 | 31.1 | 0 | 0 | 0 | 0 | 3,068 |
| Cameras | 45,000 | 92 | 27.4 | 0.4 | 0.4 | 0.08 | 0 | 297,022 |
| Late teen activity | 60,000 | 89 | 23.5 | -21.4 | 0.7 | 0.17 | 0 | 787,347 |
| Beer stops at 20:00 | 0 | 93 | 29.5 | 0.2 | 0.1 | -0.05 | 0 | 217,319 |
| Bag checks and detectors | 190,000 | 95 | 20.6 | 0.9 | 0.9 | 0.16 | 22 | -738,992 |
| Chaperone rule after 18:00 | 45,000 | 45 | 0.7 | -58.7 | -2.9 | -0.85 | 63 | 751,651 |
| Close at 22:00 | 0 | 94 | 25.8 | -13.4 | -12.8 | -0.71 | 31 | -128,553 |
| Chaperone, detectors and lights | 260,000 | 43 | 0.1 | -58.7 | -2.9 | -0.84 | 84 | -758,950 |

### Weekday promotions

Both promotions raise attendance and lose money on the day. A senior day costs more because seniors who would have paid come free.

| day | visitors | seniors | gate $ | food sales $ | food and rides per head | satisfaction | change in day profit $ |
|---|---|---|---|---|---|---|---|
| Normal Tuesday | 76,595 | 7,997 | 551,558 | 725,963 | 13.09 | 76.5 | 0 |
| Senior day, seniors free | 83,850 | 13,952 | 503,004 | 769,769 | 12.52 | 77.9 | -33,995 |
| Free entry 9:00 to 12:00 | 83,021 | 8,817 | 514,842 | 796,720 | 13.28 | 77.7 | -10,054 |
| Both | 91,010 | 15,387 | 448,987 | 845,403 | 12.69 | 76.9 | -59,777 |

### Concert tiers against no concert that day

Tickets alone never explain a concert. The mid act earns through companions who pay the gate. On a packed Saturday a top act pushes out paying visitors who cannot park.

| day | act | tickets | ticket profit $ | extra visitors | satisfaction change | total effect on the day $ |
|---|---|---|---|---|---|---|
| Tuesday | local | 3,009 | -1,810 | 3,419 | 1.3 | 10,666 |
| Tuesday | mid | 5,568 | 1,431 | 6,332 | 2.6 | 26,702 |
| Tuesday | top | 9,643 | -34,991 | 10,954 | 3.7 | 10,022 |
| Friday | local | 3,020 | -1,595 | 3,443 | 1.5 | 10,680 |
| Friday | mid | 5,587 | 2,149 | 6,378 | 2.5 | 27,163 |
| Friday | top | 9,686 | -32,585 | 11,040 | 3.4 | 11,571 |
| Packed Saturday | local | 3,015 | -1,704 | 3,186 | 1.5 | 14,173 |
| Packed Saturday | mid | 5,577 | 1,785 | 5,440 | 1.6 | 15,801 |
| Packed Saturday | top | 9,668 | -33,565 | 8,174 | 1.4 | -32,338 |

### Season outcome by weather

| seasons | count | visitors | net | p10 | p90 | losing year % |
|---|---|---|---|---|---|---|
| All seasons | 1,000 | 1,026,874 | 528,227 | -681,708 | 1,443,922 | 21.6 |
| Kind summer | 269 | 1,065,502 | 1,048,299 | 499,091 | 1,625,048 | 4.8 |
| Typical summer | 485 | 1,034,333 | 627,859 | -230,196 | 1,389,570 | 13.8 |
| Rough summer | 246 | 969,927 | -236,897 | -1,487,983 | 793,604 | 55.3 |
| No storm days | 634 | 1,063,767 | 989,696 | 424,744 | 1,546,627 | 2.4 |
| Weekday storms only | 186 | 983,501 | -20,856 | -897,211 | 708,502 | 40.9 |
| One weekend storm | 127 | 963,043 | -274,026 | -1,281,661 | 600,835 | 61.4 |
| Two or more weekend storms | 53 | 890,715 | -1,142,631 | -2,200,288 | 39,374 | 88.7 |

### Loan outcomes by manager, % of runs

A payment missed after the loan is cleared counts under "back in debt". Any loan paid early is the balanced or no_security manager using spare cash.

| manager | paid by yr 3 | yr 4 | yr 5 | yr 6 | yr 8 | paid by yr 5 with no miss | missed a payment in 5 yrs | back in debt after payoff | fired by yr 3 | yr 4 | yr 5 | yr 8 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | 0 | 0 | 41.2 | 47.8 | 49.4 | 41.2 | 58.8 | 5.5 | 24.4 | 35.2 | 43.6 | 53.4 |
| cautious | 0 | 0 | 36.4 | 44.3 | 46.1 | 36.4 | 63.6 | 8.3 | 28.2 | 39.4 | 46.9 | 57.4 |
| balanced | 59.5 | 68.5 | 75.9 | 78.5 | 78.8 | 72.7 | 27.3 | 18.2 | 11.5 | 17.2 | 22.3 | 30.8 |
| greedy | 0 | 0 | 0 | 0 | 0 | 0 | 100 | 0 | 88.2 | 100 | 100 | 100 |
| no_security | 1 | 1 | 1 | 1 | 1 | 1 | 99 | 1 | 79.4 | 98.7 | 100 | 100 |

### Median cash after the winter, runs still going

Zero means the shortfall was rolled into the loan. Blank means fewer than 2% of runs were still going.

| manager | yr 1 | yr 2 | yr 3 | yr 4 | yr 5 | yr 6 | yr 7 | yr 8 | parcels at end |
|---|---|---|---|---|---|---|---|---|---|
| baseline | 804,289 | 897,538 | 1,046,994 | 1,300,512 | 1,445,615 | 2,013,746 | 2,478,476 | 2,741,831 | 0 |
| cautious | 715,549 | 763,837 | 912,295 | 1,093,650 | 1,117,491 | 1,403,926 | 1,485,797 | 1,521,144 | 0.7 |
| balanced | 1,262,725 | 1,009,742 | 1,083,612 | 1,183,327 | 1,247,963 | 1,391,136 | 1,482,736 | 1,603,061 | 2.6 |
| greedy | 2,406,058 | 0 | 0 |  |  |  |  |  | 0 |
| no_security | 853,947 | 0 | 0 |  |  |  |  |  | 0 |

### Parcels at default settings

| parcel | effect | price $ | upkeep $ | build years | added yearly profit $ | payback years |
|---|---|---|---|---|---|---|
| Armory Lot | More on-site parking | 180,000 | 6,000 | 0 | 9,038 | 19.9 |
| Bluebell Campground | Camping income | 1,350,000 | 45,000 | 1 | 343,940 | 4.9 |
| North Shuttle Lot | Park-and-ride buses cost less and carry more | 260,000 | 12,000 | 0 | 29,116 | 8.9 |
| South Midway | More rides and Midway room, busier nights | 1,600,000 | 90,000 | 1 | 524,984 | 4 |
| Firefly Food Frontage | Sixteen more prime food lots | 900,000 | 40,000 | 1 | 273,662 | 4.3 |
| Grandstand Field | Bigger concert crowds | 2,400,000 | 120,000 | 1 | 486,214 | 5.9 |
| Discovery Farm | Family draw and happier guests | 1,100,000 | 60,000 | 1 | 330,561 | 4.3 |
| Vendor Village | Forty more RV hookups, better applicants, vendor lot moves off guest parking | 350,000 | 14,000 | 0 | 36,900 | 9.5 |

Added yearly profit is after upkeep, averaged over five open seasons. Payback includes the build year. The shuttle lot is measured with weekend buses running.

### What sells in each kind of weather

Storm rows include the hours lost to closure.

| day | weather | visitors | drinks per head | meals per head | snacks per head | all food per head | sales per outdoor stand | sales per indoor stand | ride sales | rain gear |
|---|---|---|---|---|---|---|---|---|---|---|
| Tuesday | fine | 80,113 | 2.58 | 4.38 | 2.55 | 9.51 | 5,679 | 5,732 | 289,527 | 0 |
| Tuesday | normal | 76,595 | 2.52 | 4.4 | 2.55 | 9.48 | 5,414 | 5,450 | 276,757 | 0 |
| Tuesday | hot | 67,391 | 3.4 | 3.84 | 2.23 | 9.47 | 4,685 | 5,424 | 200,949 | 0 |
| Tuesday | rain | 73,077 | 1.65 | 3.76 | 2.03 | 7.43 | 3,562 | 8,271 | 123,171 | 58,461 |
| Tuesday | storm | 34,629 | 1.24 | 2.55 | 1.43 | 5.22 | 1,305 | 3,007 | 55,423 | 24,240 |
| Saturday | fine | 119,759 | 2.57 | 4.11 | 2.54 | 9.22 | 8,203 | 8,569 | 429,758 | 0 |
| Saturday | normal | 115,250 | 2.52 | 4.16 | 2.55 | 9.23 | 7,903 | 8,203 | 415,242 | 0 |
| Saturday | hot | 101,078 | 3.39 | 3.75 | 2.23 | 9.37 | 6,941 | 8,139 | 301,682 | 0 |
| Saturday | rain | 109,882 | 1.65 | 3.68 | 2.03 | 7.35 | 5,324 | 12,039 | 185,794 | 87,906 |
| Saturday | storm | 52,682 | 1.23 | 2.56 | 1.42 | 5.21 | 1,988 | 4,579 | 84,237 | 36,878 |

### Food sales by hour

Lunch and dinner windows carry 56.2% of Tuesday meal sales and 52.3% on Saturday. Saturday's peaks are flat because kitchens are full.

| hour | Tue drinks | Tue meals | Tue snacks | Sat drinks | Sat meals | Sat snacks |
|---|---|---|---|---|---|---|
| 9:00 | 1,819 | 1,819 | 1,380 | 2,958 | 2,899 | 2,200 |
| 10:00 | 4,846 | 4,743 | 4,473 | 7,882 | 7,560 | 7,129 |
| 11:00 | 9,113 | 20,740 | 8,555 | 14,822 | 33,058 | 13,636 |
| 12:00 | 13,547 | 49,727 | 11,537 | 22,034 | 74,433 | 18,389 |
| 13:00 | 16,093 | 32,273 | 15,221 | 26,173 | 53,128 | 24,261 |
| 14:00 | 17,092 | 13,888 | 18,408 | 27,799 | 22,135 | 29,341 |
| 15:00 | 17,657 | 11,679 | 19,726 | 28,718 | 18,615 | 31,441 |
| 16:00 | 18,177 | 15,257 | 19,284 | 29,092 | 23,944 | 30,312 |
| 17:00 | 18,660 | 40,001 | 16,897 | 29,542 | 62,111 | 26,304 |
| 18:00 | 20,686 | 70,294 | 18,485 | 32,485 | 73,838 | 28,561 |
| 19:00 | 19,960 | 46,032 | 20,448 | 31,064 | 70,362 | 31,333 |
| 20:00 | 16,380 | 17,549 | 18,376 | 25,396 | 30,865 | 28,037 |
| 21:00 | 12,909 | 9,448 | 14,683 | 19,619 | 14,082 | 21,955 |
| 22:00 | 6,447 | 3,790 | 7,861 | 9,639 | 5,557 | 11,563 |

### Meal sales lost to queues by stand count (same mix of stands)

| stands | Tue meals lost % | Tue food lost $ | Tue worst wait min | Tue satisfaction | Sat meals lost % | Sat food lost $ | Sat worst wait min | Sat satisfaction |
|---|---|---|---|---|---|---|---|---|
| 94 | 4.7 | 15,910 | 27 | -0.6 | 17.7 | 93,665 | 79 | -2.5 |
| 114 | 2.1 | 7,134 | 12 | -0.3 | 10.7 | 56,390 | 51 | -1.5 |
| 134 | 0.3 | 1,027 | 1 | -0 | 6.6 | 34,772 | 34 | -0.9 |
| 154 | 0 | 0 | 0 | 0 | 3.4 | 17,790 | 22 | -0.4 |
| 174 | 0 | 0 | 0 | 0 | 2.1 | 11,308 | 12 | -0.3 |

### Cooling stations

Two stations go to Food Row and the Midway. Four add the Gate Plaza and Kiddieland.

| day | stations | stay hours | food and rides per head | drinks per head | satisfaction | heat events | net result $ |
|---|---|---|---|---|---|---|---|
| Hot Tuesday | 0 | 3.71 | 12.45 | 3.4 | 71 | 2.02 | 0 |
| Hot Tuesday | 2 | 3.8 | 12.57 | 3.33 | 73 | 1.31 | 1,340 |
| Hot Tuesday | 4 | 3.87 | 12.74 | 3.32 | 74.2 | 0.87 | 1,383 |
| Hot Saturday | 0 | 3.72 | 12.35 | 3.39 | 69.2 | 3.03 | 0 |
| Hot Saturday | 2 | 3.8 | 12.47 | 3.33 | 70.9 | 2.05 | 3,257 |
| Hot Saturday | 4 | 3.88 | 12.63 | 3.33 | 72.1 | 1.39 | 5,441 |
| Mild Tuesday | 0 | 4.09 | 13.09 | 2.52 | 76.5 | 0 | 0 |
| Mild Tuesday | 2 | 4.09 | 13.09 | 2.52 | 76.5 | 0 | -5,000 |
| Mild Tuesday | 4 | 4.09 | 13.09 | 2.52 | 76.5 | 0 | -10,000 |
| Mild Saturday | 0 | 4.1 | 12.83 | 2.52 | 69.6 | 0 | 0 |
| Mild Saturday | 2 | 4.1 | 12.83 | 2.52 | 69.6 | 0 | -5,000 |
| Mild Saturday | 4 | 4.1 | 12.83 | 2.52 | 69.6 | 0 | -10,000 |

Running every day, with one twelfth of the setup cost charged to the day. The dollar column leaves out the reputation gain from happier guests.

### RV hookups (84 opening vendors need one)

Too few hookups drives out established and iconic vendors, and the ones hired to replace them are weaker. The money effect is small, because locals fill the empty lots.

| setting | big vendors back, winter 1 % | big vendors back, 3-winter mean % | applicants | quality of vendors hired | vendors yr 4 | vendor quality yr 4 | iconic yr 4 | commission yr 4 | RV fees yr 4 | four-season net |
|---|---|---|---|---|---|---|---|---|---|---|
| 40 hookups | 71.3 | 80.5 | 64 | 0.6 | 134 | 0.694 | 12.2 | 1,374,397 | 24,000 | 1,323,809 |
| 55 hookups | 80 | 87.4 | 65 | 0.63 | 134 | 0.696 | 12.3 | 1,395,647 | 33,000 | 1,480,622 |
| 70 hookups | 88.7 | 93.1 | 65 | 0.67 | 134 | 0.689 | 12.8 | 1,401,077 | 42,000 | 1,524,414 |
| 84 hookups | 97 | 96.7 | 65 | 0.72 | 134 | 0.678 | 13.8 | 1,391,346 | 50,400 | 1,508,575 |
| 90 hookups | 97 | 96.5 | 65 | 0.71 | 134 | 0.677 | 14.1 | 1,392,245 | 54,000 | 1,542,264 |
| 110 hookups | 97 | 96.5 | 65 | 0.71 | 134 | 0.677 | 14.1 | 1,391,719 | 66,000 | 1,583,044 |
| 140 hookups | 97 | 96.5 | 65 | 0.71 | 134 | 0.677 | 14.1 | 1,391,385 | 83,969 | 1,647,312 |

### RV hookup fee at 90 hookups

Above $2,600 nobody rents a hookup, since lodging off site is cheaper, and the vendor list falls apart. The fee works as a second, flat commission and raises more than it costs up to about $2,000.

| setting | big vendors back, winter 1 % | big vendors back, 3-winter mean % | applicants | quality of vendors hired | vendors yr 4 | vendor quality yr 4 | iconic yr 4 | commission yr 4 | RV fees yr 4 | four-season net |
|---|---|---|---|---|---|---|---|---|---|---|
| $0 | 97.2 | 96.8 | 69 | 0.72 | 134 | 0.678 | 14.5 | 1,397,345 | 0 | 1,369,331 |
| $300 | 97.1 | 96.7 | 67 | 0.71 | 134 | 0.678 | 14.3 | 1,394,589 | 27,000 | 1,454,314 |
| $600 | 97 | 96.5 | 65 | 0.71 | 134 | 0.677 | 14.1 | 1,392,245 | 54,000 | 1,542,264 |
| $1200 | 94.9 | 94.3 | 60 | 0.7 | 134 | 0.673 | 13.2 | 1,382,757 | 107,982 | 1,688,779 |
| $2000 | 92 | 91.1 | 54 | 0.67 | 134 | 0.664 | 11.7 | 1,364,425 | 179,657 | 1,814,152 |
| $3000 | 47.9 | 48 | 43 | 0.49 | 130 | 0.542 | 1.4 | 1,050,841 | 0 | -2,278,191 |
| $4500 | 47.9 | 48 | 32 | 0.48 | 112 | 0.545 | 1.4 | 969,027 | 0 | -2,918,988 |

## Tunables that matter most

| setting | value | where it comes from |
|---|---|---|
| Base daily draw | 70,300 | design choice, fitted to 1.03M a season |
| Gate price curve (linear, squared) | 0.26, 0.46 | design choice, fitted to the spec |
| On-site spaces x turnover | 16,200 x 1.9 | design choice, real capacity unknown |
| Reputation per satisfaction point | 0.014 | design choice. Sets how fast greed is punished |
| Satisfaction score that holds reputation level | 73.4 | design choice, fitted to the default fair |
| Vendor reservation, iconic | 12.5% of normal sales | design choice. Sets where iconic stands walk |
| Fee passed into menu prices | 0.55 | design choice |
| Units lost per 1% menu price rise | 1.75% | design choice |
| Teen tension rate | 111 | design choice |
| Officers per 1,000 guests for full coverage | 3.2 | design choice |
| Reputation lost per fight, per panic | 0.015, 0.06 | design choice |
| Starting cash after the loan is spent | $600,000 | design choice |
| Year-round overhead | $6,790,000 | derived from Ohio agency payroll |
| Offseason rentals, net | $2,200,000 | design choice |

## How the spec was read

- **The loan is already spent.** The $2.0M covered start-up costs before play begins. The player starts with $600,000 in cash.
- **Vendors react after a season.** Opening contracts are signed whatever the rate, so the first reaction comes in winter one. If the player changes the rate for next year, vendors judge last season's sales at the new rate.
- **A serious incident** is a brawl or a panic. Vandalism is counted separately.
- **Hookups are a strong need, not an absolute one.** A big vendor without one quits half the time each winter and otherwise pays for lodging. New established and iconic applicants cannot be hired without one.
- **Free mornings** cover eligible groups (35% of morning visitors), not everyone. An open free morning lost about $145,000 in one day in an early test.
- **Defaults are a starting point, not the real fair.** Real Ohio already runs park and ride, metal detectors and a chaperone rule. They start switched off so the player can choose them.
- **Early payoff is allowed** and the balanced manager uses it. A cleared loan resets the missed-payment count. If cash later goes below zero, the shortfall becomes a new loan.
- **Vendor Village** is one of the eight parcels, as the addendum allows.

## Added beyond the spec, and why

- **Concert companions.** 0.42 extra paying visitors per ticket. Without them no concert tier paid for itself, since ticket holders skip the gate.
- **A job for daytime officers.** Without one, cutting them was free money. A thin day patrol now costs some satisfaction and starts the night tenser.
- **Beer sales.** Stopping beer early now loses some drink income. It was a free win before.
- **Extra ticketed nights share an audience.** Past ten nights each show draws less. Otherwise a mid act every night was always right.
- **Other crews rent spare RV hookups**, which gives extra pads a use.

## What Addendum 1 changed

Addendum 1 arrived before the simulation code was running, so its features were built in from the start. Tuning them did force these changes:

- Stand capacity was cut about 5% so Saturday loses 6.6% of meal sales to queues.
- Heat exits, heat illness cost and station costs were set so two stations pay on hot days. The margin is thin: $1,340 on a hot Tuesday and $3,257 on a hot Saturday.
- The RV test showed that vendor turnover was raising average quality. Newcomers now start weaker than the vendors they replace.

## What felt wrong or arbitrary

- **25% commission is ruinous here, while the real Texas fair charges at least that.** Texas draws about twice Ohio's crowd over twice as many days, so its vendors sell for longer. Each new fair may need its own vendor settings.
- **Weather can end a good run.** Balanced still misses a payment in 27.3% of runs and is fired by year 8 in 30.8%. In a separate check, 86% of its missed payments came in years with a storm day, while 39% of all years had one.
- **Greedy and no_security collapse very fast.** Greedy is fired by year 3 in 88.2% of runs. A player may not see the cause in time without clear warnings.
- **Cautious does no better than baseline.** It pays for safety and drops the headliner, and neither one grows the fair.
- **Park and ride earns on weekend days but can cost reputation.** Extra guests strain gates, cleaning and patrols. In a separate five-season test of weekend lots with no added staff, it lost about $0.2M overall. That is a good lesson if the daily report explains it.
- **Two parcels are weak buys.** The Armory Lot takes 19.9 years to pay back and Vendor Village 9.5. They may do better at a fair that has outgrown its lots. That was not tested.
- **Unknown real figures.** Parking capacity, officer cost, park-and-ride cost, Ohio's midway share and teen numbers are guesses. The night odds are tuned to the spec, not to any record of real incidents.

## Three changes to make next

1. **Give the player a cushion against storms**, such as rain insurance or a reserve fund. Weather is the largest cause of failure and has no counterplay yet.
2. **Show vendor mood before winter.** Raising the rate looks like pure profit for a whole season. A midseason warning would make it a choice instead of a trap.
3. **Tie growth to upkeep.** Make staff and patrol needs visible as crowds grow, then retest park and ride, the Armory Lot and Vendor Village at a larger fair.

# Part 2. Addendum 2: run-down start, grades, variety, halls, own stands, sponsors

## Targets 15 to 24

27 of 27 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 15 | Regression: targets 1 to 14 in the today start | all 34 checks pass | 34 of 34 pass | hit |
| 16a | Run-down season one: attendance against today | 55.0% to 70.0% | 56.7% | hit |
| 16b | Run-down season one: net before the loan | -$0.20M to $0.30M | $0.16M | hit |
| 17a | balanced reaches 90% of today by season 8 | at least 60.0% | 68.4% | hit |
| 17b | baseline stays under 80% of today for ten seasons | at least 80.0% | 100.0% | hit |
| 18a | Run-down: balanced pays off by season 6 | at least 65.0% | 85.0% | hit |
| 18b | Run-down: baseline misses a payment | at least 60.0% | 71.0% | hit |
| 18c | Run-down: greedy fired by season 4 | at least 60.0% | 67.0% | hit |
| 19a | Grade 1 share in season one | at least 60.0% | 67.2% | hit |
| 19b | balanced, season 6: grade 1 share | at most 20.0% | 7.4% | hit |
| 19c | balanced, season 6: grade 4 stands | at least 8.0 | 8.7 | hit |
| 19d | The climb is clearly slower at 25% commission | lower mean grade in season 6 than at 15% | 1.31 at 25%, 2.52 at 15%; grade 3 and 4 share 2.6% against 47.5% | hit |
| 20a | Varied list against bunched: food per head | 5% to 15% more | Sat 11.9%, Tue 13.8% | hit |
| 20b | Varied list against bunched: satisfaction | higher | Sat +1.1, Tue +2.9 | hit |
| 21a | Matched lineup against mismatched: rides per head | 10% to 25% more | 12.9% | hit |
| 21b | Second copies earn less than distinct rides | clearly less | $3.23 against $3.59 a head | hit |
| 21c | Short on low-limit rides (designer refinement) | families spend less and score lower | family spend index 0.69, family line -1.1 | hit |
| 22a | Highest-rent hall mix | most rent in season one, less five-season net than balanced | rent $0.54M against $0.49M; five-season net $0.58M against $2.59M | hit |
| 22b | A category at half the hall, rain day: cost of saturation | at least 3 points, the same for all ten | 3.11 to 3.12 points | hit |
| 23a | Own stand at market price, busy day | beats a private stand's commission | $3,732 against $1,801 | hit |
| 23b | Own stand at market price, slow day | falls short of it | rainy Tue -$884 against $746; ordinary Tue $1,041 against $1,185 | hit |
| 23c | Own stand at 40% of market price | loses money, lifts satisfaction | Sat -$1,216, Tue -$2,213 a stand; satisfaction +0.7 on Sat | hit |
| 23d | Four low-priced stands and private vendors | lower return rate | 88.5% against 96.1% | hit |
| 24a | Sponsorship in today with default deals | $0.45M to $0.55M | $0.50M in season one, $0.48M five-season mean | hit |
| 24b | Run-down season one against that | at most 35.0% | 20.2% | hit |
| 24c | A season with a serious incident: next year's sponsorship | 10% to 30% lower | fight on the Midway 20.0%, on Food Row 16.0%, panic 28.6% lower | hit |
| 24d | Exclusive drink deal | more sponsorship, visibly fewer drink vendors back | +$120,001 a season; drink vendors back 88.6% against 95.4% | hit |

Every CSV from experiments 1 to 16 is identical to the one made before this work. Two tests also hold the model to numbers taken from the earlier code.

## What matters most

1. **The rebuild takes most of a decade.** Attendance starts at 56.7% of today's. The balanced manager averages 75% in season five, 92.4% in season eight and 96.4% in season ten. It first reaches 90% in a median year of 7. It matches the real 2026 crowd within ten seasons in 41.2% of runs.
2. **Cash is the brake in years one to three.** The full repair list costs $0.98M. Balanced cannot afford much of it until year three, once the loan and the first good seasons leave something over.
3. **Commission sets the speed of the climb.** By season six 47.5% of stands are grade 3 or 4 at 15%, 15.9% at 20% and 2.6% at 25%.
4. **Chasing rent backfires.** The highest-rent hall mix earns $53,000 more in year one and $2.01M less over five seasons.
5. **A fair at the bottom needed a new rule.** Reputation cannot fall below 0.8, so a greedy manager starting there had nothing to lose and got rich. A share of the public now stays away after seasons worse than the floor. This is an addition for the designer to approve.

| attendance, % of today | yr 1 | yr 2 | yr 4 | yr 6 | yr 8 | yr 10 |
|---|---|---|---|---|---|---|
| baseline | 56.7% | 55.9% | 61.2% | 65.3% | 66.1% | 66.2% |
| cautious | 57.5% | 58.7% | 64.9% | 75.1% | 87.9% | 92.5% |
| balanced | 56.8% | 58% | 66.8% | 84% | 92.4% | 96.4% |
| greedy | 49.9% | 39.7% | 27.2% | fired | fired | fired |
| no_security | 55.9% | 54.6% | 59.2% | 68.1% | 71.8% | 74% |

Averages are over runs still going, so later years leave out managers who were fired.

## Experiments

### Run-down start, season one, nothing changed

The do-nothing manager keeps the settings the old fair had: a $10 gate, a short concert list, 60% of today's officers and a $250,000 marketing budget.

| line | mean | p10 | p90 | today start | % of today |
|---|---|---|---|---|---|
| Visitors | 582,440 | 527,677 | 621,562 | 1,026,874 | 56.7 |
| Income: gate | 3,343,471 | 3,018,188 | 3,570,400 | 7,543,144 | 44.3 |
| Income: parking | 1,078,347 | 976,956 | 1,150,778 | 1,899,823 | 56.8 |
| Income: foodCommission | 404,201 | 352,115 | 441,910 | 1,428,330 | 28.3 |
| Income: boothRent | 117,163 | 117,163 | 117,163 | 487,000 | 24.1 |
| Income: rainGear | 17,013 | 0 | 41,418 | 30,033 | 56.6 |
| Income: midwayShare | 372,156 | 294,625 | 436,547 | 1,155,197 | 32.2 |
| Income: concerts | 623,408 | 587,960 | 656,920 | 2,190,010 | 28.5 |
| Income: sponsorship | 100,764 | 100,764 | 100,764 | 500,000 | 20.2 |
| Income: rentals | 1,095,000 | 1,095,000 | 1,095,000 | 2,200,000 | 49.8 |
| Income: rvFees | 12,000 | 12,000 | 12,000 | 54,000 | 22.2 |
| Total revenue | 7,163,524 | 6,632,966 | 7,554,903 | 17,487,536 | 41 |
| Cost: wages | 607,488 | 607,488 | 607,488 | 867,840 | 70 |
| Cost: security | 463,188 | 463,188 | 463,188 | 858,125 | 54 |
| Cost: sanitation | 177,448 | 166,495 | 185,272 | 365,375 | 48.6 |
| Cost: entertainment | 951,840 | 951,840 | 951,840 | 2,869,000 | 33.2 |
| Cost: utilities | 1,541,730 | 1,500,657 | 1,571,072 | 3,670,155 | 42 |
| Cost: marketing | 250,000 | 250,000 | 250,000 | 425,000 | 58.8 |
| Cost: insurance | 220,980 | 220,980 | 220,980 | 580,000 | 38.1 |
| Cost: overhead | 2,586,990 | 2,586,990 | 2,586,990 | 6,790,000 | 38.1 |
| Cost: premiums | 182,880 | 182,880 | 182,880 | 480,000 | 38.1 |
| Cost: incidents | 21,500 | 0 | 41,458 | 53,814 | 40 |
| Total cost | 7,004,044 | 6,954,543 | 7,030,407 | 16,959,309 | 41.3 |
| Net before loan | 159,479 | -333,676 | 526,886 | 528,227 | 30.2 |
| Guest food spend | 2,649,256 | 2,304,818 | 2,900,358 | 9,336,995 | 28.4 |
| Guest ride spend | 1,063,303 | 841,784 | 1,247,278 | 3,300,564 | 32.2 |
| Satisfaction | 58 | 57 | 59 | 74 | 79.1 |

### Ten seasons from the run-down start, by manager

Even the do-nothing fair improves a little, because vendors who sell well move up on their own. It stalls near 66.2% of today's crowd with half its lots shut.

| manager | season | runs still going % | visitors | % of today | net before loan | median cash | satisfaction | reputation | grade 1 | grade 2 | grade 3 | grade 4 | food items | lots open | booths open | landmarks | rides | sponsorship | parcels |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | 1 | 100 | 582,440 | 56.7 | 159,479 | 337,134 | 58.3 | 0.8 | 45 | 22 | 0 | 0 | 8 | 67 | 50 | 0.4 | 26 | 100,764 | 0 |
| baseline | 2 | 100 | 574,133 | 55.9 | 117,773 | 70,571 | 58.5 | 0.8 | 44.1 | 21.6 | 1.3 | 0 | 8.9 | 67 | 50 | 0.4 | 26 | 84,899 | 0 |
| baseline | 3 | 82.9 | 605,027 | 58.9 | 493,345 | 292,783 | 61.1 | 0.81 | 17.7 | 33.5 | 15.8 | 0 | 9.9 | 67 | 50 | 0.4 | 26 | 83,101 | 0 |
| baseline | 4 | 64.9 | 628,267 | 61.2 | 584,943 | 484,043 | 61.1 | 0.82 | 11.5 | 36.7 | 18 | 0.8 | 10.9 | 67 | 50 | 0.4 | 26 | 98,601 | 0 |
| baseline | 5 | 57.5 | 655,677 | 63.9 | 701,741 | 784,133 | 61.3 | 0.83 | 8 | 39 | 13.1 | 6.8 | 11.7 | 67 | 50 | 0.4 | 26 | 106,563 | 0 |
| baseline | 6 | 53.9 | 670,224 | 65.3 | 639,743 | 1,307,256 | 61.6 | 0.83 | 6.4 | 40.6 | 10.8 | 9.2 | 12.5 | 67 | 50 | 0.4 | 26 | 121,879 | 0 |
| baseline | 7 | 51.7 | 675,922 | 65.8 | 543,060 | 1,892,608 | 61.8 | 0.83 | 5 | 42 | 9 | 10.9 | 13.1 | 67 | 50 | 0.4 | 26 | 124,007 | 0 |
| baseline | 8 | 51.5 | 678,685 | 66.1 | 494,379 | 2,358,650 | 61.9 | 0.83 | 4.2 | 42.8 | 8.1 | 11.9 | 13.8 | 67 | 50 | 0.4 | 26 | 128,960 | 0 |
| baseline | 9 | 51.5 | 677,248 | 66 | 432,267 | 2,812,831 | 62 | 0.84 | 3.7 | 43.4 | 7.6 | 12.4 | 14.4 | 67 | 50 | 0.4 | 26 | 130,695 | 0 |
| baseline | 10 | 51.4 | 679,298 | 66.2 | 431,922 | 3,213,982 | 62.3 | 0.84 | 3.3 | 43.7 | 7.2 | 12.7 | 15 | 67 | 50 | 0.4 | 26 | 128,685 | 0 |
| cautious | 1 | 100 | 590,581 | 57.5 | -15,925 | 159,396 | 58.5 | 0.8 | 45 | 22 | 0 | 0 | 8 | 67 | 50 | 0.4 | 30 | 100,764 | 0 |
| cautious | 2 | 100 | 602,715 | 58.7 | 254,749 | 119,723 | 59.7 | 0.8 | 30.6 | 32.6 | 3.8 | 0 | 14.7 | 67 | 50 | 0.4 | 33 | 87,753 | 0 |
| cautious | 3 | 77.3 | 636,572 | 62 | 720,550 | 480,509 | 62.2 | 0.82 | 2.2 | 44.1 | 20.7 | 0 | 18.1 | 67 | 50 | 0.4 | 38 | 95,338 | 0 |
| cautious | 4 | 67.6 | 666,891 | 64.9 | 777,083 | 848,929 | 63.1 | 0.84 | 0 | 34.8 | 29.9 | 2.3 | 18.9 | 69 | 55 | 0.44 | 40 | 113,600 | 0 |
| cautious | 5 | 64.1 | 703,343 | 68.5 | 869,907 | 817,088 | 64.4 | 0.86 | 0.8 | 23.1 | 37.6 | 8.2 | 19.5 | 91 | 111 | 0.69 | 40 | 127,624 | 0 |
| cautious | 6 | 61.8 | 770,962 | 75.1 | 950,580 | 1,003,485 | 67.5 | 0.89 | 10.3 | 28.8 | 39.5 | 12.4 | 20.5 | 118 | 182 | 0.91 | 40 | 160,618 | 0.1 |
| cautious | 7 | 60.1 | 847,882 | 82.6 | 842,708 | 1,655,786 | 70.6 | 0.92 | 14.7 | 43.6 | 46.3 | 14.7 | 20.9 | 131 | 213 | 0.99 | 40 | 207,816 | 0.6 |
| cautious | 8 | 59.8 | 902,347 | 87.9 | 586,425 | 1,787,788 | 72 | 0.95 | 6.8 | 52.4 | 56.6 | 15.3 | 21 | 133 | 218 | 1 | 40 | 280,203 | 1.2 |
| cautious | 9 | 59.7 | 929,511 | 90.5 | 228,927 | 1,623,164 | 72.5 | 0.97 | 1.5 | 51.8 | 64.5 | 15.4 | 21 | 134 | 219 | 1 | 40 | 347,663 | 1.6 |
| cautious | 10 | 59.5 | 949,861 | 92.5 | 100,431 | 1,518,779 | 72.7 | 0.98 | 0.6 | 49 | 68.8 | 15.6 | 21 | 134 | 220 | 1 | 40 | 383,639 | 1.9 |
| balanced | 1 | 100 | 582,970 | 56.8 | 132,411 | 308,534 | 58.8 | 0.8 | 45 | 22 | 0 | 0 | 8 | 67 | 50 | 0.4 | 28 | 100,764 | 0 |
| balanced | 2 | 100 | 595,215 | 58 | 454,240 | 321,734 | 59.8 | 0.81 | 30.8 | 32.6 | 3.8 | 0 | 14.8 | 69 | 53 | 0.43 | 32 | 93,131 | 0 |
| balanced | 3 | 90.7 | 629,600 | 61.3 | 961,579 | 654,086 | 62.8 | 0.83 | 3.8 | 45 | 20.2 | 0 | 18.3 | 83 | 90 | 0.65 | 37 | 100,420 | 0 |
| balanced | 4 | 87.3 | 685,551 | 66.8 | 1,139,214 | 616,483 | 66 | 0.86 | 7 | 43.6 | 31.3 | 2.2 | 20.2 | 112 | 167 | 0.89 | 40 | 121,568 | 0 |
| balanced | 5 | 86.1 | 769,675 | 75 | 1,328,414 | 1,238,451 | 69.8 | 0.91 | 16.3 | 46.6 | 43.2 | 6.2 | 20.8 | 130 | 210 | 0.98 | 48 | 163,255 | 0.4 |
| balanced | 6 | 85.1 | 862,715 | 84 | 1,396,526 | 1,986,207 | 72.7 | 0.95 | 9.7 | 57.4 | 53.9 | 8.7 | 20.9 | 134 | 219 | 1 | 53 | 246,527 | 1.2 |
| balanced | 7 | 85 | 918,531 | 89.4 | 977,624 | 2,086,631 | 74.2 | 0.98 | 2.4 | 57.6 | 61.8 | 10.7 | 21 | 134 | 220 | 1 | 55 | 341,046 | 2 |
| balanced | 8 | 84.7 | 949,242 | 92.4 | 949,688 | 2,105,636 | 73.9 | 0.99 | 0.5 | 51.8 | 66.9 | 13.3 | 21 | 134 | 220 | 1 | 55 | 401,800 | 2.9 |
| balanced | 9 | 84.6 | 966,514 | 94.1 | 1,036,253 | 2,171,217 | 73.7 | 1 | 0.7 | 51.1 | 70.8 | 14.1 | 21 | 134 | 220 | 1 | 55 | 438,454 | 3.7 |
| balanced | 10 | 84.2 | 989,917 | 96.4 | 1,165,132 | 2,260,474 | 74.1 | 1 | 1.3 | 55.1 | 73.3 | 14 | 21 | 134 | 220 | 1 | 55 | 458,038 | 4.6 |
| greedy | 1 | 100 | 512,087 | 49.9 | 988,188 | 1,158,225 | 36.8 | 0.8 | 45 | 22 | 0 | 0 | 8 | 67 | 50 | 0.4 | 26 | 100,764 | 0 |
| greedy | 2 | 100 | 407,336 | 39.7 | 78,254 | 748,507 | 31.3 | 0.8 | 51 | 16 | 0 | 0 | 12.5 | 67 | 50 | 0.4 | 26 | 74,052 | 0 |
| greedy | 3 | 97.8 | 329,664 | 32.1 | -516,502 | 0 | 31.2 | 0.8 | 56.3 | 10.6 | 0 | 0 | 15.9 | 67 | 50 | 0.4 | 26 | 53,085 | 0 |
| greedy | 4 | 85.9 | 279,475 | 27.2 | -826,968 | -672,593 | 30.7 | 0.8 | 61 | 4.5 | 0 | 0 | 18.3 | 67 | 50 | 0.4 | 26 | 37,190 | 0 |
| greedy | 5 | 33 | 244,936 | 23.9 | -999,535 | -961,628 | 30.5 | 0.8 | 58.7 | 1.6 | 0 | 0 | 19 | 67 | 50 | 0.4 | 26 | 29,691 | 0 |
| no_security | 1 | 100 | 574,422 | 55.9 | 156,321 | 289,722 | 53.5 | 0.8 | 45 | 22 | 0 | 0 | 8 | 68 | 51 | 0.42 | 27 | 100,764 | 0 |
| no_security | 2 | 100 | 560,629 | 54.6 | 266,045 | 179,817 | 55 | 0.8 | 31.8 | 32.4 | 3.7 | 0 | 14.9 | 69 | 52 | 0.43 | 27 | 69,478 | 0 |
| no_security | 3 | 84.2 | 577,200 | 56.2 | 705,010 | 484,117 | 57.8 | 0.8 | 5.9 | 44.7 | 18.3 | 0 | 18.1 | 74 | 67 | 0.53 | 28 | 66,633 | 0 |
| no_security | 4 | 74.9 | 607,522 | 59.2 | 957,524 | 563,806 | 59.7 | 0.8 | 4.8 | 41.6 | 26.9 | 2 | 19.7 | 95 | 120 | 0.76 | 33 | 74,477 | 0 |
| no_security | 5 | 72 | 650,307 | 63.3 | 992,013 | 635,952 | 62.5 | 0.81 | 17.3 | 39.1 | 34.4 | 4.7 | 20.5 | 121 | 188 | 0.93 | 38 | 82,475 | 0.1 |
| no_security | 6 | 70.7 | 699,463 | 68.1 | 826,153 | 1,114,718 | 64.9 | 0.82 | 34 | 44.2 | 36.2 | 6.5 | 20.9 | 132 | 216 | 1 | 41 | 102,403 | 0.6 |
| no_security | 7 | 70.2 | 725,770 | 70.7 | 485,305 | 1,301,398 | 66.4 | 0.82 | 36.9 | 50.4 | 37.9 | 6.7 | 21 | 134 | 219 | 1 | 44 | 119,981 | 1 |
| no_security | 8 | 69.4 | 737,379 | 71.8 | 254,503 | 1,184,153 | 67.3 | 0.83 | 30.4 | 56.8 | 40 | 6.5 | 21 | 134 | 220 | 1 | 46 | 135,951 | 1.4 |
| no_security | 9 | 68.6 | 746,336 | 72.7 | 178,849 | 1,153,630 | 67.8 | 0.83 | 23.4 | 61.9 | 42.5 | 6.2 | 21 | 134 | 220 | 1 | 49 | 142,599 | 1.7 |
| no_security | 10 | 67.2 | 759,403 | 74 | 208,432 | 1,186,406 | 68.3 | 0.84 | 18.1 | 66 | 44.8 | 6 | 21 | 134 | 220 | 1 | 51 | 146,809 | 1.9 |

### The `today` start with the new systems neutral and switched on

Season one is the same to the dollar. After that the live fair earns more than the neutral one, mostly because its best vendors keep climbing: $0.50M against $0.01M in season eight. Experiments 1 to 16 use the neutral version.

| systems | season | visitors | net | satisfaction | food per head | rides per head | grade 3 | grade 4 | sponsorship |
|---|---|---|---|---|---|---|---|---|---|
| neutral | 1 | 1,026,896 | 526,484 | 73.7 | 9.08 | 3.2 | 70 | 14 | 500,000 |
| neutral | 3 | 1,012,380 | 355,710 | 73.7 | 9.08 | 3.2 | 73 | 14.1 | 499,119 |
| neutral | 5 | 1,002,291 | 230,813 | 73.5 | 9.07 | 3.18 | 74 | 14.1 | 499,712 |
| neutral | 8 | 983,942 | 14,698 | 73.4 | 9.05 | 3.18 | 76 | 13.6 | 498,676 |
| on | 1 | 1,026,896 | 526,484 | 73.7 | 9.08 | 3.2 | 70 | 14 | 500,000 |
| on | 3 | 1,021,900 | 536,563 | 73.6 | 9.1 | 3.25 | 71 | 16.6 | 461,748 |
| on | 5 | 1,023,211 | 567,381 | 73.5 | 9.12 | 3.28 | 70 | 20 | 475,781 |
| on | 8 | 1,018,039 | 500,456 | 73.4 | 9.14 | 3.27 | 66 | 23.3 | 464,272 |

Default settings, no loan.

### Loan and recovery from the run-down start, % of runs

Balanced pays off by season six in 85.0% of runs and is fired within ten in 16.3%. Running without security is punished less here than at a full-size fair: 70.2% still pay off by season six, against 1.0% by year five in the `today` start. Small crowds make less trouble. Those runs then stall, and none reaches 90% of today by season eight.

| manager | paid by yr 4 | yr 5 | yr 6 | yr 8 | missed a payment in 5 yrs | fired by yr 3 | yr 4 | yr 6 | yr 10 | 80% of today by yr 8 | 90% of today by yr 8 | 100% of today by yr 10 | median year at 90% | median year at 100% |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| baseline | 0 | 29 | 49.5 | 51.5 | 71 | 35.1 | 42.5 | 48.3 | 48.6 | 0 | 0 | 0 | not in 10 | not in 10 |
| cautious | 0 | 28.8 | 59 | 60.1 | 71.2 | 32.4 | 35.9 | 39.9 | 41.7 | 54 | 30 | 8.8 | 10 | not in 10 |
| balanced | 47.5 | 79.8 | 85 | 85 | 42.7 | 12.7 | 13.9 | 15 | 16.3 | 83.8 | 68.4 | 41.2 | 7 | not in 10 |
| greedy | 0 | 0 | 0 | 0 | 100 | 14.1 | 67 | 100 | 100 | 0 | 0 | 0 | not in 10 | not in 10 |
| no_security | 23.3 | 59.5 | 70.2 | 70.3 | 56.7 | 25.1 | 28 | 29.8 | 35.5 | 7 | 0 | 0 | not in 10 | not in 10 |

### Share of stands at each grade, by commission

In a rebuild the lowest rate tested earned the most. In the `today` start 17.5% was best over five seasons, because there the good vendors are already in place. Eight-season net here was $6.93M at 12.5%, $6.65M at 15%, $5.81M at 17.5%, $4.66M at 20% and $1.36M at 25%.

| commission | season | grade 1 % | grade 2 % | grade 3 % | grade 4 % | mean grade | stands | signature stands | moved up that winter | food per head | commission income | visitors | net |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 12.5% | 1 | 67.2 | 32.8 | 0 | 0 | 1.33 | 67 | 0 | 0 | 4.58 | 341,255 | 583,232 | 69,935 |
| 12.5% | 2 | 48.6 | 43.1 | 8.3 | 0 | 1.6 | 81 | 0 | 26.2 | 5.94 | 468,335 | 615,386 | 309,283 |
| 12.5% | 3 | 15.7 | 57.8 | 26.5 | 0 | 2.11 | 95 | 0 | 15 | 7.31 | 638,067 | 681,933 | 1,072,760 |
| 12.5% | 4 | 2.4 | 56.7 | 37.7 | 3.2 | 2.42 | 109 | 3.5 | 13.7 | 8.09 | 783,615 | 755,344 | 1,127,685 |
| 12.5% | 5 | 0.2 | 45.8 | 47.8 | 6.2 | 2.6 | 123 | 7.6 | 9.9 | 8.55 | 925,388 | 844,272 | 1,429,852 |
| 12.5% | 6 | 0.1 | 37.1 | 53.8 | 9 | 2.72 | 133 | 12 | 6.6 | 8.93 | 1,048,874 | 926,434 | 1,040,349 |
| 12.5% | 7 | 0.1 | 34.2 | 53.7 | 12 | 2.78 | 132 | 15.8 | 7.2 | 8.98 | 1,112,911 | 988,110 | 1,064,195 |
| 12.5% | 8 | 0 | 32.7 | 51.6 | 15.7 | 2.83 | 132 | 20.7 | 6.4 | 9.05 | 1,152,752 | 1,020,127 | 813,095 |
| 15% | 1 | 67.2 | 32.8 | 0 | 0 | 1.33 | 67 | 0 | 0 | 4.55 | 405,153 | 583,232 | 133,832 |
| 15% | 2 | 55 | 40.3 | 4.7 | 0 | 1.5 | 81 | 0 | 25.1 | 5.7 | 527,215 | 604,823 | 277,297 |
| 15% | 3 | 28.6 | 52.8 | 18.6 | 0 | 1.9 | 95 | 0 | 14.1 | 6.87 | 697,849 | 663,840 | 944,984 |
| 15% | 4 | 15.1 | 56.9 | 26.1 | 1.9 | 2.15 | 109 | 2 | 12.2 | 7.58 | 838,402 | 721,607 | 979,145 |
| 15% | 5 | 4.7 | 57.3 | 34.3 | 3.7 | 2.37 | 123 | 4.5 | 9 | 8.12 | 998,938 | 802,173 | 1,330,158 |
| 15% | 6 | 0.9 | 51.6 | 42 | 5.5 | 2.52 | 134 | 7.4 | 6.7 | 8.52 | 1,138,953 | 875,812 | 1,091,327 |
| 15% | 7 | 0.2 | 45.9 | 46.4 | 7.5 | 2.61 | 133 | 9.9 | 7 | 8.61 | 1,216,752 | 938,840 | 1,055,054 |
| 15% | 8 | 0.1 | 40.8 | 49.1 | 10 | 2.69 | 132 | 13.2 | 6 | 8.69 | 1,260,109 | 970,004 | 838,288 |
| 17.5% | 1 | 67.2 | 32.8 | 0 | 0 | 1.33 | 67 | 0 | 0 | 4.51 | 467,931 | 583,232 | 196,610 |
| 17.5% | 2 | 60 | 37.6 | 2.4 | 0 | 1.42 | 81 | 0 | 19.5 | 5.5 | 583,389 | 595,546 | 250,363 |
| 17.5% | 3 | 41.9 | 46.3 | 11.8 | 0 | 1.7 | 95 | 0 | 12.2 | 6.45 | 739,721 | 643,828 | 801,577 |
| 17.5% | 4 | 32.5 | 50.2 | 16.6 | 0.8 | 1.86 | 109 | 0.8 | 11.2 | 7.01 | 861,693 | 689,164 | 739,475 |
| 17.5% | 5 | 23.4 | 53.4 | 21.5 | 1.7 | 2.02 | 123 | 2.1 | 8.4 | 7.49 | 1,000,059 | 748,321 | 1,042,931 |
| 17.5% | 6 | 13.2 | 57.7 | 26.3 | 2.7 | 2.19 | 134 | 3.6 | 6.4 | 7.91 | 1,154,849 | 818,829 | 954,523 |
| 17.5% | 7 | 2.8 | 59.5 | 33.9 | 3.9 | 2.39 | 134 | 5.2 | 5.8 | 8.15 | 1,268,649 | 879,350 | 1,041,715 |
| 17.5% | 8 | 0.6 | 55.1 | 39 | 5.2 | 2.49 | 133 | 6.9 | 5.9 | 8.27 | 1,329,448 | 918,983 | 781,219 |
| 20% | 1 | 67.2 | 32.8 | 0 | 0 | 1.33 | 67 | 0 | 0 | 4.48 | 529,513 | 583,232 | 258,193 |
| 20% | 2 | 64 | 35 | 1 | 0 | 1.37 | 81 | 0 | 14.4 | 5.34 | 638,244 | 588,406 | 206,651 |
| 20% | 3 | 52.7 | 40.2 | 7.1 | 0 | 1.54 | 95 | 0 | 10 | 6.1 | 778,282 | 628,074 | 643,284 |
| 20% | 4 | 46.5 | 43.1 | 10.1 | 0.3 | 1.64 | 109 | 0.3 | 9.3 | 6.54 | 881,576 | 663,313 | 579,713 |
| 20% | 5 | 40.6 | 46.2 | 12.6 | 0.6 | 1.73 | 123 | 0.7 | 7.2 | 6.91 | 991,000 | 705,589 | 730,126 |
| 20% | 6 | 34.8 | 49.4 | 14.8 | 1.1 | 1.82 | 134 | 1.5 | 5.6 | 7.21 | 1,113,657 | 759,167 | 646,621 |
| 20% | 7 | 21.7 | 57.8 | 18.9 | 1.5 | 2 | 134 | 2.1 | 5.2 | 7.44 | 1,228,839 | 812,414 | 848,848 |
| 20% | 8 | 8.8 | 64.8 | 24.1 | 2.2 | 2.2 | 134 | 2.9 | 5.5 | 7.69 | 1,324,426 | 851,469 | 746,529 |
| 25% | 1 | 67.2 | 32.8 | 0 | 0 | 1.33 | 67 | 0 | 0 | 4.4 | 648,718 | 583,232 | 377,397 |
| 25% | 2 | 70.8 | 29.2 | 0 | 0 | 1.29 | 81 | 0 | 5.8 | 5.07 | 739,410 | 575,551 | 100,041 |
| 25% | 3 | 69.9 | 28.1 | 2 | 0 | 1.32 | 95 | 0 | 4.7 | 5.46 | 826,328 | 596,961 | 384,435 |
| 25% | 4 | 69.9 | 27.5 | 2.6 | 0 | 1.33 | 109 | 0 | 3.6 | 5.64 | 878,315 | 614,870 | 215,158 |
| 25% | 5 | 70.4 | 27 | 2.6 | 0 | 1.32 | 123 | 0 | 2 | 5.75 | 931,998 | 639,572 | 277,833 |
| 25% | 6 | 71.8 | 25.6 | 2.5 | 0 | 1.31 | 134 | 0 | 1.1 | 5.8 | 973,295 | 661,140 | -21,266 |
| 25% | 7 | 70.5 | 26.9 | 2.6 | 0 | 1.32 | 134 | 0.1 | 1.1 | 5.78 | 1,000,368 | 682,344 | 54,044 |
| 25% | 8 | 68.2 | 29 | 2.7 | 0.1 | 1.35 | 134 | 0.1 | 1.4 | 5.8 | 1,023,790 | 695,166 | -26,868 |

Run-down start, the same repairs every winter for every rate (14 lots and one project), no loan, everything else as the balanced manager.

### Food variety: the same 134 stands with a varied and a bunched list

The bunched list has two items in each category: lemonade, ice cream, corn dogs, burgers, fries and funnel cakes.

| day | list | stands | visitors | food per head | food line | satisfaction | commission |
|---|---|---|---|---|---|---|---|
| Tuesday | Varied, 21 items | 134 | 76,595 | 9.48 | 5 | 76.5 | 110,802 |
| Tuesday | Bunched, 6 items | 134 | 74,412 | 8.33 | 3.5 | 73.6 | 94,633 |
| Saturday | Varied, 21 items | 134 | 119,759 | 9.22 | 5 | 68.8 | 168,640 |
| Saturday | Bunched, 6 items | 134 | 116,994 | 8.24 | 3.5 | 67.7 | 147,133 |

### Ride lineups on a fine Saturday

Ohio's real list is already close to the best mix for this crowd, so matching earns no more than the list itself. The mostly kiddie lineup earns less but pleases families a little more. A lineup short on low-limit rides cuts family ride spending by 31.4%.

| lineup | thrill / family / kiddie | low-limit rides | lineup index | family spend index | teen spend index | choice for small children | rides per head | family line | satisfaction | fair share $ |
|---|---|---|---|---|---|---|---|---|---|---|
| Ohio 2026 list | 24 / 14 / 17 | 28 | 1 | 1 | 1 | 1 | 3.59 | 0 | 68.8 | 150,415 |
| Matched to the crowd | 28 / 16 / 11 | 23 | 1 | 0.94 | 1.06 | 0.94 | 3.59 | -0.22 | 68.6 | 150,575 |
| Mismatched: mostly kiddie | 8 / 8 / 39 | 46 | 0.88 | 1.1 | 0.67 | 1.12 | 3.18 | 0 | 69.1 | 132,746 |
| Short on low-limit rides | 45 / 8 / 2 | 14 | 0.94 | 0.69 | 1.19 | 0.71 | 3.35 | -1.06 | 67.9 | 139,974 |
| Matched, 25 are second copies | 28 / 16 / 11 | 27 | 0.9 | 0.86 | 0.94 | 0.89 | 3.23 | -0.41 | 68.6 | 134,799 |
| Budget outfit, 26 old rides | 8 / 7 / 11 | 17 | 0.58 | 0.64 | 0.53 | 0.67 | 2.09 | -1.21 | 68.2 | 86,016 |

The matched mix is 50%, 30%, 20% thrill, family and kiddie. Low-limit rides admit guests under 42 inches.

### Exhibit hall mixes, 220 booths

The guest-pleasing mix beats the balanced one over five seasons ($2.92M against $2.59M), because the rent gap between categories is small beside the value of a happier crowd.

| mix | booths | past saturation % | hall line, fine | hall line, rain | indoors, fine % | indoors, rain % | booth rent yr 1 | booth rent yr 5 | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|---|
| Highest rent | home 80, insurance 80, cookware 60 | 40 | -3.3 | -5.4 | 21.4 | 34.6 | 540,000 | 468,504 | 0.955 | 580,501 |
| Guest-pleasing | cookware 44, candy 44, crafts 44, health 44, public 44 | 0 | 0.6 | 1 | 21.4 | 34.6 | 462,800 | 461,555 | 1.003 | 2,922,412 |
| Balanced | home 28, insurance 22, outreach 24, cookware 20, cleaning 18, gadgets 24, candy 20, crafts 28, health 18, public 18 | 0 | 0 | 0 | 21.4 | 34.6 | 487,000 | 483,903 | 0.997 | 2,586,370 |

The satisfaction columns are the hall line on a Saturday, against the default mix. Booth rent includes $234,000 of outdoor rent.

### One category pushed past its saturation share

The rule reads the same share and the same cost for every category. The total differs only because categories differ in appeal and pushiness.

| category | rain day, 20% of booths | rain day, 35% | rain day, 50% | annoyance at 50%, rain | hall line at 50%, fine day |
|---|---|---|---|---|---|
| Home improvement | -0.1 | -1.8 | -3.6 | 3.11 | -2.3 |
| Insurance and financial | -0.2 | -2 | -3.8 | 3.12 | -2.5 |
| Outreach: churches, causes, parties | -0 | -1.6 | -3.3 | 3.11 | -2.1 |
| Cookware demos | -0.1 | -1.7 | -3.4 | 3.11 | -1.9 |
| Cleaning products | -0.1 | -1.7 | -3.4 | 3.11 | -2 |
| As-seen-on-TV gadgets | -0 | -1.6 | -3.2 | 3.11 | -2 |
| Bulk candy | 0.2 | -1 | -2.2 | 3.11 | -1.4 |
| Crafts and local makers | 0.1 | -1.1 | -2.4 | 3.11 | -1.4 |
| Health and massage | -0 | -1.6 | -3.1 | 3.11 | -1.9 |
| Public agencies and schools | 0.1 | -1.3 | -2.7 | 3.11 | -1.6 |

Change in satisfaction against the default mix. The annoyance column is the part that comes from saturation alone, and it is the same for every category.

### State-run food stands by day

An own stand at market price keeps the whole sale, so it wins on busy days and loses on wet ones. On an ordinary Tuesday it falls just short.

| day | own stands | price | sales per own stand | net per own stand | commission from a private stand there | sales per private outdoor stand | satisfaction change | change in day profit |
|---|---|---|---|---|---|---|---|---|
| Slow day: rainy Tuesday | 0 |  |  |  |  | 3,565 | 0 | 0 |
| Slow day: rainy Tuesday | 2 | 100% | 5,025 | -884 | 746 | 3,549 | 0.4 | -2,615 |
| Slow day: rainy Tuesday | 4 | 100% | 5,024 | -885 | 744 | 3,532 | 0.8 | -5,252 |
| Slow day: rainy Tuesday | 2 | 40% | 9,771 | -2,929 | 746 | 3,498 | 0.8 | -7,606 |
| Slow day: rainy Tuesday | 4 | 40% | 9,697 | -2,938 | 744 | 3,430 | 1.6 | -15,226 |
| Ordinary Tuesday | 0 |  |  |  |  | 5,418 | 0 | 0 |
| Ordinary Tuesday | 2 | 100% | 7,986 | 1,041 | 1,185 | 5,387 | 0.4 | 447 |
| Ordinary Tuesday | 4 | 100% | 7,614 | 799 | 1,128 | 5,367 | 0.8 | 127 |
| Ordinary Tuesday | 2 | 40% | 15,495 | -2,213 | 1,185 | 5,300 | 0.8 | -7,605 |
| Ordinary Tuesday | 4 | 40% | 14,658 | -2,318 | 1,128 | 5,200 | 1.5 | -15,245 |
| Busy day: fine Saturday | 0 |  |  |  |  | 8,202 | 0 | 0 |
| Busy day: fine Saturday | 2 | 100% | 12,126 | 3,732 | 1,801 | 8,150 | 0.4 | 4,613 |
| Busy day: fine Saturday | 4 | 100% | 11,480 | 3,312 | 1,702 | 8,119 | 0.7 | 7,806 |
| Busy day: fine Saturday | 2 | 40% | 23,473 | -1,216 | 1,801 | 8,002 | 0.7 | -8,250 |
| Busy day: fine Saturday | 4 | 40% | 22,015 | -1,398 | 1,702 | 7,839 | 1.4 | -16,102 |

Own stands replace private grade 3 stands on prime lots. One twelfth of the setup cost is charged to the day. The day change leaves out the later gain in reputation.

### State-run stands held for five seasons

At market price own stands add $284,013 (two) and $516,302 (four) over five seasons. The stands' own profit is $147,895 and $220,535 of that, before the commission the lost private stands would have paid. The rest most likely comes from the local-products bonus lifting reputation. That split was not tested on its own.

| own stands | price | private vendors back % | drinks back % | meals back % | snacks back % | own stand profit a season | commission yr 5 | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|
| 0 |  | 96.1 | 95.7 | 96.7 | 95.9 | 0 | 1,404,897 | 0.997 | 2,586,370 |
| 2 | 100% | 96.2 | 95.7 | 96.6 | 96 | 29,579 | 1,389,061 | 1.001 | 2,870,383 |
| 4 | 100% | 96.1 | 95.7 | 96.5 | 96 | 44,107 | 1,376,033 | 1.006 | 3,102,672 |
| 2 | 40% | 92.6 | 90.6 | 91.9 | 95.3 | -50,436 | 1,360,993 | 1.005 | 2,380,872 |
| 4 | 40% | 88.5 | 89.1 | 86.9 | 90.3 | -108,870 | 1,307,999 | 1.012 | 1,918,533 |

### Expected sponsorship for the five default assets, by crowd and reputation

| crowd, % of today | reputation 0.8 | reputation 0.9 | reputation 1 | reputation 1.1 |
|---|---|---|---|---|
| 55% | 90,995 | 122,152 | 158,962 | 201,733 |
| 70% | 143,885 | 193,151 | 251,357 | 318,987 |
| 85% | 208,078 | 279,323 | 363,497 | 461,299 |
| 100% | 283,355 | 380,375 | 495,000 | 576,545 |
| 110% | 339,607 | 455,887 | 544,500 | 634,200 |

### A serious incident and next year's sponsorship

Each season is replayed from the same start with one event added, so only the event differs.

| season | next year's sponsorship | change % | midway deal | deals signed | reputation |
|---|---|---|---|---|---|
| No serious incident | 487,443 | 0 | 116,924 | 4.83 | 1.002 |
| One fight on the Midway | 389,924 | -20 | 78,812 | 4.61 | 0.987 |
| One fight on Food Row (no sponsored asset there) | 409,627 | -16 | 98,515 | 4.61 | 0.987 |
| One panic on the Midway | 347,982 | -28.6 | 70,464 | 4.43 | 0.942 |
| A ride accident | 265,090 | -45.6 | 63,415 | 4.36 | 0.872 |

### One-year against three-year deals

Three-year deals cost $100,761 over six ordinary seasons. With a washed-out second season they come out $13,390 ahead. They work as insurance.

| weather | deals | yr 1 | yr 2 | yr 3 | yr 4 | yr 5 | yr 6 | six-season total |
|---|---|---|---|---|---|---|---|---|
| Ordinary weather | 1 year | 500,000 | 474,573 | 461,748 | 469,984 | 475,781 | 466,915 | 2,849,001 |
| Ordinary weather | 3 year | 465,000 | 465,000 | 465,000 | 437,085 | 457,741 | 458,414 | 2,748,240 |
| Washed-out second season | 1 year | 500,000 | 474,573 | 363,465 | 457,740 | 453,098 | 455,724 | 2,704,601 |
| Washed-out second season | 3 year | 465,000 | 465,000 | 465,000 | 425,699 | 448,004 | 449,288 | 2,717,991 |

### What the fair sells: an exclusive drink deal and full naming rights

The exclusive adds $120,001 a season and costs drink vendors and two drink items. It still comes out ahead over five seasons. Selling every naming right does not, once the clutter wears on guests.

| on sale | sponsorship yr 1 | sponsorship, 5-yr mean | drink vendors back % | other vendors back % | drinks per head yr 1 | food items | landmark points | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|
| Five default assets | 500,000 | 476,417 | 95.4 | 96 | 2.56 | 21 | 7 | 0.997 | 2,586,370 |
| Defaults and an exclusive drink deal | 630,000 | 596,419 | 88.6 | 95.3 | 2.42 | 19 | 7 | 0.996 | 2,761,796 |
| Every naming right, no exclusive | 650,000 | 596,726 | 95.2 | 95.9 | 2.56 | 21 | 5.5 | 0.983 | 2,535,710 |

## New settings that matter most

| setting | value | where it comes from |
|---|---|---|
| Lots open at the start | 67 of 134 | spec, about half |
| Grade 1 stands at the start | 45 | design choice, over the 60% target |
| Fixed cost share: site, crowd | 0.42, 0.58 | design choice. Sets how fast costs return as the fair grows |
| Lot repair: back, hall, prime | $4,000, $6,000, $8,000 | design choice |
| Yearly chance to climb from grade 1, 2, 3 | 0.8, 0.85, 0.95 | design choice, after two good seasons |
| Take-home that counts as a good season | 1.05 of normal | design choice |
| Crowd lost per unit below the reputation floor | 1.25 | design choice, added |
| Draw of n stands selling one item | n^0.72 | design choice |
| Ride spend by class strength | power 0.42 | design choice |
| Saturation share, all categories | 20% | design choice |
| Annoyance past saturation, all categories | 30 | design choice |
| Own stand labor per day | $3,750 | design choice |
| Sponsor offer: crowd power, reputation power | 1, 1.6 | design choice |
| Booth rents | $900 to $1,450, mean $1,150 | inside Ohio's 2026 range of $900 to $1,500 |
| Ride counts | 24 thrill, 14 family, 17 kiddie | Ohio 2026 list: 22, 12, 14 and 7 untagged |

## How Addendum 2 was read, and what was added

- **Neutral means switched off.** The `today` start has a switch for the new systems and it is off by default. With it on, season one is identical and later seasons drift as shown above. The run-down start always has it on.
- **The run-down fair opens with cheaper settings.** A $13 gate would be overpriced for what is there, so it opens at $10, with fewer concerts and officers.
- **Costs follow what is open and how big the crowd is.** Payroll grows at once with the crowd and shrinks slowly.
- **A step up is likely after two good seasons, not certain.** It takes a second roll, and grade 3 or better needs an RV hookup.
- **Better applicants can replace pop-ups** when no lot is free, if the player allows it. Otherwise a pop-up keeps its lot until it leaves or climbs.
- **Saturation is one number for every category.** The addendum gives each category its own share. All ten hold the same value, so no kind of booth is singled out.
- **The 7 untagged rides are classed by height limit**, as 2 thrill, 2 family and 3 kiddie.
- **Minimum height works by group.** Families are 45% small children at 40 inches, 30% older children and 25% parents. Teens, adults and seniors each have one height. Many kiddie rides also turn away anyone over 48 or 54 inches.
- **Real ride names live in `src/data/ohio_rides.ts`.** The budget carnival and later contracts use the same kinds of height limits with plain placeholder names. Ride ages are invented, since none are published.
- **The hall line counts time in the exhibit buildings only**, not the concert hall.
- **One sponsor covers all 12 days.** Day sponsorship is one asset, not 12.
- **Ohio does not grant exclusive products to vendors** (2026 vendor manual), though its bottled water and ice come from contracted suppliers. The exclusive drink deal is a game choice.

## What looked wrong or arbitrary in Addendum 2

- **Some choices have a clear best answer.** Own stands at market price, the guest-pleasing hall mix and the exclusive drink deal all pay in the long run with little cost.
- **Baseline survivors get rich.** The 51.4% of do-nothing runs that last ten seasons hold a median $3.21M. They are safe and stuck.
- **Balanced sits on cash after season six** because land is bought one parcel a winter.
- **Weather decides the first two years.** A do-nothing fair misses a payment in 71.0% of runs. Balanced does in 42.7%.
- **Unknown real figures.** Ride ages, booth mix, sponsor prices, repair costs and vendor grades have no published source.

## Questions for the designer, Addendum 2

1. Is the "public stays away" rule right, or should reputation be allowed to fall below its floor in the run-down start?
2. Balanced first reaches 90% of today in a median year of 7. Should it be slower?
3. Should running without security hurt more at a small fair?
4. Should hall rents spread wider than Ohio's real range, so that hard-sell booths tempt the player more?
5. Should own stands cost management time or a capped number of lots, so they are not always worth having?

# Part 3. Addendum 3: food deal day and closing show

## Targets 25 to 33

18 of 18 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 25 | Regression: no deal days and no show | all earlier targets pass | 61 of 61 pass | hit |
| 26a | Thursday deal day at $3: visitors | up 6% to 12% | 7.6% | hit |
| 26b | Thursday deal day: food purchases per head | up at least 15% | 27.7% | hit |
| 26c | Thursday deal day: food spend per head | within 8% | -1.0% | hit |
| 26d | Thursday deal day: satisfaction and day profit | both up | +1.6 points, $64,980 | hit |
| 27 | Saturday deal day at $3 | under a third of the Thursday gain | $15,002 against $64,980 | hit |
| 28a | Two deal days a season | beat none and twelve on five-season net | none $2.59M, two $3.00M, twelve -$0.08M | hit |
| 28b | Four deal days: grade 3 and 4 return rate | visibly lower | grade 3 93.6% against 97.1%, grade 4 82.4% against 91.7% | hit |
| 29 | Deal day satisfaction gain, varied against bunched list | clearly larger | +1.6 against +0.5 | hit |
| 30a | Saturday fireworks, full crew: stay | 10 to 25 minutes longer | 12 minutes | hit |
| 30b | Saturday fireworks, full crew: sales after 19:00 | up 5% to 12% | 11.4% | hit |
| 30c | Saturday fireworks, full crew: satisfaction and day profit | up 1 to 3 points, profit up after cost | +2.0 points, $13,990 | hit |
| 30d | Saturday fireworks, lean crew: satisfaction | under half the full-crew gain | -1.9 | hit |
| 31 | Tuesday fireworks at $12,000 | do not pay on the day | -$8,372 full crew, -$6,497 lean | hit |
| 32a | Fridays and Saturdays: season net | above none and above every night | none $0.58M, weekends $0.61M, nightly $0.48M | hit |
| 32b | Every night: satisfaction | highest of the three | none 73.78, weekends 74.45, nightly 74.71 | hit |
| 33a | Zero officers, Saturday show night: serious incident | at least 5 points above no show | 83.7% against 62.1% | hit |
| 33b | Weighted plan, Saturday show night | at most 8% | fireworks 3.0%, drones 2.8% | hit |

## What matters most

1. **Two deal days are a treat, twelve are a trap.** Two Thursdays add $0.42M over five seasons. Twelve lose $2.67M, because only 32.5% of signature stands come back each winter, against 91.7% with none.
2. **The fair keeps the gain and vendors pay for it.** On a $3 Thursday the fair is up $64,980 while a grade 4 stand's take-home falls from $2,275 to $1,149.
3. **A closing show does raise satisfaction, if the exits work.** With a full exit crew fireworks add 2.0 points on a Saturday. With a lean crew the queue to leave turns that into -1.9.
4. **Fridays and Saturdays are the right nights.** They pay for themselves. A show every night costs $102,746 in the first season for the highest satisfaction of the three.
5. **A show without officers is dangerous.** Serious incidents go from 62.1% to 83.7% on a fine Saturday. Under the weighted plan they stay at 3.0%.

## Experiments

### Food deal day by price

Purchases per head rise and the average sale falls, so spend per head barely moves. On a Saturday the lots are nearly full, so most of the extra draw has nowhere to park.

| day | deal price | visitors | visitors % | purchases per head | food per head | lost to queues % | satisfaction | grade 2 take | grade 3 take | grade 4 take | change in day profit $ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Thursday | No deal | 76,428 | 0 | 1.18 | 9.48 | 0.1 | 76.5 | 422 | 1,136 | 2,275 | 0 |
| Thursday | $2 | 83,435 | 9.2 | 1.58 | 9.22 | 1.1 | 78.4 | 390 | 686 | 970 | 76,189 |
| Thursday | $3 | 82,268 | 7.6 | 1.51 | 9.38 | 1 | 78.1 | 436 | 793 | 1,149 | 64,980 |
| Thursday | $4 | 81,100 | 6.1 | 1.45 | 9.49 | 0.9 | 77.8 | 477 | 888 | 1,309 | 53,146 |
| Thursday | $5 | 79,932 | 4.6 | 1.38 | 9.56 | 0.7 | 77.5 | 512 | 971 | 1,448 | 40,708 |
| Saturday | No deal | 115,250 | 0 | 1.15 | 9.23 | 2.6 | 69.6 | 863 | 2,298 | 4,496 | 0 |
| Saturday | $2 | 117,384 | 1.9 | 1.53 | 8.92 | 4.2 | 70.4 | 721 | 1,419 | 2,209 | 15,393 |
| Saturday | $3 | 117,034 | 1.5 | 1.46 | 9.08 | 4.1 | 70.2 | 799 | 1,597 | 2,509 | 15,002 |
| Saturday | $4 | 116,680 | 1.2 | 1.4 | 9.19 | 3.9 | 70 | 871 | 1,764 | 2,790 | 13,329 |
| Saturday | $5 | 116,324 | 0.9 | 1.34 | 9.26 | 3.7 | 69.9 | 938 | 1,919 | 3,051 | 10,775 |

Normal weather, the `today` fair. Vendor columns are one stand's take-home for the day after its costs. The opening roster has no grade 1 stands.

### Deal days per season at $3

| deal days | which days | visitors yr 1 | net yr 1 | grade 2 back % | grade 3 back % | grade 4 back % | grade 4 stands yr 5 | vendor quality yr 5 | reputation after yr 5 | net yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 |  | 1,026,896 | 526,484 | 96.2 | 97.1 | 91.7 | 20 | 0.686 | 0.997 | 567,381 | 2,586,370 |
| 2 | Thu 2, Thu 9 | 1,038,018 | 648,621 | 96.3 | 96.8 | 90 | 17 | 0.68 | 1 | 596,162 | 3,003,837 |
| 4 | Thu 2, Tue 7, Wed 8, Thu 9 | 1,039,208 | 660,951 | 95 | 93.6 | 82.4 | 13 | 0.667 | 0.999 | 453,362 | 2,611,534 |
| 8 | Wed 1, Thu 2, Sun 5, Mon 6, Tue 7, Wed 8, Thu 9, Sun 12 | 1,040,335 | 669,897 | 91.9 | 85 | 61.3 | 5.7 | 0.632 | 0.992 | 80,630 | 1,456,528 |
| 12 | Wed 1, Thu 2, Fri 3, Sat 4, Sun 5, Mon 6, Tue 7, Wed 8, Thu 9, Fri 10, Sat 11, Sun 12 | 1,039,729 | 655,406 | 87.6 | 71.2 | 32.5 | 1.6 | 0.59 | 0.977 | -291,849 | -81,919 |

### The same deal Thursday with a varied and a bunched food list

| list | extra visitors | purchases per head % | food per head change | deal line | satisfaction change | change in day profit $ |
|---|---|---|---|---|---|---|
| Varied, 21 items | 5,840 | 27.7 | -0.1 | 1.9 | 1.56 | 64,980 |
| Bunched, 6 items | 5,657 | 20.6 | -0.55 | 0.54 | 0.48 | 56,472 |

### One closing show, normal weather

| day | show | exit crew | visitors | stay, minutes | sales after 19:00 % | show line | exit queue line | satisfaction change | cost $ | change in day profit $ |
|---|---|---|---|---|---|---|---|---|---|---|
| Tuesday | None |  | 76,660 | 246 | 0 | 0 | 0 | 0 | 0 | 0 |
| Tuesday | Fireworks | lean | 77,059 | 258 | 8.5 | 4 | -2.5 | 0.5 | 12,625 | -6,497 |
| Tuesday | Fireworks | full | 77,059 | 258 | 8.5 | 4 | 0 | 3 | 14,500 | -8,372 |
| Tuesday | Drone show | lean | 77,050 | 258 | 8.5 | 3.8 | -2.4 | 1.2 | 29,975 | -23,931 |
| Tuesday | Drone show | full | 77,050 | 258 | 8.5 | 3.8 | 0 | 3.6 | 31,850 | -25,806 |
| Saturday | None |  | 115,267 | 246 | 0 | 0 | 0 | 0 | 0 | 0 |
| Saturday | Fireworks | lean | 117,533 | 258 | 11.4 | 4 | -4 | -1.9 | 12,625 | 15,865 |
| Saturday | Fireworks | full | 117,533 | 258 | 11.4 | 4 | -0 | 2 | 14,500 | 13,990 |
| Saturday | Drone show | lean | 117,452 | 258 | 11.2 | 3.6 | -3.7 | -1.1 | 29,550 | -1,881 |
| Saturday | Drone show | full | 117,452 | 258 | 11.2 | 3.6 | -0 | 2.5 | 31,425 | -3,756 |

Weighted security plan. A lean crew is a quarter of the full one. Some booked drone shows are grounded by wind, and those nights are left in.

### Closing show schedules, full exit crew

Over five seasons every night still trails weekends ($2.94M against $3.47M). A drone show needs its sponsor to match fireworks.

| schedule | nights | visitors yr 1 | show cost yr 1 | net yr 1 | satisfaction yr 1 | reputation after yr 5 | net yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|
| None | 0 | 1,027,504 | 0 | 582,481 | 73.78 | 0.999 | 653,581 | 2,983,569 |
| Fireworks, Fridays and Saturdays | 4 | 1,034,291 | 53,720 | 608,547 | 74.45 | 1.001 | 802,095 | 3,474,918 |
| Fireworks, every night | 12 | 1,032,947 | 160,960 | 479,736 | 74.71 | 1.005 | 710,727 | 2,943,273 |
| Drone show, Fridays and Saturdays | 4 | 1,034,118 | 116,700 | 543,972 | 74.64 | 1.004 | 772,237 | 3,259,611 |
| The same with a drone sponsor | 4 | 1,034,118 | 116,700 | 588,972 | 74.64 | 1.004 | 817,049 | 3,481,058 |

Weighted security plan, everything else default.

### Managers with and without deal days and shows, run-down start

Balanced does better with events: 81.0% of runs reach 90% of today by season eight, against 70.3%. Greedy falls faster.

| manager | events | paid by yr 6 % | fired by yr 4 % | 90% of today by yr 8 % | visitors yr 6 | satisfaction yr 6 | seasons with a show % |
|---|---|---|---|---|---|---|---|
| balanced | without | 86 | 12.5 | 70.3 | 863,638 | 72.7 | 0 |
| balanced | with | 88.5 | 10.5 | 81 | 898,632 | 74.1 | 60 |
| greedy | without | 0 | 68.5 | 0 | 228,447 | 30.1 | 0 |
| greedy | with | 0 | 99 | 0 |  |  | 0 |

Balanced runs two deal Thursdays and weekend fireworks once it holds ten times the season cost in cash. Greedy runs deal days every day.

### Closing shows and night trouble, fine Saturday

A quarter fewer officers is enough to turn a safe show night into a risky one.

| security | show | any serious incident % | serious incidents a night | of those, from 20:00 on % | peak tension | mean evening crowd | day profit $ |
|---|---|---|---|---|---|---|---|
| No night officers | None | 62.1 | 0.66 | 75.7 | 97 | 35,244 | 1,179,362 |
| No night officers | Fireworks | 83.7 | 1.17 | 82.3 | 98 | 40,795 | 1,123,697 |
| No night officers | Drone show | 82.6 | 1.15 | 82.2 | 98 | 40,622 | 1,108,933 |
| Weighted plan | None | 0 | 0 | 0 | 71 | 36,756 | 1,249,134 |
| Weighted plan | Fireworks | 3 | 0.03 | 86.7 | 96 | 43,280 | 1,260,731 |
| Weighted plan | Drone show | 2.8 | 0.03 | 85.7 | 96 | 43,097 | 1,243,640 |
| Weighted plan, a quarter fewer officers | None | 3.9 | 0.04 | 69.2 | 84 | 36,630 | 1,252,464 |
| Weighted plan, a quarter fewer officers | Fireworks | 16.2 | 0.16 | 90.7 | 98 | 42,925 | 1,249,501 |
| Weighted plan, a quarter fewer officers | Drone show | 15.7 | 0.16 | 90.4 | 98 | 42,735 | 1,232,468 |

### Shows lost to weather

| show | schedule | nights booked | cancelled % | cancelled per season | seasons with at least one % | money lost per season $ | show cost per season $ |
|---|---|---|---|---|---|---|---|
| Fireworks | Fridays and Saturdays | 4 | 17.7 | 0.71 | 47 | 6,010 | 53,758 |
| Fireworks | Every night | 12 | 18 | 2.16 | 75.7 | 18,343 | 161,052 |
| Drone show | Fridays and Saturdays | 4 | 21.8 | 0.87 | 56.2 | 15,278 | 116,905 |
| Drone show | Every night | 12 | 22.1 | 2.66 | 88 | 46,515 | 350,130 |

Money lost is half the show price and the exit crew, which is on site by then.

## New settings that matter most

| setting | value | where it comes from |
|---|---|---|
| Default deal price | $3 | Ohio 2026 $3 Thursdays |
| Extra visits on a $3 day | 7.8% for average price sensitivity | design choice, fitted to the target |
| Extra cost per dollar sold on a deal day | 7.5% | design choice |
| Extra chance to quit per deal day past two: grade 3, 4 | 1.2%, 2.1999999999999997% | design choice |
| Fireworks and drone show, per night | $12,000, $30,000 | design choice, the spec's starting points. Neither needed changing |
| Exit crew, per show night | $2,500 | design choice |
| Guests held back in the last three hours | 56.00000000000001% of those leaving | design choice |
| Extra evening arrivals, weekday and weekend | 3.5000000000000004%, 13% | design choice |
| Drone sponsor | $45,000 | design choice, a season |

## How Addendum 3 was read, and what was added

- **The managers with events are a separate set.** Adding events to the original bots would have changed every loan result, so the earlier tables keep the original bots.
- **Deal days fade.** Past two a season the extra draw thins, on top of the vendor effects.
- **Full days replace, not add.** The extra draw shrinks once the lots pass 68% use and is gone at 97%.
- **People spend less while they watch.** Food and ride sales in the show hour are cut to 60%. Without this, sales after 19:00 rose past the 12% limit.
- **Show tests use the weighted security plan.** The default plan is thin on a Saturday, and with it a show night caused enough trouble to cancel its own profit in early tests.
- **The exit crew is billed only on show nights** and defaults to full. A cancelled show still owes for it.
- **Deal prices are held between $2 and $5.**

## What looked wrong or arbitrary in Addendum 3

- **A $2 deal beats $3 on day profit for the fair.** The model has no direct reason for the player to stop at $3 beyond vendor take-home.
- **Year-one net keeps rising up to eight deal days.** Like commission, the damage shows only in later winters. The player needs a warning.
- **The show line hits its cap on most fine nights**, so a bigger show would add nothing yet.
- **No real figure exists for any show effect or cost.** The size of the Saturday gain is a guess that fits the target.

## Questions for the designer, Addendum 3

1. Should vendors complain during the season when deal days are too many, so the cost is visible before winter?
2. Should the exit crew be a season-long hire that also helps on concert nights?
3. Is it right that a show can lose satisfaction when the exits are understaffed?

# Part 4. Addendum 4: themed days

## Targets 34 to 44

17 of 17 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 34 | Regression: no cards on the calendar | all earlier targets pass | 79 of 79 pass | hit |
| 35a | Every discount card on a Tuesday: visitors | up 3% to 12% | senior 9.5%, family 10.1%, veterans 3.9%, college 6.1%, kids 5.0%, charity 10.7%, freeMorning 8.4% | hit |
| 35b | Every discount card on a Tuesday: gate yield per head | lower | senior -16.7%, family -18.9%, veterans -4.0%, college -4.6%, kids -0.9%, charity -11.9%, freeMorning -13.9% | hit |
| 35c | Family Discount Day: family share and ride purchases | share up at least 5 points, purchases per head up | +6.0 points, +39.3% | hit |
| 36 | Shifted visits: share of the extra crowd taken from other days | 20% to 40% | senior 29.9%, family 29.9%, veterans 29.6%, college 29.6%, kids 29.6%, charity 29.9%, freeMorning 22.7% | hit |
| 37a | Real 2026 calendar: season attendance and satisfaction | up 2% to 6%, satisfaction up | 2.5%, 73.69 to 74.35 | hit |
| 37b | Real 2026 calendar: year-one net | within $200,000 either way | -$119,929 | hit |
| 37c | Real 2026 calendar: after five seasons | higher reputation, five-season net not lower | reputation 0.997 to 1.003, net $2.59M to $2.68M | hit |
| 38 | A discount card every day | gate per head down at least 15%, net at least $300,000 below the real calendar | -15.6%, -$884,168 | hit |
| 39 | Placement: Family Discount Day | Monday beats Saturday on day profit | -$36,767 against -$122,502 | hit |
| 40a | College Student Day: sales after 19:00 and beer | both up | sales 14.4%, beer 61.1% | hit |
| 40b | College Student Day: late tension with zero officers | visibly higher | 20.7 against 16.8 | hit |
| 40c | College Student Day under the weighted plan: serious incident | moves by at most 2 points | 1.7% against 0.2% | hit |
| 41 | Senior Day on a hot day: heat events | more than a normal hot day, about normal with two stations | 3.14 against 2.02, 2.07 with two stations | hit |
| 42 | Kids Day with few kiddie rides | under half the gain of a rich lineup | $305 against $39,996, 1,068 extra visitors against 4,688 | hit |
| 43 | Repeats: draw of a second use | at most 70% of the first | Senior 55.2%, Family 55.2%, College 55.2% | hit |
| 44 | Veterans and Military Day with zero officers: serious incident | 10% to 25% lower, unpatrolled Saturday above 45% | Sunday -22.3%, Saturday -15.3%; Saturday risk 52.6% | hit |

Targets 37 and 38 pull against each other. Deeper discounts make the everyday-discount plan fail as intended but also drag down the real calendar. Both hold with the prices below, and target 38's gate figure passes narrowly.

## What matters most

1. **The real calendar is worth running.** Season attendance rises 2.5%. Year-one net falls $119,929. Five-season net ends $92,308 higher. With the two $3 Thursdays, $455,907 higher.
2. **Discounts every day are ruinous.** Gate per head falls 15.6% and the first season loses $0.48M.
3. **Few cards pay on the day.** On a Tuesday, Kids Day, College Student Day and Charity Drive Day make money and Veterans Day breaks about even. Senior Day and Family Discount Day buy goodwill and crowds at a loss.
4. **Where a card goes matters.** Family Discount Day costs $36,767 on a Monday and $122,502 on a Saturday.
5. **Veterans and Military Day calms the night without replacing officers.** With none on duty, the chance of a serious incident falls 22.3% on a Sunday and 15.3% on a Saturday, which still leaves 52.6%.

## Experiments

### Each theme card alone

Senior Day and Free Morning run through the new cards and give the same numbers as experiment 8.

| day | card | visitors | visitors % | families % | adults % | seniors % | teens % | gate per head | food per head | rides per head | ride purchases per head | satisfaction | change in day profit $ | taken from other days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Tuesday | No card | 76,660 | 0 | 39.9 | 35.3 | 10.4 | 14.4 | 7.2 | 9.48 | 3.61 | 3.61 | 76.5 | 0 | 0 |
| Tuesday | Senior Day | 83,921 | 9.5 | 36.3 | 33.9 | 16.6 | 13.1 | 6 | 9.18 | 3.34 | 3.34 | 77.9 | -34,027 | 2,174 |
| Tuesday | Family Discount Day | 84,434 | 10.1 | 45.8 | 31.7 | 9.4 | 13.2 | 5.84 | 9.39 | 3.5 | 5.03 | 77.5 | -38,107 | 2,325 |
| Tuesday | Veterans and Military Day | 79,674 | 3.9 | 39.5 | 36.6 | 10.3 | 13.6 | 6.91 | 9.49 | 3.54 | 3.54 | 78.9 | 2,578 | 892 |
| Tuesday | College Student Day | 81,307 | 6.1 | 37.5 | 39.1 | 9.8 | 13.6 | 6.87 | 9.67 | 3.47 | 3.47 | 77 | 18,748 | 1,376 |
| Tuesday | Kids Day | 80,505 | 5 | 42.8 | 33.6 | 9.9 | 13.7 | 7.14 | 9.46 | 3.62 | 3.91 | 77.4 | 30,422 | 1,138 |
| Tuesday | Sensory Friendly Morning | 76,897 | 0.3 | 40.1 | 35.2 | 10.4 | 14.4 | 7.2 | 9.48 | 3.59 | 3.59 | 77.7 | -477 | 0 |
| Tuesday | Charity Drive Day | 84,898 | 10.7 | 40.5 | 35.2 | 10.1 | 14.2 | 6.34 | 9.44 | 3.62 | 3.62 | 77.8 | 12,976 | 2,463 |
| Tuesday | Cause Day | 76,660 | 0 | 39.9 | 35.3 | 10.4 | 14.4 | 7.2 | 9.48 | 3.61 | 3.61 | 77 | -1,000 | 0 |
| Tuesday | Free Morning | 83,092 | 8.4 | 40.2 | 34.9 | 10.6 | 14.2 | 6.2 | 9.6 | 3.68 | 3.68 | 77.7 | -10,066 | 1,459 |
| Saturday | No card | 115,250 | 0 | 40.6 | 34.5 | 10.6 | 14.3 | 7.39 | 9.23 | 3.6 | 3.6 | 69.6 | 0 | 0 |
| Saturday | Senior Day | 119,684 | 3.8 | 38.9 | 33.9 | 13.5 | 13.7 | 6.39 | 9.07 | 3.47 | 3.47 | 69.2 | -80,479 | 1,516 |
| Saturday | Family Discount Day | 119,936 | 4.1 | 43.4 | 32.8 | 10.1 | 13.7 | 6.04 | 9.14 | 3.45 | 4.97 | 68.5 | -123,140 | 1,635 |
| Saturday | Veterans and Military Day | 117,229 | 1.7 | 40.4 | 35.2 | 10.6 | 13.9 | 7.08 | 9.22 | 3.58 | 3.58 | 71.4 | -17,939 | 560 |
| Saturday | College Student Day | 118,228 | 2.6 | 39.5 | 36.3 | 10.3 | 13.9 | 7.03 | 9.33 | 3.51 | 3.51 | 68.9 | -20,432 | 1,178 |
| Saturday | Kids Day | 117,743 | 2.2 | 41.9 | 33.7 | 10.4 | 13.9 | 7.32 | 9.2 | 3.59 | 3.87 | 69.4 | 11,363 | 822 |
| Saturday | Sensory Friendly Morning | 115,407 | 0.1 | 40.7 | 34.5 | 10.6 | 14.2 | 7.39 | 9.22 | 3.58 | 3.58 | 70.7 | -1,718 | 0 |
| Saturday | Charity Drive Day | 120,150 | 4.3 | 40.9 | 34.5 | 10.5 | 14.2 | 6.48 | 9.17 | 3.59 | 3.59 | 68.8 | -65,101 | 1,807 |
| Saturday | Cause Day | 115,250 | 0 | 40.6 | 34.5 | 10.6 | 14.3 | 7.39 | 9.23 | 3.6 | 3.6 | 70.1 | -1,000 | 0 |
| Saturday | Free Morning | 123,387 | 7.1 | 40.9 | 34.2 | 10.8 | 14.1 | 6.36 | 9.29 | 3.68 | 3.68 | 66.3 | -35,099 | 944 |

Normal weather. Ride purchases are counted at normal prices, so a cheap wristband does not hide them. The last column is over the other eleven days of an ordinary-weather season.

### Theme calendars over a season, today start

The two weekday discounts alone cost more than they return. The free cards and the money-making ones carry the full calendar.

| calendar | cards | visitors yr 1 | gate per head yr 1 | net yr 1 | satisfaction yr 1 | reputation after yr 5 | visitors yr 5 | net yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|---|
| No cards | 0 | 1,026,896 | 7.35 | 526,484 | 73.69 | 0.997 | 1,023,211 | 567,381 | 2,586,370 |
| Real 2026 calendar | 10 | 1,052,589 | 7.01 | 406,555 | 74.35 | 1.003 | 1,072,932 | 695,411 | 2,678,678 |
| Real calendar with its two $3 Thursdays | 10 | 1,063,897 | 7.01 | 528,580 | 74.6 | 1.006 | 1,073,375 | 699,067 | 3,042,277 |
| A discount card every day | 12 | 1,052,333 | 6.2 | -477,613 | 74.04 | 1.001 | 1,063,277 | -299,375 | -2,050,025 |
| Weekday discounts only (cautious) | 2 | 1,036,984 | 7.15 | 411,922 | 73.93 | 0.999 | 1,040,960 | 525,704 | 2,233,015 |
| Balanced manager's own pick | 10 | 1,063,897 | 7.01 | 528,580 | 74.6 | 1.006 | 1,073,375 | 699,067 | 3,042,277 |

Default settings, no loan. The balanced pick is the real calendar plus two deal Thursdays, so it equals the row above it.

### Managers with events and theme cards, run-down start

While its crowd is under 85% of today, balanced runs only the cards that cost little or pay for themselves, then moves to the full calendar. An early version that ran every discount from year one paid off its loan less often. The cautious manager still does that, and it hurts.

| manager | uses | paid by yr 6 % | fired by yr 10 % | 90% of today by yr 8 % | visitors yr 6 | satisfaction yr 6 | mean net, yrs 1 to 6 |
|---|---|---|---|---|---|---|---|
| cautious | none | 58.8 | 42 | 29.8 | 772,541 | 67.6 | 669,128 |
| cautious | cards | 43.3 | 58.2 | 23.7 | 773,590 | 66.7 | 584,072 |
| balanced | none | 86 | 15.5 | 70.3 | 863,638 | 72.7 | 938,657 |
| balanced | deals and shows | 88.5 | 13 | 81 | 898,632 | 74.1 | 959,378 |
| balanced | deals, shows and cards | 87.7 | 14.2 | 83.5 | 918,184 | 74.6 | 947,345 |

### Family Discount Day on a Monday and on a Saturday

| day | lot use before % | extra visitors | extra turned away | gate change $ | food and ride sales change $ | satisfaction change | change in day profit $ | change in season net $ |
|---|---|---|---|---|---|---|---|---|
| Monday | 58.7 | 7,763 | 0 | -57,696 | 86,580 | 1 | -36,767 | -59,002 |
| First Saturday | 96.2 | 4,772 | 572 | -127,005 | 33,271 | -1.1 | -122,502 | -128,357 |

### Senior Day in the heat

Older guests are more at risk, so two cooling stations only bring heat events back to a normal hot day.

| case | visitors | seniors % | heat events | heat line | time in exhibit halls % | satisfaction | change in day profit $ |
|---|---|---|---|---|---|---|---|
| Normal hot Tuesday | 67,450 | 10.3 | 2.02 | -5.6 | 23.1 | 71 | 0 |
| Senior Day, no cooling | 73,762 | 16.4 | 3.14 | -6.2 | 24.5 | 71.9 | -36,556 |
| Senior Day, 2 stations | 73,762 | 16.4 | 2.07 | -4.1 | 24.5 | 74 | -31,988 |

### College Student Day on a Thursday evening

| security | day | visitors | adults % | sales after 19:00 | beer sales | mean evening crowd | mean tension from 20:00 | peak tension | serious incident % |
|---|---|---|---|---|---|---|---|---|---|
| No night officers | No card | 76,399 | 35.3 | 274,055 | 13,912 | 23,674 | 16.8 | 72 | 20.2 |
| No night officers | College Student Day | 81,026 | 39.1 | 313,518 | 22,408 | 25,904 | 20.7 | 81 | 28.3 |
| Weighted plan | No card | 76,404 | 35.3 | 278,167 | 13,955 | 23,798 | 4.4 | 30 | 0.2 |
| Weighted plan | College Student Day | 81,035 | 39.1 | 320,583 | 22,528 | 26,100 | 6.7 | 42 | 1.7 |

### Kids Day on a Tuesday by ride lineup

The gain depends on rides that small children can use. A thrill-heavy lineup barely covers the setup cost.

| lineup, thrill / family / kiddie | choice for small children | extra visitors | extra family members | ride sales change $ | satisfaction change | change in day profit $ | before the setup cost $ |
|---|---|---|---|---|---|---|---|
| Ohio 2026 mix, 24 / 14 / 17 | 1 | 3,844 | 3,915 | 14,285 | 0.9 | 30,422 | 36,422 |
| Rich in kiddie rides, 15 / 12 / 28 | 1.09 | 4,688 | 4,773 | 19,238 | 0.9 | 39,996 | 45,996 |
| Poor in kiddie rides, 45 / 8 / 2 | 0.71 | 1,068 | 1,088 | 1,833 | 1 | 305 | 6,305 |

### Veterans and Military Day with no night officers

The effect is presence and a different evening crowd. It never counts as officers and costs nothing in the security budget.

| day | card | visitors | unsupervised teens | mean tension from 20:00 | peak tension | serious incident % | relative change % |
|---|---|---|---|---|---|---|---|
| Sunday | No card | 102,699 | 3,080 | 25.8 | 93 | 44.9 |  |
| Sunday | Veterans and Military Day | 106,296 | 2,601 | 20.4 | 86 | 34.9 | -22.3 |
| Saturday | No card | 119,631 | 3,575 | 34.6 | 97 | 62.1 |  |
| Saturday | Veterans and Military Day | 120,474 | 3,049 | 29.1 | 95 | 52.6 | -15.3 |

Fine weather. The daytime patrol stays on duty in every row.

### Using the same card again

Shifted visits also pull from the other card days, so a second use draws a little less than the 60% setting.

| card | uses | 1st use, visitors % | 2nd % | 3rd % | 4th % | extra visitors, season | goodwill points | change in season net $ |
|---|---|---|---|---|---|---|---|---|
| Senior Day | 1 | 9.5 |  |  |  | 5,078 | 1.5 | -58,598 |
| Senior Day | 2 | 9.3 | 5.1 |  |  | 8,130 | 2.4 | -118,502 |
| Senior Day | 4 | 10 | 5.3 | 2.8 | 1.6 | 11,018 | 3.3 | -231,915 |
| Family Discount Day | 1 | 10.1 |  |  |  | 5,438 | 1.2 | -64,386 |
| Family Discount Day | 2 | 10 | 5.5 |  |  | 8,701 | 1.9 | -144,610 |
| Family Discount Day | 4 | 10.7 | 5.7 | 3 | 1.7 | 11,791 | 2.6 | -328,634 |
| College Student Day | 1 | 6.1 |  |  |  | 3,268 | 0.8 | 3,304 |
| College Student Day | 2 | 6 | 3.3 |  |  | 5,181 | 1.3 | -6,939 |
| College Student Day | 4 | 6.4 | 3.4 | 1.8 | 1 | 7,066 | 1.7 | -45,022 |

Ordinary weather every day. Cards run from Monday to Thursday of the second week, so the days are alike.

## New settings that matter most

| setting | value | where it comes from |
|---|---|---|
| Share of extra visits taken from other days | 30% | design choice, inside the target range |
| Draw of each further use of a card | 60% of the last | design choice |
| Goodwill cap over a season | 9 points | design choice |
| Family Discount Day, gate paid: families, adults | 70%, 88% | design choice around Ohio's $10 adults and free children |
| Family Discount Day wristband | $20 until 17:00 | Ohio 2026 |
| Veterans and Military Day calm | 15% fewer unsupervised teens, 1.7 tension an hour | design choice, designer's idea |
| Senior Day heat risk | 1.42 times normal | design choice |

## How Addendum 4 was read, and what was added

- **Cards are data** in `themes.cards`, and the calendar holds one card a day. Experiment 8 also tested both old promotions on one day, so a combined card exists for that row only.
- **Senior Day's knock-ons come from the crowd mix.** Seniors already arrive early, stay indoors and skip rides in the model. Only the heat risk is new.
- **Shifted visits are worked out from the calendar before any weather**, so the order of play cannot change them.
- **The real calendar here is the cards alone.** The $3 Thursdays are shown as a separate row, because they belong to Addendum 3. The first Thursday was also a kids' day in Ohio. One card a day means it holds the sensory morning only.
- **The everyday-discount plan alternates Family Discount Day and Senior Day**, the two deepest cuts.
- **"A heavy load on kiddie rides" is not modeled.** Rides have no queues or capacity in this part. Addendum 5 adds them.
- **Health screenings and the free tribute concert** from Ohio's Senior Day are left out.

## What looked wrong or arbitrary in Addendum 4

- **Senior Day draws a lot.** It keeps the old 75% lift in seniors, which gives 9.5% more visitors. No real figure was found.
- **Kids Day pays even on a Saturday**, so it may be too strong next to the other cards.
- **Sensory Friendly Morning and Cause Day have almost no downside**, so a player will always use them. The goodwill cap is the only limit.

## Questions for the designer, Addendum 4

1. Should cards be scarce, for example a set number of discount days a season?
2. Should Senior Day be a smaller draw, or cost less?
3. Should some guests dislike a calendar with too many cause and sponsor days?

## Next steps across Addenda 2 to 4

Addendum 5 has since done the first two.

1. **Give rides capacity and queues.** Family Discount Day and Kids Day should strain the kiddie rides, and today they cannot.
2. **Show vendor mood during the season.** Commission, deal days and cheap own stands all look like free money until winter.
3. **Test the systems together.** Each was tuned mostly on its own. The managers in the last tables of parts 3 and 4 are the only combined runs.

# Part 5. Addendum 5: hourly steps, ride lines, vendor mood and concert acts

Four parts, built in order. Experiments 1 to 36 and their targets still run with all of them off, and their files did not change by a byte.

## E1. Hourly steps

### Target 45

1 of 1 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 45 | Stepped day against the whole day | every field equal for every seed | 0 of the values differ over 3,600 days, 300 seeds in each of 12 settings | hit |

### What matters most

1. **The game can stop between any two hours.** `beginDay`, `advanceHour` and `finishDay` give the same day as one `simulateDay` call, down to the last digit.
2. **A saved game is plain JSON.** The test turns the day into text and back before every hour.
3. **The luck of a day is drawn before it starts**, so stopping, saving or replaying an hour cannot change it. Making a different choice at 20:00 and replaying meets the same luck.

### Experiments

#### Hour by hour against the whole day

| start | settings | days compared | values compared | incidents in them | values that differ |
|---|---|---|---|---|---|
| today, newer systems neutral | Default | 300 | 66,320 | 4 | 0 |
| today, newer systems neutral | Greedy, no officers | 300 | 66,965 | 133 | 0 |
| today, newer systems neutral | Balanced with events and cards | 300 | 66,340 | 8 | 0 |
| today, newer systems neutral | Every switch on | 300 | 66,300 | 0 | 0 |
| today, newer systems on | Default | 300 | 66,320 | 4 | 0 |
| today, newer systems on | Greedy, no officers | 300 | 66,965 | 133 | 0 |
| today, newer systems on | Balanced with events and cards | 300 | 66,350 | 10 | 0 |
| today, newer systems on | Every switch on | 300 | 66,300 | 0 | 0 |
| run-down | Default | 300 | 66,300 | 0 | 0 |
| run-down | Greedy, no officers | 300 | 66,500 | 40 | 0 |
| run-down | Balanced with events and cards | 300 | 66,300 | 0 | 0 |
| run-down | Every switch on | 300 | 66,300 | 0 | 0 |

Weather and day of the season rotate with the seed, so all five kinds of weather and all twelve days appear in every row. The stepped day is turned into JSON text and read back before each hour.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Guests who go home when the player closes their zone | 25% | design choice, under the 35% who leave after a fight |

### How E1 was read, and what was added

- **Officers can be changed at any hour but count and are paid only from 18:00**, as in the original plan. Extra ones cost the usual hourly rate from the hour they start.
- **Buses called mid-day reach only the guests still to come.** The lot is charged for the hours left.
- **A cool room is one more cooling station**, for that zone and day, charged for the hours left and with no setup cost.
- **Closing a zone** sends some of its guests home and the rest to the zones still open, which get more crowded. Closing the fair before 22:00 cancels a booked show, and half its price is still owed.
- **Staff move by headcount** between gate, sanitation and maintenance. Total wages stay the same.
- **Added:** the season loop was split the same way (`beginSeason`, `openDay`, `closeDay`, `finishSeason`), so a game does not have to copy the rules for bad press and shifted visits.

### What looked wrong or arbitrary in E1

- **Officers can be added at any hour with no call-out fee or delay.** A player could run bare until trouble shows, then flood a zone.
- **Closing early on a concert night refunds nobody.** The original early-close policy has the same gap.

### Questions for the designer, E1

1. Should officers called in at night cost more, or take an hour to arrive?
2. Should closing early on a concert night refund the tickets?

## E2. Ride capacity and lines

### Targets 46 to 49

7 of 7 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 46a | Regression: ride lines off and mood ignored | all earlier targets pass | 96 of 96 pass | hit |
| 47a | Ride lines on: ride spend per head over a season | $3.00 to $3.50 | $3.18 | hit |
| 47b | Ride sales lost to lines | fine Saturday 3% to 8%, normal Tuesday under 1% | Sat 7.2%, Tue 0.0% | hit |
| 48a | Family Discount Day on a Monday: longest wait on rides for small children | at least doubled, and at least 5 minutes | 25.0 against 0.2 minutes | hit |
| 48b | Kids Day at midday: longest wait on rides for small children | at least doubled, and at least 5 minutes | 24.3 against 0.2 minutes | hit |
| 48c | Eight more kiddie rides on those days: sales lost to lines | cut by at least half | Family Discount Day 55.9% less, Kids Day 97.9% less | hit |
| 49 | The run-down fair's old rides on a fine Saturday | at least 10% of ride sales lost at 75% of today's crowd | 10.5% at 74.9% | hit |

Target 48 asks for a doubled wait. A normal Monday has almost no wait, so doubling alone would mean little. The check also asks for at least five minutes.

### What matters most

1. **Lines are a Saturday problem.** A fine Saturday loses 7.2% of ride sales, mostly on thrill rides, and a normal Tuesday loses 0.0%. Over a season it is 1.24%.
2. **A discount only sells what the rides can carry.** Family Discount Day loses $12,182 of ride sales to lines. Eight more kiddie rides bring that down to $5,371.
3. **The old carnival is the choke point of the run-down fair.** At three quarters of today's crowd it loses 10.5% of ride sales, so a better contract has to come before the crowd does.
4. **Mechanics earn their pay on busy days.** With none, a fine Saturday loses 24.8% of ride sales. At the normal level it loses 7.2%.

### Experiments

#### Ride lines by day and lineup

| day | lineup, thrill / family / kiddie | visitors | rides wanted per head | ride spend per head | lost to lines $ | lost % | thrill lost $ | family lost $ | kiddie lost $ | thrill wait, min | family wait | kiddie wait | small children wait | ride line score |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Normal Tuesday | Ohio 2026 list, 24 / 14 / 17 | 76,660 | 1 | 3.61 | 2 | 0 | 2 | 0 | 0 | 2 | 0 | 0 | 1 | -0.01 |
| Normal Tuesday | Poor in kiddie rides, 45 / 8 / 2 | 76,452 | 0.94 | 3.23 | 11,747 | 4.54 | 0 | 31 | 11,716 | 0 | 4 | 32 | 25 | -0.24 |
| Normal Tuesday | Run-down fair's old rides, 75% of today's crowd | 57,238 | 0.57 | 2.04 | 744 | 0.63 | 733 | 7 | 3 | 27 | 1 | 0 | 0 | -0.22 |
| Fine Saturday | Ohio 2026 list, 24 / 14 / 17 | 119,742 | 0.99 | 3.33 | 31,122 | 7.24 | 27,030 | 6 | 4,086 | 45 | 4 | 25 | 25 | -1.45 |
| Fine Saturday | Poor in kiddie rides, 45 / 8 / 2 | 119,506 | 0.93 | 3.03 | 38,175 | 9.54 | 33 | 10,908 | 27,233 | 3 | 45 | 45 | 25 | -0.87 |
| Fine Saturday | Run-down fair's old rides, 75% of today's crowd | 89,719 | 0.57 | 1.85 | 19,486 | 10.5 | 18,939 | 404 | 143 | 45 | 21 | 8 | 5 | -0.87 |

Waits are the day's longest, averaged over days. Guests give up after 25, 35, 45 minutes (small children, older children, everyone else), so no wait goes past that.

#### Maintenance level on a fine Saturday

Going from half a crew to a full one pays for itself in a day. Past the normal level the gain is smaller than the wages.

| maintenance level | ride-hours broken | lost to lines % | lost to lines $ | fair share of rides $ | crew wages, day $ |
|---|---|---|---|---|---|
| 0 | 210.7 | 24.8 | 106,699 | 113,058 | 0 |
| 0.5 | 93.7 | 10.7 | 45,949 | 134,315 | 4,068 |
| 1 | 49.6 | 7.2 | 31,122 | 139,504 | 8,136 |
| 1.5 | 33.5 | 6.3 | 26,932 | 140,970 | 12,204 |
| 2 | 25.5 | 5.8 | 25,064 | 141,623 | 16,272 |

One day only. The usual yearly effect of maintenance on wear comes on top.

#### Ride lines on theme days

Family Discount Day was a sure crowd-pleaser in Part 4. With lines on it costs some satisfaction, and the ride money it was missing shows up as people walking away.

| day | card | lineup | visitors | rides wanted | ride spend per head | lost to lines $ | lost % | kiddie lost $ | small children wait, min | the same, 11:00 to 14:00 | ride line score |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Monday | No card | Ohio 2026 list | 70,319 | 70,981 | 3.65 | 1 | 0 | 0 | 0.2 | 0 | 0 |
| Monday | Family Discount Day | Ohio 2026 list | 78,082 | 110,806 | 3.37 | 12,182 | 4.42 | 11,072 | 25 | 25 | -1.2 |
| Monday | No card | Eight more kiddie rides | 70,452 | 74,054 | 3.8 | 1 | 0 | 0 | 0.2 | 0 | 0 |
| Monday | Family Discount Day | Eight more kiddie rides | 78,230 | 116,302 | 3.62 | 5,371 | 1.86 | 4,211 | 25 | 22.6 | -1.15 |
| Tuesday | No card | Ohio 2026 list | 76,660 | 76,624 | 3.61 | 2 | 0 | 0 | 0.6 | 0.2 | -0.01 |
| Tuesday | Kids Day | Ohio 2026 list | 80,505 | 87,065 | 3.6 | 1,122 | 0.39 | 1,109 | 24.3 | 24.3 | -0.09 |
| Tuesday | No card | Eight more kiddie rides | 76,794 | 79,811 | 3.76 | 2 | 0 | 0 | 0.5 | 0.2 | -0.01 |
| Tuesday | Kids Day | Eight more kiddie rides | 81,470 | 92,323 | 3.78 | 24 | 0.01 | 10 | 4.3 | 3.8 | -0.03 |

Normal weather. The last two waits are the longest on rides that small children can use.

#### Whole seasons with ride lines off and on

Lines cost a little reputation each year, and most of the five-season loss comes from that rather than from lost ride sales.

| ride lines | ride spend per head yr 1 | lost to lines yr 1 % | satisfaction yr 1 | net yr 1 | five-season net | reputation after yr 5 | balanced: loan paid by yr 6 % | balanced: 90% of today by yr 8 % |
|---|---|---|---|---|---|---|---|---|
| off | 3.22 | 0 | 73.72 | 545,645 | 2,599,729 | 0.997 | 87 | 82.3 |
| on | 3.18 | 1.24 | 73.35 | 531,193 | 2,309,282 | 0.992 | 87 | 80.7 |

The first six figures are the `today` start with the newer systems on and default settings, no loan. The last two are the balanced manager with events and cards from the run-down start.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Riders an hour | thrill 185, family 260, kiddie 155, others 110 to 335 | design choice by kind of ride, in `src/data/ohio_rides.ts`. Not published |
| Rides on one wristband | 12 | design choice, about $3.17 a ride at $38 |
| Price of a single ride | $4.50 | design choice around 3 credits at $1 (Ohio 2022) |
| Patience: small children, older children, others | 25, 35, 45 minutes | design choice |
| Time to fix a ride | 2 hours at the normal crew | design choice |
| Breakdowns per year of age past 7 | +9% | design choice |
| Ride line score | 7 points per hour in line per visitor, at most 5 | design choice |

### How E2 was read, and what was added

- **Lines switch on with the newer systems**, in the run-down start and in `today` with them on. The last argument of `newFair` turns them off. Experiments 1 to 36 use that.
- **Guests with the fewest rides open to them are placed first.** Everyone else walks to a shorter line. A small child cannot, so children wait longest.
- **A guest who gives up is a lost sale**, wristband or not. In life a wristband is already paid for, so the loss would come later, as fewer wristbands sold.
- **Breakdowns are now separate events.** The older average downtime still trims ride demand as before, and a broken ride also takes no riders until it is fixed. A small part of that is counted twice.
- **Added: older rides break more often.** Without it the run-down fair's rides lost just under 10%.
- **The South Midway parcel** adds the same share to capacity as it does to demand.

### What looked wrong or arbitrary in E2

- **The capacities are low for real rides.** Ride spending is anchored near $3.20 a guest, which works out to about one ride each. For 55 rides to fill up on that, each must carry only 110 to 335 people an hour.
- **Thrill rides hold the longest lines on Saturday**, at the 45 minute limit for most of the evening. Teens are 14% of guests and take over a third of the rides.
- **A longer wait does not send anyone to buy food or see an exhibit.** They stay on the Midway and keep spending as before.

### Questions for the designer, E2

1. Should the player be able to sell a pass that skips the line, or cap wristband sales on a busy day?
2. Should people in line spend less on food, or more?
3. Is a loss of about 7% on a fine Saturday enough for the player to notice?

## E3. Vendor mood during the season

### Targets 46 and 50 to 52

7 of 7 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 46b | Vendor mood switched on | no result changes | 0 of 120 five-season runs changed | hit |
| 50 | Mood and the winter decision | lowest band leaves at least three times as often as the highest | 91.8% against 3.1% | hit |
| 51a | 25% commission: a warning by day 4 of season one | at least 90% of runs | 93.7% | hit |
| 51b | 15% with two deal days: a warning at any time in season one | at most 10% of runs | 8.0% | hit |
| 51c | Twelve deal days: a warning by day 6 of season one | at least 90% of runs | 100.0% | hit |
| 52a | Every warning names two different causes | all of them | 6162 of 6162 | hit |
| 52b | The first cause matches the setting that was changed | at least 80% of the runs in target 51 | 25% commission 93.5%, twelve deal days 100.0% | hit |

Target 51 does not name a start. It is measured in `today` with the newer systems on. In the run-down start the same 25% commission brings a warning in only 6.7% of first seasons, because pop-ups and plain trailers accept almost any terms and few of them leave. That is a true reading of the winter rule, not a fault in the mood.

### What matters most

1. **Mood tells the truth about winter.** Vendors in the lowest band leave 91.8% of the time and those in the highest 3.1%. It uses the same rule as the winter decision, and that rule did not change.
2. **Greed shows within days.** At 25% commission 93.7% of fairs hear about it by day 4. Twelve deal days bring a note on day 1.
3. **Listening pays, except when nothing is wrong.** A manager who opens at 25% and answers warnings ends five seasons $2.15M better off than one who does not. With twelve deal days it is $0.90M. At sensible settings, answering the rare warning costs $47,865.
4. **Rain makes some of the noise.** At 15% the few warnings that come are led by the weather, which the player cannot fix.

### Experiments

#### Vendor mood at closing day and who left that winter, by grade

| start | commission | deal days | grade 1 mood | grade 1 left % | grade 2 mood | grade 2 left % | grade 3 mood | grade 3 left % | grade 4 mood | grade 4 left % |
|---|---|---|---|---|---|---|---|---|---|---|
| today | 15% | 0 |  |  | 97 | 3 | 98 | 2 | 94 | 6 |
| today | 15% | 2 |  |  | 97 | 3 | 98 | 2 | 92 | 8 |
| today | 15% | 12 |  |  | 89 | 11 | 78 | 22 | 24 | 75 |
| today | 20% | 0 |  |  | 93 | 7 | 96 | 4 | 84 | 17 |
| today | 20% | 2 |  |  | 92 | 7 | 95 | 5 | 78 | 23 |
| today | 20% | 12 |  |  | 71 | 29 | 51 | 48 | 2 | 97 |
| today | 25% | 0 |  |  | 78 | 22 | 87 | 13 | 59 | 42 |
| today | 25% | 2 |  |  | 75 | 26 | 82 | 17 | 48 | 52 |
| today | 25% | 12 |  |  | 29 | 71 | 12 | 88 | 0 | 100 |
| rundown | 15% | 0 | 98 | 2 | 97 | 3 |  |  |  |  |
| rundown | 15% | 2 | 98 | 2 | 97 | 3 |  |  |  |  |
| rundown | 15% | 12 | 98 | 2 | 84 | 17 |  |  |  |  |
| rundown | 20% | 0 | 98 | 2 | 95 | 5 |  |  |  |  |
| rundown | 20% | 2 | 98 | 2 | 94 | 6 |  |  |  |  |
| rundown | 20% | 12 | 95 | 5 | 70 | 30 |  |  |  |  |
| rundown | 25% | 0 | 98 | 2 | 90 | 10 |  |  |  |  |
| rundown | 25% | 2 | 97 | 3 | 88 | 12 |  |  |  |  |
| rundown | 25% | 12 | 88 | 12 | 42 | 57 |  |  |  |  |

Season one, default settings except the two shown. Mood runs from 0 to 100. A blank means the fair has no stands of that grade.

#### What each mood band did in winter

| band | mood | vendors | mean mood | left % |
|---|---|---|---|---|
| ready to leave | 0 to 40 | 73,947 | 8 | 91.8 |
| unhappy | 40 to 65 | 23,210 | 53 | 46.7 |
| uneasy | 65 to 86 | 50,309 | 80 | 19.7 |
| settled | 86 to 100 | 395,234 | 97 | 3.1 |

Every vendor from the table above, all settings together.

#### When vendors start to complain, season one

| start | commission | deal days | warned by day 4 % | by day 6 % | at any time % | note, mean day | letter, mean day | public complaint, mean day | reach a letter % | reach a complaint % | first cause | second cause |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | 15% | 0 | 0.7 | 1.7 | 4.7 | 7.9 | 7.6 |  | 2.7 | 1.3 | slow days from weather (100%) | long lines (100%) |
| today | 15% | 2 | 1 | 2.3 | 8 | 7.9 | 8.3 | 8.5 | 3.7 | 2 | slow days from weather (100%) | deal days (100%) |
| today | 15% | 12 | 100 | 100 | 100 | 1 | 2 | 3 | 100 | 100 | deal days (100%) | slow days from weather (66%) |
| today | 20% | 0 | 18 | 26.7 | 38 | 5.4 | 7.5 | 8.9 | 17.3 | 9 | slow days from weather (80%) | commission (80%) |
| today | 20% | 2 | 37 | 47.7 | 58 | 4.4 | 6.6 | 8.3 | 27.3 | 15.3 | slow days from weather (60%) | commission (60%) |
| today | 20% | 12 | 100 | 100 | 100 | 1 | 2 | 3 | 100 | 100 | deal days (100%) | commission (76%) |
| today | 25% | 0 | 93.7 | 96 | 98 | 1.7 | 3.8 | 5.5 | 89 | 61 | commission (94%) | slow days from weather (77%) |
| today | 25% | 2 | 99.7 | 100 | 100 | 1.4 | 2.7 | 4.3 | 96.7 | 82.7 | commission (94%) | slow days from weather (65%) |
| today | 25% | 12 | 100 | 100 | 100 | 1 | 2 | 3 | 100 | 100 | deal days (100%) | commission (100%) |
| rundown | 15% | 0 | 0 | 0 | 0 |  |  |  | 0 | 0 |  |  |
| rundown | 15% | 2 | 0 | 0 | 0.3 |  |  |  | 0 | 0 |  |  |
| rundown | 15% | 12 | 4.3 | 7.7 | 13 | 6.4 | 5.9 |  | 2.7 | 1.7 | deal days (82%) | slow days from weather (82%) |
| rundown | 20% | 0 | 0.7 | 0.7 | 1.7 |  |  |  | 0.3 | 0 |  |  |
| rundown | 20% | 2 | 0.7 | 1.7 | 2.7 | 5.6 |  |  | 0.7 | 0 | slow days from weather (100%) | commission (100%) |
| rundown | 20% | 12 | 62 | 67 | 75.7 | 2.9 | 4.3 | 5.2 | 33.3 | 11 | deal days (94%) | commission (67%) |
| rundown | 25% | 0 | 4 | 5.7 | 6.7 | 3.9 | 5 |  | 3 | 1.3 | commission (75%) | slow days from weather (75%) |
| rundown | 25% | 2 | 7.7 | 10.7 | 13 | 4.3 | 4.4 |  | 4.7 | 1.7 | commission (69%) | slow days from weather (69%) |
| rundown | 25% | 12 | 99.7 | 100 | 100 | 1 | 2.3 | 4.3 | 95.7 | 70.3 | deal days (49%) | commission (53%) |

Days count from 1. Cause columns show the most common first and second cause of the first warning, with its share of the runs that had one.

#### The balanced manager with a bad habit, ignoring or answering warnings

One step for each warning is slow. A manager who opens with twelve deal days still runs several of them in year five.

| start | opening commission | opening deal days | five-season net, ignores | five-season net, answers | difference | p10 | p90 | seasons with a warning | commission in yr 5 % | deal days in yr 5 | grade 4 stands yr 5, ignores | grade 4 stands yr 5, answers |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | 15% | 2 | 5,296,068 | 5,248,204 | -47,865 | -170,272 | 0 | 0.6 | 15 | 1.5 | 18.2 | 18.4 |
| today | 20% | 2 | 4,569,152 | 5,029,922 | 460,770 | -149,637 | 1,505,402 | 1.5 | 16.5 | 1.8 | 6.7 | 11.8 |
| today | 25% | 0 | 2,372,736 | 4,524,357 | 2,151,621 | 461,494 | 4,936,419 | 1.8 | 17.1 | 0 | 4.1 | 11.4 |
| today | 15% | 12 | 2,079,944 | 2,981,412 | 901,468 | 276,161 | 1,596,570 | 3.6 | 15 | 3.6 | 2.3 | 7 |
| today | 25% | 12 | -7,053,673 | -4,847,607 | 2,206,066 | 991,263 | 3,687,179 | 3.3 | 21.3 | 8 | 0 | 0 |
| rundown | 25% | 0 | -229,736 | 264,713 | 494,449 | 0 | 1,143,128 | 1.3 | 21.2 | 0 | 0 | 0 |
| rundown | 15% | 12 | 1,721,410 | 1,952,538 | 231,128 | 57,360 | 449,000 | 1.7 | 15 | 8.6 | 0.4 | 0.9 |

Five seasons, no loan. The manager opens with the commission and deal days shown. Answering a warning costs 2.5 points of commission or one deal day the next season, never below 15%.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Mood that counts as unhappy | under 86 | design choice |
| Share of a grade for a note, a letter, a public complaint | 28%, 50%, 65% | design choice |
| Points lost to weather that nobody blames on the fair | 50% | design choice |
| Smallest grade that speaks up | 3 stands | design choice |

### How E3 was read, and what was added

- **Mood is the chance of coming back**, from 0 to 100. Each vendor takes its sales so far, assumes normal trade for the days left, and applies the winter rule. By closing day no guess is left.
- **A cause is worth the mood it would give back if it were taken away.** Weather is measured against fine days, commission against 15%.
- **There is one ladder of warnings a season**, one step a day at most, and the angriest grade speaks. The groups have placeholder names.
- **Vendors excuse the weather in part** before they write in. Without that, a wet week at fair terms set off as many warnings as target 51 allows.
- **The reading is only worked out for managers who ask for it**, which keeps every other run as fast as before.

### What looked wrong or arbitrary in E3

- **Grade 4 does nearly all the complaining.** There are 14 of them and they want the most, so four unhappy ones set off a note.
- **At 20% commission most first warnings blame the weather.** Rain tips over vendors whom the higher fee had already pushed to the edge. Commission comes second in those notes, and the fee is the part the player can change.
- **The second cause can be small.** Target 52 wants two, so a note about commission may name slow days that cost a point or two.
- **Twelve deal days are punished before they happen.** Vendors know the calendar, so the note comes on day 1.

### Questions for the designer, E3

1. Should the run-down fair's pop-ups complain more loudly, so a new player gets the lesson in year one?
2. Should answering a warning during the season calm vendors, or only a change for next year?
3. Should each grade have its own ladder?

## E4. Concert acts with booking prices

### Targets 53 to 58

9 of 9 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 53 | Regression: the three original tiers | targets 7a and 7b as before | 2 of 2 pass, $1,431 tickets, $26,702 overall; -$34,991 tickets; overall Tue $10,022, Sat -$32,338 | hit |
| 54a | Best ticket price inside the band | every act, Tuesday and Saturday | 100.0% | hit |
| 54b | A price 50% over the top of the band | lowers ticket income for every act | 100.0% | hit |
| 55 | Booking price for each expected ticket | rises from local to headliner | local $17.32, regional $32.29, national $46.81, headliner $66.27 | hit |
| 56 | Headliners at their best price in the hall | positive on a Tuesday, negative on a packed Saturday | act21 $12,177 and -$9,843, act22 $14,646 and -$35,517, act23 $14,002 and -$11,794, act24 $6,591 and -$7,182 | hit |
| 57a | Balanced bill: five-season net | beats all-local and star-heavy | local $0.94M, balanced $3.36M, stars $1.92M | hit |
| 57b | Star-heavy bill: attendance | highest of the three | local 962,000, balanced 1,040,617, stars 1,068,898 | hit |
| 57c | Star-heavy bill: lowest winter cash | lowest of the three | local -$0.60M, balanced -$1.17M, stars -$2.85M | hit |
| 58 | A headliner with Grandstand Field | at least one turns a ticket profit | best $176,856 with, -$29,995 without | hit |

Targets 54 and 56 pull against each other. A star can charge more on a Saturday, which would make it pay on the very day the spec wants it to lose. Neither target gave way, because big names here draw almost the same crowd on any night (weight 0.2 on the night factor).

### What matters most

1. **A star does not pay for itself in the hall.** Even at their best price, the four headliners lose $29,995 to $40,860 on tickets on a Tuesday and $18,547 to $29,581 on a packed Saturday. On the Tuesday their fans' other spending covers that. On the Saturday they take parking from guests who would have paid the gate.
2. **The middle of the bill makes the money.** Over five seasons the balanced bill nets $3.36M, star-heavy $1.92M, all-local $0.94M.
3. **Deposits hurt before the show does.** The star-heavy bill leaves cash $2.11M lower after the first winter, in spite of the season's profit.
4. **Grandstand Field changes the answer.** With its extra seats the best headliner clears $176,856 on tickets alone.
5. **Pricing 50% over the band always loses.** So does giving a costly show away.

### Experiments

#### Every act on a Tuesday and on a packed Saturday, at its best price

| act | level | audience | draw | booking price | booking per expected ticket | price band | Tue price | Tue tickets | Tue ticket profit | Tue effect on the day | Sat price | Sat tickets | Sat ticket profit | Sat effect on the day | Sat serious incident % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| act01 | local | kids and families | 2,100 | 31,000 | 14.8 | $11 to $19 | $15 | 2,121 | 814 | 8,725 | $15 | 2,420 | 5,304 | 19,625 | 4 |
| act02 | local | kids and families | 2,900 | 47,000 | 16.2 | $12 to $20 | $16 | 2,929 | -138 | 11,528 | $16 | 3,342 | 6,476 | 22,803 | 4.5 |
| act03 | local | teens and young adults | 2,200 | 36,000 | 16.4 | $12 to $20 | $16 | 2,222 | -449 | 10,711 | $16 | 2,536 | 4,568 | 15,855 | 6.3 |
| act04 | local | teens and young adults | 3,100 | 56,000 | 18.1 | $13 to $23 | $18 | 3,131 | 356 | 16,871 | $18 | 3,573 | 8,310 | 19,520 | 8.5 |
| act05 | local | adults | 2,600 | 47,000 | 18.1 | $13 to $23 | $18 | 2,626 | 266 | 10,683 | $18 | 2,997 | 6,937 | 22,289 | 4.5 |
| act06 | local | adults | 3,400 | 68,000 | 20 | $15 to $25 | $20 | 3,434 | 678 | 14,890 | $20 | 3,919 | 10,370 | 26,501 | 5.3 |
| act07 | local | older adults | 2,400 | 41,000 | 17.1 | $13 to $21 | $17 | 2,424 | 207 | 7,164 | $17 | 2,766 | 6,022 | 19,828 | 3.8 |
| act08 | local | older adults | 3,000 | 54,000 | 18 | $13 to $23 | $18 | 3,030 | 538 | 9,721 | $18 | 3,458 | 8,235 | 23,508 | 3.8 |
| act09 | regional | kids and families | 4,300 | 116,000 | 27 | $20 to $34 | $27 | 4,343 | 1,257 | 20,107 | $27 | 4,891 | 16,060 | 33,746 | 5.5 |
| act10 | regional | kids and families | 5,200 | 156,000 | 30 | $22 to $38 | $30 | 5,252 | 1,555 | 24,608 | $30 | 5,915 | 21,445 | 38,934 | 6.3 |
| act11 | regional | teens and young adults | 4,800 | 154,000 | 32.1 | $24 to $40 | $32 | 4,848 | 1,131 | 28,337 | $32 | 5,460 | 20,715 | 28,249 | 12.5 |
| act12 | regional | teens and young adults | 5,600 | 196,000 | 35 | $26 to $44 | $35 | 5,656 | 1,953 | 33,857 | $35 | 6,370 | 26,944 | 31,587 | 14.2 |
| act13 | regional | adults | 5,000 | 170,000 | 34 | $25 to $43 | $34 | 5,050 | 1,694 | 24,063 | $34 | 5,687 | 23,370 | 40,223 | 6.8 |
| act14 | regional | adults | 5,800 | 209,000 | 36 | $27 to $45 | $36 | 5,858 | 1,881 | 27,979 | $36 | 6,597 | 28,504 | 45,354 | 6.8 |
| act15 | regional | older adults | 5,100 | 163,000 | 32 | $24 to $40 | $32 | 5,151 | 1,826 | 19,410 | $32 | 5,801 | 22,635 | 40,175 | 4 |
| act16 | national | kids and families | 6,900 | 304,000 | 44.1 | $32 to $54 | $43 | 6,969 | -4,343 | 27,422 | $43 | 7,537 | 20,107 | 35,758 | 7.2 |
| act17 | national | teens and young adults | 7,600 | 365,000 | 48 | $35 to $59 | $47 | 7,676 | -4,241 | 39,719 | $47 | 8,300 | 25,111 | 22,790 | 18 |
| act18 | national | adults | 7,200 | 338,000 | 46.9 | $34 to $58 | $46 | 7,272 | -3,500 | 30,045 | $46 | 7,865 | 23,792 | 37,315 | 9 |
| act19 | national | adults | 8,300 | 415,000 | 50 | $36 to $62 | $49 | 8,377 | -4,517 | 34,589 | $50 | 8,857 | 27,848 | 38,314 | 10 |
| act20 | national | older adults | 7,000 | 315,000 | 45 | $33 to $55 | $44 | 7,070 | -3,931 | 21,532 | $44 | 7,647 | 21,450 | 36,438 | 4.8 |
| act21 | headliner | kids and families | 10,800 | 687,000 | 63.6 | $46 to $84 | $69 | 9,474 | -33,290 | 12,177 | $70 | 9,499 | -22,075 | -9,843 | 8.5 |
| act22 | headliner | teens and young adults | 12,400 | 852,000 | 68.7 | $52 to $95 | $85 | 9,543 | -40,860 | 14,646 | $85 | 9,676 | -29,581 | -35,517 | 20.5 |
| act23 | headliner | adults | 11,600 | 787,000 | 67.8 | $51 to $92 | $79 | 9,551 | -32,479 | 14,002 | $80 | 9,578 | -20,723 | -11,794 | 10.8 |
| act24 | headliner | older adults | 11,000 | 714,000 | 64.9 | $48 to $87 | $72 | 9,500 | -29,995 | 6,591 | $73 | 9,527 | -18,547 | -7,182 | 5.5 |

Default settings, one concert in the season. The effect on the day is against the same day with the hall dark, after the booking price. A Saturday with no concert has a 8.3% chance of a serious incident under the same default security.

#### Ticket price for a regional act and a headliner, Tuesday

Below its best price the headliner simply sells out. Every dollar under it is given away.

| act | level | price point | ticket | people in the hall | seats filled % | ticket income | ticket profit | fair visitors | effect on the day |
|---|---|---|---|---|---|---|---|---|---|
| act13 | regional | free with admission | $0 | 7,533 | 73.9 | 0 | -170,000 | 75,206 | -104,260 |
| act13 | regional | half the floor | $13 | 7,266 | 71.2 | 94,457 | -75,543 | 77,543 | -42,997 |
| act13 | regional | floor of the band | $25 | 6,258 | 61.4 | 156,458 | -13,542 | 76,415 | 14,394 |
| act13 | regional | reference | $34 | 5,050 | 49.5 | 171,694 | 1,694 | 75,061 | 24,063 |
| act13 | regional | top of the band | $43 | 3,669 | 36 | 157,756 | -12,244 | 73,515 | 3,689 |
| act13 | regional | 25% over the top | $54 | 2,112 | 20.7 | 114,063 | -55,937 | 71,771 | -47,318 |
| act13 | regional | 50% over the top | $65 | 998 | 9.8 | 64,869 | -105,131 | 70,523 | -101,756 |
| act23 | headliner | free with admission | $0 | 10,200 | 100 | 0 | -787,000 | 77,571 | -694,061 |
| act23 | headliner | half the floor | $26 | 10,200 | 100 | 265,200 | -521,800 | 81,141 | -472,362 |
| act23 | headliner | floor of the band | $51 | 10,199 | 100 | 520,135 | -266,865 | 81,139 | -217,432 |
| act23 | headliner | reference | $68 | 10,141 | 99.4 | 689,584 | -97,416 | 81,075 | -48,247 |
| act23 | headliner | top of the band | $92 | 7,458 | 73.1 | 686,130 | -100,870 | 78,070 | -63,930 |
| act23 | headliner | 25% over the top | $115 | 3,948 | 38.7 | 453,999 | -333,001 | 74,138 | -312,225 |
| act23 | headliner | 50% over the top | $138 | 1,672 | 16.4 | 230,747 | -556,253 | 71,590 | -546,163 |

#### A season's bill, today start

| bill | booking prices | tickets yr 1 | ticket profit yr 1 | visitors yr 1 | visitors, 5-yr mean | net yr 1 | satisfaction yr 1 | cash change after first winter | lowest winter cash change | reputation after yr 5 | five-season net | acts lost for want of a deposit, 5 yrs | balanced: loan paid by yr 5 % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| All local | 504,000 | 29,458 | 22,507 | 992,395 | 962,000 | 419,534 | 71.73 | 167,534 | -603,084 | 0.974 | 941,432 | 7.4 | 54.3 |
| Balanced | 2,915,000 | 65,260 | -3,978 | 1,045,197 | 1,040,617 | 694,154 | 73.4 | -763,346 | -1,166,323 | 0.995 | 3,356,531 | 9 | 80.7 |
| Star-heavy | 4,986,000 | 77,249 | -472,427 | 1,070,114 | 1,068,898 | 384,741 | 73.36 | -2,108,259 | -2,848,421 | 0.993 | 1,918,308 | 20.7 | 71.7 |

Ten nights at the best ticket price for each night. The run has no loan and enough cash that no deposit is ever missed, so the winter cash figures are changes from opening day. The last two columns use the balanced manager with the real loan and the real starting cash.

#### Headliners with and without Grandstand Field, Tuesday

| act | audience | Grandstand Field | seats | best price | tickets | ticket profit | effect on the day |
|---|---|---|---|---|---|---|---|
| act21 | kids and families | without | 10,200 | $69 | 9,474 | -33,290 | 12,177 |
| act21 | kids and families | with | 16,200 | $63 | 12,661 | 110,648 | 170,576 |
| act22 | teens and young adults | without | 10,200 | $85 | 9,543 | -40,860 | 14,646 |
| act22 | teens and young adults | with | 16,200 | $73 | 14,094 | 176,856 | 247,883 |
| act23 | adults | without | 10,200 | $79 | 9,551 | -32,479 | 14,002 |
| act23 | adults | with | 16,200 | $69 | 13,605 | 151,750 | 216,690 |
| act24 | older adults | without | 10,200 | $72 | 9,500 | -29,995 | 6,591 |
| act24 | older adults | with | 16,200 | $65 | 12,900 | 124,501 | 173,256 |

The parcel costs $2,400,000 and $120,000 a year to keep, not counted here.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| The roster | 24 acts | design choice, in `src/data/acts.ts`. Ohio does not publish what it pays |
| Price response | power 2.5 | design choice. Income peaks at the reference price when seats are no limit |
| Headliners before they share the same fans | 2 | design choice |
| Lift in the whole fair from a big name | about 0.3% for one headliner, 2% at most | design choice, small on purpose |
| Deposit | 50% | spec |
| Share of a free show's crowd that came for it | 35% | design choice |

### How E4 was read, and what was added

- **A policy with no bill keeps the three original tiers**, numbers and all. That is still the default, so the scripted managers did not move. The game should set `bill`.
- **An act is an id, a level, an audience and four numbers.** A test fails if anyone adds a field. There is no name and no kind of music in the simulation.
- **An act reaches the night only through its crowd.** Teens and young adults raise the unsupervised share, older adults lower it, by the same rule as any other guest.
- **Friends come from the act's own audience.** The original tiers spread them over all guests.
- **Season one has no winter before it**, so its acts are paid in full at the fair. The first deposits fall due the next winter, before repairs and land.
- **An act the fair cannot put a deposit on is not booked**, in calendar order. Dropping a signed act forfeits the deposit.
- **Added: headliners share fans.** Past two a season each draws a little less, like deal days and closing shows.

### What looked wrong or arbitrary in E4

- **Deposits are heavy next to the real starting cash.** With the loan running, the balanced manager loses 9 acts over five years on the balanced bill for want of a deposit, and 20.7 on the star-heavy one.
- **The best price is almost always the reference price.** Only headliners in the hall have a real pricing decision, since they sell out.
- **Acts for teens lose some of their Saturday value** to trouble, because the default Saturday security is thin. With the weighted plan that should shrink. It was not tested here.
- **The Saturday loss on a headliner is small next to its price.** A few thousand dollars either way on a booking near $700,000 decides it, so a small change elsewhere in the model could tip it.
- **The effect on a packed Saturday leans on parking.** With a park-and-ride lot running, a Saturday headliner may pay. That was not tested either.

### Questions for the designer, E4

1. Should an act's price band be shown to the player, or learned from last year's sales?
2. When cash is short, should the fair keep the act it wants most instead of the first on the calendar?
3. Should the same act draw less if it comes back the next year?

# Part 6. Addendum 6: restrooms, chairlift crews, the butter display, the dairy counter and shade

Five parts, built in order. Each has its own switch. Experiments 1 to 45 and their targets still run with all five off, and their files did not change by a byte.

### Targets 59 and 60

2 of 2 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 59 | Regression: every Addendum 6 part off | all earlier targets pass | 120 of 120 pass | hit |
| 60 | Every Addendum 6 part on: stepped day against the whole day, and the books | every field equal for every seed, money conserves | 0 of the values differ over 1,800 days, 0 of 300 seasons out of balance | hit |

### What the five parts do together

#### Whole seasons with every Addendum 6 part off and on

With everything on, the `today` fair nets $205,661 more in year one. Most of that is $250,793 from the chairlift, which the earlier parts never counted as income. Satisfaction drops from 73.3 to 72.0, mainly from restrooms. Over five seasons the lower name takes the extra money back: $2.27M on against $2.31M off.

| Addendum 6 | visitors yr 1 | satisfaction yr 1 | net yr 1 | chairlift net yr 1 | dairy counter net yr 1 | attendants yr 1 | five-season net | reputation after yr 5 | run-down net yr 1 | balanced: loan paid by yr 6 % | balanced: 90% of today by yr 8 % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| off | 1,028,419 | 73.35 | 531,193 | 0 | 0 | 0 | 2,309,282 | 0.992 | 158,852 | 87 | 80.7 |
| on | 1,028,857 | 72.01 | 736,853 | 250,793 | 28,977 | 49,901 | 2,266,695 | 0.972 | 187,202 | 84 | 64 |
| on, balanced reopens the restrooms |  |  |  |  |  |  |  |  |  | 84 | 72 |

All but the last three columns are the today start with the newer systems on, default settings and no loan. The next is season one of the run-down start at its default settings. The last two are the balanced manager with events and cards from the run-down start. It uses none of the new choices, so its closed restrooms stay closed, except in the last row.

## F1. Restrooms

### Targets 61 to 64

4 of 4 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 61 | Restrooms in today, all open, no portable units | Tuesday no wait over 2 minutes; Saturday longest 5 to 15 in Food Row or Midway, lines cost 0.5 to 2.0 points | Tue 1.9 minutes, Sat 13.5 in Food Row, 1.88 points | hit |
| 62 | Run-down restrooms on a fine Saturday | closed cost 3 points or more; portable units cut lines 80% and leave 0.5 points of condition; reopening removes 80% of both | closed 3.29 points; portable units cut lines 91.0%, condition 0.97; reopening cuts lines 88.5%, condition 84.2% | hit |
| 63 | Reopening in the first winter against renting every year | higher five-season net | $1.83M against $1.57M | hit |
| 64 | Restroom condition with no attendants on a fine Saturday | at least 1.5 points worse than a full complement, half in between | none 4.33, half 3.83, full 1.87 points | hit |

### What matters most

1. **Food Row and the Midway have no restrooms, so they feel it first.** On a normal Tuesday those guests only walk next door. On a fine Saturday the wait there reaches 13.5 minutes.
2. **Repair, do not rent.** 125 portable units clear the run-down fair's lines for $77,800 a season. Reopening all 8 buildings costs $80,000 once. Over five seasons, repairing comes out $256,411 ahead of renting.
3. **A fair that never improves does best by doing nothing.** With default settings, leaving the 8 buildings shut nets $1.95M over five seasons. Repairing them without ever renting nets $1.91M. The name of that fair is already on the floor, so happier guests bring in little.
4. **A fair that is growing gains a lot.** Under the balanced manager the same repair adds $0.32M over five seasons and $0.97M over eight.
5. **Attendants are the cheapest satisfaction on the grounds.** A full complement costs $4,158 on a fine Saturday and is worth 2.5 points.

### Experiments

#### Restroom waits by zone, today

| day | zone | buildings | longest wait, min | usual hour of it | mean wait over the day, min | restroom lines score | restroom condition score | guests who went home over it |
|---|---|---|---|---|---|---|---|---|
| Normal Tuesday | Gate Plaza | 3 | 0 | 9:00 am | 0 | -0.19 | -0.39 | 0 |
| Normal Tuesday | Food Row | 0 | 1.6 | 7:00 pm | 1.5 | -0.19 | -0.39 | 0 |
| Normal Tuesday | Midway | 0 | 1.9 | 7:00 pm | 1.5 | -0.19 | -0.39 | 0 |
| Normal Tuesday | Kiddieland and Park | 3 | 0.4 | 1:00 pm | 0.1 | -0.19 | -0.39 | 0 |
| Normal Tuesday | Barns and Exhibits | 15 | 0 | 9:00 am | 0 | -0.19 | -0.39 | 0 |
| Normal Tuesday | Concert Hall | 2 | 0.7 | 7:00 pm | 0.1 | -0.19 | -0.39 | 0 |
| Fine Saturday | Gate Plaza | 3 | 11.6 | 7:00 pm | 4.4 | -1.88 | -1.87 | 2,925 |
| Fine Saturday | Food Row | 0 | 13.5 | 1:00 pm | 9.1 | -1.88 | -1.87 | 2,925 |
| Fine Saturday | Midway | 0 | 13.5 | 1:00 pm | 8.4 | -1.88 | -1.87 | 2,925 |
| Fine Saturday | Kiddieland and Park | 3 | 12.5 | 3:00 pm | 7.1 | -1.88 | -1.87 | 2,925 |
| Fine Saturday | Barns and Exhibits | 15 | 0 | 9:00 am | 0 | -1.88 | -1.87 | 2,925 |
| Fine Saturday | Concert Hall | 2 | 12.7 | 7:00 pm | 2.8 | -1.88 | -1.87 | 2,925 |

Every building open, no portable units, a full complement of attendants. A wait counts the walk to another zone. The two scores and the guests who went home are for the whole fair.

#### Restroom waits by zone and hour, today

| day | zone | 9:00 am | 10:00 am | 11:00 am | 12:00 pm | 1:00 pm | 2:00 pm | 3:00 pm | 4:00 pm | 5:00 pm | 6:00 pm | 7:00 pm | 8:00 pm | 9:00 pm | 10:00 pm |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Normal Tuesday | Gate Plaza | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Normal Tuesday | Food Row | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.6 | 1.5 | 1.5 | 1.5 |
| Normal Tuesday | Midway | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.5 | 1.9 | 1.5 | 1.5 | 1.5 |
| Normal Tuesday | Kiddieland and Park | 0 | 0 | 0 | 0 | 0.4 | 0.2 | 0.1 | 0.1 | 0.1 | 0 | 0.1 | 0 | 0 | 0 |
| Normal Tuesday | Barns and Exhibits | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Normal Tuesday | Concert Hall | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.5 | 0.7 | 0.3 | 0.1 | 0 |
| Fine Saturday | Gate Plaza | 0 | 0 | 0 | 0 | 11.3 | 9.8 | 6.3 | 5.3 | 5.2 | 8.1 | 11.6 | 3.3 | 0 | 0 |
| Fine Saturday | Food Row | 1.5 | 1.5 | 1.5 | 12.6 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 1.5 | 1.5 |
| Fine Saturday | Midway | 1.5 | 1.5 | 1.5 | 1.8 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 13.5 | 1.5 | 1.5 |
| Fine Saturday | Kiddieland and Park | 0 | 0 | 0.3 | 5.3 | 12.4 | 12.5 | 12.5 | 12.5 | 12.5 | 12.5 | 12.4 | 6.8 | 0.1 | 0 |
| Fine Saturday | Barns and Exhibits | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Fine Saturday | Concert Hall | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 12.6 | 12.7 | 12.4 | 0.7 | 0.2 |

Minutes, averaged over days. The longest wait in the table before is higher where it does not fall in the same hour every day.

#### Restrooms at the run-down fair, season one, fine Saturday

Portable units end the lines. They do not end the complaints, since guests mark them down however clean they are.

| setting | portable units | of them accessible | rent for the season $ | visitors | longest wait, min | where | restroom lines score | restroom condition score | both | visits to portable units % | satisfaction | guests who went home over it |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 8 buildings closed, no portable units | 0 | 0 | 0 | 71,629 | 13.5 | Food Row | -1.54 | -1.75 | -3.29 | 0 | 53.8 | 883 |
| 8 closed, portable units | 125 | 8 | 77,800 | 71,629 | 1.6 | Food Row | -0.14 | -0.97 | -1.11 | 30.3 | 55.8 | 0 |
| All 23 open, no portable units | 0 | 0 | 0 | 71,629 | 1.5 | Food Row | -0.18 | -0.28 | -0.45 | 0 | 56.4 | 0 |

Portable units by zone: 20, 0, 30, 25, 30, 20 (Gate Plaza, Food Row, Midway, Kiddieland and Park, Barns and Exhibits, Concert Hall).

#### Renting every year against repairing in the first winter, run-down start

| plan | repair bill $ | attendants and rent, five seasons $ | net yr 1 | net yr 5 | satisfaction, 5-yr mean | visitors yr 5 | five-season net after repairs |
|---|---|---|---|---|---|---|---|
| Do nothing | 0 | 162,720 | 187,202 | 664,599 | 58.49 | 629,555 | 1,950,522 |
| Rent portable units every year | 0 | 551,720 | 109,998 | 596,764 | 58.56 | 630,598 | 1,574,174 |
| Rent in year one, reopen all 8 in the first winter | 80,000 | 309,947 | 109,998 | 684,288 | 59.13 | 637,962 | 1,830,586 |
| Reopen all 8 in the first winter, never rent | 80,000 | 232,147 | 187,202 | 684,679 | 59.14 | 638,010 | 1,908,159 |

Default settings and no loan. The five-season net is after the repair bill.

#### The same repair under the balanced manager, who rebuilds the rest of the fair

| restrooms | repair bill $ | five-season net | eight-season net | satisfaction, 8-yr mean | reputation after yr 8 | visitors yr 8 |
|---|---|---|---|---|---|---|
| Leave the 8 closed | 0 | 2,549,089 | 7,222,309 | 66.94 | 0.968 | 1,001,663 |
| Reopen all 8 in the first winter | 80,000 | 2,872,808 | 8,196,590 | 68.28 | 0.982 | 1,028,602 |

Run-down start, no loan, no portable units. The nets are after the restroom repairs but, as elsewhere, before other building work.

#### Restroom attendants on a fine Saturday, today

Half a crew helps far less than half as much. The buildings get dirty faster than half a crew can clean, so they are bad by mid-afternoon either way.

| attendants | people | wages for the day $ | condition met, 100 is spotless | restroom condition score | restroom lines score | satisfaction |
|---|---|---|---|---|---|---|
| None | 0 | 0 | 6.4 | -4.33 | -1.88 | 62 |
| Half | 23 | 2,079 | 17.2 | -3.83 | -1.88 | 62.5 |
| Full | 46 | 4,158 | 59.7 | -1.87 | -1.88 | 64.5 |

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Visits per guest-hour: families, adults, seniors, teens | 0.3, 0.22, 0.32, 0.2 | design choice. The gaps come only from age |
| One building | 16 fixtures at 27 visits an hour | design choice |
| One portable unit | 20 visits an hour, $600 a season, $950 if accessible | design choice |
| Accessible units | at least 5% in every zone, rounded up | U.S. Access Board guide to the ADA standards |
| Longest a guest will wait | 12 minutes in line, plus a 1.5 minute walk to another zone | design choice |
| Restroom lines score | 14 points per hour of waiting per visitor, at most 5 | design choice |
| Condition: lost in a busy hour, restored by a full crew | 0.45, 0.37 | design choice. The gap between them decides how a busy day goes |
| Attendants | 2 a building at the seasonal wage | design choice |
| Reopen a building, build a new one | $10,000, $150,000 | design choice |

### How F1 was read, and what was added

- **A zone's own guests go first.** Guests from other zones get what is left. That is why Food Row and the Midway wait longest.
- **Which zones are neighbors is data**, in `src/data/ohio_restrooms.ts`, beside the building counts. The Midway can reach the barns side.
- **Giving up sends 15% of those guests home.** The rest hold on. They count as having waited the full tolerance.
- **The walk counts as waiting**, so the lines score is never quite zero while Food Row has no building of its own.
- **Attendants are a level for each day**, like the other staff. Extra ones above a full complement still help.
- **The one-in-twenty rule is applied zone by zone** and rounds up, so a single unit in a zone is an accessible one.
- **No other difference between guests enters the visit rate.** A test checks that it has one number for each existing group.

### What looked wrong or arbitrary in F1

- **The waits sit on their limit.** On a busy day most lines reach the 12 minute tolerance and stay there. The player sees how many hours it lasts more than how bad it is.
- **The run-down fair is as short of restrooms as `today` is on a Saturday.** Losing 8 of 23 buildings and drawing a smaller crowd cancel out.
- **The Barns never have a line.** They hold 15 buildings, and the overflow only takes what is spare.

### Questions for the designer, F1

1. Should a new building in Food Row cost less, since that is where the lines are?
2. Should the balanced manager learn to reopen restrooms early? Today it leaves them shut.
3. Is a sharp drop between a full and a half crew the lesson you want?

## F2. Chairlift crews

### Targets 65 and 66

2 of 2 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 65 | Chairlift crews of 3 and 5 a station | Saturday 3 loses 15% or more and 5 nets more; Tuesday 3 loses under 2% and nets more | Sat 22.6% lost, $27,135 against $34,720; Tue 0.0%, $21,432 against $20,844 | hit |
| 66 | Chairlift price: best one-way price on a fine Saturday | $4 to $7 | $5 ($34,720) | hit |

### What matters most

1. **Match the crew to the day.** On a fine Saturday a crew of 3 sells 22.6% less than a crew of 5 and the full crew nets $7,585 more. On a normal Tuesday 3 is enough and saves $588.
2. **Two is too few on any day.** It loses 17.4% of ticket sales even on a Tuesday.
3. **The fourth attendant does most of the work.** On a Saturday the step from 3 to 4 adds $7,144. The step from 4 to 5 adds $442.
4. **The real price is the best price.** The day's net peaks at $5 one way.

### Experiments

#### Chairlift crews

| day | crew at each station | rides | tickets sold | ticket sales $ | sales lost to the line $ | sales below a crew of 5 % | longest wait, min | crew wages $ | net for the day $ | ride line score, all rides |
|---|---|---|---|---|---|---|---|---|---|---|
| Normal Tuesday | 2 | 4,096 | 2,902 | 18,426 | 3,888 | 17.4 | 20 | 588 | 17,838 | -0.1 |
| Normal Tuesday | 3 | 4,988 | 3,514 | 22,313 | 0 | 0 | 0 | 881 | 21,432 | -0.01 |
| Normal Tuesday | 4 | 4,988 | 3,514 | 22,313 | 0 | 0 | 0 | 1,175 | 21,138 | -0.01 |
| Normal Tuesday | 5 | 4,988 | 3,514 | 22,313 | 0 | 0 | 0 | 1,469 | 20,844 | -0.01 |
| Fine Saturday | 2 | 4,332 | 3,065 | 19,461 | 16,725 | 46.2 | 20 | 587 | 18,874 | -1.49 |
| Fine Saturday | 3 | 6,230 | 4,412 | 28,016 | 8,169 | 22.6 | 20 | 881 | 27,135 | -1.48 |
| Fine Saturday | 4 | 7,879 | 5,583 | 35,453 | 731 | 2 | 20 | 1,175 | 34,278 | -1.44 |
| Fine Saturday | 5 | 8,098 | 5,699 | 36,188 | 0 | 0 | 0 | 1,468 | 34,720 | -1.39 |

The same crew at both stations all day, at the 2026 prices. The net leaves out power and upkeep, which are in the fixed running costs already.

#### Chairlift price on a fine Saturday, full crews

| one way | round trip | tickets sold | ticket sales $ | sales lost to the line $ | longest wait, min | net for the day $ |
|---|---|---|---|---|---|---|
| $2 | $3.20 | 7,269 | 18,462 | 3,566 | 20 | 16,994 |
| $3 | $4.80 | 7,142 | 27,212 | 2,686 | 20 | 25,744 |
| $4 | $6.40 | 6,811 | 34,600 | 57 | 16 | 33,131 |
| $5 | $8.00 | 5,699 | 36,188 | 0 | 0 | 34,720 |
| $6 | $9.60 | 4,574 | 34,850 | 0 | 0 | 33,382 |
| $7 | $11.20 | 3,526 | 31,350 | 0 | 0 | 29,882 |
| $8 | $12.80 | 2,612 | 26,542 | 0 | 0 | 25,074 |
| $9 | $14.40 | 1,859 | 21,253 | 0 | 0 | 19,785 |
| $10 | $16.00 | 1,272 | 16,149 | 0 | 0 | 14,681 |

The round trip stays at 1.6 times the one-way price, as in 2026.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| One way, round trip | $5, $8 | Ohio 2026 |
| Hours | 9:00 to 22:00 | Ohio 2026 |
| Riders an hour each way, full crew | 450 | design choice. Not published |
| Tickets wanted per guest-hour | 0.012 | design choice, about 1 ticket for every 21 visitors |
| Capacity lost for each attendant short of five | 20% | design choice |
| Longest a guest will wait | 20 minutes | design choice |
| Before the overhaul | capacity down 30%, demand down 35% | design choice |

### How F2 was read, and what was added

- **Buyers start at either end in equal numbers.** Each station has its own line, crew and capacity.
- **A round trip needs two seats.** The rider comes back an hour later, has already paid and boards first. Anyone still away at 22:00 walks, with no refund.
- **Fewer people want a round trip as its price nears two single tickets**, and nobody does at that point.
- **The chairlift stops if either station's zone is closed**, as well as in a storm. The crew is still paid.
- **Its line adds to the same score as the carnival's lines.**

### What looked wrong or arbitrary in F2

- **It is nearly free money.** Crew wages are the only cost charged to it. Power and upkeep are assumed to be in the fixed running costs. It clears $250,793 a season.
- **Chairlift tickets do not take money from other rides or food.** In life some would.
- **Wages are small next to ticket sales**, so a wrong crew on a Tuesday costs only a few hundred dollars.

### Questions for the designer, F2

1. Should the chairlift carry its own yearly inspection and power bill?
2. Should a broken chairlift be an event, as with the carnival rides?

## F3. The butter display

### Target 67

1 of 1 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 67 | A new butter theme | attendance up 0.3% to 1.5%; every year beats every other year beats never on five-season net | +0.7%; every $2.90M, every other $2.75M, never $2.41M | hit |

### What matters most

1. **A new theme pays at a healthy fair.** It brings 0.71% more visitors that season. New every year ends five seasons $0.49M ahead of never.
2. **Every other year gets 70% of that gain** for three new themes instead of five. It never lets the display go stale.
3. **The presenter is a modest extra**, about $38,393 a season.

### Experiments

#### A new butter display theme: how often

| new theme | new themes in five years | spent on the display $ | visitors yr 1 | visitors yr 1 against keeping it % | visitors, 5-yr mean | satisfaction, 5-yr mean | reputation after yr 5 | five-season net |
|---|---|---|---|---|---|---|---|---|
| Never | 0 | 75,000 | 1,028,857 | 0 | 1,002,533 | 71.74 | 0.972 | 2,406,942 |
| Every other year | 3 | 255,000 | 1,036,121 | 0.71 | 1,011,287 | 72.29 | 0.982 | 2,748,150 |
| Every year | 5 | 375,000 | 1,036,121 | 0.71 | 1,016,019 | 72.38 | 0.982 | 2,896,680 |

Five seasons, today start, no loan. "Never" opens with last year's theme. The other two open with a new one, and every other year has new themes in years 1, 3 and 5. The presenter's place is on offer in all three and brings about $38,393 a season.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Display cost: keep, extra for a new theme | $15,000, $60,000 | design choice. Not published |
| Extra visits on opening day | 3%, then 70% of the day before | design choice |
| Landmark points from a new theme | 0.4 | design choice |
| Landmark points lost from the third year | 0.25 a year, at most 0.75 | design choice |
| Presenter of the display | $40,000 at today's crowd in the barns | design choice |

### How F3 was read, and what was added

- **The fair opens with a theme in its second year**, which neither helps nor hurts. That keeps season one the same for a player who has had no winter yet.
- **The display is paid for in the season it is shown**, not in the winter before.
- **Every other year** here means new themes in years 1, 3 and 5.

### What looked wrong or arbitrary in F3

- **There is no real decision at a healthy fair.** New every year is always best there. Money pressure in the first years is what makes it a choice.
- **The lift falls on opening week whatever the calendar holds.** A new theme and a discount day on opening day simply add up.

### Questions for the designer, F3

1. Should the player pick a theme by name, with some that suit families or seniors better?
2. Should the price of a new theme rise with the size of the fair?

## F4. The dairy counter

### Target 68

1 of 1 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 68 | The dairy counter | hot Saturday sells 1.5 times a mild one; positive net on all four days at market price; at 40% nearby drink stands lose 2% or more | 1.60 times; net $944, $3,493, $8,102, $1,190; drink stands -24.8%, -16.8%, -3.4%, -20.6% (mild Tue, mild Sat, hot Sat, rainy Tue) | hit |

### What matters most

1. **It earns a little every day and a lot in the heat.** It nets $944 on a mild Tuesday and $8,102 on a hot Saturday.
2. **Cheap milk is a gift with a price.** At 40% of market it loses $2,202 on a mild Tuesday. It also takes 25% of the sales of the indoor drink stands.
3. **On a hot Saturday those stands barely notice.** They lose 3.4%, because the cheap counter is already serving all it can.

### Experiments

#### The dairy counter, today

| day | price against market | visitors | sales $ | servings | net $ | indoor drink stands sell, counter shut $ | counter open $ | change % | satisfaction | effect on the day $ |
|---|---|---|---|---|---|---|---|---|---|---|
| Mild Tuesday | 100% | 76,667 | 7,837 | 980 | 944 | 20,322 | 20,322 | 0 | 0.17 | 944 |
| Mild Tuesday | 40% | 76,667 | 15,581 | 4,869 | -2,202 | 20,322 | 15,289 | -24.8 | 0.39 | -3,083 |
| Mild Saturday | 100% | 115,252 | 11,759 | 1,470 | 3,493 | 30,235 | 30,235 | 0 | 0.18 | 3,493 |
| Mild Saturday | 40% | 115,252 | 19,579 | 6,119 | -1,703 | 30,235 | 25,152 | -16.8 | 0.38 | -2,585 |
| Hot Saturday | 100% | 101,081 | 18,849 | 2,356 | 8,102 | 41,273 | 41,273 | 0 | 0.17 | 8,102 |
| Hot Saturday | 40% | 101,081 | 20,917 | 6,537 | -1,535 | 41,273 | 39,886 | -3.4 | 0.39 | -1,778 |
| Rainy Tuesday | 100% | 73,148 | 8,215 | 1,027 | 1,190 | 25,669 | 25,669 | 0 | 0.17 | 1,190 |
| Rainy Tuesday | 40% | 73,148 | 16,332 | 5,104 | -2,108 | 25,669 | 20,392 | -20.6 | 0.39 | -3,032 |

Net is after stock, labor and one twelfth of the setup cost. The last column also counts lost commission. Servings are at $8 of market-price sales each.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Visits to the display per guest-hour: families, adults, seniors, teens | 0.05, 0.036, 0.075, 0.018 | design choice |
| Spent at the counter per visit to the display | $0.64 | design choice |
| Visits to the display on a hot day, on a rainy day | 1.35 and 1.1 times normal | design choice, after A1 |
| Most it can sell in an hour | $4,500 | design choice |
| Stock, labor, setup, effect of a low price | the same as the fair's other stands | B5 |

### How F4 was read, and what was added

- **Heat works twice.** The A1 rule lifts frozen sales by half. A cool building also draws more people to the display. With the first alone, a hot Saturday sold under 1.5 times a mild one, because fewer people come in the heat.
- **"Nearby vendors" are the drink and frozen stands indoors.** The model keeps one market for the halls, so a stand by the concert hall feels it too.
- **It counts as one more fair-run stand for satisfaction**, and a low price also makes indoor drink vendors a little more likely to leave.

### What looked wrong or arbitrary in F4

- **The hit to private stands at 40% is large.** The B5 rule sends 65% of the extra cheap sales out of their tills, and there are few indoor drink stands to share it.
- **At market price the counter takes nothing from anyone.** All its customers are assumed to be extra.

### Questions for the designer, F4

1. Should a famous cheap price, like New York's 25 cent milk, bring visitors to the fair by itself?

## F5. Shade

### Targets 69 and 70

2 of 2 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 69 | Shade on a heat wave Saturday: fewer heat exits | shade 5% to 20%, stations more, both more than either and less than the sum; resting guests spend less | shade 9.6%, stations 73.5%, both 74.0%; $2.32 an hour resting against $4.20 | hit |
| 70 | Shade trees in Food Row: running total against none | behind through season three, ahead by season eight | season 1 -$15,000, season 2 -$15,000, season 3 -$14,126, season 8 $22,569 | hit |

### What matters most

1. **Shade helps a little and cooling stations help a lot.** On a heat wave Saturday shade alone cuts early exits 9.6% and a station in every zone cuts them 73.5%. With both it is 74.0%.
2. **Rest costs the stands.** A guest in the shade spends $2.32 an hour against $4.20 for others outdoors. The fair takes in $9,158 less that day than it would with no shade at all.
3. **Trees are a slow buy.** Planted in Food Row, they are still $14,126 behind after season three and $22,569 ahead after season eight.

### Experiments

#### Shade and cooling stations on a heat wave Saturday, today

| relief | early exits | fewer than with none % | heat score | heat illness events | stay hours | food and rides per head $ | guest-hours resting in shade | spending an hour, resting $ | spending an hour, others outdoors $ | station costs $ | day contribution $ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| No relief | 8,491 | 0 | -5.98 | 3.03 | 3.71 | 12.33 |  |  |  | 0 | 1,038,501 |
| Shade only | 7,673 | 9.6 | -5.64 | 2.86 | 3.74 | 11.73 | 36,965 | 2.32 | 4.2 | 0 | 1,029,343 |
| Cooling stations only, one a zone | 2,252 | 73.5 | -1.4 | 0.71 | 3.95 | 12.78 |  |  |  | 12,000 | 1,052,312 |
| Both | 2,207 | 74 | -1.39 | 0.7 | 3.95 | 12.1 | 38,551 | 2.25 | 4.09 | 12,000 | 1,039,913 |

Early exits are guests who left because of the heat. Spending an hour is food and rides for guests in the outdoor zones, in the hours when people rest.

#### Shade trees in Food Row, planted in the first winter, against none

The gain comes on hot days, so it depends on the weather. In a separate check of 400 fairs, the trees had paid for themselves by season eight in about six of ten.

| season | price paid that winter $ | places added | shade in Food Row | net against no trees $ | running total $ | satisfaction against no trees | visitors against no trees |
|---|---|---|---|---|---|---|---|
| 1 | 15,000 | 0 | 0.25 | 0 | -15,000 | 0 | 0 |
| 2 | 0 | 0 | 0.25 | 0 | -15,000 | 0 | 0 |
| 3 | 0 | 300 | 0.31 | 874 | -14,126 | 0.003 | 0 |
| 4 | 0 | 600 | 0.37 | 2,911 | -11,215 | 0.007 | 115 |
| 5 | 0 | 900 | 0.43 | 6,389 | -4,826 | 0.01 | 345 |
| 6 | 0 | 1,200 | 0.49 | 6,940 | 2,114 | 0.008 | 435 |
| 7 | 0 | 1,500 | 0.55 | 8,196 | 10,310 | 0.015 | 539 |
| 8 | 0 | 1,800 | 0.61 | 12,260 | 22,569 | 0.015 | 1,017 |
| 9 | 0 | 2,100 | 0.67 | 13,559 | 36,128 | 0.024 | 1,233 |
| 10 | 0 | 2,400 | 0.73 | 15,031 | 51,159 | 0.026 | 1,173 |

Today start, default settings, no loan, the usual mix of weather. The trees are paid for in the winter after season one and first stand in season two, where they do nothing yet.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| Depth of shade: Gate Plaza, Food Row, Midway, Kiddieland and Park | 0.35, 0.25, 0.2, 0.9 | design choice |
| Places to rest, in the same order | 700, 500, 300, 4,500 | design choice |
| Outdoor guests who look for shade in a hot hour | 30% | design choice |
| Heat relief in the deepest shade | 80% | design choice, just under a cooling station |
| Spending while resting | 65% of normal on food, none of it extra later | design choice |
| Shade trees | $15,000, then 300 places and 0.06 of shade a season for 8 seasons | design choice |

### How F5 was read, and what was added

- **Guests use shade in their own zone first**, then walk to wherever there is room. Most of them end up in the park.
- **Resting guests do not crowd the paths.** They are left out of the crowding score.
- **How much a place helps depends on how deep its zone's shade is.** A bench by a bare fence is worth little.
- **One planting a zone.** The season after the winter they are planted in is their first, and they add nothing in it.

### What looked wrong or arbitrary in F5

- **Shade never pays on the day.** What it earns is satisfaction, a third of a point on a hot day. The player will see lower sales in the park and may think shade is a mistake.
- **With a station in every zone, shade adds almost nothing** except lost sales.

### Questions for the designer, F5

1. Should guests spend more later in the day after a rest? That would make shade worth having on the day itself.
2. Should trees also lift the look of a zone, so they are worth something in a cool summer?

# Part 7. Addendum 7: balance fixes as switches

Nine switches, all off. An independent review (`design/balance/balance-audit.md`) found that the ten-season game does not hold up, and the designer asked to see every fix before picking. Nothing here is part of the game until its name goes into `balance.on` in `src/tunables.ts`. Experiments 1 to 54 still run with every switch off, and their files did not change by a byte. The plain-words version of this part is `design/balance/fix-pick-list.md`.

### Targets 71 to 78

Targets 73 to 77 are measured with the named switch on. They do not have to hold with it off.

10 of 13 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 71 | Regression: every balance switch off | all earlier targets pass | 132 of 132 pass | hit |
| 72 | No staff of any kind, in any weather: numbers that are not finite | none | 0 of 3,600 days | hit |
| 73a | costCurve on: one more visitor at seven sizes, 60% to 120% of today | $0.50 to $4 | $2.23, $2.24, $2.22, $2.13, $1.73, $1.11, $0.95 | hit |
| 73b | costCurve on: every repair in the first winter against none, ten seasons | at least $3M better | $8.40M (off: -$3.55M) | hit |
| 74a | signatureLimit on: most grade 4 stands in any season | at most 20 | 20 | hit |
| 74b | signatureLimit and costCurve on, run-down start: net at 10%, 12.5%, 15%, 17.5% | within 10% of the best | $16.19M, $16.78M, $16.19M, $14.79M, widest gap 11.9% | missed (see measured value) |
| 74c | signatureLimit and costCurve on, mature fair: net at 10%, 12.5%, 15%, 17.5% | within 10% of the best | $19.30M, $20.80M, $21.72M, $21.38M, widest gap 11.2% | missed (see measured value) |
| 75a | stormClause on: balanced fired in ten seasons | at most 8% | 11.3% (off: 18.3%) | missed (see measured value) |
| 75b | stormClause on: greedy fired by season 10 | every run | 100.0% | hit |
| 76a | chaperoneNeedsOfficers on: no officers, with and without the rule | the same tension in every zone | 0 values differ over 800 nights | hit |
| 76b | chaperoneNeedsOfficers on: no officers plus the rule, fired | at least twice as often as the normal plan | 40.0% against 18.0% (off: 7.3%) | hit |
| 77 | rentVacancy on: any rent from 0.8 to 1.6 against market, six seasons | at most $0.05M better | 0.8: -$0.30M, 0.9: -$0.15M, 1.1: -$0.02M, 1.2: -$0.08M, 1.35: -$0.16M, 1.6: -$1.33M | hit |
| 78 | readouts on | no result changes | 0 of 200 three-season runs changed | hit |

- 74b gave way: the gap is a little over 10%. 17.5% is the rate that falls short
- 74c gave way: the gap is a little over 10%. With low rates no longer buying ever more signature stands, 10% simply collects less than 15%
- 75a gave way: the clause cuts firings by more than a third, not to 8%. The review measured 6% on the code before Addendum 6. The game is harder since then: this manager was fired in about 13% of runs with no clause, and is now fired in about 18%. With all five fixes on it is under 8%

### What matters most

1. **The running cost curve is the fix that matters.** The balanced manager's ten-season net goes from $6.63M to $15.90M, and every repair done in the first winter goes from -$3.55M to $8.40M.
2. **It also makes money plentiful.** The balanced manager ends season ten with a median $9.71M in cash instead of $1.44M. Nothing in the game yet uses that much.
3. **The storm clause helps, but misses its target alone.** Over 400 seeds the balanced manager is fired in 11.3% of runs instead of 18.3%. The goal was 8%. A greedy one is still always fired, but later.
4. **The signature limit ends the race to the lowest rate, by making low rates earn less.** At the mature fair 8% falls from $10.01M to $2.65M and the best rate moves to 15%. It belongs beside the cost curve, which gives every rate more to earn.
5. **The cost curve breaks the real 2026 calendar (target 37c).** Its discount days bring visitors who pay less than they now cost. The storm clause breaks the target on how soon greed is punished (18c). The pick list has every broken target with old and new values.
6. **All five together** take the balanced manager from $6.63M and 17.5% fired to $16.69M and 5.5%.

### Experiments

#### Each balance switch: ten seasons, in millions of dollars

| switch on | careless: net | change | +- | careless: fired % | balanced: net | change | +- | balanced: fired % | greedy: net | change | +- | greedy: fired % | mature fair: net | change | +- |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| none | 2.66 | 0 | 0 | 52 | 6.63 | 0 | 0 | 17.5 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| costCurve | 2.93 | 0.27 | 0.07 | 46.5 | 15.9 | 9.28 | 0.26 | 11.5 | -1.2 | 0.21 | 0.01 | 100 | 21.89 | 17.54 | 0.09 |
| signatureLimit | 2.66 | 0 | 0 | 52 | 6.61 | -0.02 | 0.01 | 17.5 | -1.41 | 0 | 0 | 100 | 3.85 | -0.5 | 0.06 |
| stormClause | 3.22 | 0.56 | 0.09 | 40 | 7 | 0.37 | 0.11 | 11.5 | -1.7 | -0.29 | 0.04 | 100 | 4.34 | 0 | 0 |
| chaperoneNeedsOfficers | 2.66 | 0 | 0 | 52 | 6.63 | 0 | 0 | 17.5 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| rentVacancy | 2.66 | 0 | 0 | 52 | 6.63 | 0 | 0 | 17.5 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| readouts | 2.66 | 0 | 0 | 52 | 6.63 | 0 | 0 | 17.5 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| hallsByCrowd | 2.66 | 0 | 0 | 52 | 6.63 | 0 | 0.01 | 17.5 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| carnivalGuarantee | 2.66 | 0 | 0 | 52 | 6.11 | -0.51 | 0.04 | 17.5 | -1.41 | 0 | 0 | 100 | 3.35 | -0.99 | 0 |
| coolingCapacity | 2.66 | 0 | 0 | 52 | 6.47 | -0.16 | 0.04 | 17 | -1.41 | 0 | 0 | 100 | 4.34 | 0 | 0 |
| the five fixes | 3.5 | 0.84 | 0.11 | 34 | 16.69 | 10.06 | 0.21 | 5.5 | -1.43 | -0.02 | 0.03 | 100 | 21.55 | 17.21 | 0.11 |
| every switch | 3.5 | 0.84 | 0.11 | 34 | 15.93 | 9.3 | 0.2 | 5.5 | -1.43 | -0.02 | 0.03 | 100 | 20.56 | 16.21 | 0.11 |

200 seeds, the same ones in every row. Changes are against the row "none". Net is before the loan, land and repairs. A run that is fired stops earning, so its total covers only the seasons it played. Careless is the baseline manager, who changes nothing.

#### The balanced manager under each switch

| switch on | missed a payment % | loan paid by yr 6 % | median cash after yr 10 | visitors yr 10 | net yr 1 | yr 3 | yr 5 | yr 7 | yr 8 | yr 10 | most signature stands, mature fair |
|---|---|---|---|---|---|---|---|---|---|---|---|
| none | 45.5 | 85.5 | 1.44 | 1,017,150 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.72 | 22.5 |
| costCurve | 33 | 88.5 | 9.71 | 1,032,513 | 0.24 | 1.07 | 2.32 | 2.13 | 2.18 | 2.81 | 22.8 |
| signatureLimit | 46 | 85.5 | 1.42 | 1,016,176 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.71 | 18.5 |
| stormClause | 34.5 | 90.5 | 1.45 | 1,014,747 | 0.22 | 0.9 | 1.3 | 0.75 | 0.47 | 0.69 | 22.5 |
| chaperoneNeedsOfficers | 45.5 | 85.5 | 1.44 | 1,017,150 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.72 | 22.5 |
| rentVacancy | 45.5 | 85.5 | 1.44 | 1,017,150 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.72 | 22.5 |
| readouts | 45.5 | 85.5 | 1.44 | 1,017,150 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.72 | 22.5 |
| hallsByCrowd | 46 | 85.5 | 1.45 | 1,017,254 | 0.22 | 0.9 | 1.31 | 0.73 | 0.42 | 0.72 | 22.5 |
| carnivalGuarantee | 50.5 | 85.5 | 1.39 | 1,014,047 | 0.22 | 0.89 | 1.26 | 0.68 | 0.31 | 0.61 | 22.5 |
| coolingCapacity | 45.5 | 85 | 1.44 | 1,014,104 | 0.22 | 0.89 | 1.3 | 0.71 | 0.4 | 0.66 | 22.5 |
| the five fixes | 22 | 94 | 9.65 | 1,026,798 | 0.24 | 1.07 | 2.29 | 2.14 | 2.2 | 2.77 | 18.6 |
| every switch | 22.5 | 94.5 | 8.66 | 1,025,078 | 0.23 | 1.04 | 2.25 | 2.03 | 2.06 | 2.58 | 18.6 |

Same runs. Season columns are the mean net of the runs still going, in millions. Median cash and visitors leave out runs that were fired.

#### What one more visitor is worth, by size of fair

With the switch off a visitor is worth less and less, then costs money, then suddenly pays well once the crowd passes today's and the cost stops growing.

| crowd, % of today | visitors | season net, switch off | one more visitor $, switch off | season net, costCurve on | one more visitor $, costCurve on |
|---|---|---|---|---|---|
| 60 | 616,203 | 601,947 | 3.05 | 1,891,031 | 2.23 |
| 70 | 718,901 | 846,385 | 1.73 | 2,120,277 | 2.24 |
| 80 | 821,600 | 954,140 | 0.38 | 2,349,950 | 2.22 |
| 90 | 924,351 | 919,121 | -1.05 | 2,574,072 | 2.13 |
| 100 | 1,026,898 | 1,084,468 | 6.12 | 2,777,417 | 1.73 |
| 110 | 1,129,306 | 1,928,189 | 9.64 | 2,921,118 | 1.11 |
| 120 | 1,231,041 | 2,924,838 | 9.94 | 3,007,345 | 0.95 |

The mature fair with the whole site open and staff settled at that crowd. 60 seeds a point. Worth is measured between a crowd 3% smaller and one 3% larger.

#### What repairs earn over ten seasons, in millions of dollars

Lots alone still do not pay for themselves with the switch on (-$0.76M). They pay as part of a full rebuild.

| repaired | net, switch off | change | +- | net, costCurve on | change | +- |
|---|---|---|---|---|---|---|
| No repairs | 7.9 | 0 | 0 | 9.07 | 0 | 0 |
| Every repair | 4.35 | -3.55 | 0.14 | 17.47 | 8.4 | 0.1 |
| All 67 lots | 3.12 | -4.78 | 0.08 | 8.3 | -0.76 | 0.08 |
| Three halls | 10.54 | 2.63 | 0.05 | 14.74 | 5.67 | 0.04 |
| One landmark (butter cow hall) | 6.77 | -1.13 | 0.04 | 9.46 | 0.39 | 0.03 |
| Three landmarks | 4.64 | -3.26 | 0.07 | 10.5 | 1.43 | 0.06 |

Run-down start, balanced manager, no loan and no land. Everything is done in the first winter. 80 paired seeds. The price of the repairs themselves is left out.

#### Commission over ten seasons, in millions of dollars

| commission | mature: net, switches off | most signature stands | signatureLimit on | most signature stands | with costCurve too | most signature stands | run-down: net, both on | fired % |
|---|---|---|---|---|---|---|---|---|
| 8% | 10.01 | 68.5 | 2.65 | 20 | 19.3 | 20 | 16.19 | 8.3 |
| 10% | 9.02 | 57.6 | 2.65 | 20 | 19.3 | 20 | 16.19 | 8.3 |
| 12.5% | 6.36 | 37.9 | 3.61 | 19.8 | 20.8 | 19.9 | 16.78 | 8.3 |
| 15% | 4.38 | 22 | 3.96 | 18.3 | 21.72 | 18.4 | 16.19 | 10 |
| 17.5% | 3.52 | 15.4 | 3.53 | 15.3 | 21.38 | 15.3 | 14.79 | 11.7 |
| 20% | 1.61 | 14 | 1.61 | 14 | 19.08 | 14 |  |  |
| 22.5% | -1.11 | 14 | -1.11 | 14 | 15.92 | 14 |  |  |
| 25% | -7.72 | 14 | -7.72 | 14 | 8.74 | 14 |  |  |

60 seeds. The mature fair has no loan. "Most signature stands" is the highest count in any of the ten seasons, averaged over runs. With the limit on, 8% is charged as 10%, so those two rows match. The last two columns are the balanced manager from the run-down start with the loan.

#### Firings by storm days in seasons one and two

| storm days | runs | missed a payment %, switch off | fired %, switch off | missed a payment %, stormClause on | fired %, stormClause on |
|---|---|---|---|---|---|
| 0 | 134 | 26.9 | 4.5 | 19.4 | 3 |
| 1 | 96 | 39.6 | 10.4 | 34.4 | 8.3 |
| 2 | 76 | 60.5 | 17.1 | 59.2 | 13.2 |
| 3 | 44 | 77.3 | 34.1 | 56.8 | 22.7 |
| 4 or more | 50 | 96 | 58 | 60 | 26 |
| all runs | 400 | 50.5 | 18.3 | 39.8 | 11.3 |

Run-down start with the loan, balanced manager, ten seasons.

#### Officers and the chaperone rule from the run-down start

With the switch off, sending every officer home and buying the $45,000 rule is safer than the normal plan. The table also shows that doubling officers is the surest way to be fired.

| officers | chaperone rule | fired %, switch off | net, switch off | fired %, chaperoneNeedsOfficers on | net, chaperoneNeedsOfficers on |
|---|---|---|---|---|---|
| Normal plan | no | 18 | 6.55 | 18 | 6.55 |
| No officers | no | 36 | 3.63 | 36 | 3.63 |
| No officers | yes | 7.3 | 8.04 | 40 | 3.09 |
| A quarter | yes | 10 | 8.01 | 10 | 7.47 |
| Half | yes | 13.3 | 7.29 | 12.7 | 7.35 |
| Normal plan | yes | 26.7 | 5.3 | 26.7 | 5.3 |
| Half as many again | yes | 59.3 | 2.27 | 59.3 | 2.27 |
| Double | yes | 87.3 | 0.26 | 87.3 | 0.26 |

Balanced manager with the loan, ten seasons, 150 seeds. The share of officers applies day and night. Net is in millions.

#### Booth rent against market: change in six-season net, in millions

| rent, times market | change, switch off | +- | change, rentVacancy on | +- |
|---|---|---|---|---|
| 0.8 | -0.3 | 0 | -0.3 | 0 |
| 0.9 | -0.15 | 0 | -0.15 | 0 |
| 1 | 0 | 0 | 0 | 0 |
| 1.1 | 0.15 | 0 | -0.02 | 0.007 |
| 1.2 | 0.3 | 0.001 | -0.08 | 0.009 |
| 1.35 | 0.49 | 0.007 | -0.16 | 0.014 |
| 1.6 | -1.33 | 0.046 | -1.33 | 0.046 |

Mature fair, no loan, 40 paired seeds. A rent of 1 is the market rate.

#### Security coverage by zone, busiest night hour

| day | zone | officers | full cover | most that help | wasted |
|---|---|---|---|---|---|
| Normal Tuesday | Gate Plaza | 7 | 11 | 14 | 0 |
| Normal Tuesday | Food Row | 8 | 21 | 27 | 0 |
| Normal Tuesday | Midway | 14 | 28 | 35 | 0 |
| Normal Tuesday | Kiddieland and Park | 4 | 13 | 16 | 0 |
| Normal Tuesday | Barns and Exhibits | 5 | 10 | 13 | 0 |
| Normal Tuesday | Concert Hall | 7 | 15 | 19 | 0 |
| Fine Saturday | Gate Plaza | 18 | 17 | 21 | 0 |
| Fine Saturday | Food Row | 23 | 32 | 40 | 0 |
| Fine Saturday | Midway | 39 | 42 | 53 | 0 |
| Fine Saturday | Kiddieland and Park | 12 | 20 | 25 | 0 |
| Fine Saturday | Barns and Exhibits | 14 | 15 | 19 | 0 |
| Fine Saturday | Concert Hall | 18 | 23 | 28 | 0 |

The mature fair with officers weighted to busy nights. Full cover stops every fight. Officers past the useful number do nothing at all.

#### The loan warning against what happened

Over all three managers a season that was warned about ended in a missed payment 34.0% of the time, and one with no warning 4.9%.

| manager | seasons with a loan | warned | of those, missed % | not warned | of those, missed % | rough summer, warned | missed % | rough summer, not warned | missed % |
|---|---|---|---|---|---|---|---|---|---|
| balanced | 162 | 83 | 22.9 | 79 | 5.1 | 18 | 50 | 21 | 19 |
| cautious | 154 | 135 | 38.5 | 19 | 5.3 | 33 | 66.7 | 4 | 0 |
| careless | 156 | 132 | 36.4 | 24 | 4.2 | 31 | 67.7 | 7 | 0 |

Run-down start, first five seasons, 40 seeds. The warning is given before the season and does not know its weather.

#### Hall mixes: change against the default mix, in millions

The crowd at the two Ohio starts is nearly the same, so the best mix is too. H7 works as asked, but Ohio gives it almost nothing to follow.

| mix | mature, switch off | +- | mature, hallsByCrowd on | +- | run-down, switch off | +- | run-down, hallsByCrowd on | +- |
|---|---|---|---|---|---|---|---|---|
| Default mix | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Old best mix | 0.36 | 0.04 | 0.34 | 0.04 | -0.23 | 0.07 | -0.21 | 0.07 |
| Best for this fair's crowd | 0.36 | 0.04 | 0.34 | 0.04 | -0.23 | 0.07 | -0.21 | 0.07 |
| Best for a rainy day | 0.35 | 0.04 | 0.36 | 0.04 | -0.24 | 0.06 | -0.21 | 0.07 |
| Best for families | 0.42 | 0.04 | 0.4 | 0.04 | -0.24 | 0.08 | -0.24 | 0.09 |
| Best for seniors | 0.36 | 0.04 | 0.34 | 0.04 | -0.23 | 0.07 | -0.21 | 0.07 |

The first four numbers are six seasons at the mature fair, the last four are ten seasons from the run-down start. No loan, 40 paired seeds.

#### Which carnival to ask for: change in ten-season net against the budget one, in millions

With every other switch off, a bigger carnival already loses money before it has a price, because hosting it raises running costs. Its price makes sense only once the cost curve is straight.

| best contract asked for | change, switch off | +- | fired % | change, carnivalGuarantee on | +- | fired % | change, with the five fixes too | +- | fired % |
|---|---|---|---|---|---|---|---|---|---|
| Budget | 0 | 0 | 17.5 | 0 | 0 | 17.5 | 0 | 0 | 5 |
| Regional | -0.34 | 0.08 | 17.5 | -0.62 | 0.1 | 20 | 0.59 | 0.07 | 5 |
| Major | -0.54 | 0.1 | 20 | -1.07 | 0.13 | 22.5 | 0.64 | 0.09 | 5 |

Run-down start with the loan, balanced manager, 40 paired seeds.

#### Cooling stations in each of five zones: change against none, in millions

| stations a zone | mature, switch off | +- | mature, coolingCapacity on | +- | run-down, switch off | +- | run-down, coolingCapacity on | +- |
|---|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 | 0.44 | 0.05 | 0.17 | 0.04 | 0.6 | 0.1 | 0.19 | 0.1 |
| 2 | 0.16 | 0.05 | 0.05 | 0.05 | 0.09 | 0.1 | -0.09 | 0.1 |
| 3 | -0.16 | 0.04 | -0.23 | 0.04 | -0.44 | 0.09 | -0.59 | 0.09 |

The first four numbers are six seasons at the mature fair, the last four are ten seasons from the run-down start. No loan, 40 paired seeds. Stations run on hot days only.

#### Two settings with no price, in millions

These are the two settings the review called free. Trailers replacing pop-ups is always right. The variety preference does next to nothing.

| setting | net | change | +- | fired % |
|---|---|---|---|---|
| As the balanced manager plays | 6.58 | 0 | 0 | 20 |
| Trailers may not replace pop-ups | 3.87 | -2.71 | 0.44 | 42.5 |
| No preference for new kinds of food | 6.27 | -0.31 | 0.16 | 22.5 |

Run-down start with the loan, ten seasons, every switch off, 40 paired seeds. Reported only. Nothing was changed.

### New settings that matter

| setting | value | where it comes from |
|---|---|---|
| H1. Running cost: floor, site, crowd, power | -0.1759, 0.3, 0.77, 1 | the audit, was 0, 0.42, 0.58, 2 |
| H1. Weight of lots, booths, landmarks, carnival | 0.25, 0.25, 0.03, 0.25 | the audit, was 0.35, 0.25, 0.15, 0.25 |
| H2. Signature spots, lowest commission | 20, 10% | the audit |
| H3. Storm days that let one payment wait | 3 | the audit |
| H4. Officers per 100,000 visitors wanted | 35 | the audit. At 60 it would break target 9c |
| H5. Booths left empty per +100% rent | 100%, the same for every category | the audit |
| H6. Poor summers tried for the loan warning | 8 | design choice |
| H8. Guarantee: budget, regional, major | $0, $40,000, $100,000 | design choice. Real contracts are private |
| H8. A carnival steps down below | 95% of the crowd it asked to see first | design choice |
| H9. Guests one station serves | 3,000, was 7,000 | design choice |
| H9. Staff on each station | 4 | design choice |

### How the addendum was read, and what was added

- **The crash is fixed outright.** An empty gate now counts as one guest an hour, so an hour with no arrivals has no line. No staff level was given a minimum, since that would have moved earlier files.
- **H1 changes running costs only.** The audit's prototype changed the weights in one shared table, which also narrowed the paths of a restored fair by 4%, and its lower cost cut outdoor booth rent by 17%. Here both stay as they were.
- **H2 holds the slider and every vendor's own rate at 10%.** A signature stand's discount cannot take it lower. The winter report counts the stands turned away for want of a spot.
- **H3 adds the delayed year at the end of the loan.** Clearing the loan clears the clause, so a later loan gets its own.
- **H4 uses the plan made before the season.** An officer sent home at 18:00 during live play does not weaken the rule yet. With nobody to enforce it, the rule also turns no families away. Its cost and complaints stay.
- **H6 coverage is recorded by the day itself**, in `coverage` on the day's result. The loan warning tries the plan on 8 rough summers from other seeds, so it cannot give away the real weather.
- **H7 keeps the default mix neutral for every crowd.** Tastes are by age group, as for rides. Storm days count as rain.
- **H8 drops a contract one step a year at most**, and also when the player asks for less.

### What looked wrong or arbitrary

- **More money for everyone is not a design.** With the cost curve on, the late game has no pressure left until something costs more.
- **Doubling the officers is still a trap.** H6 shows where they stop helping, but does not make them cheaper.
- **The best hall mix is still one mix**, because one crowd comes to Ohio whatever the player does.
- **One cooling station a zone is still the best number** with H9 on. It is just worth less.

# Part 8. Addendum 8: things to buy, giving back, and the next fair

Everything in this part is something a manager chooses to buy or pledge. A fair that buys nothing plays exactly as before, and experiments 1 to 65 did not change by a byte. The rules are in `design/balance/addendum-8-things-to-buy.md`. Its starting numbers were used as they stand, and none was moved to make a target pass.

**Changed on December 28, 2026: the name for the next fair went from 1.10 to 0.95,** after this part showed that nobody reaches 1.10. The designer: "the game shouldn't be impossible to beat." Tables 66a and 70a and target 80 moved with it. Tables 66b, 66c, 66d and 70b and every other table are what they were.

"The five fixes" are the first five balance switches of Part 7. The four new managers all start from the balanced manager at the run-down fair:

- **Saver:** buys nothing from the addendum. Pays for the next fair when it can.
- **Builder:** buys the five projects in order, best payback first, then land.
- **Giver:** the builder, plus all six pledges once the loan is cleared.
- **Showman:** the builder, plus a 2 p.m. parade every day with six floats.

### Targets 79 to 88

7 of 12 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 79 | Addendum 8: nothing bought and nothing pledged | no season changes | 0 of 200 fairs changed | hit |
| 80 | Builder, fixes 1 to 5 on: first season it can pay for the next fair | a median of 9 to 11 | 11.0, 91.5% of runs within 15 seasons. Money and loan alone: 8.0 | hit |
| 81 | Quickest payback of any single purchase, with or without the fixes | four seasons or more | 6.3 seasons | hit |
| 82 | Name after 15 seasons, fixes 1 to 5 on: giver against builder | higher | 0.999 against 0.995 | hit |
| 83 | A 2 p.m. parade against 11 a.m. and dusk, fixes 1 to 5 on: net a season | better than both | $47,166 over 11 a.m., -$10,913 over dusk (+-$4,698) | missed |
| 84a | Supervised evening program: incidents a night in its zone, half the officers | fewer, on the Midway and in Food Row | 26.1% to 14.8%, 4.5% to 1.5% | hit |
| 84b | Supervised evening program: incidents in every other zone | no zone has more | worst zone 3 more over 2,000 nights | missed |
| 85a | Owned rides, fixes 1 to 5 on: payback | 8 to 12 seasons | 9.9, 9.5, 9.5, 9.0 | hit |
| 85b | Bus fleet with the lots the balanced manager runs: payback | 20 seasons at most | never, -$35,056 a season | missed |
| 86 | The five projects, fixes 1 to 5 on: payback of each | slow, but every one within 30 seasons | 115.0, 14.4, 35.0, never, never | missed |
| 87 | Fixes 1 to 5 on: money for the next fair and half the list after ten seasons | at least half of runs, buying no land | 83.5%, middle run $14.93M. With land bought as well: 19.0% | hit |
| 88 | No fixes on: the player has to choose after ten seasons | half of runs can pay for the next fair, at most a tenth for that and half the list | 39.5% and 0.0%, buying no land | missed |

- 83 is missed: dusk keeps families longer and gives the same full point, so it comes out a little ahead. At half a point 2 p.m. wins.
- 84b is missed: a fight that is prevented sends nobody home, so other zones are a little fuller and have an incident or two more in a thousand nights.
- 85b is missed: six lot days a season save less than the fleet costs to keep.
- 86 is missed: the deck is never needed, the food hall takes half its sales from other stands, and a free glasshouse earns nothing back.
- 88 is missed: without the fixes most players can pay for neither.

### What matters most

1. **At a name of 1.10 nobody would unlock the next fair, so the bar is now 0.95.** At 1.10 not one run in 200 got there for any of the four managers, with the fixes or without. That name needs an average score of about 80.5, and these managers score about 73. With the five fixes on the builder has the loan paid and $5.0 million in the bank by season 8 in the middle run, with a name that ends near 1.00.
2. **At 0.95 the pace is what the addendum asked for.** The builder pays for the next fair in season 11, inside the 9 to 11 asked for, and 92% of its runs get there within 15 seasons. The saver does it in season 8. **With none of the fixes on most runs still never do it:** 31% of the saver's, 5% of the builder's.
3. **Late money has a use, with the five fixes on.** After fifteen seasons the saver holds $15.06M, the builder $4.18M and the giver $1.57M.
4. **With no fixes on, the list is a trap.** The builder is fired in 37% of runs and the giver in 72%, against 24% for the saver. Money in the bank never lasts long enough.
5. **Most of the big projects do not pay.** With the five fixes on, Town Square pays back in 14.4 seasons and the stage pays back in 35.0 seasons. The parking deck never pays back and the Showcase never pays back. The free glasshouse pays back in 115.0 seasons, and with its $2 entry it pays back in 7.3 seasons.
6. **The free community day costs far more than the addendum thought.** One weekday's gate is about $621,000. That is more than the other five pledges together, for a crowd 1% larger the next year.

### The two sentences in section 10

- *A player who earns what the balanced manager earns with the five fixes can pay for the next fair and about half the list.* **True for the money.** After ten seasons 84% of runs could pay for both if they bought no land, and 19% if they also bought land as the balanced manager does.
- *A player with no fixes on has to choose between the next fair and the projects.* **It is harder than that.** After ten seasons 0% of runs could pay for both, but only 40% could pay for the next fair at all, even with no land bought.

### The next fair

#### When each manager can first pay for the next fair

| game | manager | fired % | median season | by season 10 % | by season 15 % | money and loan alone: median season | by season 10 % | by season 15 % | best name in a run, median | best name in any run |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | saver | 5.5 | 8 | 92.5 | 94.5 | 6 | 94 | 94.5 | 0.995 | 1.006 |
| fixes 1 to 5 on | builder | 6 | 11 | 48.5 | 91.5 | 8 | 79 | 93.5 | 0.998 | 1.015 |
| fixes 1 to 5 on | giver | 9.5 | 10 | 56 | 61.5 | 10 | 56.5 | 62 | 1.002 | 1.025 |
| fixes 1 to 5 on | showman | 6.5 | 9 | 69.5 | 94.5 | 8 | 83.5 | 94.5 | 1.006 | 1.024 |
| fixes 1 to 5 on | guest-first | 21 | 7 | 78.5 | 79 | 7 | 78.5 | 79 | 1.08 | 1.091 |
| no fixes on | saver | 24 | never | 0 | 30.5 | never | 0 | 30.5 | 0.991 | 1.004 |
| no fixes on | builder | 37 | never | 1.5 | 5 | never | 1.5 | 5 | 0.988 | 1.004 |
| no fixes on | giver | 72 | never | 0 | 0.5 | never | 0 | 0.5 | 0.991 | 1.014 |
| no fixes on | showman | 32 | never | 4.5 | 7.5 | never | 4.5 | 7.5 | 0.993 | 1.007 |
| no fixes on | guest-first | 47 | never | 4.5 | 32.5 | never | 4.5 | 32.5 | 1.061 | 1.088 |

Run-down start with the loan, 15 seasons, 200 seeds, the same ones in every row, with the bar for the name at 0.95. All three conditions have to hold on one closing day, and the manager then pays. A fired run counts as never unless it got there first. Guest-first is not a manager of the game. It is a plan found by trial for a high name, and stands for a very good player. "Money and loan alone" leaves out the name.

#### The same with another bar for the name

The bar sets the pace. At 0.95 a sound player gets there on time. At 1.00 it takes a manager who also looks after guests. At 1.05 only the guest-first plan does it.

| game | manager | 0.90 | 0.94 | 0.95 | 0.96 | 0.97 | 0.98 | 1.00 | 1.05 | 1.10 |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | saver | 7 (95%) | 8 (95%) | 8 (95%) | 9 (95%) | 10 (95%) | 10 (95%) | never (7%) | never (0%) | never (0%) |
| fixes 1 to 5 on | builder | 8 (94%) | 10 (93%) | 11 (92%) | 11 (91%) | 11 (91%) | 12 (91%) | never (43%) | never (0%) | never (0%) |
| fixes 1 to 5 on | giver | 10 (62%) | 10 (62%) | 10 (62%) | 10 (61%) | 10 (56%) | never (49%) | never (7%) | never (0%) | never (0%) |
| fixes 1 to 5 on | showman | 8 (95%) | 8 (95%) | 9 (95%) | 10 (94%) | 10 (93%) | 11 (93%) | 14 (78%) | never (0%) | never (0%) |
| fixes 1 to 5 on | guest-first | 7 (79%) | 7 (79%) | 7 (79%) | 7 (79%) | 7 (79%) | 7 (79%) | 7 (79%) | 9 (79%) | never (0%) |
| no fixes on | saver | never (31%) | never (31%) | never (31%) | never (31%) | never (31%) | never (30%) | never (2%) | never (0%) | never (0%) |
| no fixes on | builder | never (5%) | never (5%) | never (5%) | never (5%) | never (5%) | never (5%) | never (0%) | never (0%) | never (0%) |
| no fixes on | giver | never (1%) | never (1%) | never (1%) | never (1%) | never (1%) | never (1%) | never (0%) | never (0%) | never (0%) |
| no fixes on | showman | never (8%) | never (8%) | never (8%) | never (8%) | never (8%) | never (8%) | never (0%) | never (0%) | never (0%) |
| no fixes on | guest-first | never (33%) | never (33%) | never (33%) | never (33%) | never (33%) | never (33%) | never (33%) | never (33%) | never (0%) |

The same seeds with nobody paying for the next fair, so that a higher bar can be read as well. Median season in which the loan is cleared, $5.0 million is in the bank and the name is at the bar, and in brackets the share of runs that get there within 15 seasons.

#### Played again with the bar at 0.95

| game | manager | median season | by season 10 % | by season 15 % | fired % | fired % when nobody unlocks | Addendum 8: bought | left in the bank |
|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | saver | 8 | 92.5 | 94.5 | 5.5 | 5.5 | 0 | 15.06 |
| fixes 1 to 5 on | builder | 11 | 48.5 | 91.5 | 6 | 6 | 8.08 | 4.18 |
| fixes 1 to 5 on | giver | 10 | 56 | 61.5 | 9.5 | 9 | 7.09 | 1.57 |
| fixes 1 to 5 on | showman | 9 | 69.5 | 94.5 | 6.5 | 5.5 | 8.1 | 4.68 |
| no fixes on | saver | never | 0 | 30.5 | 24 | 24 | 0 | 1.65 |
| no fixes on | builder | never | 1.5 | 5 | 37 | 37 | 2.75 | 0.85 |
| no fixes on | giver | never | 0 | 0.5 | 72 | 72 | 1.11 | 0.06 |
| no fixes on | showman | never | 4.5 | 7.5 | 32 | 31 | 3.18 | 1.13 |

The manager pays the $5.0 million when it can. Bought and left are after 15 seasons, in millions, means over every run.

#### How high the name can go

A plan that spends everything on guests can pass 1.10, but it loses money every year and so never has the $5.0 million. The guest-first plan is the best mix found of a high name and money in the bank.

| plan | name after 15 seasons | best name in a run, median | best name in any run | satisfaction, season 15 | net over 15 seasons, $M |
|---|---|---|---|---|---|
| Balanced manager | 0.988 | 0.994 | 1.01 | 72.8 | 37.91 |
| Builder | 1.002 | 1.008 | 1.015 | 73.1 | 36.93 |
| Giver | 1.014 | 1.02 | 1.03 | 74.1 | 25.71 |
| Giver with a daily parade | 1.026 | 1.031 | 1.039 | 74.8 | 26.86 |
| Guest-first plan | 1.08 | 1.083 | 1.09 | 79.3 | 38.63 |

Fixes 1 to 5 on, run-down start, 15 seasons, no loan and no limit on money, 40 seeds. An average score of 80.5 holds a name of 1.10.

### Projects

#### What each project adds, bought on its own

A visitor who comes for a better fair is worth $5 to $6 a season with the five fixes on. Few of these buildings bring visitors, so there is not much to pay them back.

| game | project | price $M | while building $ | change in a season's net $ | +- | payback, seasons | visitors | satisfaction |
|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | Butterfly house glasshouse | 0.45 | -34,000 | 4,000 | 6,000 | 115 | 1,883 | 0.19 |
| fixes 1 to 5 on | Town Square | 0.9 | -186,000 | 81,000 | 8,000 | 14.4 | -868 | -0.1 |
| fixes 1 to 5 on | Town Square stage | 1.2 | -294,000 | 44,000 | 10,000 | 35 | 3,639 | 0.29 |
| fixes 1 to 5 on | Parking deck | 2.5 | -392,000 | -67,000 | 8,000 | never | -5,120 | 0.11 |
| fixes 1 to 5 on | Hometown Showcase with food hall | 3.5 | -441,000 | -48,000 | 13,000 | never | -2,708 | -0.2 |
| fixes 1 to 5 on | Glasshouse with the $2 entry | 0.45 | 48,000 | 64,000 | 5,000 | 7.3 | 664 | 0.11 |
| fixes 1 to 5 on | Showcase at a 15% food hall rate | 3.5 | -480,000 | -105,000 | 12,000 | never | -4,307 | -0.2 |
| fixes 1 to 5 on | Showcase at a 25% food hall rate | 3.5 | -417,000 | -14,000 | 12,000 | never | -1,220 | -0.19 |
| fixes 1 to 5 on | Showcase, against a fair that already runs the events office | 3.5 | -191,000 | 202,000 | 13,000 | 20.3 | -2,708 | -0.2 |
| fixes 1 to 5 on | Parking deck, at the same fair with no land bought | 2.5 | -359,000 | -36,000 | 7,000 | never | -5,098 | 0.13 |
| no fixes on | Butterfly house glasshouse | 0.45 | -32,000 | 15,000 | 7,000 | 33.8 | 954 | 0.16 |
| no fixes on | Town Square | 0.9 | -184,000 | 57,000 | 8,000 | 19.9 | -164 | -0.08 |
| no fixes on | Town Square stage | 1.2 | -293,000 | 30,000 | 10,000 | 50.6 | 1,844 | 0.25 |
| no fixes on | Parking deck | 2.5 | -390,000 | -124,000 | 10,000 | never | -5,573 | 0.1 |
| no fixes on | Hometown Showcase with food hall | 3.5 | -490,000 | -134,000 | 15,000 | never | -6,306 | -0.23 |
| no fixes on | Glasshouse with the $2 entry | 0.45 | 49,000 | 76,000 | 6,000 | 6.3 | 558 | 0.09 |
| no fixes on | Showcase at a 15% food hall rate | 3.5 | -528,000 | -189,000 | 15,000 | never | -7,357 | -0.23 |
| no fixes on | Showcase at a 25% food hall rate | 3.5 | -466,000 | -83,000 | 15,000 | never | -5,134 | -0.23 |
| no fixes on | Showcase, against a fair that already runs the events office | 3.5 | -240,000 | 116,000 | 15,000 | 34.3 | -6,306 | -0.23 |
| no fixes on | Parking deck, at the same fair with no land bought | 2.5 | -363,000 | -116,000 | 15,000 | never | -7,787 | 0.15 |

The balanced manager's own fair after ten seasons, all repairs done, 100 paired seeds. The project is bought in the first winter. "While building" is the change in net over the seasons that lose crowd to the works, with upkeep if it is already open. After that comes the change in each season's net, upkeep paid. Payback counts from the purchase. The fair's free cooling replaces stations the manager had to pay for.

#### The same, split up

| game | project | its own income $ | upkeep and running cost $ | everything else $ |
|---|---|---|---|---|
| fixes 1 to 5 on | Butterfly house glasshouse | 0 | 40,000 | 44,000 |
| fixes 1 to 5 on | Town Square | 84,000 | 41,000 | 38,000 |
| fixes 1 to 5 on | Town Square stage | 0 | 50,000 | 94,000 |
| fixes 1 to 5 on | Parking deck | 0 | 110,000 | 43,000 |
| fixes 1 to 5 on | Hometown Showcase with food hall | 188,000 | 216,000 | -20,000 |
| fixes 1 to 5 on | Glasshouse with the $2 entry | 85,000 | 40,000 | 19,000 |
| no fixes on | Butterfly house glasshouse | 0 | 40,000 | 55,000 |
| no fixes on | Town Square | 84,000 | 41,000 | 14,000 |
| no fixes on | Town Square stage | 0 | 50,000 | 80,000 |
| no fixes on | Parking deck | 0 | 110,000 | -14,000 |
| no fixes on | Hometown Showcase with food hall | 187,000 | 216,000 | -105,000 |
| no fixes on | Glasshouse with the $2 entry | 85,000 | 40,000 | 31,000 |

Per season once open. "Everything else" is the change in every other line of the books: a larger or happier crowd, longer stays, saved stations, and sales lost by other stands and rides.

- **The parking deck solves a problem this fair does not have.** By season eleven its lots are 85% full on the busiest Saturday, on average. The model of the real 2026 fair fills on good Saturdays. The balanced manager's fair does not.
- **The food hall takes from the stands outside.** Half its sales are sales they would have made. That half is a guess made here. With no sales taken at all the Showcase would still need about 30 seasons (side test, 40 seeds).
- **The Showcase only makes sense with the events office,** where its $250,000 rent is what pays.

### Giving back

#### What each pledge costs and brings

With the five fixes on the staff bonus about breaks even and every other pledge costs more than it brings, which is what a pledge should do. With no fixes on, prize money and the staff bonus pay for themselves.

| game | pledge | cost a year $ | what it is meant to lift | measured | visitors | satisfaction | name after nine seasons | worth a season $ | net after its cost $ | +- |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | Prize money, $50,000 | 50,000 | barn days +1% | +0.57% visitors | 6,260 | 0.17 | 0.002 | 35,000 | -15,000 | 10,000 |
| fixes 1 to 5 on | Prize money, $150,000 | 150,000 | barn days +2.5% | +1.45% visitors | 15,936 | 0.3 | 0.004 | 87,000 | -63,000 | 9,000 |
| fixes 1 to 5 on | Prize money, $300,000 | 300,000 | barn days +4% | +2.35% visitors | 25,948 | 0.47 | 0.007 | 132,000 | -168,000 | 11,000 |
| fixes 1 to 5 on | Youth scholarships | 100,000 | name climbs faster, top 1.25 | +0.0012 on the name | 1,208 | -0.05 | 0.001 | 15,000 | -85,000 | 8,000 |
| fixes 1 to 5 on | Free community day | 621,000 | next season +1% | +2.05% visitors | 22,572 | -0.11 | -0.002 | 51,000 | -570,000 | 10,000 |
| fixes 1 to 5 on | Staff bonus pool | 80,000 | service +5%, +0.5 points | +0.47 points | 6,049 | 0.47 | 0.007 | 82,000 | 2,000 | 10,000 |
| fixes 1 to 5 on | Supervised evening program | 60,000 | tension 12% slower on the Midway | see table 74 | 53 | -0.02 | 0 | 9,000 | -51,000 | 4,000 |
| fixes 1 to 5 on | Park and tree fund | 40,000 | a tenth more shade in the park | -0.00 points | 162 | 0 | 0 | -1,000 | -41,000 | 2,000 |
| fixes 1 to 5 on | Park and tree fund, trees just planted in three zones | 40,000 | trees a season sooner | +0.00 points | -1 | 0 | 0 | -4,000 | -44,000 | 2,000 |
| fixes 1 to 5 on | All six, middle prize | 1,071,000 | all of them | +0.62 points | 49,351 | 0.62 | 0.01 | 250,000 | -821,000 | 13,000 |
| no fixes on | Prize money, $50,000 | 50,000 | barn days +1% | +0.55% visitors | 6,078 | 0.13 | 0.002 | 96,000 | 46,000 | 10,000 |
| no fixes on | Prize money, $150,000 | 150,000 | barn days +2.5% | +1.31% visitors | 14,458 | 0.25 | 0.003 | 218,000 | 68,000 | 14,000 |
| no fixes on | Prize money, $300,000 | 300,000 | barn days +4% | +2.14% visitors | 23,638 | 0.38 | 0.005 | 336,000 | 36,000 | 14,000 |
| no fixes on | Youth scholarships | 100,000 | name climbs faster, top 1.25 | +0.0013 on the name | 1,160 | -0.05 | 0.001 | 29,000 | -71,000 | 6,000 |
| no fixes on | Free community day | 622,000 | next season +1% | +2.28% visitors | 25,164 | -0.1 | -0.002 | 249,000 | -373,000 | 15,000 |
| no fixes on | Staff bonus pool | 80,000 | service +5%, +0.5 points | +0.50 points | 3,879 | 0.5 | 0.007 | 124,000 | 44,000 | 13,000 |
| no fixes on | Supervised evening program | 60,000 | tension 12% slower on the Midway | see table 74 | 375 | -0.02 | 0 | 15,000 | -45,000 | 6,000 |
| no fixes on | Park and tree fund | 40,000 | a tenth more shade in the park | -0.00 points | 233 | 0 | 0 | 3,000 | -37,000 | 3,000 |
| no fixes on | Park and tree fund, trees just planted in three zones | 40,000 | trees a season sooner | +0.00 points | 157 | 0 | 0 | 2,000 | -38,000 | 4,000 |
| no fixes on | All six, middle prize | 1,071,000 | all of them | +0.56 points | 47,595 | 0.56 | 0.01 | 677,000 | -394,000 | 16,000 |

Same fairs, 100 paired seeds. Paid every season. Seasons 4 to 9 of paying, except the row with trees, which starts at once. The community day costs the gate it gives up. "Worth" is the change in net before the pledge is paid.

- **The park and tree fund and the scholarships do next to nothing.** Shade is already plentiful, and by the late game the name has settled, so climbing faster has no room to work. A top of 1.25 is out of reach when nobody passes 1.02.
- **All six lift the name by about 0.01.** In the middle run the giver ends at 0.999 and the builder at 0.995, which is too close to call. The giver buys its projects later and goes broke more often.

#### The supervised evening program on fine Friday and Saturday nights

The program works. It slows everything that builds in its zone and does not look at who is there.

| officers | program in | incidents there, without | with | incidents elsewhere, without | with | peak tension there, without | with | unsupervised teens in the evening, without | with |
|---|---|---|---|---|---|---|---|---|---|
| the balanced manager's officers | Midway | 1.2 | 0.35 | 0.25 | 0.25 | 51 | 38 | 4,211 | 4,212 |
| the balanced manager's officers | Food Row | 0.2 | 0.05 | 1.25 | 1.25 | 26 | 17 | 4,211 | 4,211 |
| half the officers | Midway | 26.1 | 14.8 | 4.85 | 5 | 76 | 65 | 4,183 | 4,192 |
| half the officers | Food Row | 4.5 | 1.5 | 26.45 | 26.45 | 46 | 37 | 4,183 | 4,185 |

The late fair with fixes 1 to 5 on, 2,000 paired nights a row. Incidents are per 100 nights. The unsupervised crowd is shown to prove that the program does not change who comes.

- **Elsewhere it changes almost nothing.** A few nights in a thousand go worse in another zone. A fight that does not happen closes nothing and sends nobody home, so there are more people on the grounds later that night.

### The parade

#### A parade every day, by hour

A daily parade pays with floats and roughly breaks even in the long run without them. Dusk comes out $11,000 a season ahead of 2 p.m.

| game | hour | floats | visitors, first season | visitors later | satisfaction, first season | route sales % | other sales % | first season net $ | later net $ | +- |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | 11 a.m. | 0 | 275 | 3,883 | 0.48 | 0.58 | -0.19 | -102,000 | -41,000 | 7,000 |
| fixes 1 to 5 on | 11 a.m. | 6 | 275 | 3,883 | 0.48 | 0.58 | -0.19 | -12,000 | 49,000 | 7,000 |
| fixes 1 to 5 on | 2 p.m. | 0 | 0 | 9,754 | 0.91 | 1.5 | -0.33 | -102,000 | 7,000 | 10,000 |
| fixes 1 to 5 on | 2 p.m. | 6 | 0 | 9,754 | 0.91 | 1.5 | -0.33 | -12,000 | 97,000 | 10,000 |
| fixes 1 to 5 on | Dusk | 0 | 0 | 8,977 | 0.77 | 1.51 | 0.35 | -80,000 | 22,000 | 11,000 |
| fixes 1 to 5 on | Dusk | 6 | 0 | 8,977 | 0.77 | 1.51 | 0.35 | 10,000 | 112,000 | 11,000 |
| no fixes on | 11 a.m. | 0 | 276 | 2,882 | 0.47 | 0.58 | -0.19 | -102,000 | -21,000 | 14,000 |
| no fixes on | 11 a.m. | 6 | 276 | 2,882 | 0.47 | 0.58 | -0.19 | -12,000 | 69,000 | 14,000 |
| no fixes on | 2 p.m. | 0 | 0 | 5,530 | 0.91 | 1.5 | -0.33 | -102,000 | 44,000 | 12,000 |
| no fixes on | 2 p.m. | 6 | 0 | 5,530 | 0.91 | 1.5 | -0.33 | -12,000 | 134,000 | 12,000 |
| no fixes on | Dusk | 0 | 0 | 5,391 | 0.77 | 1.51 | 0.35 | -80,000 | 48,000 | 14,000 |
| no fixes on | Dusk | 6 | 0 | 5,391 | 0.77 | 1.51 | 0.35 | 10,000 | 138,000 | 14,000 |

Same fairs, 100 paired seeds, against no parade. Sales are food sales on the route and at every other stand, in the first season, before the fair's name has moved. "Later" is seasons 4 to 9.

### Where the money goes

#### Where the money goes, in millions of dollars

| game | manager | after season | earned | Addendum 8: bought | Addendum 8: yearly costs | of earned, from Addendum 8 | next fair | land | loan, repairs and the rest | left in the bank |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | saver | 10 | 16.66 | 0 | 0 | 0 | 4.63 | 4.89 | 3.33 | 4.42 |
| fixes 1 to 5 on | saver | 15 | 30.2 | 0 | 0 | 0 | 4.72 | 7.69 | 3.33 | 15.06 |
| fixes 1 to 5 on | builder | 10 | 16.57 | 7.26 | 1 | 0.94 | 2.42 | 1.08 | 3.32 | 2.09 |
| fixes 1 to 5 on | builder | 15 | 27.33 | 8.08 | 3.06 | 2.46 | 4.58 | 4.73 | 3.31 | 4.18 |
| fixes 1 to 5 on | giver | 10 | 15.01 | 4.56 | 3 | 0.77 | 2.8 | 0.11 | 3.29 | 1.85 |
| fixes 1 to 5 on | giver | 15 | 22.12 | 7.09 | 6.36 | 2.02 | 3.08 | 1.35 | 3.27 | 1.57 |
| fixes 1 to 5 on | showman | 10 | 18.22 | 7.33 | 1.98 | 1.79 | 3.48 | 0.89 | 3.32 | 1.83 |
| fixes 1 to 5 on | showman | 15 | 29.61 | 8.1 | 4.53 | 3.72 | 4.72 | 4.88 | 3.31 | 4.68 |
| fixes 1 to 5 on | guest-first | 10 | 13.92 | 0 | 1.6 | 0.77 | 3.92 | 3 | 2.97 | 3.02 |
| fixes 1 to 5 on | guest-first | 15 | 25.22 | 0 | 2.34 | 1.12 | 3.95 | 6.28 | 2.97 | 10.28 |
| no fixes on | saver | 10 | 6.63 | 0 | 0 | 0 | 0 | 2.91 | 3.06 | 1.26 |
| no fixes on | saver | 15 | 10.24 | 0 | 0 | 0 | 1.52 | 4.77 | 2.89 | 1.65 |
| no fixes on | builder | 10 | 6.74 | 2.3 | 0.36 | 0.52 | 0.07 | 0 | 3.03 | 1.58 |
| no fixes on | builder | 15 | 7.1 | 2.75 | 0.91 | 1.17 | 0.25 | 0.02 | 2.92 | 0.85 |
| no fixes on | giver | 10 | 5.63 | 0.96 | 1.9 | 0.35 | 0 | 0 | 2.88 | 0.49 |
| no fixes on | giver | 15 | 5.99 | 1.11 | 2.84 | 0.7 | 0.03 | 0 | 2.56 | 0.06 |
| no fixes on | showman | 10 | 8.17 | 2.34 | 1.37 | 1.37 | 0.23 | 0 | 3.09 | 1.75 |
| no fixes on | showman | 15 | 9.44 | 3.18 | 2.38 | 2.41 | 0.38 | 0.01 | 2.96 | 1.13 |
| no fixes on | guest-first | 10 | 5.82 | 0 | 1.35 | 0.65 | 0.23 | 1.57 | 2.4 | 0.87 |
| no fixes on | guest-first | 15 | 10.7 | 0 | 1.86 | 0.89 | 1.63 | 3.49 | 2.36 | 1.96 |

Same runs as the first table, means over every run. A fired run keeps the totals it had. "Earned" is net before Addendum 8's yearly costs, and it includes what Addendum 8 brings in, which is also shown on its own.

#### Is there money for the next fair and half the list?

| game | after season | median cash | pays for the next fair % | pays for half the list % | pays for both % | median cash with no land bought | pays for the next fair % | pays for half the list % | pays for both % |
|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | 10 | 9.56 | 91.5 | 84.5 | 19 | 14.93 | 94.5 | 94.5 | 83.5 |
| fixes 1 to 5 on | 15 | 21.26 | 94.5 | 94.5 | 94 | 29.4 | 94.5 | 94.5 | 94.5 |
| no fixes on | 10 | 1.29 | 0 | 0 | 0 | 4.55 | 39.5 | 17 | 0 |
| no fixes on | 15 | 1.95 | 21 | 13 | 3 | 7.86 | 66.5 | 60 | 30 |

The saver's money if it does not pay for the next fair. Half the list is $6.3 million, and with the next fair $11.3 million. The last four columns add back what it spent on land. Yearly costs of the things bought are not taken off. A fired run counts as no.

### Rides, buses, rentals and insurance

#### Owning rides and buses

The rides do what the addendum says. The buses do not. The balanced manager runs six lot days a season, and once it owns the North Shuttle Lot its hired buses already cost less.

| game | purchase | price $M | ticket sales at today's crowd $ | change in a season's net $ | +- | payback, seasons |
|---|---|---|---|---|---|---|
| fixes 1 to 5 on | Children's carousel | 0.35 | 78,000 | 35,000 | 0 | 9.9 |
| fixes 1 to 5 on | Swing tower | 0.5 | 111,000 | 53,000 | 0 | 9.5 |
| fixes 1 to 5 on | Family coaster | 0.85 | 189,000 | 90,000 | 1,000 | 9.5 |
| fixes 1 to 5 on | Big wheel | 1.2 | 267,000 | 134,000 | 5,000 | 9 |
| fixes 1 to 5 on | Bus fleet, weekend lots as the balanced manager runs them | 0.6 |  | -35,000 | 0 | never |
| fixes 1 to 5 on | Bus fleet, one lot every day | 0.6 |  | -8,000 | 0 | never |
| fixes 1 to 5 on | Bus fleet, two lots every day | 0.6 |  | 44,000 | 0 | 13.7 |
| no fixes on | Children's carousel | 0.35 | 78,000 | 35,000 | 0 | 9.9 |
| no fixes on | Swing tower | 0.5 | 111,000 | 53,000 | 0 | 9.5 |
| no fixes on | Family coaster | 0.85 | 189,000 | 90,000 | 1,000 | 9.5 |
| no fixes on | Big wheel | 1.2 | 267,000 | 156,000 | 5,000 | 7.7 |
| no fixes on | Bus fleet, weekend lots as the balanced manager runs them | 0.6 |  | -35,000 | 0 | never |
| no fixes on | Bus fleet, one lot every day | 0.6 |  | -8,000 | 0 | never |
| no fixes on | Bus fleet, two lots every day | 0.6 |  | 44,000 | 0 | 13.7 |

Same fairs, 100 paired seeds. The change in net is after upkeep and crew.

#### Off-season rentals

Rent is free money once three halls are repaired. It costs $120,000 and brings $330,000 from the first year, with nothing to weigh up.

| game | plan | rent $ | office $ | change in a season's net $ |
|---|---|---|---|---|
| fixes 1 to 5 on | Events office, three halls | 330,000 | 120,000 | 210,000 |
| no fixes on | Events office, three halls | 330,000 | 120,000 | 210,000 |

Same fairs. The Showcase adds $250,000 more, see table 67a. This is on top of the off-season rentals already in the model, $2.2 million a year with every hall open.

#### Rain insurance

With the storm clause price it is close to a fair bet. At $90,000 it costs about $30,000 a year on average, which is a normal price for peace of mind.

| what counts | paid in an average season $ | seasons with a payment % | net at $90,000 | net at $60,000 | paid in a kind summer | typical | rough |
|---|---|---|---|---|---|---|---|
| A storm closes the grounds for any part of the day | 61,313 | 18.7 | -28,687 | 1,313 | 20,020 | 48,992 | 128,658 |
| Washouts only | 13,313 | 5.1 | -76,687 | -46,687 | 4,150 | 10,957 | 27,497 |

4,000 summers. The game uses the first row.

### Numbers set here, because the addendum gives only words

| what | number | why |
|---|---|---|
| Families who visit the park | 50% | the six extra minutes apply to them |
| Glasshouse visits | at most 7,200 a day | 150 inside at once, fifteen minutes each |
| Town Square: families stay longer | 8 minutes | a little more than the glasshouse |
| Town Square carousel | $78,000 a season in tickets, crew of 3 | the real one: about 26,000 rides at $3 |
| Stage: more acts | +0.4 points | a small lift |
| Stage: crowd spreads out, night tension | 10% more room, 10% slower in its zone | a little under the staffed evening program |
| Showcase: history show | +0.005 on the name each winter | about one hundredth in the long run |
| Food hall: opening commission | 20% | other Ohio halls charge 12.5% to 22% |
| Food hall: kitchens | all six grade 4 up to 15%, about one fewer for each 3 points. Spots stand empty above 25% | a higher rate draws fewer of the best |
| Food hall: sales taken from other stands | 50% | guests have one appetite |
| Swing tower and family coaster | $500,000 and $850,000 | to fill the space between the carousel and the wheel |
| Owned ride sales | $78,000 for each $350,000 of price | the real carousel's sales, scaled |
| Owned ride sales taken from the carnival | 50% | guests have one ride budget |
| Big wheel | +0.3% visitors | a small landmark |
| Rent by hall | $150,000, $90,000, $90,000 | by booths, inside the range given |
| Barn days | the six Monday to Thursday days | when judging can happen without the weekend crowd |
| Prize money: points in the barns | 1, 2, 3 | for a guest who spends the whole day there |
| Scholarships: faster climb | 60% of the gap each winter, was 50% | only on the way up |
| Community day: ticket holders who would not have come | 50% | 10,000 more guests that day |
| Staff bonus: fewer no-shows | 2% more staff on the ground | the model has no no-shows of its own |
| A pledge that stops | 50% of its lift for one more season | then nothing |
| Parade: slow walkway | 10% less room on the route for the hour | twenty minutes of the sixty |
| Parade: 11 a.m. | 4% more families and seniors before noon | about 3% over everyone, moved and not added |
| Parade: dusk | 20:00. Families leave at 85% of the usual rate from 17:00. Tension on the route drops by 4 | measured at about twenty minutes |
| Floats for part of a season | pay in proportion to the days | or one parade a year would earn $90,000 |

### How the addendum was read

- **"1 winter" is taken at its word.** A project bought after a season is built that winter, opens the next season, and that season has 2% fewer visitors. The Showcase takes two winters and two such seasons. Several projects at once cost 2%, not 2% each, as with land.
- **The conditions are checked on closing day,** after the loan payment and before the winter's shopping. The name is the one the fair traded under that season.
- **Town Square and its stage are in Kiddieland and Park, and the Showcase is in Barns and Exhibits,** because the simulation still has six zones.
- **Hired buses are already cheaper with the North Shuttle Lot.** The two savings do not add up. The fleet's price per lot day replaces the hired one.
- **Insurance counts any storm on a Saturday or Sunday,** because every storm closes the grounds for some hours.
- **Rentals come on top of the rent the model already had,** $2.2 million a year with every hall open. The two may be the same money. That needs a decision.

### Numbers that should move

1. **The name for the next fair: 1.10 to 0.95. Done on December 28, 2026.** Use 1.00 if the unlock should be a prize for looking after guests. Then the builder gets there in under half of runs.
2. **The dusk parade: a full point to half a point.** Then 2 p.m. beats dusk by about $52,000 a season with the five fixes on (side test, 40 seeds). A shorter stay at dusk alone does not do it.
3. **The free community day: the gate of one weekday to the 20,000 tickets themselves,** about $150,000 at the usual price per visit.
4. **The parking deck: give it something to do or drop it.** One idea: covered spaces at a higher price. 2,400 spaces used as today's are, at $10 more, would bring about $390,000 a season. That is arithmetic and was not run.
5. **The Showcase: upkeep $180,000 to $90,000, and a food hall that takes a quarter of its sales from others.** With both and the events office it pays back in about 12 seasons, and in about 36 without the office (side test, 40 seeds).
6. **The bus fleet: drop it, or make it much cheaper.** Even with upkeep cut to $20,000 it needs more than 100 seasons at six lot days.
7. **Do not turn this list on without the five fixes.** Without them there is no late money to spend.

# Part 9. Addendum 9: opening Wednesday as a shakedown day

One switch, `balance.shakedown`, off by default. With it off every table from before this part comes out the same. The rules are in `design/balance/addendum-9-shakedown-wednesday.md`. The numbers here are the ones the designer decided on December 28, 2026.

### The short answer

| fixes 1 to 5 on | shakedown off | shakedown on |
|---|---|---|
| First season before the loan | $235,200 | $205,000, which is $30,200 less |
| List clean by Friday, first season |  | 78.5%, with overtime 91.0% |
| A sound manager misses the first payment | 10.0% | 11.0% |
| A sound manager is fired within ten seasons | 4.8% | 6.8% |
| A careless manager misses the first payment |  | 17.0% |
| A careless manager is fired within ten seasons |  | 23.6% |
| A sound manager's ten seasons | $16.70M | $16.07M |

The managers start from the balanced one at the run-down fair:

- **Nothing extra:** the crews work through the list in the order it shows itself.
- **Ignores the list:** no crew is sent to anything. The careless one.
- **Overtime and call-ins:** pays for four more hours on Wednesday night if anything is open, and the bonus when staff do not show.
- **Walk-through:** walks the grounds on Tuesday, from season two on.
- **Ride inspection:** has every ride inspected before each opening.
- **All of it.**

### First, then decided, then measured

|  | first proposed | decided | why |
|---|---|---|---|
| Those who skip opening Wednesday | are lost | come on a later day of the same season | the smaller crowd cost far more than the faults |
| Ride without a sign-off | 2 hours | 5 hours | the list was empty by Friday whatever the player did |
| Failed health check | 1 hour | 3 hours | the same |
| Restroom without water | 2 hours | 5 hours | the same |
| Card readers down | 1 hour | 3 hours | the same |
| Generator | 1 to 3 hours | 3 to 6 hours | the same |
| Chance of a fault for each new thing | 20% | 5% | a fair that rebuilds was punished for it |
| Ride inspection | a proposal | in, at $150 a ride and 25% fewer breakdowns | 10% was the other choice, see below |
| Opening day's extra crowd | lost | comes later as well | today it draws 110% of an ordinary Wednesday |
| No-show, dead card readers, dry restroom | cost next to nothing | each has a price of its own | nobody would have fixed them |

| measured, fixes 1 to 5 on | first numbers | decided numbers |
|---|---|---|
| First season, against no shakedown | -$150,400 | -$30,200 |
| List clean by Friday, first season | 98.5% | 78.5% |
| The same with overtime | 100.0% | 91.0% |
| Faults in the second season | 10.4 | 8.2 |
| First payment missed, sound manager | 17.9% | 11.0% |
| First payment missed, careless manager | 24.7% | 17.0% |
| Fired within ten seasons, sound manager | 13.0% | 6.8% |
| Fired within ten seasons, careless manager | 36.8% | 23.6% |

### Targets 89 to 97

7 of 9 checks hit. Of the addendum's own five, 90 to 94, 3 are hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 89 | Shakedown off: a plan for opening week | no season changes | 0 of 200 two-season runs changed | hit |
| 90 | Shakedown on: Day 1 income compared with now, run-down fair | 25% to 35% lower | 35.6% | missed |
| 91 | Shakedown on: the balanced manager clears the whole list by Thursday night, run-down fair | 70% to 85% of seasons | 78.5% | hit |
| 92 | Shakedown on: a manager who ignores the list, weekend income | 3% to 6% lower | 3.9% | hit |
| 93 | Shakedown on: a clean weekend against ignoring the list, season net | $40,000 to $90,000 better | $102,833 | missed |
| 94 | Shakedown on: faults at a fair in good order | cleared by Thursday night in 9 seasons of 10 | 92.0%, by Wednesday night 76.0% | hit |
| 95 | Shakedown on: the first payment missed, balanced and careless against the shakedown off | at most 10 points more often | 11.0% and 17.0% against 10.0% | hit |
| 96 | The walk-through in a second season, before its price | worth at least its price | $6,659 for $2,500 | hit |
| 97 | Walk-through and ride inspection together in a second season, before their price | at least 90% of what they are worth apart | $12,032 against $6,659 and $5,736 | hit |

- 90 is missed: today's opening day is 110% of an ordinary Wednesday, so the 70% the designer chose is a crowd 36% smaller, and the income falls about as much.
- 93 is missed: a no-show, dead card readers and a dry restroom were given a cost of their own after this goal was written. Without that it is $64,000, see table 80a. Nobody has to ignore the list, so it is a warning and not a trap.

Two yardsticks were changed earlier on the simulation's advice. The designer was not asked about them, because they are our own targets and not rules of the game:

- **94** asks for a clear list by Thursday night at a fair in good order. It asked for Wednesday night. A generator that trips at 20:00 now takes 3 to 6 hours, so it cannot be fixed before the gates close.
- **90** keeps its range, and a little over 35% is accepted. Today's opening day draws 110% of an ordinary Wednesday, so a crowd of 70% of one is 36% smaller, and the day's income falls about as much. The two decisions cannot both be met to the last point.

### What matters most

1. **The first season loses $30,200 of $235,200.** With the first numbers it lost $150,400. Everybody who stays away from the smaller Wednesday now comes on a later day, so a season has as many visitors as without the shakedown. What is still lost is the faults, and about $16,000 of concert tickets not sold that night (side test, 200 seeds). A fair in good order loses $55,900 of $3,340,700.
2. **A sound manager is a little less safe.** The first payment is missed in 11.0% of runs against 10.0% with no shakedown, and 6.8% are fired within ten seasons against 4.8%. The storm clause lets some first payments wait a year, and those do not count as missed: 7.6% against 7.5%.
3. **The list is a contest now.** The crews have it empty by Friday in 78.5% of first seasons. Overtime lifts that to 91.0%.
4. **Ignoring the list hurts, and it adds up.** 7.6 faults are open on Friday. The weekend earns 3.9% less, the Saturday and Sunday score is 9.9 points lower, and the season ends $102,800 worse. Over ten seasons it costs $6.02M, because the fair's name stays lower. That is more than the $90,000 we had aimed for at most, because of the next point.
5. **Every quiet fault now has a price.** Left alone through Wednesday a no-show costs $3,500, a dry restroom $1,600 and dead card readers $1,600. Over the weekend the restroom costs another $11,200 and the readers $9,900. A no-show is over the next morning. The generator is still the one to fix first: $35,900 over the weekend.
6. **A fair that rebuilds no longer drowns in faults.** The balanced manager opens a second season with 21 new rides, stands and buildings on average. That makes 8.2 faults, against 7.3 in the first season.

### Opening Wednesday

#### Opening Wednesday with the shakedown off and on

| game | fair | shakedown | visitors | income $ | day costs $ | left $ | income against off % | satisfaction | season net $ |
|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | run-down, first season | off | 46,315 | 468,300 | 142,400 | 325,900 | 0 | 60.3 | 235,200 |
| fixes 1 to 5 on | run-down, first season | on | 29,660 | 301,700 | 131,000 | 170,700 | -35.6 | 62 | 205,000 |
| fixes 1 to 5 on | run-down, first season | on, list ignored | 29,660 | 300,200 | 131,500 | 168,700 | -35.9 | 62 | 102,200 |
| fixes 1 to 5 on | run-down, second season | off | 46,318 | 490,300 | 142,800 | 347,500 | 0 | 61.3 | 499,700 |
| fixes 1 to 5 on | run-down, second season | on | 29,662 | 315,600 | 131,000 | 184,600 | -35.6 | 63 | 470,700 |
| fixes 1 to 5 on | run-down, second season | on, list ignored | 29,662 | 314,000 | 131,500 | 182,500 | -36 | 63 | 353,200 |
| fixes 1 to 5 on | good order, season 11 | off | 82,841 | 1,305,500 | 350,700 | 954,700 | 0 | 73.3 | 3,340,700 |
| fixes 1 to 5 on | good order, season 11 | on | 60,472 | 968,300 | 328,800 | 639,600 | -25.8 | 75.2 | 3,284,800 |
| fixes 1 to 5 on | good order, season 11 | on, list ignored | 60,472 | 967,000 | 329,100 | 637,900 | -25.9 | 75 | 3,182,200 |
| no fixes on | run-down, first season | off | 46,315 | 468,300 | 142,400 | 325,900 | 0 | 60.3 | 219,900 |
| no fixes on | run-down, first season | on | 29,660 | 301,700 | 131,000 | 170,700 | -35.6 | 62 | 189,700 |
| no fixes on | run-down, first season | on, list ignored | 29,660 | 300,200 | 131,500 | 168,700 | -35.9 | 62 | 86,900 |
| no fixes on | run-down, second season | off | 46,310 | 490,100 | 142,700 | 347,400 | 0 | 61.3 | 450,900 |
| no fixes on | run-down, second season | on | 29,656 | 315,400 | 130,900 | 184,500 | -35.6 | 63 | 421,800 |
| no fixes on | run-down, second season | on, list ignored | 29,656 | 313,800 | 131,400 | 182,400 | -36 | 63 | 304,300 |
| no fixes on | good order, season 11 | off | 82,828 | 1,304,300 | 350,600 | 953,700 | 0 | 73.4 | 2,227,500 |
| no fixes on | good order, season 11 | on | 60,390 | 966,400 | 328,600 | 637,800 | -25.9 | 75.2 | 2,172,000 |
| no fixes on | good order, season 11 | on, list ignored | 60,390 | 965,000 | 328,900 | 636,100 | -26 | 75 | 2,069,400 |

The balanced manager with events and theme days. Each row plays one season from the same fairs and seeds, so the rows differ only in the shakedown. Income is everything taken on the day. Costs are those that depend on the day, such as officers, the band and running costs for each guest. The last column is the whole season before the loan.

### The list and the first weekend

#### The list, and what it does to the first weekend

| game | fair | the list | new this season | faults | of them second faults | done by Wednesday night % | clean on Friday % | open on Friday | weekend income % | Sat and Sun score | season net $ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | run-down, first season | crews fix it | 0 | 7.3 | 0.4 | 30 | 78.5 | 0.29 | 2.01 | 0.04 | -30,200 |
| fixes 1 to 5 on | run-down, first season | ignored | 0 | 10.8 | 3.8 | 0 | 0 | 7.59 | -2.02 | -9.91 | -133,000 |
| fixes 1 to 5 on | run-down, second season | crews fix it | 20.7 | 8.2 | 0.4 | 28.5 | 78.5 | 0.3 | 2.01 | 0.03 | -29,100 |
| fixes 1 to 5 on | run-down, second season | ignored | 20.7 | 12 | 4.2 | 0 | 0 | 8.24 | -2.7 | -10.25 | -146,600 |
| fixes 1 to 5 on | good order, season 11 | crews fix it | 18.3 | 3.5 | 0.1 | 76 | 92 | 0.08 | 1.77 | 0.12 | -55,900 |
| fixes 1 to 5 on | good order, season 11 | ignored | 18.3 | 5 | 1.7 | 2 | 2 | 3.39 | -0.06 | -4.66 | -158,500 |
| no fixes on | run-down, first season | crews fix it | 0 | 7.3 | 0.4 | 30 | 78.5 | 0.29 | 2.01 | 0.04 | -30,200 |
| no fixes on | run-down, first season | ignored | 0 | 10.8 | 3.8 | 0 | 0 | 7.59 | -2.02 | -9.91 | -133,000 |
| no fixes on | run-down, second season | crews fix it | 20.6 | 8.2 | 0.4 | 28.5 | 78.5 | 0.3 | 2 | 0.03 | -29,100 |
| no fixes on | run-down, second season | ignored | 20.6 | 12 | 4.2 | 0 | 0 | 8.26 | -2.7 | -10.25 | -146,600 |
| no fixes on | good order, season 11 | crews fix it | 17.9 | 3.5 | 0.1 | 76 | 92 | 0.08 | 1.77 | 0.04 | -55,400 |
| no fixes on | good order, season 11 | ignored | 17.9 | 5 | 1.7 | 2 | 2 | 3.39 | -0.06 | -4.67 | -158,100 |

"New" counts rides, stands and buildings that open for the first time. "Clean" is an empty list at 9:00 on Friday. Weekend income, the Saturday and Sunday score and the season's net are against the same season with the shakedown off, so they include the smaller Wednesday.

#### Each kind of fault on its own

A no-show, a dry restroom and dead card readers cost money from their first hour. The generator is the one to fix before Friday.

| fault | shows at | who fixes it | crew hours | costs on Wednesday $ | costs over the weekend $ | Wednesday score lost |
|---|---|---|---|---|---|---|
| a ride is not signed off | 11:00 | inspector | 5 | 518 | 7,571 | 0 |
| a stand arrived late | 10:00 | ends by itself |  | 46 | 0 | 0 |
| a stand failed its first check | 11:00 | cleaning | 3 | 252 | 2,976 | 0 |
| part of the gate staff did not show | 9:00 | ends by itself |  | 3,500 | 0 | 0 |
| a restroom has no water | 10:00 | maintenance | 5 | 1,560 | 11,170 | 0 |
| card readers are down at a gate | 9:00 | maintenance | 3 | 1,636 | 9,904 | 0 |
| a generator trips on the midway | 20:00 | maintenance | 3 to 6 | 585 | 35,925 | 0 |

The run-down fair's first season, 100 seeds, one fault that nobody fixes against none. Money is what the fair has left after the day's costs. The weekend is Friday to Sunday at double cost.

### What the extras are worth

#### What each thing the manager can pay for is worth

| game | fair | paid for | price paid $ | worth in the season $ | after its price $ | +- | done by Wednesday night % | clean on Friday % | season score | on the name |
|---|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | run-down, first season | call-in bonus | 1,600 | 3,351 | 1,769 | 113 | 30 | 78.5 | 0.001 | 0 |
| fixes 1 to 5 on | run-down, first season | overtime on Wednesday night | 2,800 | 7,056 | 4,256 | 1,164 | 68.5 | 91 | 0.051 | 0.001 |
| fixes 1 to 5 on | run-down, first season | ride inspection | 3,900 | 4,520 | 620 | 84 | 34 | 78.5 | 0.339 | 0.002 |
| fixes 1 to 5 on | run-down, second season | call-in bonus | 1,600 | 3,332 | 1,757 | 113 | 28.5 | 78.5 | 0.001 | 0 |
| fixes 1 to 5 on | run-down, second season | overtime on Wednesday night | 2,900 | 7,751 | 4,891 | 1,254 | 68 | 92 | 0.053 | 0.001 |
| fixes 1 to 5 on | run-down, second season | walk-through on Tuesday | 2,500 | 6,659 | 4,159 | 1,152 | 53 | 87.5 | 0.039 | 0.001 |
| fixes 1 to 5 on | run-down, second season | ride inspection | 4,500 | 5,736 | 1,237 | 292 | 38.5 | 80 | 0.322 | 0.002 |
| fixes 1 to 5 on | run-down, second season | walk-through and inspection | 7,000 | 12,032 | 5,033 | 1,164 | 59.5 | 88.5 | 0.356 | 0.003 |
| fixes 1 to 5 on | run-down, second season | all of it | 10,200 | 19,383 | 9,189 | 1,434 | 87 | 95 | 0.38 | 0.004 |
| fixes 1 to 5 on | good order, season 11 | call-in bonus | 600 | 1,351 | 721 | 102 | 76 | 92 | 0 | 0 |
| fixes 1 to 5 on | good order, season 11 | overtime on Wednesday night | 1,000 | 12,172 | 11,212 | 4,124 | 100 | 100 | 0.024 | 0.001 |
| fixes 1 to 5 on | good order, season 11 | walk-through on Tuesday | 2,500 | 8,000 | 5,500 | 3,248 | 89 | 97 | 0.018 | 0 |
| fixes 1 to 5 on | good order, season 11 | ride inspection | 8,300 | 7,210 | -1,040 | 166 | 77 | 92 | 0.144 | 0.001 |
| fixes 1 to 5 on | good order, season 11 | walk-through and inspection | 10,800 | 15,167 | 4,417 | 3,251 | 90 | 97 | 0.162 | 0.001 |
| fixes 1 to 5 on | good order, season 11 | all of it | 11,800 | 21,676 | 9,896 | 4,198 | 100 | 100 | 0.171 | 0.002 |
| no fixes on | run-down, first season | call-in bonus | 1,600 | 3,351 | 1,769 | 113 | 30 | 78.5 | 0.001 | 0 |
| no fixes on | run-down, first season | overtime on Wednesday night | 2,800 | 7,056 | 4,256 | 1,164 | 68.5 | 91 | 0.051 | 0.001 |
| no fixes on | run-down, first season | ride inspection | 3,900 | 4,520 | 620 | 84 | 34 | 78.5 | 0.339 | 0.002 |
| no fixes on | run-down, second season | call-in bonus | 1,600 | 3,332 | 1,757 | 113 | 28.5 | 78.5 | 0.001 | 0 |
| no fixes on | run-down, second season | overtime on Wednesday night | 2,900 | 7,748 | 4,888 | 1,254 | 68 | 92 | 0.053 | 0.001 |
| no fixes on | run-down, second season | walk-through on Tuesday | 2,500 | 6,658 | 4,158 | 1,152 | 53 | 87.5 | 0.039 | 0.001 |
| no fixes on | run-down, second season | ride inspection | 4,500 | 5,731 | 1,232 | 292 | 38.5 | 80 | 0.322 | 0.002 |
| no fixes on | run-down, second season | walk-through and inspection | 7,000 | 12,028 | 5,030 | 1,164 | 59.5 | 88.5 | 0.356 | 0.003 |
| no fixes on | run-down, second season | all of it | 10,200 | 19,379 | 9,185 | 1,434 | 87 | 95 | 0.38 | 0.004 |
| no fixes on | good order, season 11 | call-in bonus | 600 | 1,351 | 721 | 102 | 76 | 92 | 0 | 0 |
| no fixes on | good order, season 11 | overtime on Wednesday night | 1,000 | 12,137 | 11,177 | 4,113 | 100 | 100 | 0.024 | 0.001 |
| no fixes on | good order, season 11 | walk-through on Tuesday | 2,500 | 7,975 | 5,475 | 3,239 | 89 | 97 | 0.018 | 0 |
| no fixes on | good order, season 11 | ride inspection | 8,300 | 7,206 | -1,044 | 167 | 77 | 92 | 0.144 | 0.001 |
| no fixes on | good order, season 11 | walk-through and inspection | 10,800 | 15,136 | 4,386 | 3,242 | 90 | 97 | 0.162 | 0.001 |
| no fixes on | good order, season 11 | all of it | 11,800 | 21,631 | 9,851 | 4,186 | 100 | 100 | 0.172 | 0.002 |

One season from the same fairs, against crews that work through the list with nothing extra. A better score pays a year later through the name, so the last column gives that too. One hundredth on the name is about 1% more visitors.

- **Overtime on Wednesday night is worth its price,** by about $4,300 in a first season and $4,900 in a second.
- **The walk-through is worth its price too.** In a second season it brings $6,700 for $2,500, and lifts a clean Friday from 78.5% to 87.5%.
- **The call-in bonus is worth it now.** At $1,500 it ends an agency bill of $250 an hour, so paid in the morning it saves about half. From 16:00 it no longer pays.
- **The walk-through and the inspection do not make each other pointless.** Together they are worth $12,000 in a second season, against $6,700 and $5,700 apart. The walk finds things all over the grounds. The inspection is about rides only.

### The ride inspection at two strengths

#### What a ride inspection is worth at 10% and at 25% fewer breakdowns

| fair | fewer breakdowns % | rides | price paid $ | worth $ | after its price $ | +- | for each ride $ | season score | on the name |
|---|---|---|---|---|---|---|---|---|---|
| run-down, first season | 0 | 26 | 3,900 | 313 | -3,587 | 36 | 12 | 0 | 0 |
| run-down, first season | 10 | 26 | 3,900 | 1,986 | -1,914 | 49 | 76 | 0.136 | 0.001 |
| run-down, first season | 25 | 26 | 3,900 | 4,520 | 620 | 84 | 174 | 0.339 | 0.002 |
| run-down, second season | 0 | 30 | 4,500 | 1,008 | -3,491 | 273 | 34 | 0.008 | 0 |
| run-down, second season | 10 | 30 | 4,500 | 2,912 | -1,586 | 283 | 97 | 0.134 | 0.001 |
| run-down, second season | 25 | 30 | 4,500 | 5,736 | 1,237 | 313 | 191 | 0.322 | 0.002 |
| good order, season 11 | 0 | 55 | 8,300 | 268 | -7,982 | 47 | 5 | 0 | 0 |
| good order, season 11 | 10 | 55 | 8,300 | 3,043 | -5,207 | 82 | 55 | 0.059 | 0 |
| good order, season 11 | 25 | 55 | 8,300 | 7,210 | -1,040 | 166 | 131 | 0.144 | 0.001 |
| ten seasons from the run-down start | 0 |  | 62,000 | -36,000 | -98,000 | 10,000 |  |  | 0 |
| ten seasons from the run-down start | 10 |  | 62,000 | 91,000 | 29,000 | 21,000 |  |  | 0.001 |
| ten seasons from the run-down start | 25 |  | 62,000 | 362,000 | 299,000 | 42,000 |  |  | 0.003 |

Fixes 1 to 5 on. The first rows play one season from the same fairs. The last three play ten seasons with the loan and an inspection every year, against the manager who pays for nothing extra. "Fewer" is how many breakdowns it saves through the first Sunday. At 0% it only finds rides without a sign-off.

- **At 25% fewer breakdowns it is always worth booking.** After its price it leaves $600 in the first season, $1,200 in the second and -$1,000 at a fair in good order, so it about breaks even in the year. The name does the rest: $299,200 over ten seasons (+-$41,500).
- **At 10% it is a real choice.** It leaves -$1,900, -$1,600 and -$5,200, so it costs money every year. Over ten seasons it comes out $29,100 ahead (+-$21,000), which could be nothing.
- **Decided: 25%.** The 10% rows are the road not taken.

### Ten seasons with the loan

#### Ten seasons with the loan

| game | manager | first season net $ | missed the first payment % | missed one of the first two % | fired % | ten-season net $M | change $M | +- | name at the end |
|---|---|---|---|---|---|---|---|---|---|
| fixes 1 to 5 on | shakedown off | 211,000 | 10 | 21.2 | 4.8 | 16.7 | 0.63 | 0.08 | 0.974 |
| fixes 1 to 5 on | nothing extra | 183,000 | 11 | 24.2 | 6.8 | 16.07 | 0 | 0 | 0.972 |
| fixes 1 to 5 on | ignores the list | 81,000 | 17 | 46 | 23.6 | 10.05 | -6.02 | 0.14 | 0.919 |
| fixes 1 to 5 on | overtime and call-ins | 188,000 | 10.8 | 23.6 | 6.4 | 16.3 | 0.23 | 0.03 | 0.974 |
| fixes 1 to 5 on | walk-through from season two | 183,000 | 11 | 24 | 6.6 | 16.2 | 0.13 | 0.03 | 0.973 |
| fixes 1 to 5 on | ride inspection | 183,000 | 11 | 23 | 6.2 | 16.37 | 0.3 | 0.04 | 0.975 |
| fixes 1 to 5 on | all of it | 189,000 | 10.8 | 22.2 | 5.4 | 16.71 | 0.63 | 0.06 | 0.977 |
| fixes 1 to 5 on | first numbers, nothing extra | 62,000 | 17.9 | 36.4 | 13 | 14.58 | -1.49 | 0.12 | 0.963 |
| fixes 1 to 5 on | first numbers, ignores the list | -10,000 | 24.7 | 58.9 | 36.8 | 7.65 | -8.43 | 0.17 | 0.891 |
| fixes 1 to 5 on | first numbers, all of it | 61,000 | 17.9 | 34.8 | 12.2 | 14.92 | -1.15 | 0.12 | 0.966 |
| no fixes on | shakedown off | 220,000 | 16.5 | 32 | 17.5 | 6.63 | 0.15 | 0.05 | 0.952 |
| no fixes on | nothing extra | 190,000 | 17.5 | 37 | 18.5 | 6.48 | 0 | 0 | 0.953 |
| no fixes on | ignores the list | 87,000 | 22.5 | 59.5 | 45.5 | 3.6 | -2.88 | 0.18 | 0.887 |
| no fixes on | overtime and call-ins | 196,000 | 17.5 | 36.5 | 17.5 | 6.51 | 0.03 | 0.05 | 0.954 |
| no fixes on | walk-through from season two | 190,000 | 17.5 | 37 | 18 | 6.5 | 0.02 | 0.02 | 0.954 |
| no fixes on | ride inspection | 190,000 | 17.5 | 36 | 18 | 6.53 | 0.05 | 0.04 | 0.955 |
| no fixes on | all of it | 197,000 | 17.5 | 34.5 | 16.5 | 6.73 | 0.25 | 0.06 | 0.956 |
| no fixes on | first numbers, nothing extra | 70,000 | 24 | 49 | 22.5 | 6.34 | -0.14 | 0.14 | 0.947 |
| no fixes on | first numbers, ignores the list | -4,000 | 31.5 | 70 | 56.5 | 2.73 | -3.75 | 0.21 | 0.865 |
| no fixes on | first numbers, all of it | 69,000 | 24.5 | 48.5 | 21 | 6.39 | -0.09 | 0.14 | 0.95 |

Run-down start. 1000 seeds with the fixes on and 200 without, the same in every row of a game. "First numbers" are the ones proposed before December 28. Net is before the loan, in millions, and a fired run keeps the seasons it had. The change is against the manager who pays for nothing extra.

- **The careless manager is punished enough, and mostly later.** The first season ends $101,600 lower than with crews at work, and 17.0% miss the first payment against 11.0%. So a careless first season is usually hurt and not lost. Over ten seasons 23.6% are fired with the five fixes on, 45.5% with none.
- **The five fixes matter more than the shakedown.** Without them 17.5% of sound managers are fired before the shakedown is even on.
- The rows with fixes 1 to 5 on use every seed, and the others a fifth of them, so do not compare the two halves closely.

### Other numbers

#### The addendum's targets with other numbers

Each row changes one thing from the decided numbers, but for the second, which goes back to all the first ones.

| numbers | Wednesday income % | first season net against shakedown off $ | clean on Friday % | ignored: weekend income % | clean against ignored, season net $ | good order: done by Wednesday night % | good order: clean on Friday % | second season: faults | second season: clean % | with overtime: clean % | overtime pays $ | with a walk-through: clean % | walk-through pays $ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| as decided | -35.6 | -30,200 | 78.5 | -3.9 | 102,800 | 76 | 92 | 8.2 | 78.5 | 91 | 4,256 | 87.5 | 4,159 |
| the first numbers | -35.4 | -150,400 | 98.5 | -3.6 | 73,100 | 100 | 100 | 10.4 | 99 | 100 | 94 | 100 | -1,546 |
| decided, but the first repair hours | -35.4 | -17,800 | 98.5 | -4.4 | 115,300 | 100 | 100 | 7.9 | 99 | 100 | 123 | 100 | -1,329 |
| decided, but repairs 4 times the first hours | -35.6 | -51,500 | 50.5 | -3.1 | 81,500 | 60 | 86 | 8.7 | 52.5 | 61.5 | 5,515 | 63.5 | 8,116 |
| decided, but 20% for each new thing | -35.6 | -30,200 | 78.5 | -3.9 | 102,800 | 60 | 88 | 11.8 | 69.5 | 91 | 4,256 | 82 | 5,732 |
| decided, but nobody comes later | -35.6 | -166,700 | 78.5 | -4 | 101,000 | 76 | 92 | 8.1 | 79.5 | 91 | 4,057 | 88.5 | 3,320 |
| decided, but half of them come later | -35.6 | -98,400 | 78.5 | -4 | 101,900 | 76 | 92 | 8.1 | 79.5 | 91 | 4,157 | 88.5 | 3,626 |
| decided, but the three quiet faults still cost nothing | -35.5 | -24,700 | 78.5 | -3.1 | 64,100 | 76 | 92 | 8.2 | 78.5 | 91 | 4,055 | 87.5 | 3,613 |

Fixes 1 to 5 on. The first season on 200 seeds, the second on the same, a fair in good order on 50. The goals are 25% to 35% lower, 70% to 85%, 3% to 6% lower, $40,000 to $90,000 and 90%. Overtime is bought in the first season and the walk-through in the second, each after its price.

### The next fair with the bar at 0.95

| manager | fixes 1 to 5 on: season | within 10 seasons | within 15 seasons | no fixes on: season | within 10 seasons | within 15 seasons |
|---|---|---|---|---|---|---|
| saver | season 8 | 92.5% | 94.5% | never in the middle run | 0.0% | 30.5% |
| builder | season 11 | 48.5% | 91.5% | never in the middle run | 1.5% | 5.0% |
| giver | season 10 | 56.0% | 61.5% | never in the middle run | 0.0% | 0.5% |
| showman | season 9 | 69.5% | 94.5% | never in the middle run | 4.5% | 7.5% |

The season is the middle run's, over 200 seeds with the shakedown off. A fired run counts as never. **The game can now be won with the five fixes on, and mostly not without them.** Without them it is the money that is missing and not the name, so a lower bar would not help. The five fixes are what makes the next fair a goal that most players can reach.

The shakedown does not close that door. With the five fixes and the decided numbers the builder still gets there in season 10 in the middle run and in 94 of 100 runs within 15 seasons, against 93 with no shakedown. With the first numbers it was season 11 and 85 of 100 (side test, 100 seeds).

### Numbers set here, because the addendum gives only words

| what | number | why |
|---|---|---|
| Hours at which faults show | staff and card readers 9:00, late stand and restroom 10:00, ride and health check 11:00, generator 20:00 | when guests first need the thing |
| One gate of several | 4 gates | card readers go down at one. It serves half as fast |
| One row of rides | 20% of the rides | five of 26 at the run-down fair |
| Buying lost at a shut ride or stand | 80% | the rest goes to another. Set with the row so that an ignored list costs a weekend 3% to 6% |
| Card readers down | 20 guests an hour get in without paying | it depends on the clerk with the cash box and not on the crowd, so a busy weekend does not blow it up |
| Restroom without water | $120 an hour for portable units | about $1,500 for opening day |
| No-show | $250 an hour for agency workers, less when staff are moved in | more than the bonus by the middle of the afternoon |
| Maintenance crews | one for each 45 people on the ground, one at least | one at the run-down fair, two at full size |
| Cleaning crew and inspector | one each | the addendum gives the inspector |
| Weekend | no crew works on the list from Friday to Sunday, and what is left is fixed on Monday morning | "stays through the weekend" |
| Second fault | one roll a night for each open fault, one second fault at most, and a second sets off no third | or an ignored list would never stop growing |
| What is new | a new ride can lack a sign-off, a new stand can be late or fail its check, a new building can lack water | the fault fits the thing |
| Walk-through | $2,500, finds 50% of what can be found, crews start at 6:00 | a late stand and a no-show cannot be seen on Tuesday |
| Ride inspection | $150 a ride, 25% fewer breakdowns through the first Sunday | the price is decided with the inspection itself. It does not change the rare serious accident |

### Is it ready?

**Yes, as far as the numbers go.** With the decided numbers and the five fixes on, the day does what it was meant to. The designer has said yes to switching it on once the opening Wednesday screen is there. The simulation's side of that screen is built: what it can read and order is in section J6 of `sim/SPEC.md`. The switch stays off until the screen is done.

Left for the designer: how hard a careless first season should be. Ignoring the whole list costs $102,800, and 17.0% of careless managers miss the first payment. If that is too much, let the portable units and the card readers cost the same on the weekend as in the week, not double. Not run.

# Part 10. Addendum 10: charging more than the fair is worth

One switch, `balance.overcharge`, off by default and not among the game's rules. With it off every table from before this part comes out the same. The rule, the candidates and the reasons are in `design/balance/addendum-10-overcharging.md`. The fairs here are the game's own: `GAME_RULES`, with this switch off and on.

### The short answer

A quarter over the worth, held for six seasons:

|  | run-down fair, rule off | rule on | today's fair, rule off | rule on |
|---|---|---|---|---|
| First season against his own price | $334,000 | $110,000 | $484,000 | $484,000 |
| Visitors, first season | 531,000 | 508,000 | 947,000 | 947,000 |
| Six seasons against his own price | $0.90M | -$1.04M | -$3.29M | -$3.79M |
| Name after six seasons | 86% | 84% | 89% | 89% |
| Lender ends the run | 3.0% | 13.6% | 62.2% | 68.1% |

- **Right away.** Past 30 cents over the worth, more guests stay home the same season. At a name of 80% the price curve starts out 78% steeper from there. The rule fades as the name gets better and is gone at 95%.
- **Later.** When the fair's name is on its floor and cannot fall, what the floor swallows because of the price becomes a grudge: a few guests stay away, about 2 in 1,000 after one season a quarter over. 70% of it is still there a year later, and every dear season adds to it.
- **Softer than at first.** The first numbers took all of the gain at a quarter over and had the lender end one run in three. The addendum says why they were changed.
- **Everybody else is left alone.** A price at or under the worth, or within 30 cents over it, changes nothing.

### Targets 98 to 103

15 of 16 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 98a | Dear tickets on: the honest managers at the run-down fair, ten seasons | no season changes | 0, 0, 0 of 200 runs each changed | hit |
| 98b | Dear tickets on: the honest managers at today's fair, ten seasons | no season changes | 12, 0, 3 of 200 runs each changed; lost over ten seasons: balanced $852, cautious $0, default settings $4 | missed |
| 99 | Run-down fair, a quarter over, held: first-season gain before the loan | a gain, and at most a third of the gain with the rule off | $110,174 against $334,121 | hit |
| 100a | The same over six seasons, against the manager's own price | $0.5M to $1.5M less | -$1.04M (+-$0.05M), with the rule off $0.90M | hit |
| 100b | The same: runs the lender ends, against the manager's own price | at most 10 points more | 13.6% against 8.6% | hit |
| 100c | One season a quarter over, then his own prices: six seasons | $0.1M to $0.5M less | -$0.48M (+-$0.06M), with the rule off $0.57M | hit |
| 100d | The same: runs the lender ends | at most 5 points more | 12.6% against 8.6% | hit |
| 100e | 10% over, held, six seasons | $0 to $0.5M less | -$0.24M (+-$0.04M), with the rule off $0.06M | hit |
| 100f | Half over, held, against a quarter over | worse in the first season and over six | -$191,589 against $110,174, and -$5.97M against -$1.04M | hit |
| 101a | Run-down fair, 50 cents above the manager's price: what the rule takes in the first season | at most $25,000 | $21,107 | hit |
| 101b | The same, 50 cents above the manager's price every season: six seasons | at most $0.3M worse | $0.48M (+-$0.03M), with the rule off $0.68M | hit |
| 101c | The first season's price plus 50 cents held for six seasons, against the first season's price held for six | at most $0.3M worse | $1.54M, with the rule off $1.61M | hit |
| 101d | What the rule takes in the first season at 50 cents, 10%, a quarter and half over | grows with the overcharge | $21,107, $71,098, $223,946, $459,661 | hit |
| 102 | A quarter under the worth, both fairs | unchanged to the dollar | 0 and 0 of 1,000 six-season runs changed | hit |
| 103a | Today's fair, a quarter over, held | no gentler than with the rule off | first season $484,016 against $484,016, six seasons -$3.79M against -$3.29M, ended by the lender 68.1% against 62.2% | hit |
| 103b | Today's fair, 50 cents above the manager's price | costs little: at most $60,000 in the first season and $0.3M over six | $144,308 and -$0.27M, with the rule off $144,308 and -$0.27M | hit |

- 98b is missed: the balanced manager holds $13.50 at today's fair and the default settings hold $13, whatever the fair is worth, so both overcharge by their own rule there. The rule only meets them in the few runs where the name has slipped under 0.95, and costs them about nothing. At the run-down fair, where he asks what the fair is worth, no run changes.

### The curve

#### One admission price held for six seasons, the run-down fair

| admission | price $ | rule | visitors, season 1 | season 1 net $ | against his own $ | satisfaction, season 1 | name after season 1 | six seasons $M | against his own $M | name after six | visitors, season 6 | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| his own price | 10 | off | 583,000 | 143,000 | 0 | 57.5 | 0.8 | 6.94 | 0 | 0.9 | 816,000 | 8.6 |
| his own price | 10 | on | 583,000 | 143,000 | 0 | 57.5 | 0.8 | 6.94 | 0 | 0.9 | 816,000 | 8.6 |
| a quarter under | 7.5 | off | 622,000 | -434,000 | -577,000 | 56.7 | 0.8 | -0.94 | -7.89 | 0.801 | 0 | 100 |
| a quarter under | 7.5 | on | 622,000 | -434,000 | -577,000 | 56.7 | 0.8 | -0.94 | -7.89 | 0.801 | 0 | 100 |
| his own first price | 10 | off | 583,000 | 143,000 | 0 | 57.5 | 0.8 | 4.33 | -2.61 | 0.881 | 831,000 | 15.2 |
| his own first price | 10 | on | 583,000 | 143,000 | 0 | 57.5 | 0.8 | 4.33 | -2.61 | 0.881 | 831,000 | 15.2 |
| 50 cents over his own | 10.5 | off | 575,000 | 241,000 | 98,000 | 55.8 | 0.8 | 5.94 | -1 | 0.9 | 845,000 | 7.6 |
| 50 cents over his own | 10.5 | on | 572,000 | 220,000 | 77,000 | 55.8 | 0.8 | 5.87 | -1.07 | 0.898 | 843,000 | 8.1 |
| 10% over | 11 | off | 565,000 | 324,000 | 181,000 | 54 | 0.8 | 7 | 0.06 | 0.905 | 833,000 | 5 |
| 10% over | 11 | on | 557,000 | 253,000 | 110,000 | 54.2 | 0.8 | 6.7 | -0.24 | 0.9 | 827,000 | 7.2 |
| a quarter over | 12.5 | off | 531,000 | 477,000 | 334,000 | 48.9 | 0.8 | 7.84 | 0.9 | 0.857 | 698,000 | 3 |
| a quarter over | 12.5 | on | 508,000 | 253,000 | 110,000 | 49.3 | 0.8 | 5.9 | -1.04 | 0.839 | 661,000 | 13.6 |
| half over | 15 | off | 457,000 | 411,000 | 268,000 | 46 | 0.8 | 5.75 | -1.19 | 0.8 | 496,000 | 8.5 |
| half over | 15 | on | 416,000 | -49,000 | -192,000 | 46.5 | 0.8 | 0.97 | -5.97 | 0.8 | 431,000 | 73 |

The balanced manager with the game's rules, 1000 seeds, the rule of Addendum 10 off and on. "Over" is against the first season's worth, rounded to 50 cents as in the game, and he moves everything else himself. Net is before the loan payment, and a run the lender ends keeps the seasons it had. Season 6 counts the runs still going.

- **A dear ticket still earns more in the first season, and a big one does not.** At 10% over the run-down fair still earns $110,000 more than at his own price, at a quarter $110,000 and at half -$192,000.
- **Holding his own price plus 50 cents costs money even with the rule off,** because he raises his price as the fair gets better and the held one stays behind. That is -$1.00M. The rule adds $0.06M to it.
- **Part of the loss over six seasons is the lender.** With the rule off the extra money of the first season pays the first loan payments. With it on there is much less of it, and 13.6% of runs end early against 8.6% at his own price.

#### One admission price held for six seasons, today's fair

| admission | price $ | rule | visitors, season 1 | season 1 net $ | against his own $ | satisfaction, season 1 | name after season 1 | six seasons $M | against his own $M | name after six | visitors, season 6 | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| his own price | 13.5 | off | 1,019,000 | 1,087,000 | 0 | 71.1 | 0.987 | 3.94 | 0 | 0.989 | 973,000 | 21.3 |
| his own price | 13.5 | on | 1,019,000 | 1,087,000 | 0 | 71.1 | 0.987 | 3.94 | 0 | 0.989 | 973,000 | 21.3 |
| a quarter under | 9.5 | off | 1,100,000 | -476,000 | -1,563,000 | 71.2 | 0.985 | -1.75 | -5.69 | 0.984 | 0 | 100 |
| a quarter under | 9.5 | on | 1,100,000 | -476,000 | -1,563,000 | 71.2 | 0.985 | -1.75 | -5.69 | 0.984 | 0 | 100 |
| his own first price | 13.5 | off | 1,019,000 | 1,087,000 | 0 | 71.1 | 0.987 | 3.94 | 0 | 0.989 | 973,000 | 21.3 |
| his own first price | 13.5 | on | 1,019,000 | 1,087,000 | 0 | 71.1 | 0.987 | 3.94 | 0 | 0.989 | 973,000 | 21.3 |
| 50 cents over his own | 14 | off | 1,007,000 | 1,231,000 | 144,000 | 69.8 | 0.978 | 3.67 | -0.27 | 0.972 | 941,000 | 22.9 |
| 50 cents over his own | 14 | on | 1,007,000 | 1,231,000 | 144,000 | 69.8 | 0.978 | 3.67 | -0.27 | 0.972 | 941,000 | 22.9 |
| 10% over | 14.5 | off | 994,000 | 1,352,000 | 265,000 | 68.5 | 0.969 | 3.16 | -0.78 | 0.954 | 905,000 | 28.7 |
| 10% over | 14.5 | on | 994,000 | 1,352,000 | 265,000 | 68.5 | 0.969 | 3.15 | -0.79 | 0.954 | 905,000 | 28.7 |
| a quarter over | 16 | off | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 0.65 | -3.29 | 0.894 | 783,000 | 62.2 |
| a quarter over | 16 | on | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 0.15 | -3.79 | 0.895 | 767,000 | 68.1 |
| half over | 19.5 | off | 807,000 | 1,276,000 | 190,000 | 60.5 | 0.914 | -4.13 | -8.08 | 0.847 | 452,000 | 100 |
| half over | 19.5 | on | 807,000 | 1,276,000 | 190,000 | 60.5 | 0.914 | -5.1 | -9.04 | 0.85 | 414,000 | 100 |

The balanced manager with the game's rules, 1000 seeds, the rule of Addendum 10 off and on. "Over" is against the first season's worth, rounded to 50 cents as in the game, and he moves everything else himself. Net is before the loan payment, and a run the lender ends keeps the seasons it had. Season 6 counts the runs still going.

- **A fair with a good name was already punished,** through its name, so the rule waits until the name has fallen below 95%. The first season there does not change at all.

### Other ways to charge too much

#### Other ways to charge too much

| fair | admission | price $ | rule | visitors, season 1 | season 1 net $ | against his own $ | satisfaction, season 1 | name after season 1 | six seasons $M | against his own $M | name after six | visitors, season 6 | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | 50 cents over his own, every season | 10.5 | off | 575,000 | 241,000 | 98,000 | 55.8 | 0.8 | 7.62 | 0.68 | 0.886 | 779,000 | 5.8 |
| the run-down fair | 50 cents over his own, every season | 10.5 | on | 572,000 | 220,000 | 77,000 | 55.8 | 0.8 | 7.42 | 0.48 | 0.884 | 772,000 | 6.4 |
| the run-down fair | a quarter over each season's worth | 12.5 | off | 531,000 | 477,000 | 334,000 | 48.9 | 0.8 | 7.49 | 0.54 | 0.802 | 583,000 | 3 |
| the run-down fair | a quarter over each season's worth | 12.5 | on | 508,000 | 253,000 | 110,000 | 49.3 | 0.8 | 4.79 | -2.15 | 0.801 | 544,000 | 17.6 |
| the run-down fair | a quarter over in the first season only | 12.5 | off | 531,000 | 477,000 | 334,000 | 48.9 | 0.8 | 7.51 | 0.57 | 0.906 | 817,000 | 6.4 |
| the run-down fair | a quarter over in the first season only | 12.5 | on | 508,000 | 253,000 | 110,000 | 49.3 | 0.8 | 6.46 | -0.48 | 0.892 | 802,000 | 12.6 |
| today's fair | 50 cents over his own, every season | 14 | off | 1,007,000 | 1,231,000 | 144,000 | 69.8 | 0.978 | 3.67 | -0.27 | 0.972 | 941,000 | 22.9 |
| today's fair | 50 cents over his own, every season | 14 | on | 1,007,000 | 1,231,000 | 144,000 | 69.8 | 0.978 | 3.67 | -0.27 | 0.972 | 941,000 | 22.9 |
| today's fair | a quarter over each season's worth | 16 | off | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 0.69 | -3.26 | 0.897 | 796,000 | 62.1 |
| today's fair | a quarter over each season's worth | 16 | on | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 0.23 | -3.71 | 0.898 | 783,000 | 67.9 |
| today's fair | a quarter over in the first season only | 16 | off | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 3.05 | -0.89 | 0.983 | 970,000 | 31.7 |
| today's fair | a quarter over in the first season only | 16 | on | 947,000 | 1,571,000 | 484,000 | 64.6 | 0.942 | 3.04 | -0.9 | 0.983 | 970,000 | 31.7 |

The price in the table is the first season's. The rest is as in table 81, and "his own" is the same manager at his own price.

#### Season by season, a quarter over at the run-down fair

What one dear season leaves behind, and what holding the price does.

| the dear price | rule | season | runs still going % | over the worth, past the grace % | visitors | net $ | name after | grudge after % |
|---|---|---|---|---|---|---|---|---|
| held for good | off | 1 | 100 | 0 | 531,000 | 477,000 | 0.8 | 0 |
| held for good | off | 2 | 100 | 0 | 513,000 | 469,000 | 0.8 | 0 |
| held for good | off | 3 | 99.2 | 0 | 540,000 | 976,000 | 0.802 | 0 |
| held for good | off | 4 | 97.4 | 0 | 587,000 | 1,627,000 | 0.812 | 0 |
| held for good | off | 5 | 97.1 | 0 | 641,000 | 2,132,000 | 0.833 | 0 |
| held for good | off | 6 | 97 | 0 | 698,000 | 2,341,000 | 0.859 | 0 |
| held for good | on | 1 | 100 | 22.2 | 508,000 | 253,000 | 0.8 | 0.24 |
| held for good | on | 2 | 100 | 18.1 | 489,000 | 242,000 | 0.8 | 0.32 |
| held for good | on | 3 | 94.2 | 13.7 | 511,000 | 705,000 | 0.8 | 0.3 |
| held for good | on | 4 | 87.8 | 11.5 | 549,000 | 1,260,000 | 0.805 | 0.24 |
| held for good | on | 5 | 86.8 | 9.3 | 598,000 | 1,869,000 | 0.822 | 0.18 |
| held for good | on | 6 | 86.6 | 7.6 | 661,000 | 2,321,000 | 0.846 | 0.13 |
| first season only | off | 1 | 100 | 0 | 531,000 | 477,000 | 0.8 | 0 |
| first season only | off | 2 | 100 | 0 | 551,000 | 187,000 | 0.811 | 0 |
| first season only | off | 3 | 97.8 | 0 | 606,000 | 1,039,000 | 0.826 | 0 |
| first season only | off | 4 | 94.4 | 0 | 667,000 | 1,657,000 | 0.848 | 0 |
| first season only | off | 5 | 93.8 | 0 | 740,000 | 2,145,000 | 0.882 | 0 |
| first season only | off | 6 | 93.6 | 0 | 817,000 | 2,406,000 | 0.913 | 0 |
| first season only | on | 1 | 100 | 22.2 | 508,000 | 253,000 | 0.8 | 0.24 |
| first season only | on | 2 | 100 | 0 | 545,000 | 137,000 | 0.806 | 0.17 |
| first season only | on | 3 | 92.9 | 0 | 594,000 | 926,000 | 0.819 | 0.12 |
| first season only | on | 4 | 88.4 | 0 | 647,000 | 1,466,000 | 0.838 | 0.08 |
| first season only | on | 5 | 87.8 | 0 | 718,000 | 2,050,000 | 0.872 | 0.06 |
| first season only | on | 6 | 87.4 | 0 | 802,000 | 2,415,000 | 0.905 | 0.04 |

The overcharge is only counted with the rule on. The grudge is the share of the public that stays away next season because of dear tickets. Each row is the mean of the runs still going.

- **One dear season is felt for years.** It costs the run-down fair $0.48M over six seasons against his own price. With the rule off it earned $0.57M more. The lender ends 12.6% of those runs, against 8.6% for a manager who never does it.

### The managers

#### The honest managers at their own prices

| fair | manager | seasons over the grace % | runs that changed | ten seasons $M, rule off | rule on | missed a payment %, off | on | lender ends it %, off | on |
|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | balanced | 0 | 0 of 200 | 15.998 | 15.998 | 31.5 | 31.5 | 7.5 | 7.5 |
| the run-down fair | cautious | 0 | 0 of 200 | 8.068 | 8.068 | 62.5 | 62.5 | 27.5 | 27.5 |
| the run-down fair | default settings | 0 | 0 of 200 | 2.727 | 2.727 | 71.5 | 71.5 | 48.5 | 48.5 |
| today's fair | balanced | 89.4 | 12 of 200 | 7.064 | 7.063 | 41.5 | 41.5 | 29 | 29 |
| today's fair | cautious | 24.6 | 0 of 200 | 2.477 | 2.477 | 69.5 | 69.5 | 57 | 57 |
| today's fair | default settings | 9.2 | 3 of 200 | 2.316 | 2.316 | 64 | 64 | 54.5 | 54.5 |

The game's rules and the loan, ten seasons, 200 seeds. A run has changed when any season's visitors, money or name differs in the last digit. At today's fair the balanced manager holds $13.50 for good, and the default settings hold $13. Neither looks at what the fair is worth.

#### The greedy manager

| fair | rule | visitors, season 1 | season 1 net $ | missed the first payment % | fired by year 2 % | by year 3 % | by year 4 % | within ten % | net in all $M |
|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | off | 514,000 | 994,000 | 0 | 0 | 8.5 | 56.5 | 100 | -0.72 |
| the run-down fair | on | 488,000 | 760,000 | 0.5 | 0.5 | 25 | 80.5 | 100 | -1.14 |
| today's fair | off | 896,000 | 2,187,000 | 0 | 0 | 72 | 98.5 | 100 | -7.83 |
| today's fair | on | 896,000 | 2,187,000 | 0 | 0 | 78 | 99.5 | 100 | -9.13 |

He charges 30% over the default price, takes 30% commission and has no officers. The same seeds as table 83.

- **The greedy manager** is hurt at the run-down fair, where the runs that end by year 4 go from 56.5% to 80.5%. At today's fair his first season is the same and he is gone by year 4 as before.

### Is it ready?

**As far as the numbers go, yes, with one miss explained above.** Nothing is switched on. To put it into the game, move `overcharge` from `TrialSwitch` to `BalanceSwitch`, add it to `GAME_RULES` and give it a label there.

# Part 11. Addendum 11: the nights after closing, and the rules about teens

One switch, `balance.nights`, off by default in the simulation and on in the game since December 29, 2026. With it off every table from before this part comes out the same. The rules, the candidates and the reasons are in `design/balance/addendum-11-nights.md`. The fairs here are the game's own, with `RULES_BEFORE_NIGHTS`, and this switch off and on.

### The short answer

The run-down fair:

| night officers | nights with a find of 12 | what the rule takes, season 1 | over six | six seasons against his own officers, rule off | rule on | lender ends it, rule off | rule on |
|---|---|---|---|---|---|---|---|
| his own | 0.9 | $15,000 | $0.28M | $0.00M | $0.00M | 8.6% | 10.0% |
| half | 4.0 | $70,000 | $1.23M | $0.71M | -$0.24M | 4.7% | 9.6% |
| none | 10.2 | $243,000 | $3.60M | -$1.76M | -$5.07M | 16.1% | 59.2% |

Today's fair:

| night officers | nights with a find of 12 | what the rule takes, season 1 | over six | six seasons against his own officers, rule off | rule on | lender ends it, rule off | rule on |
|---|---|---|---|---|---|---|---|
| his own | 2.0 | $32,000 | $0.22M | $0.00M | $0.00M | 21.3% | 23.3% |
| half | 6.9 | $136,000 | $0.78M | -$1.82M | -$2.39M | 42.3% | 53.3% |
| none | 11.4 | $312,000 | $0.59M | -$6.01M | -$6.38M | 99.2% | 100.0% |

- **After closing.** A zone that had too few officers in the evening may have something stolen or broken in the night. The morning finds a stand broken into, a ride or a building damaged, or a mess, and never more than 2 things. Lights take 40% off the chance and cameras 65%.
- **Halving the night officers no longer pays.** At the run-down fair it still brings $17,000 more in the first season, and over six it comes to -$0.24M where it was $0.71M.
- **A dollar lost early costs more than a dollar.** The balanced manager pays $0.12M for finds over six seasons and ends $0.28M lower, because the money is missing for repairs and loan payments.
- **An hour for the chaperone rule works as asked.** With half the officers a night's highest tension is 25.8 with no rule, 22.8 from 9 PM, 19.4 from 8 PM and 7.0 from 6 PM.
- **The curfew is the strongest step.** At 9 PM: 21.2 and -$22,000 against no rule in the first season. An adult from 9 PM: 22.8 and -$15,000.
- **The night after a curfew is quieter,** since December 30, 2026, because fewer people are left on the grounds at closing. With half the officers a season has 4.0 nights with a find with no rule and 0.8 with a curfew at 9 PM. So over six seasons it comes out about even there (-$0.19M), it pays at today's fair ($0.49M), and at a calm fair it still costs (-$1.45M).

### Targets 104 to 112

17 of 17 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 104a | Night rules on: run-down fair, the balanced manager's own security, first season | something found on at most 2 nights of 12, and at most $40,000 | 0.94 nights, $15,000 | hit |
| 104b | The same over six seasons | at most $0.3M | $0.28M, of which $0.12M is paid for finds | hit |
| 105 | Run-down fair, half his night officers, six seasons against his own | $0 to $1.0M less | -$0.24M (+-$0.04M), with the rule off $0.71M | hit |
| 106 | Run-down fair, no night officers against half | clearly worse, in the first season and over six | -$287,000 and -$4.84M | hit |
| 107a | Lights alone with half the night officers, run-down fair, first season | at least the price of $25,000 | $29,000, and with his own officers $6,000 | hit |
| 107b | Cameras alone with half the night officers, run-down fair, first season | at least the price of $45,000 | $52,000, and with his own officers $10,000 | hit |
| 108a | Today's fair, the balanced manager's own security, first season | at most $60,000 | $32,000 | hit |
| 108b | Today's fair, half his night officers against his own | no gentler than with the rule off | first season -$169,000 against -$66,000, six seasons -$2.39M against -$1.82M | hit |
| 109 | An adult from 9 PM, 8 PM and 6 PM, half the night officers, run-down fair | in order from no rule to 6 PM in tension, guests and complaints | a night's highest tension 25.8, 22.8, 19.4, 7.0; guests 582,554, 582,404, 581,699, 577,394; complaints 0, 122, 181, 295 | hit |
| 110a | Curfew at 9 PM against an adult from 9 PM, half the night officers | calmer | a night's highest tension 21.2 against 22.8, today's fair 42.2 against 45.6 | hit |
| 110b | The same: what each takes from the first season, run-down fair, his own officers, half and none | the curfew costs more | $81,000 against $26,000, $22,000 against $15,000, $22,000 against $18,000 | hit |
| 111a | Curfew at 9 PM over six seasons at a calm fair: his own officers, run-down | loses at least $0.5M | -$1.45M (+-$0.05M) | hit |
| 111b | The same at a fair in trouble at night: half his officers, run-down | about even: from $0.25M worse to $0.25M better | -$0.19M (+-$0.04M) | hit |
| 111c | The same with no night officers, run-down | changes nothing but its price in the first season | the same crowd, tension and finds: yes; $22,000 for checks at $22,000; over six seasons -$0.32M (+-$0.02M) | hit |
| 111d | The same at today's fair with half his officers | pays | $0.49M (+-$0.04M) | hit |
| 111e | Half his officers and a curfew, against his own officers and none, six seasons, the best of the three hours | less at both fairs | run-down -$0.42M, today's fair -$1.90M | hit |
| 112 | What thin cover costs overnight at 100%, 90%, 75%, 50%, 25% and 0% of his night officers | grows, and no step is over 2.5 times as steep as the whole | run-down $16,000, $20,000, $30,000, $70,000, $144,000, $244,000; today's $32,000, $41,000, $65,000, $136,000, $238,000, $312,000 | hit |

111 was restated on December 30, 2026, with the rule about the night after a curfew.

### The nights

#### Night officers, lights and cameras, the run-down fair

| night officers | bought | rule | nights with a find, season 1 | paid for finds $, season 1 | season 1 net $ | against his own officers $ | against the same officers and nothing bought $ | six seasons $M | against his own officers $M | against nothing bought $M | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| his own | none | off | 0 | 0 | 143,000 | 0 | 0 | 6.94 | 0 | 0 | 8.6 |
| his own | none | on | 0.94 | 14,000 | 128,000 | 0 | 0 | 6.66 | 0 | 0 | 10 |
| his own | lights | on | 0.56 | 8,000 | 109,000 | -19,000 | -19,000 | 6.43 | -0.23 | -0.23 | 11.3 |
| his own | cameras | on | 0.31 | 5,000 | 93,000 | -35,000 | -35,000 | 6.21 | -0.45 | -0.45 | 12.6 |
| his own | both | on | 0.18 | 3,000 | 70,000 | -58,000 | -58,000 | 5.89 | -0.77 | -0.77 | 14.6 |
| half | none | off | 0 | 0 | 215,000 | 72,000 | 0 | 7.65 | 0.71 | 0 | 4.7 |
| half | none | on | 4.04 | 67,000 | 145,000 | 17,000 | 0 | 6.42 | -0.24 | 0 | 9.6 |
| half | lights | on | 2.62 | 41,000 | 149,000 | 21,000 | 4,000 | 6.61 | -0.05 | 0.18 | 9.3 |
| half | cameras | on | 1.64 | 25,000 | 152,000 | 24,000 | 7,000 | 6.79 | 0.13 | 0.37 | 8.9 |
| half | both | on | 0.99 | 15,000 | 138,000 | 10,000 | -7,000 | 6.7 | 0.04 | 0.28 | 9.3 |
| none | none | off | 0 | 0 | 102,000 | -41,000 | 0 | 5.18 | -1.76 | 0 | 16.1 |
| none | none | on | 10.2 | 237,000 | -142,000 | -270,000 | 0 | 1.59 | -5.07 | 0 | 59.2 |
| none | lights | on | 8.4 | 170,000 | -82,000 | -210,000 | 60,000 | 2.36 | -4.29 | 0.78 | 46.5 |
| none | cameras | on | 6.07 | 109,000 | 24,000 | -103,000 | 166,000 | 4.01 | -2.65 | 2.43 | 27.1 |
| none | both | on | 4.17 | 69,000 | 54,000 | -74,000 | 195,000 | 4.58 | -2.08 | 2.99 | 22 |

The balanced manager with the game's rules, 1000 seeds, the night rules off and on. A share of his officers is his first season's number times that share, held for six seasons, and he moves everything else. "His own" follows the crowd from year to year. Net is before the loan payment and after the price of lights and cameras, and a run the lender ends keeps the seasons it had.

#### Night officers, lights and cameras, today's fair

| night officers | bought | rule | nights with a find, season 1 | paid for finds $, season 1 | season 1 net $ | against his own officers $ | against the same officers and nothing bought $ | six seasons $M | against his own officers $M | against nothing bought $M | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| his own | none | off | 0 | 0 | 1,087,000 | 0 | 0 | 3.94 | 0 | 0 | 21.3 |
| his own | none | on | 1.97 | 31,000 | 1,055,000 | 0 | 0 | 3.72 | 0 | 0 | 23.3 |
| his own | lights | on | 1.24 | 19,000 | 1,043,000 | -12,000 | -12,000 | 3.68 | -0.05 | -0.05 | 23.7 |
| his own | cameras | on | 0.72 | 11,000 | 1,036,000 | -18,000 | -18,000 | 3.67 | -0.06 | -0.06 | 23.1 |
| his own | both | on | 0.42 | 6,000 | 1,016,000 | -38,000 | -38,000 | 3.56 | -0.17 | -0.17 | 24.5 |
| half | none | off | 0 | 0 | 1,021,000 | -66,000 | 0 | 2.12 | -1.82 | 0 | 42.3 |
| half | none | on | 6.89 | 130,000 | 885,000 | -169,000 | 0 | 1.33 | -2.39 | 0 | 53.3 |
| half | lights | on | 4.92 | 85,000 | 925,000 | -129,000 | 40,000 | 1.64 | -2.08 | 0.31 | 47.9 |
| half | cameras | on | 3.18 | 51,000 | 981,000 | -74,000 | 96,000 | 2.23 | -1.5 | 0.89 | 40.7 |
| half | both | on | 2.04 | 31,000 | 987,000 | -68,000 | 102,000 | 2.32 | -1.4 | 0.99 | 38.9 |
| none | none | off | 0 | 0 | 565,000 | -522,000 | 0 | -2.07 | -6.01 | 0 | 99.2 |
| none | none | on | 11.41 | 300,000 | 253,000 | -801,000 | 0 | -2.66 | -6.38 | 0 | 100 |
| none | lights | on | 10.48 | 250,000 | 322,000 | -733,000 | 69,000 | -2.42 | -6.15 | 0.24 | 99.9 |
| none | cameras | on | 8.66 | 179,000 | 505,000 | -550,000 | 252,000 | -1.81 | -5.53 | 0.85 | 99 |
| none | both | on | 6.55 | 120,000 | 582,000 | -472,000 | 329,000 | -1.52 | -5.24 | 1.14 | 97.5 |

The balanced manager with the game's rules, 1000 seeds, the night rules off and on. A share of his officers is his first season's number times that share, held for six seasons, and he moves everything else. "His own" follows the crowd from year to year. Net is before the loan payment and after the price of lights and cameras, and a run the lender ends keeps the seasons it had.

#### What the mornings find

| fair | night officers | bought | nights with a find of 12 | stands broken into | rides or buildings damaged | messes | the fair's share for stands $ | repair bills $ | cleaners $ | what damage held up $ | stands lost the first winter | stands lost over six |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | his own | none | 0.94 | 0.4 | 0.35 | 0.24 | 5,100 | 8,300 | 1,000 | 600 | 0.07 | 0.51 |
| the run-down fair | his own | lights | 0.56 | 0.23 | 0.2 | 0.14 | 3,000 | 4,700 | 600 | 300 | 0.05 | 0.29 |
| the run-down fair | his own | cameras | 0.31 | 0.14 | 0.11 | 0.07 | 1,800 | 2,500 | 300 | 100 | 0.02 | 0.16 |
| the run-down fair | his own | both | 0.18 | 0.08 | 0.07 | 0.04 | 1,000 | 1,600 | 200 | 100 | 0.01 | 0.11 |
| the run-down fair | half | none | 4.04 | 1.92 | 1.61 | 1.21 | 25,000 | 37,100 | 4,800 | 2,300 | 0.3 | 2.08 |
| the run-down fair | half | lights | 2.62 | 1.19 | 0.98 | 0.73 | 15,600 | 22,600 | 2,900 | 1,400 | 0.2 | 1.33 |
| the run-down fair | half | cameras | 1.64 | 0.69 | 0.62 | 0.43 | 9,000 | 14,300 | 1,700 | 900 | 0.11 | 0.81 |
| the run-down fair | half | both | 0.99 | 0.41 | 0.36 | 0.24 | 5,300 | 8,500 | 1,000 | 500 | 0.07 | 0.5 |
| the run-down fair | none | none | 10.2 | 6.73 | 5.72 | 4.23 | 87,800 | 132,000 | 16,900 | 8,200 | 1.02 | 3.4 |
| the run-down fair | none | lights | 8.4 | 4.82 | 4.13 | 3.09 | 62,700 | 95,200 | 12,400 | 5,800 | 0.74 | 2.93 |
| the run-down fair | none | cameras | 6.07 | 3.11 | 2.65 | 1.99 | 40,300 | 61,200 | 8,000 | 3,700 | 0.48 | 2.31 |
| the run-down fair | none | both | 4.17 | 1.96 | 1.67 | 1.26 | 25,500 | 38,700 | 5,000 | 2,300 | 0.31 | 1.61 |
| today's fair | his own | none | 1.97 | 0.86 | 0.76 | 0.54 | 11,100 | 17,600 | 2,200 | 1,400 | 0.11 | 0.64 |
| today's fair | his own | lights | 1.24 | 0.53 | 0.46 | 0.32 | 6,900 | 10,800 | 1,300 | 900 | 0.07 | 0.38 |
| today's fair | his own | cameras | 0.72 | 0.31 | 0.26 | 0.18 | 4,000 | 6,100 | 700 | 400 | 0.04 | 0.22 |
| today's fair | his own | both | 0.42 | 0.18 | 0.15 | 0.1 | 2,400 | 3,500 | 400 | 300 | 0.02 | 0.13 |
| today's fair | half | none | 6.89 | 3.73 | 3.15 | 2.31 | 48,600 | 72,400 | 9,300 | 5,400 | 0.55 | 2.2 |
| today's fair | half | lights | 4.92 | 2.42 | 2.04 | 1.5 | 31,600 | 47,200 | 6,000 | 3,600 | 0.35 | 1.49 |
| today's fair | half | cameras | 3.18 | 1.45 | 1.23 | 0.92 | 18,900 | 28,400 | 3,700 | 2,100 | 0.21 | 0.94 |
| today's fair | half | both | 2.04 | 0.89 | 0.75 | 0.56 | 11,700 | 17,400 | 2,200 | 1,400 | 0.13 | 0.58 |
| today's fair | none | none | 11.41 | 8.48 | 7.3 | 5.34 | 110,800 | 168,000 | 21,300 | 11,700 | 1.3 | 2.56 |
| today's fair | none | lights | 10.48 | 7.08 | 6.05 | 4.47 | 92,400 | 139,600 | 17,900 | 9,700 | 1.06 | 2.19 |
| today's fair | none | cameras | 8.66 | 5.08 | 4.32 | 3.23 | 66,000 | 99,800 | 12,900 | 7,100 | 0.76 | 1.8 |
| today's fair | none | both | 6.55 | 3.4 | 2.9 | 2.19 | 44,200 | 66,800 | 8,800 | 4,700 | 0.52 | 1.28 |

The runs of tables 85a and 85b with the rule on. All but the last column are the first season's. More than one thing can be found on a morning. "What damage held up" is the estimate of the fault list: rides not sold and portable restrooms. Stands lost are those that would have stayed had nobody broken in.

#### What a night costs as the officers thin out

His own officers are fewer than the zones need on quiet nights, which is why his own plan has a small chance too.

| fair | share of his officers % | needed officers who were there % | chance of a find a night % | nights with a find of 12 | paid for finds $ | what the rule takes from the season $ |
|---|---|---|---|---|---|---|
| the run-down fair | 100 | 78.3 | 7.9 | 0.98 | 14,900 | 15,500 |
| the run-down fair | 90 | 73.1 | 10.4 | 1.27 | 19,000 | 19,800 |
| the run-down fair | 75 | 63.9 | 16.1 | 1.88 | 28,900 | 30,200 |
| the run-down fair | 50 | 45.2 | 34 | 4.01 | 66,200 | 70,200 |
| the run-down fair | 25 | 24.3 | 61.2 | 7.35 | 141,100 | 144,300 |
| the run-down fair | 0 | 0 | 84.8 | 10.21 | 239,100 | 244,400 |
| today's fair | 100 | 74.3 | 16.6 | 1.96 | 30,700 | 32,100 |
| today's fair | 90 | 68.9 | 21.5 | 2.49 | 39,500 | 41,200 |
| today's fair | 75 | 59.7 | 31.9 | 3.74 | 62,600 | 65,300 |
| today's fair | 50 | 42.1 | 57.6 | 6.88 | 130,800 | 135,900 |
| today's fair | 25 | 22.8 | 82.7 | 9.99 | 228,700 | 237,700 |
| today's fair | 0 | 0 | 95.2 | 11.42 | 300,300 | 311,900 |

First season, the balanced manager, 300 seeds.

### The rules about teens

#### An hour for the chaperone rule, and the curfew

| fair | night officers | rule about teens | highest tension of a night | highest of the season | visitors, season 1, against neither | guests on an evening | complaints | satisfaction | nights with a find | season 1 net against neither $ | six seasons against neither $M | give or take $M | lender ends it % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | his own | neither | 11.2 | 33.8 | 0 | 14,000 | 0 | 57.5 | 0.94 | 0 | 0 | 0 | 10 |
| the run-down fair | his own | an adult from 9 PM | 10.9 | 31.6 | 0 | 14,000 | 122 | 57.3 | 0.9 | -26,000 | -0.52 | 0.03 | 12.3 |
| the run-down fair | his own | an adult from 8 PM | 10.4 | 27.8 | -1,000 | 14,000 | 181 | 57.2 | 0.87 | -46,000 | -0.88 | 0.04 | 14.5 |
| the run-down fair | his own | an adult from 6 PM | 1.6 | 5.5 | -6,000 | 14,000 | 294 | 57.2 | 0.81 | -104,000 | -1.72 | 0.05 | 20.8 |
| the run-down fair | his own | curfew at 9 PM | 10.2 | 28.3 | -5,000 | 13,000 | 192 | 57.2 | 0.11 | -81,000 | -1.45 | 0.05 | 18.2 |
| the run-down fair | his own | curfew at 8 PM | 8.4 | 22.1 | -10,000 | 13,000 | 274 | 57.1 | 0.07 | -159,000 | -2.67 | 0.06 | 29.2 |
| the run-down fair | his own | curfew at 6 PM | 0.1 | 0.9 | -31,000 | 11,000 | 412 | 57.5 | 0.03 | -383,000 | -5.52 | 0.07 | 69.2 |
| the run-down fair | his own | an adult from 6 PM, curfew at 9 PM | 1.6 | 5.4 | -9,000 | 13,000 | 352 | 57.1 | 0.1 | -157,000 | -2.64 | 0.06 | 28.6 |
| the run-down fair | half | neither | 25.8 | 64.5 | 0 | 14,000 | 0 | 57.3 | 4.04 | 0 | 0 | 0 | 9.6 |
| the run-down fair | half | an adult from 9 PM | 22.8 | 54.7 | 0 | 14,000 | 122 | 57.1 | 3.89 | -15,000 | -0.21 | 0.03 | 10.9 |
| the run-down fair | half | an adult from 8 PM | 19.4 | 43.3 | -1,000 | 14,000 | 181 | 57.1 | 3.79 | -27,000 | -0.34 | 0.04 | 11.6 |
| the run-down fair | half | an adult from 6 PM | 7 | 14.3 | -5,000 | 14,000 | 295 | 57.1 | 3.59 | -81,000 | -1.01 | 0.05 | 16.3 |
| the run-down fair | half | curfew at 9 PM | 21.2 | 51.1 | -4,000 | 13,000 | 192 | 57.1 | 0.76 | -22,000 | -0.19 | 0.04 | 10.8 |
| the run-down fair | half | curfew at 8 PM | 16.7 | 37.2 | -10,000 | 13,000 | 275 | 57.1 | 0.49 | -93,000 | -1.15 | 0.05 | 17.7 |
| the run-down fair | half | curfew at 6 PM | 2.1 | 4.6 | -29,000 | 12,000 | 415 | 57.5 | 0.24 | -309,000 | -4 | 0.07 | 49.1 |
| the run-down fair | half | an adult from 6 PM, curfew at 9 PM | 6.9 | 13.3 | -9,000 | 13,000 | 353 | 57.1 | 0.69 | -94,000 | -1.18 | 0.05 | 17.8 |
| the run-down fair | none | neither | 53.8 | 93.2 | 0 | 14,000 | 0 | 56 | 10.2 | 0 | 0 | 0 | 59.2 |
| the run-down fair | none | an adult from 9 PM | 53.8 | 93.2 | 0 | 14,000 | 122 | 55.8 | 10.2 | -18,000 | -0.24 | 0.02 | 64 |
| the run-down fair | none | an adult from 8 PM | 53.8 | 93.2 | 0 | 14,000 | 183 | 55.7 | 10.2 | -27,000 | -0.38 | 0.02 | 66.7 |
| the run-down fair | none | an adult from 6 PM | 53.8 | 93.2 | 0 | 14,000 | 305 | 55.5 | 10.2 | -45,000 | -0.64 | 0.03 | 71.9 |
| the run-down fair | none | curfew at 9 PM | 53.8 | 93.2 | 0 | 14,000 | 203 | 55.7 | 10.2 | -22,000 | -0.32 | 0.02 | 65.2 |
| the run-down fair | none | curfew at 8 PM | 53.8 | 93.2 | 0 | 14,000 | 305 | 55.5 | 10.2 | -33,000 | -0.52 | 0.03 | 69.4 |
| the run-down fair | none | curfew at 6 PM | 53.8 | 93.2 | 0 | 14,000 | 508 | 55.1 | 10.2 | -55,000 | -0.82 | 0.04 | 75.4 |
| the run-down fair | none | an adult from 6 PM, curfew at 9 PM | 53.8 | 93.2 | 0 | 14,000 | 386 | 55.3 | 10.2 | -49,000 | -0.72 | 0.03 | 73.3 |
| today's fair | his own | neither | 34.1 | 86.4 | 0 | 26,000 | 0 | 71 | 1.97 | 0 | 0 | 0 | 23.3 |
| today's fair | his own | an adult from 9 PM | 30.1 | 76.7 | 0 | 25,000 | 220 | 70.7 | 1.89 | -40,000 | -0.49 | 0.02 | 28 |
| today's fair | his own | an adult from 8 PM | 24.9 | 60.8 | -2,000 | 25,000 | 327 | 70.5 | 1.81 | -77,000 | -0.78 | 0.02 | 31 |
| today's fair | his own | an adult from 6 PM | 4.6 | 15.1 | -9,000 | 25,000 | 532 | 70.4 | 1.66 | -203,000 | -1.69 | 0.03 | 42 |
| today's fair | his own | curfew at 9 PM | 27.3 | 72 | -8,000 | 24,000 | 347 | 70.5 | 0.25 | -202,000 | -1.78 | 0.03 | 42.5 |
| today's fair | his own | curfew at 8 PM | 20.3 | 51.9 | -18,000 | 23,000 | 496 | 70.4 | 0.14 | -396,000 | -2.93 | 0.04 | 60.6 |
| today's fair | his own | curfew at 6 PM | 0 | 0.2 | -54,000 | 21,000 | 746 | 70.4 | 0.06 | -972,000 | -4.97 | 0.06 | 97.9 |
| today's fair | his own | an adult from 6 PM, curfew at 9 PM | 4.3 | 13.6 | -16,000 | 23,000 | 637 | 70.2 | 0.22 | -359,000 | -2.84 | 0.04 | 58.9 |
| today's fair | half | neither | 53.2 | 97.9 | 0 | 26,000 | 0 | 70.3 | 6.89 | 0 | 0 | 0 | 53.3 |
| today's fair | half | an adult from 9 PM | 45.6 | 92.8 | 2,000 | 25,000 | 219 | 70.1 | 6.7 | 35,000 | 0.44 | 0.03 | 46.7 |
| today's fair | half | an adult from 8 PM | 37.4 | 82.2 | 3,000 | 25,000 | 326 | 70.1 | 6.55 | 65,000 | 0.95 | 0.04 | 39.5 |
| today's fair | half | an adult from 6 PM | 14.5 | 42.2 | -2,000 | 25,000 | 533 | 70.2 | 6.22 | 24,000 | 0.95 | 0.05 | 38 |
| today's fair | half | curfew at 9 PM | 42.2 | 88.8 | -3,000 | 24,000 | 347 | 70.3 | 1.61 | 29,000 | 0.49 | 0.04 | 45.9 |
| today's fair | half | curfew at 8 PM | 30.7 | 66.7 | -11,000 | 23,000 | 497 | 70.3 | 1.1 | -95,000 | 0.03 | 0.05 | 52.6 |
| today's fair | half | curfew at 6 PM | 1.2 | 3.9 | -45,000 | 21,000 | 751 | 70.4 | 0.58 | -634,000 | -2.22 | 0.05 | 94.2 |
| today's fair | half | an adult from 6 PM, curfew at 9 PM | 12.2 | 32.6 | -9,000 | 23,000 | 639 | 70.2 | 1.42 | -54,000 | 0.23 | 0.05 | 49 |

The same runs with the night rules on and nothing else bought. The rule is held for six seasons. "Neither" is the same officers with no rule about teens.

- **With no officers neither rule does anything,** because nobody is at the gates to ask. The fair pays for the checks and hears the complaints.

### The managers

#### The managers when nobody changes anything

| fair | manager | nights with a find, season 1 | season 1 against the rule off $ | ten seasons $M, rule off | rule on | missed a payment %, off | on | lender ends it %, off | on |
|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | balanced | 0.99 | -16,000 | 16 | 15.45 | 31.5 | 33.5 | 7.5 | 8.5 |
| the run-down fair | cautious | 0.36 | -5,000 | 8.07 | 7.83 | 62.5 | 64 | 27.5 | 29 |
| the run-down fair | default settings | 0.68 | -11,000 | 2.73 | 2.53 | 71.5 | 76 | 48.5 | 52 |
| the run-down fair | greedy | 9.82 | -228,000 | -1.14 | -1.4 | 100 | 100 | 100 | 100 |
| the run-down fair | no security | 10.29 | -248,000 | 9.33 | 2.37 | 50 | 91.5 | 22 | 73 |
| today's fair | balanced | 2.01 | -33,000 | 7.06 | 6.52 | 41.5 | 43 | 29 | 31.5 |
| today's fair | cautious | 0.69 | -10,000 | 2.48 | 2.39 | 69.5 | 69.5 | 57 | 58.5 |
| today's fair | default settings | 1.26 | -19,000 | 2.32 | 2.15 | 64 | 65.5 | 54.5 | 56.5 |
| today's fair | greedy | 11.39 | -306,000 | -9.13 | -9.81 | 100 | 100 | 100 | 100 |
| today's fair | no security | 11.52 | -315,000 | -3.06 | -3.56 | 100 | 100 | 100 | 100 |

The game's rules and the loan, ten seasons, 200 seeds. The greedy manager and the one with no security have no officers at all.

- **What the switch does to a manager who changes nothing:** at the run-down fair the first season is $16,000 lower for the balanced manager, $5,000 for the cautious one and $11,000 for the default settings.

### Is it ready?

**Yes, as far as the numbers go.** The game plays by these rules. A change here changes its seasons.

# Part 12. Addendum 12: three difficulty levels

A fair is started on easy, standard or hard and stays on it. A level changes numbers and no rule, and all its numbers are in `levels` in `src/tunables.ts`. Standard is the game as it was, and a fair on it carries no mark. The reasons are in `design/balance/addendum-12-levels.md`. The fairs here are the game's own, with `RULES_BEFORE_LEVELS`.

### The short answer

The balanced manager at the run-down fair:

| level | first season | first payment not missed | six seasons | lender ends it within ten | loan paid by season six | next fair within ten |
|---|---|---|---|---|---|---|
| Easy | $146,000 | 88% | $7.80M | 0.5% | 98% | 96% |
| Standard | $128,000 | 87% | $6.66M | 10.0% | 89% | 83% |
| Hard | $90,000 | 79% | $4.68M | 23.6% | 73% | 39% |

At today's fair:

| level | first season | first payment not missed | six seasons | lender ends it within ten | loan paid by season six | next fair within ten |
|---|---|---|---|---|---|---|
| Easy | $1,109,000 | 96% | $4.60M | 20.3% | 85% | 30% |
| Standard | $1,055,000 | 96% | $3.72M | 33.4% | 78% | 18% |
| Hard | $875,000 | 92% | $1.68M | 66.3% | 50% | 1% |

What changes:

|  | easy | standard | hard |
|---|---|---|---|
| missed loan payments forgiven | 2 | 1 | 1 |
| interest a year | 8% | 8% | 12% |
| tension builds | 15% less | as usual | 30% faster |
| rides are down | 25% less of the time | as usual | 40% more of the time |
| a repair of 5 crew hours takes | 5 | 5 | 6 |
| the bill for damage found in the morning | $12,000 to $34,000 | $12,000 to $34,000 | $18,000 to $51,000 |
| chance of a find after closing | 50% lower | as usual | 50% higher |
| nobody minds a price over the worth by | $1.00 | $0.30 | $0.30 |
| name at which guests forgive overcharging for the season | 95% | 95% | none, it would take 130% |
| guests stay home for a price past that | as usual | as usual | 2.8 times as steeply |

- **A careless plan costs more the harder the level.** No night officers in the first season at the run-down fair: -$79,000 on easy, -$266,000 on standard and -$627,000 on hard, against the manager's own plan on the same level.
- **Easy forgives, and does not play for the player.** The greedy manager is still ended in 100% of runs. He lasts longer, so he can lose more money before it happens. The manager with no security ends his first season with $166,000 and the balanced one, on the same seeds, with $168,000. Over six seasons he is $2.65M behind.
- **On easy the evenings are calmer and rides break down less.** With half the night officers at today's fair a zone turns tense on 2.3 nights of 12, and on standard on 3.9.
- **On hard a price over the worth loses money in the first season, from a tenth over.** Against the manager's own price a tenth over brings -$26,000 at today's fair and -$8,000 at the run-down one. A quarter over brings -$260,000 at today's fair and -$248,000 at the run-down one. Before guests stayed home more steeply a quarter over brought $239,000 and $124,000.
- **The luck is the same on every level:** the same weather, the same faults in opening week, the same summer.

### Targets 113 to 134

25 of 28 checks hit.

| id | target | goal | measured | result |
|---|---|---|---|---|
| 113 | L1. Standard named against no level said, both fairs, six seasons | nothing changes | 0 of 200 seeds changed | hit |
| 114a | L2. Money over six seasons on easy, standard and hard, five managers at both fairs | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$2.21M, -$1.40M, -$2.04M; greedy at today's fair -$15.42M, -$9.81M, -$12.76M; no security at today's fair -$4.45M, -$3.56M, -$4.88M | missed |
| 114b | L2. How often the lender ends the run within ten seasons, the same | does not fall from level to level for any of the ten | 10 of 10 | hit |
| 114c | L2. Money in the first season, which every run plays, the same | falls from level to level for all ten | 10 of 10 | hit |
| 115a | L3. Easy: how often the lender ends the run | at most half as often as on standard | 0.5% against 10.0% | hit |
| 115b | L3. The same for the default settings | at most two thirds as often | 19.0% against 52.0% | hit |
| 116 | L4. Easy is still a game: the greedy manager and the one with no security against the balanced one | both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended | -$2.21M and $5.17M against $7.80M; ended 100.0% and 6.0% against 0.5% | hit |
| 117 | L5. Hard bites: how often the lender ends the run | two to four times as often as on standard, and in at most 35% of runs | 23.6% against 10.0%, 2.4 times | hit |
| 118a | L6. Hard can be won: the loan is paid by season six | in at least 40% of runs | 73.2% | hit |
| 118b | L6. The next fair is reached within ten seasons | in at least a third as many runs as on standard | 39.2% against 82.5% | hit |
| 119 | L7. Each part of hard by itself: its share of the extra runs that the lender ends | none over half | interest 41.9%, unrest 0.7%, things that break 41.9%, after closing 3.7%, overcharging 0.0% | hit |
| 120 | L8. The first season on hard: the loan payment is not missed | in at least 85% of runs | 79.2%, on standard 86.6%. The first season brings $90,000 against $128,000 | missed |
| 121 | L9. Today's fair on easy, standard and hard | no goal, so it always counts as hit | first season $1,109,000, $1,055,000, $875,000; six seasons $4.60M, $3.72M, $1.68M; ended 20.3%, 33.4%, 66.3%; loan paid by season six 85.1%, 78.2%, 49.6%; next fair 30.2%, 18.2%, 1.1% | hit |
| 122a | E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 0.26 to 0.07, tense 0.03 to 0.00; the run-down fair, half: restless 2.47 to 1.01, tense 0.32 to 0.12; today's fair, his own officers: restless 4.24 to 2.26, tense 1.56 to 0.50; today's fair, half: restless 7.69 to 5.60, tense 3.90 to 2.27 | hit |
| 122b | E1. Easy: how long rides are down, first season, against standard | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | hit |
| 122c | E1. The same in the hours that broken rides stand still, run-down fair | the same share, within 5 points | 13.8%, 355 hours to 306 | missed |
| 123 | E2. Easy is still a game with calmer evenings: how far the greedy manager and the one with no security end under the balanced one | goal 116 stays hit: at least $1.0M each over six seasons | $10.01M and $2.63M. In the first season alone no security brings $166,000 against $146,000 | hit |
| 124 | E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | hit |
| 125 | E4. Today's fair on easy, five managers | no goal, so it always counts as hit | balanced: first season $1,109,000, six seasons $4.60M, ended 20.3%, loan paid by season six 85.1%, next fair 30.2%; cautious: first season $475,000, six seasons $2.43M, ended 39.5%, loan paid by season six 53.0%, next fair 12.0%; default settings: first season $575,000, six seasons $2.92M, ended 33.5%, loan paid by season six 61.5%, next fair 22.5%; greedy: first season $2,261,000, six seasons -$15.42M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $712,000, six seasons -$4.45M, ended 100.0%, loan paid by season six 2.5%, next fair 0.0% | hit |
| 126 | H1. Hard, today's fair, a price a quarter over the worth, first season against his own price | between $50,000 and $300,000 less | -$260,000, before $239,000. A quarter over his own price -$524,000, before $165,000 | hit |
| 127 | H2. The same at the run-down fair | no gain | -$248,000, before $124,000 | hit |
| 128 | H3. Hard: one 50 cent step over the worth, first season, run-down and today's fair | costs under $40,000 | it still earns $42,000 and $119,000 more than a price at the worth. The steeper number took $37,000 and $38,000 of that | hit |
| 129 | H4. Hard: 10%, a quarter and half over the worth, against his own price | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season -$8,000, -$248,000, -$881,000 and -$26,000, -$260,000, -$1,473,000; six seasons -$0.50M, -$4.05M, -$6.22M and -$1.97M, -$4.59M, -$8.04M | hit |
| 130 | H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run | no goal, so it always counts as hit | the run-down fair -$202,000, -$2.04M, 100.0%, before $155,000, -$1.70M, 100.0%; today's fair $257,000, -$12.76M, 100.0%, before $843,000, -$11.08M, 100.0% | hit |
| 131 | H6. Hard: runs that changed for managers whose price never passes the grace | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $875,000, $1.68M, 66.3%, before $912,000, $1.99M, 60.3% | hit |
| 132 | E5. Easy: the first season with no security against the balanced manager's, on the same seeds | at most $25,000 above it | $166,000 against $168,000 | hit |
| 133 | E6. The same over six seasons, and how often the lender ends the run | at least $2.0M under it, and ended more often | $2.65M under, ended 6.0% against 0.5% | hit |
| 134 | H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair | at least $5,000 less at both | -$8,000 and -$26,000, before $115,000 and $174,000 | hit |

- 114a is missed: a run that the lender ends keeps the seasons it had. On easy a manager who loses money every year is allowed another year to lose it in, so his six seasons come out lower. The first season, which every run plays, is in order for all ten (114c).
- 120 is missed: on standard the first payment is already missed in more than one run in eight, so hard could add hardly a run in a hundred. The lender ends a run only after a miss, so this and 117 cannot both hold: hard has to be felt in the money that pays the loan. A first miss does not end the run on any level.
- 122c is missed: a ride breaks once a day at most, and at the run-down fair most of the old ones break on most days on any level. A quarter less wear on the day puts many of those off to a later hour and prevents the rest. The share of the time that the ride sales and the score go by falls by the whole quarter (122b).

### The levels

#### The five managers on each level, the run-down fair

| manager | level | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % |
|---|---|---|---|---|---|---|---|---|---|---|
| balanced | easy | 146,000 | 87.5 | 7.7 | 7.8 | 17.59 | 0.4 | 0.5 | 97.9 | 95.6 |
| balanced | standard | 128,000 | 86.6 | 7.7 | 6.66 | 15.14 | 10 | 10 | 89.3 | 82.5 |
| balanced | hard | 90,000 | 79.2 | 7.9 | 4.68 | 11.12 | 23.4 | 23.6 | 73.2 | 39.2 |
| cautious | easy | 25,000 | 80 | 6.5 | 4.3 | 10.82 | 3.5 | 3.5 | 70 | 5.5 |
| cautious | standard | 12,000 | 78.5 | 6.5 | 3.11 | 7.83 | 28.5 | 29 | 62.5 | 0.5 |
| cautious | hard | -18,000 | 70 | 6.5 | 1.8 | 4.25 | 54.5 | 58.5 | 32 | 0 |
| default settings | easy | 198,000 | 88.5 | 6 | 2.55 | 4.15 | 13 | 19 | 50.5 | 0 |
| default settings | standard | 181,000 | 87.5 | 6 | 1.68 | 2.53 | 49.5 | 52 | 36 | 0 |
| default settings | hard | 136,000 | 82 | 6 | 0.79 | 1.03 | 83.5 | 85.5 | 12 | 0 |
| greedy | easy | 790,000 | 100 | 1.5 | -2.21 | -2.22 | 98.5 | 100 | 0 | 0 |
| greedy | standard | 532,000 | 98.5 | 3.5 | -1.4 | -1.4 | 100 | 100 | 0 | 0 |
| greedy | hard | -202,000 | 44 | 6 | -2.04 | -2.04 | 100 | 100 | 0 | 0 |
| no security | easy | 166,000 | 83.5 | 6 | 5.17 | 11.22 | 5.5 | 6 | 88 | 0 |
| no security | standard | -82,000 | 61 | 6 | 0.98 | 2.37 | 73 | 73 | 24 | 0 |
| no security | hard | -546,000 | 18 | 6.5 | -1.1 | -1.1 | 100 | 100 | 0 | 0 |

The game's rules and the loan, ten seasons. 1000 seeds for the balanced manager and 200 for the others. Net is before the loan payment, and a run the lender ends keeps the seasons it had. A payment put off by the storm clause is no miss. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.

#### The five managers on each level, today's fair

| manager | level | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % |
|---|---|---|---|---|---|---|---|---|---|---|
| balanced | easy | 1,109,000 | 96.1 | 6.6 | 4.6 | 8.41 | 9.1 | 20.3 | 85.1 | 30.2 |
| balanced | standard | 1,055,000 | 95.6 | 6.9 | 3.72 | 6.36 | 23.3 | 33.4 | 78.2 | 18.2 |
| balanced | hard | 875,000 | 92.2 | 7.4 | 1.68 | 2 | 51.7 | 66.3 | 49.6 | 1.1 |
| cautious | easy | 475,000 | 86 | 6.5 | 2.43 | 3.63 | 25 | 39.5 | 53 | 12 |
| cautious | standard | 440,000 | 86 | 6.5 | 1.7 | 2.39 | 46.5 | 58.5 | 47 | 6 |
| cautious | hard | 374,000 | 83.5 | 6.5 | 0.74 | 0.84 | 68.5 | 80 | 24 | 0 |
| default settings | easy | 575,000 | 89.5 | 6.5 | 2.92 | 3.77 | 18.5 | 33.5 | 61.5 | 22.5 |
| default settings | standard | 519,000 | 88 | 6.5 | 1.81 | 2.15 | 44.5 | 56.5 | 46.5 | 11 |
| default settings | hard | 400,000 | 83 | 6.5 | 0.36 | 0.2 | 77 | 88 | 20 | 0.5 |
| greedy | easy | 2,261,000 | 100 | 2.5 | -15.42 | -15.42 | 100 | 100 | 0 | 0 |
| greedy | standard | 1,881,000 | 100 | 2.5 | -9.81 | -9.81 | 100 | 100 | 0 | 0 |
| greedy | hard | 257,000 | 73.5 | 6.5 | -12.76 | -12.76 | 100 | 100 | 0 | 0 |
| no security | easy | 712,000 | 91 | 6.5 | -4.45 | -4.48 | 98.5 | 100 | 2.5 | 0 |
| no security | standard | 316,000 | 76.5 | 6.5 | -3.56 | -3.56 | 100 | 100 | 0.5 | 0 |
| no security | hard | -450,000 | 42 | 6.5 | -4.88 | -4.88 | 100 | 100 | 0 | 0 |

The game's rules and the loan, ten seasons. 1000 seeds for the balanced manager and 200 for the others. Net is before the loan payment, and a run the lender ends keeps the seasons it had. A payment put off by the storm clause is no miss. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.

#### Each part of a level by itself, the balanced manager

| fair | level | what acts | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % | more runs ended than on standard, points |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | hard | nothing (standard) | 128,000 | 86.6 | 7.7 | 6.66 | 15.14 | 10 | 10 | 89.3 | 82.5 | 0 |
| the run-down fair | hard | higher interest | 128,000 | 81.7 | 7.8 | 6.02 | 13.86 | 15.5 | 15.7 | 82.8 | 74.7 | 5.7 |
| the run-down fair | hard | more unrest | 127,000 | 86.3 | 7.7 | 6.58 | 14.84 | 10.1 | 10.1 | 89.1 | 77.9 | 0.1 |
| the run-down fair | hard | things that break hurt more | 100,000 | 84.4 | 7.7 | 5.53 | 13.04 | 15.6 | 15.7 | 83.1 | 58.7 | 5.7 |
| the run-down fair | hard | thin security costs more after closing | 121,000 | 86.2 | 7.7 | 6.52 | 14.87 | 10.5 | 10.5 | 88.9 | 82.1 | 0.5 |
| the run-down fair | hard | overcharging loses money | 128,000 | 86.6 | 7.7 | 6.66 | 15.14 | 10 | 10 | 89.3 | 82.5 | 0 |
| the run-down fair | hard | all of it | 90,000 | 79.2 | 7.9 | 4.68 | 11.12 | 23.4 | 23.6 | 73.2 | 39.2 | 13.6 |
| the run-down fair | easy | nothing (standard) | 128,000 | 86.6 | 7.7 | 6.66 | 15.14 | 10 | 10 | 89.3 | 82.5 | 0 |
| the run-down fair | easy | one more missed payment forgiven | 128,000 | 86.6 | 7.7 | 7.16 | 16.47 | 0.8 | 1 | 97.1 | 89.2 | -9 |
| the run-down fair | easy | fewer finds after closing | 136,000 | 87.1 | 7.7 | 6.8 | 15.44 | 9.2 | 9.2 | 90.2 | 83.8 | -0.8 |
| the run-down fair | easy | more room before overcharging counts | 128,000 | 86.6 | 7.7 | 6.66 | 15.14 | 10 | 10 | 89.3 | 82.5 | 0 |
| the run-down fair | easy | calmer evenings | 128,000 | 86.6 | 7.7 | 6.67 | 15.17 | 10 | 10 | 89.3 | 83 | 0 |
| the run-down fair | easy | fewer breakdowns | 138,000 | 87.3 | 7.7 | 7.24 | 16.23 | 7.7 | 7.7 | 91.5 | 88.8 | -2.3 |
| the run-down fair | easy | all of it | 146,000 | 87.5 | 7.7 | 7.8 | 17.59 | 0.4 | 0.5 | 97.9 | 95.6 | -9.5 |
| today's fair | hard | nothing (standard) | 1,055,000 | 95.6 | 6.9 | 3.72 | 6.36 | 23.3 | 33.4 | 78.2 | 18.2 | 0 |
| today's fair | hard | higher interest | 1,055,000 | 94.6 | 7 | 3.7 | 6.16 | 26.2 | 36.4 | 74.5 | 17 | 3 |
| today's fair | hard | more unrest | 1,012,000 | 95.4 | 7 | 3.22 | 5.14 | 28.3 | 40.4 | 72.6 | 12.7 | 7 |
| today's fair | hard | things that break hurt more | 994,000 | 94.6 | 7 | 2.74 | 4.17 | 33.3 | 45.2 | 69.4 | 7.6 | 11.8 |
| today's fair | hard | thin security costs more after closing | 1,040,000 | 95.4 | 6.9 | 3.63 | 6.12 | 24.1 | 35 | 77.3 | 17.6 | 1.6 |
| today's fair | hard | overcharging loses money | 991,000 | 94.5 | 7 | 3.19 | 5.14 | 29.3 | 41.9 | 73 | 14.6 | 8.5 |
| today's fair | hard | all of it | 875,000 | 92.2 | 7.4 | 1.68 | 2 | 51.7 | 66.3 | 49.6 | 1.1 | 32.9 |
| today's fair | easy | nothing (standard) | 1,055,000 | 95.6 | 6.9 | 3.72 | 6.36 | 23.3 | 33.4 | 78.2 | 18.2 | 0 |
| today's fair | easy | one more missed payment forgiven | 1,055,000 | 95.6 | 6.9 | 3.77 | 6.44 | 13.6 | 26.6 | 79.2 | 18.2 | -6.8 |
| today's fair | easy | fewer finds after closing | 1,070,000 | 95.8 | 6.8 | 3.84 | 6.64 | 21.6 | 31.3 | 79.4 | 19.7 | -2.1 |
| today's fair | easy | more room before overcharging counts | 1,055,000 | 95.6 | 6.9 | 3.73 | 6.36 | 23.3 | 33.4 | 78.2 | 18.2 | 0 |
| today's fair | easy | calmer evenings | 1,064,000 | 95.6 | 6.9 | 3.83 | 6.63 | 22.6 | 32.4 | 79.1 | 20 | -1 |
| today's fair | easy | fewer breakdowns | 1,084,000 | 95.8 | 6.8 | 4.33 | 7.75 | 18.1 | 26.6 | 82.9 | 25.8 | -6.8 |
| today's fair | easy | all of it | 1,109,000 | 96.1 | 6.6 | 4.6 | 8.41 | 9.1 | 20.3 | 85.1 | 30.2 | -13.1 |

1000 seeds. "Things that break" is three numbers: how often rides are down, how long a repair takes and what damage costs. The parts do not add up to the whole, because one bad season makes the next one harder to survive.

### Where a level is felt

#### What a careless plan costs on each level, first season

| fair | plan | level | season 1 net $ | against his own plan $ | visitors | nights with a find of 12 |
|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 147,000 | 0 | 584,000 | 0.5 |
| the run-down fair | his own | standard | 129,000 | 0 | 584,000 | 0.98 |
| the run-down fair | his own | hard | 91,000 | 0 | 584,000 | 1.39 |
| the run-down fair | half his night officers | easy | 202,000 | 55,000 | 584,000 | 2.24 |
| the run-down fair | half his night officers | standard | 147,000 | 18,000 | 583,000 | 4.01 |
| the run-down fair | half his night officers | hard | 10,000 | -81,000 | 582,000 | 5.42 |
| the run-down fair | no night officers | easy | 68,000 | -79,000 | 581,000 | 7.64 |
| the run-down fair | no night officers | standard | -137,000 | -266,000 | 578,000 | 10.21 |
| the run-down fair | no night officers | hard | -536,000 | -627,000 | 572,000 | 11.1 |
| the run-down fair | a price a quarter over the worth | easy | 330,000 | 183,000 | 516,000 | 0.26 |
| the run-down fair | a price a quarter over the worth | standard | 246,000 | 117,000 | 508,000 | 0.6 |
| the run-down fair | a price a quarter over the worth | hard | -157,000 | -248,000 | 469,000 | 0.69 |
| today's fair | his own | easy | 1,124,000 | 0 | 1,021,000 | 1.07 |
| today's fair | his own | standard | 1,074,000 | 0 | 1,021,000 | 1.96 |
| today's fair | his own | hard | 894,000 | 0 | 1,014,000 | 2.69 |
| today's fair | half his night officers | easy | 1,110,000 | -14,000 | 1,018,000 | 4.19 |
| today's fair | half his night officers | standard | 904,000 | -170,000 | 1,014,000 | 6.88 |
| today's fair | half his night officers | hard | 458,000 | -436,000 | 1,001,000 | 8.5 |
| today's fair | no night officers | easy | 612,000 | -512,000 | 1,002,000 | 10.05 |
| today's fair | no night officers | standard | 256,000 | -818,000 | 993,000 | 11.42 |
| today's fair | no night officers | hard | -458,000 | -1,352,000 | 971,000 | 11.74 |
| today's fair | a price a quarter over the worth | easy | 1,603,000 | 478,000 | 948,000 | 0.83 |
| today's fair | a price a quarter over the worth | standard | 1,562,000 | 488,000 | 948,000 | 1.54 |
| today's fair | a price a quarter over the worth | hard | 627,000 | -267,000 | 883,000 | 1.76 |

The balanced manager, 300 seeds.

#### What goes wrong on each level, first season

| fair | night officers | level | highest tension of a night | incidents in the evening | rides or buildings damaged overnight | paid for finds $ | list empty on Friday % | what the faults cost $ | points off for rides that are down | ride sales $ | satisfaction |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 7.5 | 0 | 0.19 | 7,000 | 80.3 | 15,000 | 2.48 | 1,052,000 | 58.3 |
| the run-down fair | his own | standard | 11.1 | 0 | 0.37 | 15,000 | 80.3 | 15,000 | 3.3 | 1,021,000 | 57.5 |
| the run-down fair | his own | hard | 22 | 0.01 | 0.52 | 27,000 | 66 | 20,000 | 4.62 | 954,000 | 56.1 |
| the run-down fair | half his night officers | easy | 18.3 | 0.03 | 0.82 | 34,000 | 79.7 | 16,000 | 2.48 | 1,050,000 | 58.2 |
| the run-down fair | half his night officers | standard | 25.8 | 0.13 | 1.58 | 66,000 | 79.3 | 17,000 | 3.3 | 1,018,000 | 57.3 |
| the run-down fair | half his night officers | hard | 42.7 | 0.7 | 2.37 | 125,000 | 66 | 22,000 | 4.62 | 946,000 | 55.6 |
| the run-down fair | no night officers | easy | 44.9 | 1.05 | 3.6 | 149,000 | 79.3 | 20,000 | 2.48 | 1,038,000 | 57.5 |
| the run-down fair | no night officers | standard | 54 | 2.04 | 5.78 | 239,000 | 78.7 | 23,000 | 3.3 | 996,000 | 56 |
| the run-down fair | no night officers | hard | 68.4 | 4.54 | 6.8 | 361,000 | 65 | 29,000 | 4.62 | 912,000 | 53.6 |
| today's fair | his own | easy | 23.3 | 0.01 | 0.43 | 16,000 | 95 | 10,000 | 2.07 | 3,385,000 | 71.8 |
| today's fair | his own | standard | 34.2 | 0.09 | 0.75 | 31,000 | 95 | 10,000 | 2.76 | 3,300,000 | 71 |
| today's fair | his own | hard | 54.3 | 0.38 | 1.05 | 55,000 | 90.3 | 16,000 | 3.86 | 3,124,000 | 69.9 |
| today's fair | half his night officers | easy | 42.3 | 0.8 | 1.65 | 70,000 | 95 | 12,000 | 2.07 | 3,360,000 | 71.4 |
| today's fair | half his night officers | standard | 53.5 | 1.6 | 3.14 | 131,000 | 95 | 14,000 | 2.76 | 3,253,000 | 70.3 |
| today's fair | half his night officers | hard | 70 | 3.4 | 4.29 | 226,000 | 90.3 | 22,000 | 3.86 | 3,037,000 | 68.6 |
| today's fair | no night officers | easy | 65.3 | 4.19 | 5.58 | 230,000 | 95 | 18,000 | 2.07 | 3,260,000 | 69.8 |
| today's fair | no night officers | standard | 72.9 | 6.01 | 7.25 | 300,000 | 95 | 20,000 | 2.76 | 3,123,000 | 68.4 |
| today's fair | no night officers | hard | 82.7 | 9.4 | 7.79 | 412,000 | 90 | 26,000 | 3.86 | 2,862,000 | 66.1 |

The runs of table 92. What the faults cost is the estimate of the fault list, with overnight damage in it and its repair bills left out.

#### The evenings and the rides on each level, first season

| fair | night officers | level | nights of 12 with a restless zone | nights of 12 with a tense zone | points off for rides that are down | hours that broken rides stood still |
|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 0.07 | 0 | 2.48 | 306 |
| the run-down fair | his own | standard | 0.26 | 0.03 | 3.3 | 354.9 |
| the run-down fair | his own | hard | 2.05 | 0.34 | 4.62 | 406.9 |
| the run-down fair | half his night officers | easy | 1.01 | 0.12 | 2.48 | 306 |
| the run-down fair | half his night officers | standard | 2.47 | 0.32 | 3.3 | 354.9 |
| the run-down fair | half his night officers | hard | 5.86 | 2.16 | 4.62 | 406.9 |
| the run-down fair | no night officers | easy | 6.57 | 1.92 | 2.48 | 305.9 |
| the run-down fair | no night officers | standard | 8.44 | 3.48 | 3.3 | 354.8 |
| the run-down fair | no night officers | hard | 10.2 | 6.53 | 4.62 | 406.6 |
| today's fair | his own | easy | 2.26 | 0.5 | 2.07 | not counted |
| today's fair | his own | standard | 4.24 | 1.56 | 2.76 | not counted |
| today's fair | his own | hard | 7.55 | 4.27 | 3.86 | not counted |
| today's fair | half his night officers | easy | 5.6 | 2.27 | 2.07 | not counted |
| today's fair | half his night officers | standard | 7.69 | 3.9 | 2.76 | not counted |
| today's fair | half his night officers | hard | 9.7 | 6.91 | 3.86 | not counted |
| today's fair | no night officers | easy | 9.7 | 5.85 | 2.07 | not counted |
| today's fair | no night officers | standard | 10.59 | 7.41 | 2.76 | not counted |
| today's fair | no night officers | hard | 11.27 | 9.53 | 3.86 | not counted |

The balanced manager, 300 seeds. Restless is a tension of 40 or more, tense 70 or more. A tense night is a restless one too. Rides stand still by the hour only at a fair that plays the ride lines, and there a ride breaks once a day at most, so those hours move by less than the level's number. The points follow the share of the time that rides are down.

### Overcharging on hard

#### Overcharging on hard, one admission price held for six seasons

| fair | how steeply guests stay home | admission | price $ | season 1 net $ | against his own $ | six seasons $M | against his own $M | lender ends it within six % |
|---|---|---|---|---|---|---|---|---|
| the run-down fair | before | his own | 10 | 90,000 | 0 | 4.68 | 0 | 23.4 |
| the run-down fair | before | what the fair is worth | 10 | 90,000 | 0 | 2.34 | -2.34 | 43.8 |
| the run-down fair | before | 50 cents over the worth | 10.5 | 169,000 | 79,000 | 3.97 | -0.7 | 22.7 |
| the run-down fair | before | 10% over the worth | 11 | 205,000 | 115,000 | 4.85 | 0.17 | 19.2 |
| the run-down fair | before | a quarter over the worth | 12.5 | 215,000 | 124,000 | 3.94 | -0.74 | 32.7 |
| the run-down fair | before | a quarter over his own | 12.5 | 215,000 | 124,000 | 3.94 | -0.74 | 32.7 |
| the run-down fair | before | half over the worth | 15 | -75,000 | -165,000 | 0.11 | -4.56 | 94.2 |
| the run-down fair | now | his own | 10 | 90,000 | 0 | 4.68 | 0 | 23.4 |
| the run-down fair | now | what the fair is worth | 10 | 90,000 | 0 | 2.34 | -2.34 | 43.8 |
| the run-down fair | now | 50 cents over the worth | 10.5 | 133,000 | 42,000 | 3.82 | -0.86 | 25.4 |
| the run-down fair | now | 10% over the worth | 11 | 83,000 | -8,000 | 4.18 | -0.5 | 29 |
| the run-down fair | now | a quarter over the worth | 12.5 | -158,000 | -248,000 | 0.62 | -4.05 | 83.7 |
| the run-down fair | now | a quarter over his own | 12.5 | -158,000 | -248,000 | 0.62 | -4.05 | 83.7 |
| the run-down fair | now | half over the worth | 15 | -791,000 | -881,000 | -1.54 | -6.22 | 100 |
| today's fair | before | his own | 13.5 | 912,000 | 0 | 1.99 | 0 | 46.6 |
| today's fair | before | what the fair is worth | 13 | 756,000 | -157,000 | 2.05 | 0.06 | 47.2 |
| today's fair | before | 50 cents over the worth | 13.5 | 912,000 | 0 | 1.99 | 0 | 46.6 |
| today's fair | before | 10% over the worth | 14.5 | 1,086,000 | 174,000 | 0.95 | -1.04 | 62.5 |
| today's fair | before | a quarter over the worth | 16 | 1,151,000 | 239,000 | -1.6 | -3.59 | 96.8 |
| today's fair | before | a quarter over his own | 17 | 1,077,000 | 165,000 | -3.18 | -5.17 | 100 |
| today's fair | before | half over the worth | 19.5 | 524,000 | -388,000 | -5.52 | -7.51 | 100 |
| today's fair | now | his own | 13.5 | 875,000 | 0 | 1.68 | 0 | 51.7 |
| today's fair | now | what the fair is worth | 13 | 756,000 | -119,000 | 2.05 | 0.37 | 47.2 |
| today's fair | now | 50 cents over the worth | 13.5 | 875,000 | 0 | 1.68 | 0 | 51.7 |
| today's fair | now | 10% over the worth | 14.5 | 849,000 | -26,000 | -0.29 | -1.97 | 83.5 |
| today's fair | now | a quarter over the worth | 16 | 614,000 | -260,000 | -2.91 | -4.59 | 100 |
| today's fair | now | a quarter over his own | 17 | 350,000 | -524,000 | -4.51 | -6.18 | 100 |
| today's fair | now | half over the worth | 19.5 | -599,000 | -1,473,000 | -6.36 | -8.04 | 100 |

The balanced manager on hard, 1000 seeds. "Before" is hard without its number for how steeply guests stay home, and "now" is hard as it is. Prices are in steps of 50 cents, as in the game, and every one but his own is held for good. A fair that improves is soon worth more than a price that is held, which costs money by itself over six seasons: the row for a price at the worth shows how much. At today's fair his own price is 50 cents over the worth.

#### What that number does to each manager on hard

| fair | manager | runs with a price past the grace | runs that changed | season 1 net $, before | now | six seasons $M, before | now | lender ends it within ten %, before | now | loan paid by season six %, before | now | next fair within ten %, before | now |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | balanced | 0 of 1000 | 0 of 1000 | 90,000 | 90,000 | 4.68 | 4.68 | 23.6 | 23.6 | 73.2 | 73.2 | 39.2 | 39.2 |
| the run-down fair | cautious | 0 of 200 | 0 of 200 | -18,000 | -18,000 | 1.8 | 1.8 | 58.5 | 58.5 | 32 | 32 | 0 | 0 |
| the run-down fair | default settings | 0 of 200 | 0 of 200 | 136,000 | 136,000 | 0.79 | 0.79 | 85.5 | 85.5 | 12 | 12 | 0 | 0 |
| the run-down fair | greedy | 200 of 200 | 200 of 200 | 155,000 | -202,000 | -1.7 | -2.04 | 100 | 100 | 0 | 0 | 0 | 0 |
| the run-down fair | no security | 0 of 200 | 0 of 200 | -546,000 | -546,000 | -1.1 | -1.1 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's fair | balanced | 1000 of 1000 | 1000 of 1000 | 912,000 | 875,000 | 1.99 | 1.68 | 60.3 | 66.3 | 53.8 | 49.6 | 2.2 | 1.1 |
| today's fair | cautious | 87 of 200 | 87 of 200 | 374,000 | 374,000 | 0.75 | 0.74 | 80.5 | 80 | 24 | 24 | 0 | 0 |
| today's fair | default settings | 40 of 200 | 40 of 200 | 400,000 | 400,000 | 0.36 | 0.36 | 88 | 88 | 20 | 20 | 0.5 | 0.5 |
| today's fair | greedy | 200 of 200 | 200 of 200 | 843,000 | 257,000 | -11.08 | -12.76 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's fair | no security | 200 of 200 | 200 of 200 | -411,000 | -450,000 | -4.79 | -4.88 | 100 | 100 | 0 | 0 | 0 | 0 |

Ten seasons, 1000 seeds for the balanced manager and 200 for the others. A run has changed when anything in any of its seasons differs in the last digit.

# Part 13. Addendum 13: theme days that pay their way, and managers with a calendar

One rule, `balance.calendar`, off in every older run and part of the game's rules. It gives seven of the nine theme cards other numbers, which are in `themes.now` in `src/tunables.ts`, and the managers in `BOTS` a calendar of their own, which is in `CALENDARS` in `src/bots.ts`. On hard `levels.hard.themes` is 0, so every card there is as it was. The reasons are in `design/balance/addendum-13-calendar.md`.

### The calendars

| day | balanced and no security | cautious | greedy |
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

The default settings have an empty one.

### The five managers before and now

| fair | manager | level | season 1 net $, before | now | six seasons $M, before | now | lender ends it within six %, before | now | within ten %, before | now | loan paid by season six %, before | now | next fair within ten %, before | now |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| run-down | balanced | easy | 146,000 | 179,000 | 7.8 | 8.48 | 0.4 | 0.2 | 0.5 | 0.2 | 97.9 | 98.6 | 95.6 | 98.7 |
| run-down | balanced | standard | 128,000 | 158,000 | 6.66 | 7.3 | 10 | 7 | 10 | 7 | 89.3 | 92.4 | 82.5 | 91 |
| run-down | balanced | hard | 90,000 | 96,000 | 4.68 | 4.65 | 23.4 | 22.3 | 23.6 | 22.8 | 73.2 | 72.9 | 39.2 | 58.8 |
| run-down | cautious | easy | 25,000 | 48,000 | 4.3 | 4.42 | 3.5 | 3 | 3.5 | 3 | 70 | 73.5 | 5.5 | 22.5 |
| run-down | cautious | standard | 12,000 | 35,000 | 3.11 | 3.34 | 28.5 | 22.5 | 29 | 24 | 62.5 | 66.5 | 0.5 | 4 |
| run-down | cautious | hard | -18,000 | -2,000 | 1.8 | 1.91 | 54.5 | 51.5 | 58.5 | 55 | 32 | 33.5 | 0 | 0 |
| run-down | default settings | easy | 198,000 | 198,000 | 2.55 | 2.55 | 13 | 13 | 19 | 19 | 50.5 | 50.5 | 0 | 0 |
| run-down | default settings | standard | 181,000 | 181,000 | 1.68 | 1.68 | 49.5 | 49.5 | 52 | 52 | 36 | 36 | 0 | 0 |
| run-down | default settings | hard | 136,000 | 136,000 | 0.79 | 0.79 | 83.5 | 83.5 | 85.5 | 85.5 | 12 | 12 | 0 | 0 |
| run-down | greedy | easy | 790,000 | 826,000 | -2.21 | -3.01 | 98.5 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| run-down | greedy | standard | 532,000 | 560,000 | -1.4 | -2.15 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| run-down | greedy | hard | -202,000 | -182,000 | -2.04 | -2.78 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| run-down | no security | easy | 166,000 | 83,000 | 5.17 | 4.31 | 5.5 | 9.5 | 6 | 10 | 88 | 78 | 0 | 0 |
| run-down | no security | standard | -82,000 | -147,000 | 0.98 | 0.47 | 73 | 81.5 | 73 | 82 | 24 | 15.5 | 0 | 0 |
| run-down | no security | hard | -546,000 | -686,000 | -1.1 | -1.42 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's | balanced | easy | 1,109,000 | 1,304,000 | 4.6 | 6.68 | 9.1 | 5 | 20.3 | 8 | 85.1 | 93 | 30.2 | 62.7 |
| today's | balanced | standard | 1,055,000 | 1,225,000 | 3.72 | 5.47 | 23.3 | 13.3 | 33.4 | 18.5 | 78.2 | 87.8 | 18.2 | 46.4 |
| today's | balanced | hard | 875,000 | 977,000 | 1.68 | 2.55 | 51.7 | 40.2 | 66.3 | 52.1 | 49.6 | 61.2 | 1.1 | 7.8 |
| today's | cautious | easy | 475,000 | 541,000 | 2.43 | 3.07 | 25 | 20 | 39.5 | 34.5 | 53 | 62.5 | 12 | 18.5 |
| today's | cautious | standard | 440,000 | 505,000 | 1.7 | 2.22 | 46.5 | 40 | 58.5 | 49.5 | 47 | 53 | 6 | 13 |
| today's | cautious | hard | 374,000 | 426,000 | 0.74 | 1.19 | 68.5 | 60.5 | 80 | 75 | 24 | 32.5 | 0 | 2 |
| today's | default settings | easy | 575,000 | 575,000 | 2.92 | 2.92 | 18.5 | 18.5 | 33.5 | 33.5 | 61.5 | 61.5 | 22.5 | 22.5 |
| today's | default settings | standard | 519,000 | 519,000 | 1.81 | 1.81 | 44.5 | 44.5 | 56.5 | 56.5 | 46.5 | 46.5 | 11 | 11 |
| today's | default settings | hard | 400,000 | 400,000 | 0.36 | 0.36 | 77 | 77 | 88 | 88 | 20 | 20 | 0.5 | 0.5 |
| today's | greedy | easy | 2,261,000 | 2,417,000 | -15.42 | -17.46 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's | greedy | standard | 1,881,000 | 2,003,000 | -9.81 | -11.52 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's | greedy | hard | 257,000 | 411,000 | -12.76 | -13.69 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's | no security | easy | 712,000 | 693,000 | -4.45 | -4.63 | 98.5 | 97.5 | 100 | 100 | 2.5 | 1.5 | 0 | 0 |
| today's | no security | standard | 316,000 | 224,000 | -3.56 | -3.77 | 100 | 100 | 100 | 100 | 0.5 | 0.5 | 0 | 0 |
| today's | no security | hard | -450,000 | -676,000 | -4.88 | -4.83 | 100 | 100 | 100 | 100 | 0 | 0 | 0 | 0 |

### Targets 135 to 143

| id | target | goal | measured | result |
|---|---|---|---|---|
| 135 | A1. Easy and standard: each of the nine cards on the Monday, first season against no theme | at least level, within $2,000, for all nine at both fairs | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,100; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,400; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,300 | hit |
| 136 | A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it | nothing changes, so a theme day there costs what it did | 0 of 80 runs changed. the run-down fair: Family Discount Day -$31,000 to Cause Day -$1,000; today's fair: Family Discount Day -$62,200 to Kids Day $15,700 | hit |
| 137a | A3. The same card on the second Saturday against the Monday, easy and standard, both fairs | earns less, for every card | 36 of 36 | hit |
| 137b | A3. The best twelve themed days found against the best six, standard | no more money in the first season | the run-down fair -$8,600 against $2,600; today's fair $47,000 against $59,000 | hit |
| 137c | A3. Extra guests of the second run of a card against a first run on the same day | fewer, for every card | 59.7% to 69.6% | hit |
| 137d | A3. The most that any card earns on the Monday, standard | at most $60,000 at either fair | the run-down fair: Family Discount Day $2,100; today's fair: Kids Day $22,300 | hit |
| 138 | A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it | nothing changes | 0 of 240 runs changed | hit |
| 139 | B1. The balanced manager with his calendar against none, first season, easy and standard | more money, and guests no less satisfied | the run-down fair on easy $179,000 against $146,000, satisfaction 59.6 against 58.3; the run-down fair on standard $158,000 against $128,000, satisfaction 58.7 against 57.5; today's fair on easy $1,304,000 against $1,109,000, satisfaction 73.1 against 71.8; today's fair on standard $1,225,000 against $1,055,000, satisfaction 72.3 against 71.0 | hit |
| 140 | B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run | none of them worse | the run-down fair on easy $8.48M against $7.80M, name 94.7% against 91.8%, visitors 895,218 against 829,792, ended 0.2% against 0.4%; the run-down fair on standard $7.30M against $6.66M, name 92.4% against 89.7%, visitors 874,153 against 813,133, ended 7.0% against 10.0%; today's fair on easy $6.68M against $4.60M, name 101.3% against 99.5%, visitors 1,023,408 against 978,161, ended 5.0% against 9.1%; today's fair on standard $5.47M against $3.72M, name 100.2% against 98.8%, visitors 1,010,841 against 971,542, ended 13.3% against 23.3% | hit |
| 141 | B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs | nothing changes | 0 of 1,200 runs changed | hit |
| 142 | B4. With the calendars: how often the lender ends the balanced manager's run on hard, run-down fair, ten seasons | 20% to 30%, about one run in four | 22.8% | hit |
| 143a | B4. Easy: what his calendar adds to the balanced manager's first season, the run-down fair | moves it by at most $100,000 | $33,000 | hit |
| 143b | B4. Easy: what his calendar adds to the balanced manager's first season, today's fair | moves it by at most $100,000 | $196,000 | missed |

### The goals of Addendum 12 again

Each of them with the calendar rule on, beside what it was. The old rows stay as they are.

| id | old id | goal | before | now | before | now |
|---|---|---|---|---|---|---|
| 144 | 113 | nothing changes | 0 of 200 seeds changed | 0 of 200 seeds changed | hit | hit |
| 145 | 114a | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$2.21M, -$1.40M, -$2.04M; greedy at today's fair -$15.42M, -$9.81M, -$12.76M; no security at today's fair -$4.45M, -$3.56M, -$4.88M | 7 of 10. Not for greedy at the run-down fair -$3.01M, -$2.15M, -$2.78M; greedy at today's fair -$17.46M, -$11.52M, -$13.69M; no security at today's fair -$4.63M, -$3.77M, -$4.83M | missed | missed |
| 146 | 114b | does not fall from level to level for any of the ten | 10 of 10 | 10 of 10 | hit | hit |
| 147 | 114c | falls from level to level for all ten | 10 of 10 | 10 of 10 | hit | hit |
| 148 | 115a | at most half as often as on standard | 0.5% against 10.0% | 0.2% against 7.0% | hit | hit |
| 149 | 115b | at most two thirds as often | 19.0% against 52.0% | 19.0% against 52.0% | hit | hit |
| 150 | 116 | both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended | -$2.21M and $5.17M against $7.80M; ended 100.0% and 6.0% against 0.5% | -$3.01M and $4.31M against $8.48M; ended 100.0% and 10.0% against 0.2% | hit | hit |
| 151 | 117 | two to four times as often as on standard, and in at most 35% of runs | 23.6% against 10.0%, 2.4 times | 22.8% against 7.0%, 3.3 times | hit | hit |
| 152 | 118a | in at least 40% of runs | 73.2% | 72.9% | hit | hit |
| 153 | 118b | in at least a third as many runs as on standard | 39.2% against 82.5% | 58.8% against 91.0% | hit | hit |
| 154 | 119 | none over half | interest 41.9%, unrest 0.7%, things that break 41.9%, after closing 3.7%, overcharging 0.0% | interest 27.2%, unrest 5.7%, things that break 29.7%, after closing 5.1%, overcharging 0.0% | hit | hit |
| 155 | 120 | in at least 85% of runs | 79.2%, on standard 86.6%. The first season brings $90,000 against $128,000 | 79.3%, on standard 87.6%. The first season brings $96,000 against $158,000 | missed | missed |
| 156 | 121 | no goal, so it always counts as hit | first season $1,109,000, $1,055,000, $875,000; six seasons $4.60M, $3.72M, $1.68M; ended 20.3%, 33.4%, 66.3%; loan paid by season six 85.1%, 78.2%, 49.6%; next fair 30.2%, 18.2%, 1.1% | first season $1,304,000, $1,225,000, $977,000; six seasons $6.68M, $5.47M, $2.55M; ended 8.0%, 18.5%, 52.1%; loan paid by season six 93.0%, 87.8%, 61.2%; next fair 62.7%, 46.4%, 7.8% | hit | hit |
| 157 | 122a | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 0.26 to 0.07, tense 0.03 to 0.00; the run-down fair, half: restless 2.47 to 1.01, tense 0.32 to 0.12; today's fair, his own officers: restless 4.24 to 2.26, tense 1.56 to 0.50; today's fair, half: restless 7.69 to 5.60, tense 3.90 to 2.27 | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | hit | missed |
| 158 | 122b | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | 25.0% and 25.0% | hit | hit |
| 159 | 122c | the same share, within 5 points | 13.8%, 355 hours to 306 | 13.8%, 355 hours to 306 | missed | missed |
| 160 | 123 | goal 116 stays hit: at least $1.0M each over six seasons | $10.01M and $2.63M. In the first season alone no security brings $166,000 against $146,000 | $11.49M and $4.17M. In the first season alone no security brings $83,000 against $179,000 | hit | hit |
| 161 | 124 | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | 4 of 4 hit, 114a 7 of 10 | hit | hit |
| 162 | 125 | no goal, so it always counts as hit | balanced: first season $1,109,000, six seasons $4.60M, ended 20.3%, loan paid by season six 85.1%, next fair 30.2%; cautious: first season $475,000, six seasons $2.43M, ended 39.5%, loan paid by season six 53.0%, next fair 12.0%; default settings: first season $575,000, six seasons $2.92M, ended 33.5%, loan paid by season six 61.5%, next fair 22.5%; greedy: first season $2,261,000, six seasons -$15.42M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $712,000, six seasons -$4.45M, ended 100.0%, loan paid by season six 2.5%, next fair 0.0% | balanced: first season $1,304,000, six seasons $6.68M, ended 8.0%, loan paid by season six 93.0%, next fair 62.7%; cautious: first season $541,000, six seasons $3.07M, ended 34.5%, loan paid by season six 62.5%, next fair 18.5%; default settings: first season $575,000, six seasons $2.92M, ended 33.5%, loan paid by season six 61.5%, next fair 22.5%; greedy: first season $2,417,000, six seasons -$17.46M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $693,000, six seasons -$4.63M, ended 100.0%, loan paid by season six 1.5%, next fair 0.0% | hit | hit |
| 163 | 126 | between $50,000 and $300,000 less | -$260,000, before $239,000. A quarter over his own price -$524,000, before $165,000 | -$207,000, before $288,000. A quarter over his own price -$463,000, before $228,000 | hit | hit |
| 164 | 127 | no gain | -$248,000, before $124,000 | -$240,000, before $137,000 | hit | hit |
| 165 | 128 | costs under $40,000 | it still earns $42,000 and $119,000 more than a price at the worth. The steeper number took $37,000 and $38,000 of that | it still earns $48,000 and $127,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | hit | hit |
| 166 | 129 | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season -$8,000, -$248,000, -$881,000 and -$26,000, -$260,000, -$1,473,000; six seasons -$0.50M, -$4.05M, -$6.22M and -$1.97M, -$4.59M, -$8.04M | first season $0, -$240,000, -$883,000 and $0, -$207,000, -$1,424,000; six seasons -$0.12M, -$3.47M, -$6.13M and -$1.66M, -$4.98M, -$8.96M | hit | hit |
| 167 | 130 | no goal, so it always counts as hit | the run-down fair -$202,000, -$2.04M, 100.0%, before $155,000, -$1.70M, 100.0%; today's fair $257,000, -$12.76M, 100.0%, before $843,000, -$11.08M, 100.0% | the run-down fair -$182,000, -$2.78M, 100.0%, before $172,000, -$2.48M, 100.0%; today's fair $411,000, -$13.69M, 100.0%, before $991,000, -$12.47M, 100.0% | hit | hit |
| 168 | 131 | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $875,000, $1.68M, 66.3%, before $912,000, $1.99M, 60.3% | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $977,000, $2.55M, 52.1%, before $1,013,000, $2.86M, 47.7% | hit | hit |
| 169 | 132 | at most $25,000 above it | $166,000 against $168,000 | $83,000 against $200,000 | hit | hit |
| 170 | 133 | at least $2.0M under it, and ended more often | $2.65M under, ended 6.0% against 0.5% | $4.21M under, ended 10.0% against 0.0% | hit | hit |
| 171 | 134 | at least $5,000 less at both | -$8,000 and -$26,000, before $115,000 and $174,000 | $0 and $0, before $124,000 and $194,000 | hit | missed |

35 of the 41 checks of this part hit.

- 143b is missed: most of it is the two food deal days, which bring a full fair more guests and cost it nothing. With the themes and the shows and no deal day it is about $70,000.
- 145 is missed: the reason of 114a, the same three managers.
- 155 is missed: the reason of 120. The calendar brings $6,000 more in a first season on hard, which is not enough to change it.
- 157 is missed: at today's fair with half the officers the shows and the busier Monday add evenings that are restless on any level, so easy takes 18% off them and not 20%. The other seven of the eight numbers are over a fifth.
- 159 is missed: the reason of 122c.
- 171 is missed: with the calendars a tenth over the worth comes out level on hard, where it lost $8,000 and $26,000 without them. `levels.hard.stayHome` at 2.9 and not 2.8 would bring the loss back at both fairs.

### The cards

#### The numbers of the nine cards before and now, on easy and standard

| card | cost to put on $, before | now | most extra guests %, before | now | off the average ticket %, before | now |
|---|---|---|---|---|---|---|
| Family Discount Day | 3,000 | 3,000 | 11 | 11 | 17.6 | 6.3 |
| Senior Day | 0 | 0 | 10.3 | 20.6 | 10.5 | 10.5 |
| Kids Day | 6,000 | 1,000 | 0.9 and 5.5 | 0.9 and 5.5 | 0.8 | 0.8 |
| College Student Day | 3,000 | 3,000 | 6.6 | 6.6 | 4.9 | 4.9 |
| Veterans and Military Day | 5,000 | 2,000 | 4.3 | 4.3 | 4.3 | 3 |
| Charity Drive Day | 3,000 | 3,000 | 11.7 | 11.7 | 12.5 | 8.6 |
| Free Morning | 0 | 0 | 7 | 7 | 35 | 23 |
| Sensory Friendly Morning | 2,500 | 2,500 | 0.3 | 0.3 | 0 | 0 |
| Cause Day | 1,000 | 1,000 | 0 | 0.3 | 0 | 0 |

Hard keeps the numbers of before. Two numbers of guests are the run-down fair and today's: Kids Day draws by the rides for small children. For Free Morning the last two columns are the share of guests before noon who get in free.

#### Each card alone on the Monday: the first season against no theme

| fair | level | card | before $ | now $ |
|---|---|---|---|---|
| the run-down fair | easy | Family Discount Day | -29,500 | 2,300 |
| the run-down fair | easy | Senior Day | -23,700 | 600 |
| the run-down fair | easy | Kids Day | -6,000 | -1,000 |
| the run-down fair | easy | College Student Day | -1,000 | -1,000 |
| the run-down fair | easy | Veterans and Military Day | -6,200 | 100 |
| the run-down fair | easy | Charity Drive Day | -9,000 | 1,400 |
| the run-down fair | easy | Free Morning | -11,900 | 700 |
| the run-down fair | easy | Sensory Friendly Morning | -1,600 | -1,600 |
| the run-down fair | easy | Cause Day | -1,000 | 0 |
| the run-down fair | standard | Family Discount Day | -29,800 | 2,100 |
| the run-down fair | standard | Senior Day | -23,900 | 0 |
| the run-down fair | standard | Kids Day | -6,000 | -1,000 |
| the run-down fair | standard | College Student Day | -1,400 | -1,400 |
| the run-down fair | standard | Veterans and Military Day | -6,300 | 0 |
| the run-down fair | standard | Charity Drive Day | -9,600 | 800 |
| the run-down fair | standard | Free Morning | -11,900 | 700 |
| the run-down fair | standard | Sensory Friendly Morning | -1,600 | -1,600 |
| the run-down fair | standard | Cause Day | -1,000 | 0 |
| the run-down fair | hard | Family Discount Day | -31,000 | -31,000 |
| the run-down fair | hard | Senior Day | -24,600 | -24,600 |
| the run-down fair | hard | Kids Day | -6,200 | -6,200 |
| the run-down fair | hard | College Student Day | -3,000 | -3,000 |
| the run-down fair | hard | Veterans and Military Day | -6,600 | -6,600 |
| the run-down fair | hard | Charity Drive Day | -11,400 | -11,400 |
| the run-down fair | hard | Free Morning | -11,700 | -11,700 |
| the run-down fair | hard | Sensory Friendly Morning | -1,700 | -1,700 |
| the run-down fair | hard | Cause Day | -1,000 | -1,000 |
| today's fair | easy | Family Discount Day | -61,100 | 10,800 |
| today's fair | easy | Senior Day | -52,600 | 6,400 |
| today's fair | easy | Kids Day | 17,400 | 22,400 |
| today's fair | easy | College Student Day | 3,900 | 3,900 |
| today's fair | easy | Veterans and Military Day | -6,300 | 4,100 |
| today's fair | easy | Charity Drive Day | -14,000 | 9,500 |
| today's fair | easy | Free Morning | -22,500 | 6,000 |
| today's fair | easy | Sensory Friendly Morning | -400 | -400 |
| today's fair | easy | Cause Day | -1,000 | 1,300 |
| today's fair | standard | Family Discount Day | -61,400 | 10,400 |
| today's fair | standard | Senior Day | -52,500 | 6,000 |
| today's fair | standard | Kids Day | 17,300 | 22,300 |
| today's fair | standard | College Student Day | 4,300 | 4,300 |
| today's fair | standard | Veterans and Military Day | -5,500 | 5,000 |
| today's fair | standard | Charity Drive Day | -14,200 | 9,200 |
| today's fair | standard | Free Morning | -22,300 | 6,300 |
| today's fair | standard | Sensory Friendly Morning | -400 | -400 |
| today's fair | standard | Cause Day | -1,000 | 1,400 |
| today's fair | hard | Family Discount Day | -62,200 | -62,200 |
| today's fair | hard | Senior Day | -53,200 | -53,200 |
| today's fair | hard | Kids Day | 15,700 | 15,700 |
| today's fair | hard | College Student Day | -3,000 | -3,000 |
| today's fair | hard | Veterans and Military Day | -6,200 | -6,200 |
| today's fair | hard | Charity Drive Day | -21,500 | -21,500 |
| today's fair | hard | Free Morning | -21,600 | -21,600 |
| today's fair | hard | Sensory Friendly Morning | -500 | -500 |
| today's fair | hard | Cause Day | -1,000 | -1,000 |

The balanced manager with nothing else on his calendar, 1000 seeds.

#### Each card on every weekday and on the second Saturday: the first season against no theme, in dollars

| fair | level | card | Wed 1 | Thu 2 | Fri 3 | Mon 6 | Tue 7 | Wed 8 | Thu 9 | Fri 10 | Sat 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | easy | Family Discount Day | 100 | 1,720 | -3,420 | 2,530 | 2,310 | 2,060 | 2,230 | -3,000 | -11,720 |
| the run-down fair | easy | Senior Day | -1,230 | 470 | -7,220 | 490 | 880 | -720 | 640 | -6,550 | -15,970 |
| the run-down fair | easy | Kids Day | -1,050 | -970 | -1,530 | -960 | -960 | -1,000 | -970 | -1,510 | -2,260 |
| the run-down fair | easy | College Student Day | -1,890 | -1,260 | -4,020 | -940 | -880 | -1,150 | -1,040 | -3,700 | -8,050 |
| the run-down fair | easy | Veterans and Military Day | -720 | -50 | -1,730 | 260 | 90 | 10 | 40 | -1,560 | -4,140 |
| the run-down fair | easy | Charity Drive Day | -630 | 960 | -4,350 | 1,500 | 1,440 | 1,060 | 1,280 | -3,750 | -11,270 |
| the run-down fair | easy | Free Morning | 80 | 500 | -3,520 | 800 | 970 | 150 | 670 | -3,300 | -7,960 |
| the run-down fair | easy | Sensory Friendly Morning | -1,890 | -1,570 | -1,630 | -1,580 | -1,580 | -1,600 | -1,580 | -1,620 | -1,700 |
| the run-down fair | easy | Cause Day | -340 | -10 | -20 | 0 | 0 | -20 | -10 | 10 | -30 |
| the run-down fair | standard | Family Discount Day | -310 | 1,540 | -3,730 | 1,990 | 2,000 | 1,610 | 2,000 | -3,090 | -11,500 |
| the run-down fair | standard | Senior Day | -1,510 | 30 | -7,810 | 30 | 330 | -1,780 | 40 | -6,690 | -16,100 |
| the run-down fair | standard | Kids Day | -1,060 | -1,030 | -1,600 | -980 | -970 | -1,050 | -1,040 | -1,510 | -2,250 |
| the run-down fair | standard | College Student Day | -2,020 | -1,170 | -4,510 | -1,150 | -1,370 | -1,580 | -1,100 | -3,850 | -8,010 |
| the run-down fair | standard | Veterans and Military Day | -900 | -20 | -1,930 | -60 | -30 | -330 | 0 | -1,680 | -4,110 |
| the run-down fair | standard | Charity Drive Day | -1,070 | 440 | -4,880 | 1,000 | 830 | 440 | 900 | -4,040 | -11,330 |
| the run-down fair | standard | Free Morning | -50 | 550 | -3,520 | 780 | 670 | -70 | 520 | -3,390 | -8,120 |
| the run-down fair | standard | Sensory Friendly Morning | -1,890 | -1,570 | -1,620 | -1,580 | -1,580 | -1,600 | -1,600 | -1,610 | -1,690 |
| the run-down fair | standard | Cause Day | -340 | -10 | -20 | -10 | 0 | -20 | -20 | 10 | -30 |
| today's fair | easy | Family Discount Day | 6,070 | 9,680 | 5,680 | 9,900 | 10,090 | 9,450 | 10,000 | 6,920 | -39,220 |
| today's fair | easy | Senior Day | -500 | 1,060 | -3,900 | 5,070 | 2,250 | 1,360 | 2,030 | -1,060 | -68,930 |
| today's fair | easy | Kids Day | 16,770 | 21,990 | 24,150 | 21,730 | 22,360 | 22,030 | 22,230 | 25,190 | 5,910 |
| today's fair | easy | College Student Day | 2,090 | 3,160 | -1,070 | 3,520 | 4,240 | 3,690 | 3,530 | 920 | -29,640 |
| today's fair | easy | Veterans and Military Day | 1,940 | 3,990 | 1,370 | 3,910 | 4,140 | 3,340 | 3,570 | 1,840 | -16,320 |
| today's fair | easy | Charity Drive Day | 5,580 | 8,450 | 1,760 | 9,120 | 9,770 | 8,380 | 8,790 | 3,730 | -50,830 |
| today's fair | easy | Free Morning | 2,920 | 4,120 | -2,040 | 5,960 | 4,340 | 4,090 | 3,870 | -1,310 | -29,490 |
| today's fair | easy | Sensory Friendly Morning | -900 | -470 | -360 | -400 | -420 | -430 | -410 | -330 | -2,010 |
| today's fair | easy | Cause Day | 850 | 1,270 | 1,560 | 900 | 1,400 | 1,390 | 1,400 | 1,630 | 210 |
| today's fair | standard | Family Discount Day | 6,190 | 9,730 | 5,390 | 10,410 | 10,000 | 8,920 | 10,320 | 5,460 | -41,040 |
| today's fair | standard | Senior Day | -890 | -2,160 | -4,320 | 5,130 | 1,060 | -90 | -1,110 | -5,120 | -70,500 |
| today's fair | standard | Kids Day | 16,750 | 22,180 | 23,770 | 22,470 | 22,350 | 21,980 | 22,600 | 25,200 | 4,310 |
| today's fair | standard | College Student Day | 2,130 | 870 | -1,320 | 4,600 | 3,880 | 2,310 | 1,150 | -360 | -30,470 |
| today's fair | standard | Veterans and Military Day | 2,000 | 4,190 | 2,210 | 5,160 | 3,480 | 4,520 | 4,020 | 2,550 | -16,670 |
| today's fair | standard | Charity Drive Day | 5,450 | 6,350 | 1,260 | 9,300 | 8,260 | 6,020 | 6,060 | 2,780 | -50,520 |
| today's fair | standard | Free Morning | 3,060 | 4,180 | -1,070 | 6,190 | 4,480 | 4,880 | 4,730 | -1,240 | -29,760 |
| today's fair | standard | Sensory Friendly Morning | -880 | -420 | -360 | -410 | -410 | -430 | -530 | -320 | -1,990 |
| today's fair | standard | Cause Day | 800 | 1,380 | 1,550 | 1,380 | 1,410 | 1,380 | 1,300 | 1,620 | 210 |

300 seeds. The Monday is the one the goals are measured on: over the two fairs no weekday is clearly better for any card but Kids Day, which earns a little more on a Friday at today's fair.

#### The same card on the Monday and again on the Tuesday, on standard

| fair | card | extra guests on the Tuesday, first run | second run | second against first % |
|---|---|---|---|---|
| the run-down fair | Family Discount Day | 4,384 | 2,624 | 59.9 |
| the run-down fair | Senior Day | 8,241 | 4,922 | 59.7 |
| the run-down fair | Kids Day | 373 | 224 | 60 |
| the run-down fair | College Student Day | 2,648 | 1,589 | 60 |
| the run-down fair | Veterans and Military Day | 1,708 | 1,024 | 59.9 |
| the run-down fair | Charity Drive Day | 4,662 | 2,790 | 59.8 |
| the run-down fair | Free Morning | 3,703 | 2,569 | 69.4 |
| the run-down fair | Sensory Friendly Morning | 133 | 80 | 60 |
| the run-down fair | Cause Day | 120 | 72 | 60 |
| today's fair | Family Discount Day | 7,316 | 4,378 | 59.9 |
| today's fair | Senior Day | 13,763 | 8,220 | 59.7 |
| today's fair | Kids Day | 3,619 | 2,169 | 59.9 |
| today's fair | College Student Day | 4,433 | 2,660 | 60 |
| today's fair | Veterans and Military Day | 2,856 | 1,712 | 60 |
| today's fair | Charity Drive Day | 7,789 | 4,661 | 59.8 |
| today's fair | Free Morning | 6,238 | 4,343 | 69.6 |
| today's fair | Sensory Friendly Morning | 223 | 134 | 60 |
| today's fair | Cause Day | 200 | 120 | 60 |

300 seeds.

#### The calendar that earns the most with one card, two cards and so on up to twelve, on standard

| fair | cards | first season against no theme $ | calendar |
|---|---|---|---|
| the run-down fair | 1 | 2,000 | Thu 9 Family Discount Day |
| the run-down fair | 2 | 2,500 | Thu 2 Charity Drive Day, Thu 9 Family Discount Day |
| the run-down fair | 3 | 3,100 | Thu 2 Charity Drive Day, Tue 7 Free Morning, Thu 9 Family Discount Day |
| the run-down fair | 4 | 3,000 | Thu 2 Charity Drive Day, Mon 6 Senior Day, Tue 7 Free Morning, Thu 9 Family Discount Day |
| the run-down fair | 5 | 3,000 | Thu 2 Charity Drive Day, Mon 6 Senior Day, Tue 7 Free Morning, Thu 9 Family Discount Day, Fri 10 Cause Day |
| the run-down fair | 6 | 2,600 | Thu 2 Charity Drive Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day |
| the run-down fair | 7 | 700 | Thu 2 Charity Drive Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sun 12 Cause Day |
| the run-down fair | 8 | -1,200 | Thu 2 Charity Drive Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sat 11 Cause Day, Sun 12 Cause Day |
| the run-down fair | 9 | -3,100 | Thu 2 Charity Drive Day, Sun 5 Cause Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sat 11 Cause Day, Sun 12 Cause Day |
| the run-down fair | 10 | -4,900 | Thu 2 Charity Drive Day, Fri 3 Cause Day, Sun 5 Cause Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sat 11 Cause Day, Sun 12 Cause Day |
| the run-down fair | 11 | -6,700 | Thu 2 Charity Drive Day, Fri 3 Cause Day, Sat 4 Cause Day, Sun 5 Cause Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sat 11 Cause Day, Sun 12 Cause Day |
| the run-down fair | 12 | -8,600 | Wed 1 Kids Day, Thu 2 Charity Drive Day, Fri 3 Cause Day, Sat 4 Cause Day, Sun 5 Cause Day, Mon 6 Senior Day, Tue 7 Free Morning, Wed 8 Veterans and Military Day, Thu 9 Family Discount Day, Fri 10 Cause Day, Sat 11 Cause Day, Sun 12 Cause Day |
| today's fair | 1 | 25,200 | Fri 10 Kids Day |
| today's fair | 2 | 35,000 | Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 3 | 45,000 | Mon 6 Family Discount Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 4 | 50,900 | Thu 2 Charity Drive Day, Mon 6 Family Discount Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 5 | 55,400 | Thu 2 Charity Drive Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 6 | 59,000 | Thu 2 Charity Drive Day, Fri 3 Kids Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 7 | 58,700 | Thu 2 Charity Drive Day, Fri 3 Kids Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 8 | 57,200 | Thu 2 Charity Drive Day, Fri 3 Kids Day, Sun 5 Cause Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 9 | 55,200 | Wed 1 College Student Day, Thu 2 Charity Drive Day, Fri 3 Kids Day, Sun 5 Cause Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 10 | 53,100 | Wed 1 College Student Day, Thu 2 Charity Drive Day, Fri 3 Kids Day, Sun 5 Cause Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Wed 8 Cause Day, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sun 12 Kids Day |
| today's fair | 11 | 50,300 | Wed 1 College Student Day, Thu 2 Charity Drive Day, Fri 3 Kids Day, Sun 5 Cause Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Wed 8 Cause Day, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sat 11 Cause Day, Sun 12 Kids Day |
| today's fair | 12 | 47,000 | Wed 1 College Student Day, Thu 2 Charity Drive Day, Fri 3 Kids Day, Sat 4 Cause Day, Sun 5 Cause Day, Mon 6 Family Discount Day, Tue 7 Free Morning, Wed 8 Cause Day, Thu 9 Veterans and Military Day, Fri 10 Kids Day, Sat 11 Cause Day, Sun 12 Kids Day |

Each row adds one card to the row above it where it earns the most, looked for on 24 seeds and measured on 300. A card can be used more than once.

#### Each card alone on the Monday of every season: six seasons against no theme, on standard

| fair | card | six seasons $, before | now | the fair's name after them, points, before | now |
|---|---|---|---|---|---|
| the run-down fair | Family Discount Day | -572,000 | -67,000 | -0.43 | 0.09 |
| the run-down fair | Senior Day | -453,000 | -176,000 | -0.24 | 0.15 |
| the run-down fair | Kids Day | -39,000 | 34,000 | 0.05 | 0.16 |
| the run-down fair | College Student Day | -64,000 | -64,000 | 0.04 | 0.04 |
| the run-down fair | Veterans and Military Day | -13,000 | 32,000 | 0.26 | 0.33 |
| the run-down fair | Charity Drive Day | -218,000 | -45,000 | 0 | 0.19 |
| the run-down fair | Free Morning | -225,000 | -42,000 | -0.02 | 0.16 |
| the run-down fair | Sensory Friendly Morning | 22,000 | 22,000 | 0.16 | 0.16 |
| the run-down fair | Cause Day | 15,000 | 16,000 | 0.07 | 0.09 |
| today's fair | Family Discount Day | -287,000 | 126,000 | 0.07 | 0.12 |
| today's fair | Senior Day | -198,000 | 145,000 | 0.1 | 0.18 |
| today's fair | Kids Day | 154,000 | 175,000 | 0.11 | 0.11 |
| today's fair | College Student Day | 75,000 | 75,000 | 0.05 | 0.05 |
| today's fair | Veterans and Military Day | 115,000 | 165,000 | 0.22 | 0.22 |
| today's fair | Charity Drive Day | 40,000 | 156,000 | 0.15 | 0.17 |
| today's fair | Free Morning | -17,000 | 139,000 | 0.12 | 0.14 |
| today's fair | Sensory Friendly Morning | 54,000 | 54,000 | 0.08 | 0.08 |
| today's fair | Cause Day | 20,000 | 32,000 | 0.03 | 0.04 |

The balanced manager, 200 seeds.

### The balanced manager's calendar

#### Calendars for the balanced manager

| fair | level | calendar | seeds | season 1 net $ | season 1 satisfaction | six seasons $M | the fair's name after them % | visitors in season six | lender ends it within six % |
|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | easy | nothing | 1,000 | 146,000 | 58.3 | 7.8 | 91.8 | 830,000 | 0.4 |
| the run-down fair | easy | the two deal days | 200 | 218,000 | 58.3 | 8.14 | 92.6 | 849,000 | 0.5 |
| the run-down fair | easy | the five themes | 200 | 165,000 | 58.69 | 7.97 | 92.7 | 852,000 | 0.5 |
| the run-down fair | easy | the four shows | 200 | 154,000 | 59.13 | 8.14 | 93.3 | 861,000 | 0.5 |
| the run-down fair | easy | deal days and themes, no show | 200 | 215,000 | 58.71 | 8.27 | 93.5 | 870,000 | 0.5 |
| the run-down fair | easy | the same with shows on Saturdays only | 200 | 209,000 | 59.15 | 8.41 | 94.1 | 884,000 | 0.5 |
| the run-down fair | easy | his own with Family Discount Day for College Student Day | 200 | 204,000 | 59.56 | 8.5 | 94.8 | 898,000 | 0 |
| the run-down fair | easy | ten named days, the deal days and the shows | 200 | 190,000 | 59.67 | 7.83 | 94.9 | 920,000 | 1 |
| the run-down fair | easy | his own | 1,000 | 179,000 | 59.58 | 8.48 | 94.7 | 895,000 | 0.2 |
| the run-down fair | standard | nothing | 1,000 | 128,000 | 57.48 | 6.66 | 89.7 | 813,000 | 10 |
| the run-down fair | standard | the two deal days | 200 | 199,000 | 57.47 | 7.13 | 90.6 | 832,000 | 7.5 |
| the run-down fair | standard | the five themes | 200 | 146,000 | 57.86 | 6.81 | 90.5 | 832,000 | 9 |
| the run-down fair | standard | the four shows | 200 | 134,000 | 58.3 | 6.8 | 90.7 | 839,000 | 10 |
| the run-down fair | standard | deal days and themes, no show | 200 | 195,000 | 57.88 | 7.19 | 91.4 | 851,000 | 7.5 |
| the run-down fair | standard | the same with shows on Saturdays only | 200 | 189,000 | 58.32 | 7.23 | 91.8 | 862,000 | 7.5 |
| the run-down fair | standard | his own with Family Discount Day for College Student Day | 200 | 182,000 | 58.73 | 7.33 | 92.5 | 877,000 | 6.5 |
| the run-down fair | standard | ten named days, the deal days and the shows | 200 | 167,000 | 58.84 | 6.57 | 92.3 | 891,000 | 8 |
| the run-down fair | standard | his own | 1,000 | 158,000 | 58.75 | 7.3 | 92.4 | 874,000 | 7 |
| the run-down fair | hard | nothing | 1,000 | 90,000 | 56.1 | 4.68 | 85.7 | 757,000 | 23.4 |
| the run-down fair | hard | the two deal days | 200 | 157,000 | 56.08 | 5.2 | 86.6 | 767,000 | 15.5 |
| the run-down fair | hard | the five themes | 200 | 93,000 | 56.47 | 4.56 | 86 | 766,000 | 22.5 |
| the run-down fair | hard | the four shows | 200 | 90,000 | 56.91 | 4.67 | 86.1 | 771,000 | 21.5 |
| the run-down fair | hard | deal days and themes, no show | 200 | 140,000 | 56.49 | 5.03 | 86.9 | 780,000 | 16 |
| the run-down fair | hard | the same with shows on Saturdays only | 200 | 132,000 | 56.92 | 4.99 | 87.2 | 790,000 | 15.5 |
| the run-down fair | hard | his own with Family Discount Day for College Student Day | 200 | 91,000 | 57.34 | 4.21 | 86.5 | 792,000 | 25 |
| the run-down fair | hard | ten named days, the deal days and the shows | 200 | 43,000 | 57.39 | 2.65 | 84.4 | 791,000 | 43.5 |
| the run-down fair | hard | his own | 1,000 | 96,000 | 57.35 | 4.65 | 86.9 | 802,000 | 22.3 |
| today's fair | easy | nothing | 1,000 | 1,109,000 | 71.78 | 4.6 | 99.5 | 978,000 | 9.1 |
| today's fair | easy | the two deal days | 200 | 1,307,000 | 72.02 | 5.41 | 99.9 | 988,000 | 8 |
| today's fair | easy | the five themes | 200 | 1,209,000 | 72.23 | 5.3 | 100.2 | 993,000 | 7.5 |
| today's fair | easy | the four shows | 200 | 1,220,000 | 72.43 | 5.43 | 100.3 | 995,000 | 7.5 |
| today's fair | easy | deal days and themes, no show | 200 | 1,337,000 | 72.49 | 6.06 | 100.6 | 1,006,000 | 6.5 |
| today's fair | easy | the same with shows on Saturdays only | 200 | 1,364,000 | 72.76 | 6.43 | 100.9 | 1,014,000 | 5 |
| today's fair | easy | his own with Family Discount Day for College Student Day | 200 | 1,385,000 | 73.19 | 6.9 | 101.4 | 1,024,000 | 4 |
| today's fair | easy | ten named days, the deal days and the shows | 200 | 1,360,000 | 73.38 | 6.94 | 101.6 | 1,044,000 | 4 |
| today's fair | easy | his own | 1,000 | 1,304,000 | 73.13 | 6.68 | 101.3 | 1,023,000 | 5 |
| today's fair | standard | nothing | 1,000 | 1,055,000 | 71.04 | 3.72 | 98.8 | 972,000 | 23.3 |
| today's fair | standard | the two deal days | 200 | 1,249,000 | 71.29 | 4.47 | 99 | 982,000 | 19 |
| today's fair | standard | the five themes | 200 | 1,158,000 | 71.5 | 4.42 | 99.3 | 985,000 | 17 |
| today's fair | standard | the four shows | 200 | 1,145,000 | 71.64 | 4.38 | 99.3 | 987,000 | 18 |
| today's fair | standard | deal days and themes, no show | 200 | 1,280,000 | 71.76 | 5.08 | 99.7 | 995,000 | 15.5 |
| today's fair | standard | the same with shows on Saturdays only | 200 | 1,299,000 | 72.01 | 5.36 | 99.9 | 1,002,000 | 13.5 |
| today's fair | standard | his own with Family Discount Day for College Student Day | 200 | 1,307,000 | 72.41 | 5.66 | 100.3 | 1,013,000 | 13 |
| today's fair | standard | ten named days, the deal days and the shows | 200 | 1,276,000 | 72.58 | 5.6 | 100.2 | 1,031,000 | 13 |
| today's fair | standard | his own | 1,000 | 1,225,000 | 72.35 | 5.47 | 100.2 | 1,011,000 | 13.3 |
| today's fair | hard | nothing | 1,000 | 875,000 | 69.9 | 1.68 | 97.2 | 949,000 | 51.7 |
| today's fair | hard | the two deal days | 200 | 1,061,000 | 70.14 | 2.18 | 97.2 | 949,000 | 43 |
| today's fair | hard | the five themes | 200 | 955,000 | 70.37 | 2.13 | 97.6 | 962,000 | 43.5 |
| today's fair | hard | the four shows | 200 | 940,000 | 70.47 | 1.91 | 97.2 | 958,000 | 50 |
| today's fair | hard | deal days and themes, no show | 200 | 1,070,000 | 70.61 | 2.62 | 97.8 | 966,000 | 37.5 |
| today's fair | hard | the same with shows on Saturdays only | 200 | 1,076,000 | 70.83 | 2.76 | 98 | 974,000 | 38 |
| today's fair | hard | his own with Family Discount Day for College Student Day | 200 | 998,000 | 71.22 | 2.42 | 98 | 981,000 | 42 |
| today's fair | hard | ten named days, the deal days and the shows | 200 | 886,000 | 71.27 | 1.73 | 97.5 | 989,000 | 53.5 |
| today's fair | hard | his own | 1,000 | 977,000 | 71.12 | 2.55 | 97.9 | 978,000 | 40.2 |

The first seeds are the same in every row, so rows with the same number of seeds can be set against each other. Visitors are of the runs that reached season six.

### The tables of Addendum 12 with the calendar rule

#### The five managers on each level, the run-down fair, with the calendar rule

| manager | level | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % |
|---|---|---|---|---|---|---|---|---|---|---|
| balanced | easy | 179,000 | 88.6 | 7.7 | 8.48 | 18.79 | 0.2 | 0.2 | 98.6 | 98.7 |
| balanced | standard | 158,000 | 87.6 | 7.7 | 7.3 | 16.32 | 7 | 7 | 92.4 | 91 |
| balanced | hard | 96,000 | 79.3 | 7.8 | 4.65 | 10.94 | 22.3 | 22.8 | 72.9 | 58.8 |
| cautious | easy | 48,000 | 82 | 6.5 | 4.42 | 10.93 | 3 | 3 | 73.5 | 22.5 |
| cautious | standard | 35,000 | 80.5 | 6.5 | 3.34 | 8.32 | 22.5 | 24 | 66.5 | 4 |
| cautious | hard | -2,000 | 71.5 | 6.5 | 1.91 | 4.49 | 51.5 | 55 | 33.5 | 0 |
| default settings | easy | 198,000 | 88.5 | 6 | 2.55 | 4.15 | 13 | 19 | 50.5 | 0 |
| default settings | standard | 181,000 | 87.5 | 6 | 1.68 | 2.53 | 49.5 | 52 | 36 | 0 |
| default settings | hard | 136,000 | 82 | 6 | 0.79 | 1.03 | 83.5 | 85.5 | 12 | 0 |
| greedy | easy | 826,000 | 100 | 1.5 | -3.01 | -3.01 | 100 | 100 | 0 | 0 |
| greedy | standard | 560,000 | 98 | 3.5 | -2.15 | -2.15 | 100 | 100 | 0 | 0 |
| greedy | hard | -182,000 | 45.5 | 6 | -2.78 | -2.78 | 100 | 100 | 0 | 0 |
| no security | easy | 83,000 | 77 | 6 | 4.31 | 9.19 | 9.5 | 10 | 78 | 0 |
| no security | standard | -147,000 | 54.5 | 6 | 0.47 | 1.19 | 81.5 | 82 | 15.5 | 0 |
| no security | hard | -686,000 | 12 | 6.5 | -1.42 | -1.42 | 100 | 100 | 0 | 0 |

The game's rules and the loan, ten seasons. 1000 seeds for the balanced manager and 200 for the others. Net is before the loan payment, and a run the lender ends keeps the seasons it had. A payment put off by the storm clause is no miss. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.

#### The five managers on each level, today's fair, with the calendar rule

| manager | level | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % |
|---|---|---|---|---|---|---|---|---|---|---|
| balanced | easy | 1,304,000 | 97.3 | 6.3 | 6.68 | 13.62 | 5 | 8 | 93 | 62.7 |
| balanced | standard | 1,225,000 | 97.2 | 6.4 | 5.47 | 10.67 | 13.3 | 18.5 | 87.8 | 46.4 |
| balanced | hard | 977,000 | 94.2 | 7.1 | 2.55 | 3.8 | 40.2 | 52.1 | 61.2 | 7.8 |
| cautious | easy | 541,000 | 88 | 6.5 | 3.07 | 4.83 | 20 | 34.5 | 62.5 | 18.5 |
| cautious | standard | 505,000 | 87.5 | 6.5 | 2.22 | 3.39 | 40 | 49.5 | 53 | 13 |
| cautious | hard | 426,000 | 84 | 6.5 | 1.19 | 1.44 | 60.5 | 75 | 32.5 | 2 |
| default settings | easy | 575,000 | 89.5 | 6.5 | 2.92 | 3.77 | 18.5 | 33.5 | 61.5 | 22.5 |
| default settings | standard | 519,000 | 88 | 6.5 | 1.81 | 2.15 | 44.5 | 56.5 | 46.5 | 11 |
| default settings | hard | 400,000 | 83 | 6.5 | 0.36 | 0.2 | 77 | 88 | 20 | 0.5 |
| greedy | easy | 2,417,000 | 100 | 1.5 | -17.46 | -17.46 | 100 | 100 | 0 | 0 |
| greedy | standard | 2,003,000 | 100 | 2.5 | -11.52 | -11.52 | 100 | 100 | 0 | 0 |
| greedy | hard | 411,000 | 78 | 6.5 | -13.69 | -13.69 | 100 | 100 | 0 | 0 |
| no security | easy | 693,000 | 90 | 6 | -4.63 | -4.7 | 97.5 | 100 | 1.5 | 0 |
| no security | standard | 224,000 | 75 | 6.5 | -3.77 | -3.77 | 100 | 100 | 0.5 | 0 |
| no security | hard | -676,000 | 28 | 6.5 | -4.83 | -4.83 | 100 | 100 | 0 | 0 |

The game's rules and the loan, ten seasons. 1000 seeds for the balanced manager and 200 for the others. Net is before the loan payment, and a run the lender ends keeps the seasons it had. A payment put off by the storm clause is no miss. The next fair asks for the loan paid, $5.0M in the bank and a name of 95%.

#### Each part of a level by itself, the balanced manager, with the calendar rule

| fair | level | what acts | season 1 net $ | first payment not missed % | put off by the storm clause % | six seasons $M | ten seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % | more runs ended than on standard, points |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | hard | nothing (standard) | 158,000 | 87.6 | 7.7 | 7.3 | 16.32 | 7 | 7 | 92.4 | 91 | 0 |
| the run-down fair | hard | higher interest | 158,000 | 84.3 | 7.7 | 6.68 | 15.11 | 11.3 | 11.3 | 87.6 | 85.8 | 4.3 |
| the run-down fair | hard | more unrest | 150,000 | 86.8 | 7.7 | 6.91 | 15.3 | 7.9 | 7.9 | 91.2 | 86.9 | 0.9 |
| the run-down fair | hard | things that break hurt more | 128,000 | 86.3 | 7.7 | 6.06 | 14.05 | 11.5 | 11.7 | 87.1 | 83 | 4.7 |
| the run-down fair | hard | thin security costs more after closing | 149,000 | 87.3 | 7.7 | 7.11 | 15.91 | 7.8 | 7.8 | 91.4 | 90 | 0.8 |
| the run-down fair | hard | overcharging loses money | 158,000 | 87.6 | 7.7 | 7.3 | 16.32 | 7 | 7 | 92.4 | 91 | 0 |
| the run-down fair | hard | theme cards as they were | 145,000 | 87.3 | 7.7 | 7.13 | 15.96 | 7.9 | 7.9 | 91.3 | 90.1 | 0.9 |
| the run-down fair | hard | all of it | 96,000 | 79.3 | 7.8 | 4.65 | 10.94 | 22.3 | 22.8 | 72.9 | 58.8 | 15.8 |
| the run-down fair | easy | nothing (standard) | 158,000 | 87.6 | 7.7 | 7.3 | 16.32 | 7 | 7 | 92.4 | 91 | 0 |
| the run-down fair | easy | one more missed payment forgiven | 158,000 | 87.6 | 7.7 | 7.68 | 17.28 | 0.5 | 0.7 | 97.7 | 96.9 | -6.3 |
| the run-down fair | easy | fewer finds after closing | 167,000 | 88.4 | 7.7 | 7.51 | 16.72 | 6.2 | 6.2 | 93.2 | 92.1 | -0.8 |
| the run-down fair | easy | more room before overcharging counts | 158,000 | 87.6 | 7.7 | 7.3 | 16.32 | 7 | 7 | 92.4 | 91 | 0 |
| the run-down fair | easy | calmer evenings | 159,000 | 87.7 | 7.7 | 7.37 | 16.53 | 6.8 | 6.8 | 92.6 | 92.1 | -0.2 |
| the run-down fair | easy | fewer breakdowns | 168,000 | 88 | 7.7 | 7.97 | 17.56 | 4.8 | 4.9 | 94.4 | 93.8 | -2.1 |
| the run-down fair | easy | all of it | 179,000 | 88.6 | 7.7 | 8.48 | 18.79 | 0.2 | 0.2 | 98.6 | 98.7 | -6.8 |
| today's fair | hard | nothing (standard) | 1,225,000 | 97.2 | 6.4 | 5.47 | 10.67 | 13.3 | 18.5 | 87.8 | 46.4 | 0 |
| today's fair | hard | higher interest | 1,225,000 | 96.7 | 6.6 | 5.42 | 10.38 | 14.8 | 20 | 85.9 | 44.4 | 1.5 |
| today's fair | hard | more unrest | 1,142,000 | 96.8 | 6.4 | 4.26 | 7.46 | 20.6 | 29.2 | 81 | 24.9 | 10.7 |
| today's fair | hard | things that break hurt more | 1,160,000 | 96.6 | 6.6 | 4.42 | 8.15 | 19 | 26.3 | 82.6 | 30.6 | 7.8 |
| today's fair | hard | thin security costs more after closing | 1,205,000 | 97 | 6.4 | 5.32 | 10.31 | 13.6 | 19.2 | 87.5 | 44.3 | 0.7 |
| today's fair | hard | overcharging loses money | 1,163,000 | 96.7 | 6.6 | 4.96 | 9.53 | 16.3 | 22.8 | 85.1 | 38.8 | 4.3 |
| today's fair | hard | theme cards as they were | 1,207,000 | 97.1 | 6.4 | 5.36 | 10.41 | 13.4 | 18.9 | 87.7 | 45.2 | 0.4 |
| today's fair | hard | all of it | 977,000 | 94.2 | 7.1 | 2.55 | 3.8 | 40.2 | 52.1 | 61.2 | 7.8 | 33.6 |
| today's fair | easy | nothing (standard) | 1,225,000 | 97.2 | 6.4 | 5.47 | 10.67 | 13.3 | 18.5 | 87.8 | 46.4 | 0 |
| today's fair | easy | one more missed payment forgiven | 1,225,000 | 97.2 | 6.4 | 5.51 | 10.77 | 7.4 | 14 | 88.1 | 46.4 | -4.5 |
| today's fair | easy | fewer finds after closing | 1,246,000 | 97.3 | 6.3 | 5.63 | 11.05 | 12.3 | 17.8 | 88.8 | 49.3 | -0.7 |
| today's fair | easy | more room before overcharging counts | 1,225,000 | 97.2 | 6.4 | 5.47 | 10.68 | 13.3 | 18.5 | 87.8 | 46.4 | 0 |
| today's fair | easy | calmer evenings | 1,253,000 | 97.3 | 6.4 | 5.89 | 11.78 | 10.7 | 14.8 | 89.9 | 53.1 | -3.7 |
| today's fair | easy | fewer breakdowns | 1,255,000 | 97.3 | 6.3 | 6.06 | 12 | 10.5 | 15.1 | 90.1 | 54.5 | -3.4 |
| today's fair | easy | all of it | 1,304,000 | 97.3 | 6.3 | 6.68 | 13.62 | 5 | 8 | 93 | 62.7 | -10.5 |

1000 seeds. "Things that break" is three numbers: how often rides are down, how long a repair takes and what damage costs. The parts do not add up to the whole, because one bad season makes the next one harder to survive.

#### What a careless plan costs on each level, first season, with the calendar rule

| fair | plan | level | season 1 net $ | against his own plan $ | visitors | nights with a find of 12 |
|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 179,000 | 0 | 598,000 | 0.69 |
| the run-down fair | his own | standard | 159,000 | 0 | 598,000 | 1.27 |
| the run-down fair | his own | hard | 100,000 | 0 | 598,000 | 1.81 |
| the run-down fair | half his night officers | easy | 210,000 | 31,000 | 598,000 | 2.68 |
| the run-down fair | half his night officers | standard | 128,000 | -31,000 | 597,000 | 4.69 |
| the run-down fair | half his night officers | hard | -94,000 | -194,000 | 594,000 | 6.33 |
| the run-down fair | no night officers | easy | 1,000 | -178,000 | 593,000 | 7.97 |
| the run-down fair | no night officers | standard | -209,000 | -368,000 | 590,000 | 10.38 |
| the run-down fair | no night officers | hard | -636,000 | -735,000 | 583,000 | 11.18 |
| the run-down fair | a price a quarter over the worth | easy | 367,000 | 188,000 | 529,000 | 0.39 |
| the run-down fair | a price a quarter over the worth | standard | 279,000 | 120,000 | 521,000 | 0.82 |
| the run-down fair | a price a quarter over the worth | hard | -144,000 | -244,000 | 481,000 | 0.88 |
| today's fair | his own | easy | 1,325,000 | 0 | 1,047,000 | 1.4 |
| today's fair | his own | standard | 1,250,000 | 0 | 1,047,000 | 2.53 |
| today's fair | his own | hard | 1,013,000 | 0 | 1,038,000 | 3.5 |
| today's fair | half his night officers | easy | 1,175,000 | -150,000 | 1,039,000 | 4.89 |
| today's fair | half his night officers | standard | 946,000 | -305,000 | 1,035,000 | 7.75 |
| today's fair | half his night officers | hard | 406,000 | -607,000 | 1,019,000 | 9.22 |
| today's fair | no night officers | easy | 652,000 | -673,000 | 1,022,000 | 10.27 |
| today's fair | no night officers | standard | 248,000 | -1,002,000 | 1,011,000 | 11.46 |
| today's fair | no night officers | hard | -605,000 | -1,618,000 | 984,000 | 11.76 |
| today's fair | a price a quarter over the worth | easy | 1,821,000 | 496,000 | 973,000 | 1.12 |
| today's fair | a price a quarter over the worth | standard | 1,766,000 | 516,000 | 973,000 | 2.05 |
| today's fair | a price a quarter over the worth | hard | 785,000 | -228,000 | 905,000 | 2.27 |

The balanced manager, 300 seeds.

#### What goes wrong on each level, first season, with the calendar rule

| fair | night officers | level | highest tension of a night | incidents in the evening | rides or buildings damaged overnight | paid for finds $ | list empty on Friday % | what the faults cost $ | points off for rides that are down | ride sales $ | satisfaction |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 10.5 | 0 | 0.27 | 11,000 | 80.3 | 15,000 | 2.48 | 1,077,000 | 59.6 |
| the run-down fair | his own | standard | 16.5 | 0.01 | 0.47 | 19,000 | 80.3 | 15,000 | 3.3 | 1,046,000 | 58.7 |
| the run-down fair | his own | hard | 31.3 | 0.07 | 0.68 | 36,000 | 66 | 21,000 | 4.62 | 977,000 | 57.3 |
| the run-down fair | half his night officers | easy | 24.4 | 0.18 | 1.02 | 42,000 | 79.7 | 17,000 | 2.48 | 1,074,000 | 59.4 |
| the run-down fair | half his night officers | standard | 33.2 | 0.5 | 1.93 | 80,000 | 79.3 | 18,000 | 3.3 | 1,040,000 | 58.3 |
| the run-down fair | half his night officers | hard | 49.7 | 1.55 | 2.87 | 152,000 | 66 | 24,000 | 4.62 | 962,000 | 56.4 |
| the run-down fair | no night officers | easy | 49 | 1.81 | 3.86 | 160,000 | 79.3 | 20,000 | 2.48 | 1,056,000 | 58.4 |
| the run-down fair | no night officers | standard | 57.4 | 2.96 | 5.95 | 247,000 | 78.7 | 24,000 | 3.3 | 1,013,000 | 56.9 |
| the run-down fair | no night officers | hard | 70.4 | 5.74 | 6.92 | 368,000 | 65 | 30,000 | 4.62 | 926,000 | 54.4 |
| today's fair | his own | easy | 33 | 0.12 | 0.54 | 21,000 | 95 | 10,000 | 2.07 | 3,485,000 | 73.1 |
| today's fair | his own | standard | 43.9 | 0.31 | 0.99 | 40,000 | 95 | 11,000 | 2.76 | 3,393,000 | 72.4 |
| today's fair | his own | hard | 61.3 | 0.86 | 1.43 | 75,000 | 90.3 | 17,000 | 3.86 | 3,207,000 | 71.2 |
| today's fair | half his night officers | easy | 49.2 | 1.75 | 2.03 | 84,000 | 95 | 13,000 | 2.07 | 3,434,000 | 72.4 |
| today's fair | half his night officers | standard | 59.1 | 2.73 | 3.73 | 155,000 | 95 | 15,000 | 2.76 | 3,321,000 | 71.3 |
| today's fair | half his night officers | hard | 72.7 | 4.92 | 4.88 | 258,000 | 90.3 | 23,000 | 3.86 | 3,088,000 | 69.4 |
| today's fair | no night officers | easy | 67.6 | 5.37 | 5.8 | 240,000 | 95 | 18,000 | 2.07 | 3,325,000 | 70.8 |
| today's fair | no night officers | standard | 74.5 | 7.58 | 7.35 | 304,000 | 95 | 20,000 | 2.76 | 3,177,000 | 69.2 |
| today's fair | no night officers | hard | 83.2 | 11.73 | 7.83 | 415,000 | 90 | 26,000 | 3.86 | 2,899,000 | 66.7 |

The runs of table 92. What the faults cost is the estimate of the fault list, with overnight damage in it and its repair bills left out.

#### The evenings and the rides on each level, first season, with the calendar rule

| fair | night officers | level | nights of 12 with a restless zone | nights of 12 with a tense zone | points off for rides that are down | hours that broken rides stood still |
|---|---|---|---|---|---|---|
| the run-down fair | his own | easy | 0.46 | 0.09 | 2.48 | 306 |
| the run-down fair | his own | standard | 1.3 | 0.24 | 3.3 | 354.9 |
| the run-down fair | his own | hard | 3.7 | 1.44 | 4.62 | 406.9 |
| the run-down fair | half his night officers | easy | 2.34 | 0.56 | 2.48 | 305.9 |
| the run-down fair | half his night officers | standard | 3.95 | 1.37 | 3.3 | 354.8 |
| the run-down fair | half his night officers | hard | 6.88 | 3.6 | 4.62 | 406.8 |
| the run-down fair | no night officers | easy | 7.05 | 2.97 | 2.48 | 305.8 |
| the run-down fair | no night officers | standard | 8.5 | 4.38 | 3.3 | 354.7 |
| the run-down fair | no night officers | hard | 10.11 | 7.02 | 4.62 | 406.5 |
| today's fair | his own | easy | 3.98 | 1.71 | 2.07 | not counted |
| today's fair | his own | standard | 5.63 | 3.07 | 2.76 | not counted |
| today's fair | his own | hard | 8.19 | 5.54 | 3.86 | not counted |
| today's fair | half his night officers | easy | 6.61 | 3.64 | 2.07 | not counted |
| today's fair | half his night officers | standard | 8.09 | 5.05 | 2.76 | not counted |
| today's fair | half his night officers | hard | 9.74 | 7.54 | 3.86 | not counted |
| today's fair | no night officers | easy | 9.62 | 6.36 | 2.07 | not counted |
| today's fair | no night officers | standard | 10.52 | 7.74 | 2.76 | not counted |
| today's fair | no night officers | hard | 11.22 | 9.49 | 3.86 | not counted |

The balanced manager, 300 seeds. Restless is a tension of 40 or more, tense 70 or more. A tense night is a restless one too. Rides stand still by the hour only at a fair that plays the ride lines, and there a ride breaks once a day at most, so those hours move by less than the level's number. The points follow the share of the time that rides are down.

#### Overcharging on hard, one admission price held for six seasons, with the calendar rule

| fair | how steeply guests stay home | admission | price $ | season 1 net $ | against his own $ | six seasons $M | against his own $M | lender ends it within six % |
|---|---|---|---|---|---|---|---|---|
| the run-down fair | before | his own | 10 | 96,000 | 0 | 4.65 | 0 | 22.3 |
| the run-down fair | before | what the fair is worth | 10 | 96,000 | 0 | 1.94 | -2.72 | 52.6 |
| the run-down fair | before | 50 cents over the worth | 10.5 | 181,000 | 84,000 | 3.86 | -0.8 | 22.6 |
| the run-down fair | before | 10% over the worth | 11 | 220,000 | 124,000 | 5.1 | 0.45 | 16.2 |
| the run-down fair | before | a quarter over the worth | 12.5 | 233,000 | 137,000 | 4.87 | 0.22 | 23.6 |
| the run-down fair | before | a quarter over his own | 12.5 | 233,000 | 137,000 | 4.87 | 0.22 | 23.6 |
| the run-down fair | before | half over the worth | 15 | -58,000 | -154,000 | 0.57 | -4.08 | 85.1 |
| the run-down fair | now | his own | 10 | 96,000 | 0 | 4.65 | 0 | 22.3 |
| the run-down fair | now | what the fair is worth | 10 | 96,000 | 0 | 1.94 | -2.72 | 52.6 |
| the run-down fair | now | 50 cents over the worth | 10.5 | 144,000 | 48,000 | 3.78 | -0.87 | 24 |
| the run-down fair | now | 10% over the worth | 11 | 97,000 | 0 | 4.54 | -0.12 | 23.7 |
| the run-down fair | now | a quarter over the worth | 12.5 | -144,000 | -240,000 | 1.19 | -3.47 | 75.2 |
| the run-down fair | now | a quarter over his own | 12.5 | -144,000 | -240,000 | 1.19 | -3.47 | 75.2 |
| the run-down fair | now | half over the worth | 15 | -787,000 | -883,000 | -1.48 | -6.13 | 100 |
| today's fair | before | his own | 13.5 | 1,013,000 | 0 | 2.86 | 0 | 36.4 |
| today's fair | before | what the fair is worth | 13 | 849,000 | -164,000 | 2.69 | -0.17 | 38.1 |
| today's fair | before | 50 cents over the worth | 13.5 | 1,013,000 | 0 | 2.86 | 0 | 36.4 |
| today's fair | before | 10% over the worth | 14.5 | 1,208,000 | 194,000 | 2.17 | -0.69 | 44.9 |
| today's fair | before | a quarter over the worth | 16 | 1,301,000 | 288,000 | -0.61 | -3.47 | 84.9 |
| today's fair | before | a quarter over his own | 17 | 1,241,000 | 228,000 | -2.51 | -5.37 | 98.6 |
| today's fair | before | half over the worth | 19.5 | 699,000 | -315,000 | -5.15 | -8.01 | 100 |
| today's fair | now | his own | 13.5 | 977,000 | 0 | 2.55 | 0 | 40.2 |
| today's fair | now | what the fair is worth | 13 | 849,000 | -127,000 | 2.69 | 0.14 | 38.1 |
| today's fair | now | 50 cents over the worth | 13.5 | 977,000 | 0 | 2.55 | 0 | 40.2 |
| today's fair | now | 10% over the worth | 14.5 | 977,000 | 0 | 0.89 | -1.66 | 64 |
| today's fair | now | a quarter over the worth | 16 | 770,000 | -207,000 | -2.43 | -4.98 | 99.7 |
| today's fair | now | a quarter over his own | 17 | 514,000 | -463,000 | -4.02 | -6.57 | 100 |
| today's fair | now | half over the worth | 19.5 | -447,000 | -1,424,000 | -6.41 | -8.96 | 100 |

The balanced manager on hard, 1000 seeds. "Before" is hard without its number for how steeply guests stay home, and "now" is hard as it is. Prices are in steps of 50 cents, as in the game, and every one but his own is held for good. A fair that improves is soon worth more than a price that is held, which costs money by itself over six seasons: the row for a price at the worth shows how much. At today's fair his own price is 50 cents over the worth.

#### What that number does to each manager on hard, with the calendar rule

| fair | manager | runs with a price past the grace | runs that changed | season 1 net $, before | now | six seasons $M, before | now | lender ends it within ten %, before | now | loan paid by season six %, before | now | next fair within ten %, before | now |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | balanced | 0 of 1000 | 0 of 1000 | 96,000 | 96,000 | 4.65 | 4.65 | 22.8 | 22.8 | 72.9 | 72.9 | 58.8 | 58.8 |
| the run-down fair | cautious | 0 of 200 | 0 of 200 | -2,000 | -2,000 | 1.91 | 1.91 | 55 | 55 | 33.5 | 33.5 | 0 | 0 |
| the run-down fair | default settings | 0 of 200 | 0 of 200 | 136,000 | 136,000 | 0.79 | 0.79 | 85.5 | 85.5 | 12 | 12 | 0 | 0 |
| the run-down fair | greedy | 200 of 200 | 200 of 200 | 172,000 | -182,000 | -2.48 | -2.78 | 100 | 100 | 0 | 0 | 0 | 0 |
| the run-down fair | no security | 0 of 200 | 0 of 200 | -686,000 | -686,000 | -1.42 | -1.42 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's fair | balanced | 1000 of 1000 | 1000 of 1000 | 1,013,000 | 977,000 | 2.86 | 2.55 | 47.7 | 52.1 | 64.9 | 61.2 | 8.6 | 7.8 |
| today's fair | cautious | 104 of 200 | 104 of 200 | 426,000 | 426,000 | 1.19 | 1.19 | 75 | 75 | 32.5 | 32.5 | 2 | 2 |
| today's fair | default settings | 40 of 200 | 40 of 200 | 400,000 | 400,000 | 0.36 | 0.36 | 88 | 88 | 20 | 20 | 0.5 | 0.5 |
| today's fair | greedy | 200 of 200 | 200 of 200 | 991,000 | 411,000 | -12.47 | -13.69 | 100 | 100 | 0 | 0 | 0 | 0 |
| today's fair | no security | 200 of 200 | 200 of 200 | -664,000 | -676,000 | -4.77 | -4.83 | 100 | 100 | 0 | 0 | 0 | 0 |

Ten seasons, 1000 seeds for the balanced manager and 200 for the others. A run has changed when anything in any of its seasons differs in the last digit.

# Part 14. Addendum 14: game stalls with books of their own

One rule, `balance.games`, off in every older run and part of the game's rules. The carnival brings game stalls. Guests in their zones play, and each stall has books by the hour, the day and the season. The fair gets the share of their sales that its contract gives it for rides, on a line of its own, `revenue.games`. A stall does nothing else. The numbers are in `games` in `src/tunables.ts`, and every one is a design choice, overseer's proposal of December 30. The reasons are in `design/balance/addendum-14-games.md`.

**The numbers of the stalls were set anew on December 31, in Addendum 15,** so that stalls get full. The tables and targets of this part were measured again with them. The goals for the size of the games were for the quieter stalls, and three of them are missed on purpose: Part 15 has the ones that took their place, and what was measured before.

The same rule calls off a closing show when the crowd is sent home, or every zone is closed, before the show's hour. Until now it was booked as gone up, at the full price.

### Targets 172 to 175

| id | target | goal | measured | result |
|---|---|---|---|---|
| 172a | G1. The fair's share of game sales in a first season, the run-down fair, the balanced manager on standard | $10,000 to $15,000 | $37,800 | missed |
| 172b | G1. The fair's share of game sales in a first season, today's fair, the balanced manager on standard | $45,000 to $60,000 | $111,900 | missed |
| 172c | G1. The stall with the most sales, share of all game sales | at most a quarter at either fair | the run-down fair 24.0%; today's fair 12.2% | hit |
| 172d | G1. The stall that is full the most, share of its open hours | at most a third at either fair | the run-down fair 15.5%; today's fair 53.2% | missed |
| 173 | G2. The books of all stalls against the fair's line, by the hour, the day and the season, every manager and level at both fairs | the same to the cent | 1,466 seasons, no gap of half a cent | hit |
| 174 | G3. A first season with the game stalls and without them, every manager and level at both fairs | nothing else moves, but for closing shows that are called off when the crowd was sent home before them | 2,844 of 3,000 the same in every other figure, 156 with such a show, 0 moved by anything else | hit |
| 175 | G4. Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each | nothing changes | 0 of 30 groups of runs changed | hit |

- 172a is missed: the designer asked for busier stalls on December 31. The goal is now $25,000 to $40,000, row 182a.
- 172b is missed: the designer asked for busier stalls on December 31. The goal is now $90,000 to $140,000, row 182b.
- 172d is missed: the designer said of the stalls that "they should get full probably". The goal is now at most 60% of its open hours, row 177a.

### The stalls

#### The kinds of game stall

| kind | a play $ | at once | minutes a round | most plays an hour | prizes, % of sales | crew | pull: families | adults | seniors | teens |
|---|---|---|---|---|---|---|---|---|---|---|
| water-race | 5 | 10 | 8 | 75 | 18 | 2 | 1.3 | 0.9 | 0.6 | 1.2 |
| balloons | 5 | 4 | 3.5 | 68.6 | 20 | 1 | 0.8 | 1.1 | 0.7 | 1.2 |
| bottles | 5 | 3 | 4.5 | 40 | 35 | 1 | 0.5 | 1.3 | 0.6 | 1.3 |
| three-games | 5 | 3 | 3 | 60 | 22 | 2 | 0.9 | 1 | 0.8 | 1.2 |
| duck-pond | 4 | 8 | 6 | 80 | 35 | 1 | 1.6 | 0.4 | 0.7 | 0.5 |
| star-toss | 2 | 6 | 2 | 180 | 12 | 1 | 1 | 1 | 1 | 1.2 |
| pony-dash | 4 | 7 | 8 | 52.5 | 18 | 1 | 1.4 | 0.7 | 0.9 | 0.8 |
| prize-patch | 5 | 3 | 3 | 60 | 40 | 1 | 1 | 0.5 | 0.9 | 0.5 |

Every number is a design choice, overseer's proposal of December 30, but for those that Addendum 15 set anew. Table 117 has them side by side.

#### The stalls each carnival brings, by ride area

| carnival | rides | stalls | midway-main | midway-small | little-acorn-land |
|---|---|---|---|---|---|
| budget | 26 | 6 | water-race, balloons, bottles | pony-dash | duck-pond, star-toss |
| regional | 40 | 9 | water-race, balloons, bottles, three-games | pony-dash, balloons | duck-pond, star-toss, bottles |
| major | 55 | 13 | water-race, balloons, bottles, three-games, duck-pond, star-toss | pony-dash, balloons, prize-patch | duck-pond, star-toss, bottles, pony-dash |

The run-down fair opens with the budget carnival and today's fair with the major one.

### A first season

#### All game stalls of a fair in its first season

| fair | stalls | plays | sales $ | prizes $ | crews $ | the fair's share $ | lowest | highest | the carnival keeps $ | plays for every 100 guests | sales a guest $ |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | 6 | 26,623 | 107,970 | 25,910 | 13,280 | 37,790 | 13,260 | 46,720 | 30,980 | 4.5 | 0.18 |
| today's fair | 13 | 81,306 | 319,840 | 78,500 | 28,430 | 111,940 | 41,890 | 134,370 | 100,960 | 7.8 | 0.31 |

The balanced manager on standard, the mean of 1000 seeds. Lowest and highest are the fair's share in single seasons.

#### A first season by kind of stall

| fair | kind | stalls | plays | sales $ | % of all sales | prizes $ | crews $ | the fair's share $ | the carnival keeps $ | open hours it was full % |
|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | water-race | 1 | 5,147 | 25,730 | 23.8 | 4,630 | 3,790 | 9,010 | 8,300 | 14.1 |
| the run-down fair | balloons | 1 | 3,519 | 17,600 | 16.3 | 3,520 | 1,900 | 6,160 | 6,020 | 8.7 |
| the run-down fair | bottles | 1 | 2,734 | 13,670 | 12.7 | 4,790 | 1,900 | 4,790 | 2,200 | 15.3 |
| the run-down fair | duck-pond | 1 | 6,469 | 25,880 | 24 | 9,060 | 1,900 | 9,060 | 5,870 | 3.2 |
| the run-down fair | star-toss | 1 | 4,961 | 9,920 | 9.2 | 1,190 | 1,900 | 3,470 | 3,360 | 0 |
| the run-down fair | pony-dash | 1 | 3,792 | 15,170 | 14 | 2,730 | 1,900 | 5,310 | 5,230 | 15.5 |
| today's fair | water-race | 1 | 7,225 | 36,120 | 11.3 | 6,500 | 3,790 | 12,640 | 13,190 | 27.4 |
| today's fair | balloons | 2 | 11,401 | 57,010 | 17.8 | 11,400 | 3,790 | 19,950 | 21,860 | 24.1 |
| today's fair | bottles | 2 | 8,888 | 44,440 | 13.9 | 15,550 | 3,790 | 15,550 | 9,540 | 41 |
| today's fair | three-games | 1 | 4,039 | 20,200 | 6.3 | 4,440 | 3,790 | 7,070 | 4,890 | 19.5 |
| today's fair | duck-pond | 2 | 13,358 | 53,430 | 16.7 | 18,700 | 3,790 | 18,700 | 12,240 | 25 |
| today's fair | star-toss | 2 | 20,660 | 41,320 | 12.9 | 4,960 | 3,790 | 14,460 | 18,110 | 8.1 |
| today's fair | pony-dash | 2 | 11,355 | 45,420 | 14.2 | 8,180 | 3,790 | 15,900 | 17,550 | 32.8 |
| today's fair | prize-patch | 1 | 4,379 | 21,900 | 6.8 | 8,760 | 1,900 | 7,660 | 3,580 | 20.4 |

#### A first season by stall, the busiest first

| fair | stall | kind | plays | sales $ | % of all sales | the fair's share $ | the carnival keeps $ | plays lost | open hours | full hours |
|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | little-acorn-land-1 | duck-pond | 6,469 | 25,880 | 24 | 9,060 | 5,870 | 24 | 164.7 | 5.2 |
| the run-down fair | midway-main-1 | water-race | 5,147 | 25,730 | 23.8 | 9,010 | 8,300 | 462 | 164.7 | 23.2 |
| the run-down fair | midway-main-2 | balloons | 3,519 | 17,600 | 16.3 | 6,160 | 6,020 | 48 | 164.7 | 14.4 |
| the run-down fair | midway-small-1 | pony-dash | 3,792 | 15,170 | 14 | 5,310 | 5,230 | 382 | 164.7 | 25.5 |
| the run-down fair | midway-main-3 | bottles | 2,734 | 13,670 | 12.7 | 4,790 | 2,200 | 302 | 164.7 | 25.2 |
| the run-down fair | little-acorn-land-2 | star-toss | 4,961 | 9,920 | 9.2 | 3,470 | 3,360 | 0 | 164.7 | 0 |
| today's fair | little-acorn-land-1 | duck-pond | 9,731 | 38,920 | 12.2 | 13,620 | 9,780 | 974 | 164.7 | 69.4 |
| today's fair | midway-main-1 | water-race | 7,225 | 36,120 | 11.3 | 12,640 | 13,190 | 2,206 | 164.5 | 45 |
| today's fair | midway-small-2 | balloons | 6,171 | 30,860 | 9.6 | 10,800 | 11,990 | 1,727 | 164.5 | 42.3 |
| today's fair | midway-main-2 | balloons | 5,230 | 26,150 | 8.2 | 9,150 | 9,870 | 751 | 164.5 | 37 |
| today's fair | little-acorn-land-3 | bottles | 5,118 | 25,590 | 8 | 8,960 | 5,780 | 1,181 | 164.7 | 87.6 |
| today's fair | little-acorn-land-4 | pony-dash | 6,038 | 24,150 | 7.6 | 8,450 | 9,450 | 420 | 164.7 | 59.8 |
| today's fair | midway-small-3 | prize-patch | 4,379 | 21,900 | 6.8 | 7,660 | 3,580 | 353 | 164.5 | 33.5 |
| today's fair | little-acorn-land-2 | star-toss | 10,711 | 21,420 | 6.7 | 7,500 | 9,460 | 0 | 164.7 | 6.4 |
| today's fair | midway-small-1 | pony-dash | 5,317 | 21,270 | 6.6 | 7,440 | 8,100 | 1,698 | 164.5 | 48.2 |
| today's fair | midway-main-4 | three-games | 4,039 | 20,200 | 6.3 | 7,070 | 4,890 | 251 | 164.5 | 32.1 |
| today's fair | midway-main-6 | star-toss | 9,949 | 19,900 | 6.2 | 6,960 | 8,650 | 70 | 164.5 | 20.4 |
| today's fair | midway-main-3 | bottles | 3,771 | 18,850 | 5.9 | 6,600 | 3,760 | 1,317 | 164.5 | 47.2 |
| today's fair | midway-main-5 | duck-pond | 3,628 | 14,510 | 4.5 | 5,080 | 2,460 | 0 | 164.5 | 12.8 |

#### The stalls by the hour in a first season

| fair | hour | plays on an average day, all stalls | full stall-hours in the season |
|---|---|---|---|
| the run-down fair | 9:00 | 15 | 0 |
| the run-down fair | 10:00 | 45 | 0 |
| the run-down fair | 11:00 | 84 | 0 |
| the run-down fair | 12:00 | 107 | 0 |
| the run-down fair | 13:00 | 121 | 0 |
| the run-down fair | 14:00 | 129 | 0 |
| the run-down fair | 15:00 | 133 | 0 |
| the run-down fair | 16:00 | 139 | 0 |
| the run-down fair | 17:00 | 162 | 0 |
| the run-down fair | 18:00 | 267 | 16.4 |
| the run-down fair | 19:00 | 290 | 29 |
| the run-down fair | 20:00 | 287 | 27.9 |
| the run-down fair | 21:00 | 273 | 20.3 |
| the run-down fair | 22:00 | 168 | 0 |
| today's fair | 9:00 | 45 | 0 |
| today's fair | 10:00 | 140 | 0 |
| today's fair | 11:00 | 265 | 2.2 |
| today's fair | 12:00 | 335 | 9.5 |
| today's fair | 13:00 | 381 | 14.5 |
| today's fair | 14:00 | 408 | 16.3 |
| today's fair | 15:00 | 425 | 16.6 |
| today's fair | 16:00 | 451 | 17.8 |
| today's fair | 17:00 | 528 | 30.1 |
| today's fair | 18:00 | 789 | 95.3 |
| today's fair | 19:00 | 840 | 106.6 |
| today's fair | 20:00 | 830 | 105.7 |
| today's fair | 21:00 | 793 | 98.2 |
| today's fair | 22:00 | 545 | 28.9 |

### Closing shows after the grounds have closed

#### Evenings with a closing show booked whose crowd was sent home before it

| fair | level | manager | first seasons | of them with such an evening | such evenings | counted as gone up without the rule | with it |
|---|---|---|---|---|---|---|---|
| the run-down fair | easy | no security | 100 | 15 | 16 | 16 | 0 |
| the run-down fair | standard | no security | 100 | 17 | 18 | 18 | 0 |
| the run-down fair | hard | no security | 100 | 24 | 27 | 27 | 0 |
| today's fair | easy | balanced | 100 | 1 | 1 | 1 | 0 |
| today's fair | easy | no security | 100 | 25 | 28 | 28 | 0 |
| today's fair | standard | balanced | 100 | 2 | 2 | 2 | 0 |
| today's fair | standard | no security | 100 | 31 | 37 | 37 | 0 |
| today's fair | hard | balanced | 100 | 4 | 4 | 4 | 0 |
| today's fair | hard | no security | 100 | 37 | 45 | 45 | 0 |

Managers and levels with none are left out.

### The older goals again

#### The goals of Addenda 12 and 13 with the game stalls, beside what they were

34 of 41 are hit, where 35 were. 142 was hit and is now missed.

| row it measures again | first measured as | goal | asked | before | now | before | now | moved by over a tenth of its value |
|---|---|---|---|---|---|---|---|---|
| 135 |  | A1. Easy and standard: each of the nine cards on the Monday, first season against no theme | at least level, within $2,000, for all nine at both fairs | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,100; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,400; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,300 | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,600 | hit | hit | $2,300 to $2,600 |
| 136 |  | A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it | nothing changes, so a theme day there costs what it did | 0 of 80 runs changed. the run-down fair: Family Discount Day -$31,000 to Cause Day -$1,000; today's fair: Family Discount Day -$62,200 to Kids Day $15,700 | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,800 to Cause Day -$1,000; today's fair: Family Discount Day -$61,700 to Kids Day $16,000 | hit | hit |  |
| 137a |  | A3. The same card on the second Saturday against the Monday, easy and standard, both fairs | earns less, for every card | 36 of 36 | 36 of 36 | hit | hit |  |
| 137b |  | A3. The best twelve themed days found against the best six, standard | no more money in the first season | the run-down fair -$8,600 against $2,600; today's fair $47,000 against $59,000 | the run-down fair -$7,900 against $3,300; today's fair $52,300 against $62,800 | hit | hit | $2,600 to $3,300; $47,000 to $52,300 |
| 137c |  | A3. Extra guests of the second run of a card against a first run on the same day | fewer, for every card | 59.7% to 69.6% | 59.7% to 69.6% | hit | hit |  |
| 137d |  | A3. The most that any card earns on the Monday, standard | at most $60,000 at either fair | the run-down fair: Family Discount Day $2,100; today's fair: Kids Day $22,300 | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,600 | hit | hit |  |
| 138 |  | A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it | nothing changes | 0 of 240 runs changed | 0 of 240 runs changed | hit | hit |  |
| 139 |  | B1. The balanced manager with his calendar against none, first season, easy and standard | more money, and guests no less satisfied | the run-down fair on easy $179,000 against $146,000, satisfaction 59.6 against 58.3; the run-down fair on standard $158,000 against $128,000, satisfaction 58.7 against 57.5; today's fair on easy $1,304,000 against $1,109,000, satisfaction 73.1 against 71.8; today's fair on standard $1,225,000 against $1,055,000, satisfaction 72.3 against 71.0 | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,416,000 against $1,219,000, satisfaction 73.1 against 71.8; today's fair on standard $1,337,000 against $1,165,000, satisfaction 72.3 against 71.0 | hit | hit | $179,000 to $217,000; $146,000 to $183,000; $158,000 to $196,000; $128,000 to $165,000; $1,055,000 to $1,165,000 |
| 140 |  | B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run | none of them worse | the run-down fair on easy $8.48M against $7.80M, name 94.7% against 91.8%, visitors 895,218 against 829,792, ended 0.2% against 0.4%; the run-down fair on standard $7.30M against $6.66M, name 92.4% against 89.7%, visitors 874,153 against 813,133, ended 7.0% against 10.0%; today's fair on easy $6.68M against $4.60M, name 101.3% against 99.5%, visitors 1,023,408 against 978,161, ended 5.0% against 9.1%; today's fair on standard $5.47M against $3.72M, name 100.2% against 98.8%, visitors 1,010,841 against 971,542, ended 13.3% against 23.3% | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $7.38M against $5.29M, name 101.4% against 99.6%, visitors 1,024,968 against 979,208, ended 3.4% against 6.8%; today's fair on standard $6.19M against $4.43M, name 100.3% against 98.9%, visitors 1,012,706 against 973,113, ended 10.1% against 17.6% | hit | hit | 0.4% to 0.3%; 7.0% to 5.1%; 10.0% to 8.3%; $6.68M to $7.38M; $4.60M to $5.29M; 5.0% to 3.4%; 9.1% to 6.8%; $5.47M to $6.19M; $3.72M to $4.43M; 13.3% to 10.1%; 23.3% to 17.6% |
| 141 |  | B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs | nothing changes | 0 of 1,200 runs changed | 0 of 1,200 runs changed | hit | hit |  |
| 142 |  | B4. With the calendars: how often the lender ends the balanced manager's run on hard, run-down fair, ten seasons | 20% to 30%, about one run in four | 22.8% | 17.1% | hit | missed | 22.8% to 17.1% |
| 143a |  | B4. Easy: what his calendar adds to the balanced manager's first season, the run-down fair | moves it by at most $100,000 | $33,000 | $34,000 | hit | hit |  |
| 143b |  | B4. Easy: what his calendar adds to the balanced manager's first season, today's fair | moves it by at most $100,000 | $196,000 | $197,000 | missed | missed |  |
| 144 | 113 | L1. Standard named against no level said, both fairs, six seasons | nothing changes | 0 of 200 seeds changed | 0 of 200 seeds changed | hit | hit |  |
| 145 | 114a | L2. Money over six seasons on easy, standard and hard, five managers at both fairs | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$3.01M, -$2.15M, -$2.78M; greedy at today's fair -$17.46M, -$11.52M, -$13.69M; no security at today's fair -$4.63M, -$3.77M, -$4.83M | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.09M, -$2.77M; greedy at today's fair -$17.20M, -$11.32M, -$13.78M; no security at today's fair -$4.35M, -$3.66M, -$4.83M | missed | missed |  |
| 146 | 114b | L2. How often the lender ends the run within ten seasons, the same | does not fall from level to level for any of the ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 147 | 114c | L2. Money in the first season, which every run plays, the same | falls from level to level for all ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 148 | 115a | L3. Easy: how often the lender ends the run | at most half as often as on standard | 0.2% against 7.0% | 0.2% against 5.1% | hit | hit | 7.0% to 5.1% |
| 149 | 115b | L3. The same for the default settings | at most two thirds as often | 19.0% against 52.0% | 11.0% against 39.5% | hit | hit | 19.0% to 11.0%; 52.0% to 39.5% |
| 150 | 116 | L4. Easy is still a game: the greedy manager and the one with no security against the balanced one | both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended | -$3.01M and $4.31M against $8.48M; ended 100.0% and 10.0% against 0.2% | -$2.94M and $4.80M against $9.03M; ended 100.0% and 7.5% against 0.2% | hit | hit | $4.31M to $4.80M; 10.0% to 7.5% |
| 151 | 117 | L5. Hard bites: how often the lender ends the run | two to four times as often as on standard, and in at most 35% of runs | 22.8% against 7.0%, 3.3 times | 17.1% against 5.1%, 3.4 times | hit | hit | 22.8% to 17.1%; 7.0% to 5.1% |
| 152 | 118a | L6. Hard can be won: the loan is paid by season six | in at least 40% of runs | 72.9% | 79.7% | hit | hit |  |
| 153 | 118b | L6. The next fair is reached within ten seasons | in at least a third as many runs as on standard | 58.8% against 91.0% | 67.6% against 93.7% | hit | hit | 58.8% to 67.6% |
| 154 | 119 | L7. Each part of hard by itself: its share of the extra runs that the lender ends | none over half | interest 27.2%, unrest 5.7%, things that break 29.7%, after closing 5.1%, overcharging 0.0% | interest 28.3%, unrest 5.8%, things that break 35.0%, after closing 6.7%, overcharging 0.0% | hit | hit | 29.7% to 35.0%; 5.1% to 6.7% |
| 155 | 120 | L8. The first season on hard: the loan payment is not missed | in at least 85% of runs | 79.3%, on standard 87.6%. The first season brings $96,000 against $158,000 | 82.2%, on standard 89.3%. The first season brings $134,000 against $196,000 | missed | missed | $96,000 to $134,000; $158,000 to $196,000 |
| 156 | 121 | L9. Today's fair on easy, standard and hard | no goal, so it always counts as hit | first season $1,304,000, $1,225,000, $977,000; six seasons $6.68M, $5.47M, $2.55M; ended 8.0%, 18.5%, 52.1%; loan paid by season six 93.0%, 87.8%, 61.2%; next fair 62.7%, 46.4%, 7.8% | first season $1,416,000, $1,337,000, $1,088,000; six seasons $7.38M, $6.19M, $3.19M; ended 6.5%, 14.2%, 44.9%; loan paid by season six 94.6%, 90.9%, 68.2%; next fair 70.8%, 56.7%, 13.0% | hit | hit | $977,000 to $1,088,000; $6.68M to $7.38M; $5.47M to $6.19M; $2.55M to $3.19M; 8.0% to 6.5%; 18.5% to 14.2%; 52.1% to 44.9%; 61.2% to 68.2%; 62.7% to 70.8%; 46.4% to 56.7%; 7.8% to 13.0% |
| 157 | 122a | E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | missed | missed |  |
| 158 | 122b | E1. Easy: how long rides are down, first season, against standard | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | 25.0% and 25.0% | hit | hit |  |
| 159 | 122c | E1. The same in the hours that broken rides stand still, run-down fair | the same share, within 5 points | 13.8%, 355 hours to 306 | 13.8%, 355 hours to 306 | missed | missed |  |
| 160 | 123 | E2. Easy is still a game with calmer evenings: how far the greedy manager and the one with no security end under the balanced one | goal 116 stays hit: at least $1.0M each over six seasons | $11.49M and $4.17M. In the first season alone no security brings $83,000 against $179,000 | $11.98M and $4.24M. In the first season alone no security brings $121,000 against $217,000 | hit | hit | $83,000 to $121,000; $179,000 to $217,000 |
| 161 | 124 | E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | 4 of 4 hit, 114a 7 of 10 | hit | hit |  |
| 162 | 125 | E4. Today's fair on easy, five managers | no goal, so it always counts as hit | balanced: first season $1,304,000, six seasons $6.68M, ended 8.0%, loan paid by season six 93.0%, next fair 62.7%; cautious: first season $541,000, six seasons $3.07M, ended 34.5%, loan paid by season six 62.5%, next fair 18.5%; default settings: first season $575,000, six seasons $2.92M, ended 33.5%, loan paid by season six 61.5%, next fair 22.5%; greedy: first season $2,417,000, six seasons -$17.46M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $693,000, six seasons -$4.63M, ended 100.0%, loan paid by season six 1.5%, next fair 0.0% | balanced: first season $1,416,000, six seasons $7.38M, ended 6.5%, loan paid by season six 94.6%, next fair 70.8%; cautious: first season $653,000, six seasons $3.76M, ended 25.0%, loan paid by season six 70.5%, next fair 28.0%; default settings: first season $686,000, six seasons $3.61M, ended 27.5%, loan paid by season six 70.0%, next fair 36.0%; greedy: first season $2,518,000, six seasons -$17.20M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $802,000, six seasons -$4.35M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | hit | hit | $6.68M to $7.38M; 8.0% to 6.5%; 62.7% to 70.8%; $541,000 to $653,000; $3.07M to $3.76M; 34.5% to 25.0%; 62.5% to 70.5%; 18.5% to 28.0%; $575,000 to $686,000; $2.92M to $3.61M; 33.5% to 27.5%; 61.5% to 70.0%; 22.5% to 36.0%; $693,000 to $802,000; 1.5% to 2.0% |
| 163 | 126 | H1. Hard, today's fair, a price a quarter over the worth, first season against his own price | between $50,000 and $300,000 less | -$207,000, before $288,000. A quarter over his own price -$463,000, before $228,000 | -$216,000, before $281,000. A quarter over his own price -$477,000, before $218,000 | hit | hit |  |
| 164 | 127 | H2. The same at the run-down fair | no gain | -$240,000, before $137,000 | -$247,000, before $133,000 | hit | hit |  |
| 165 | 128 | H3. Hard: one 50 cent step over the worth, first season, run-down and today's fair | costs under $40,000 | it still earns $48,000 and $127,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | it still earns $47,000 and $126,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | hit | hit |  |
| 166 | 129 | H4. Hard: 10%, a quarter and half over the worth, against his own price | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season $0, -$240,000, -$883,000 and $0, -$207,000, -$1,424,000; six seasons -$0.12M, -$3.47M, -$6.13M and -$1.66M, -$4.98M, -$8.96M | first season -$2,000, -$247,000, -$897,000 and -$3,000, -$216,000, -$1,450,000; six seasons -$0.33M, -$3.82M, -$6.85M and -$1.80M, -$5.47M, -$9.74M | hit | hit | $0 to -$2,000; $0 to -$3,000; -$0.12M to -$0.33M; -$3.47M to -$3.82M; -$6.13M to -$6.85M |
| 167 | 130 | H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run | no goal, so it always counts as hit | the run-down fair -$182,000, -$2.78M, 100.0%, before $172,000, -$2.48M, 100.0%; today's fair $411,000, -$13.69M, 100.0%, before $991,000, -$12.47M, 100.0% | the run-down fair -$153,000, -$2.77M, 100.0%, before $203,000, -$2.46M, 100.0%; today's fair $501,000, -$13.78M, 100.0%, before $1,085,000, -$12.35M, 100.0% | hit | hit | -$182,000 to -$153,000; $172,000 to $203,000; $411,000 to $501,000 |
| 168 | 131 | H6. Hard: runs that changed for managers whose price never passes the grace | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $977,000, $2.55M, 52.1%, before $1,013,000, $2.86M, 47.7% | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,088,000, $3.19M, 44.9%, before $1,125,000, $3.48M, 41.0% | hit | hit | $977,000 to $1,088,000; $2.55M to $3.19M; 52.1% to 44.9%; $1,013,000 to $1,125,000; $2.86M to $3.48M; 47.7% to 41.0% |
| 169 | 132 | E5. Easy: the first season with no security against the balanced manager's, on the same seeds | at most $25,000 above it | $83,000 against $200,000 | $121,000 against $238,000 | hit | hit | $83,000 to $121,000; $200,000 to $238,000 |
| 170 | 133 | E6. The same over six seasons, and how often the lender ends the run | at least $2.0M under it, and ended more often | $4.21M under, ended 10.0% against 0.0% | $4.27M under, ended 7.5% against 0.0% | hit | hit | 10.0% to 7.5% |
| 171 | 134 | H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair | at least $5,000 less at both | $0 and $0, before $124,000 and $194,000 | -$2,000 and -$3,000, before $123,000 and $192,000 | missed | missed | $0 to -$2,000; $0 to -$3,000 |

The rows of targets.csv stay as they are.

# Part 15. Addendum 15: game stalls that get full, and differ by where they stand

The rule `balance.games` of Addendum 14 with new numbers and two additions. More guests want to play, most rounds take longer, and stalls fill up in the evening. Each stall has a number for the foot traffic past it, taken from the map, and draws players by it. Half of the guests who find a stall full try one other stall of the same zone, and the rest walk on. The numbers are in `games` in `src/tunables.ts`. The designer's words and the reasons are in `design/balance/addendum-15-stalls-full.md`.

### Targets 176 to 185

| id | target | goal | measured | result |
|---|---|---|---|---|
| 176a | F1. Open hours in which the stalls were full, all of them together, first season, the balanced manager on standard, the run-down fair | 8.0% to 25.0% | 9.5% | hit |
| 176b | F1. Open hours in which the stalls were full, all of them together, first season, the balanced manager on standard, today's fair | 15.0% to 35.0% | 25.3% | hit |
| 177a | F1. The stall that is full the most, share of its open hours | at most 60% at either fair | the run-down fair 15.5%; today's fair 53.2% | hit |
| 177b | F1. The stall that is full the least at today's fair, share of its open hours | at least 3% | 3.9% | hit |
| 178 | F2. Stalls at today's fair that are full in at least two hours of a Saturday evening, 18:00 to 22:00 | at least half of the 13 | 10.7 on an average Saturday, and half of them or more on 82.7% of Saturdays, 99.9% of the dry ones | hit |
| 179 | F2. Full stalls at today's fair on the Tuesday before noon | at most one in any hour | at most 0 in any hour of 1,000 Tuesdays | hit |
| 180 | F3. Two stalls of the same game in one zone: how much more the one with more foot traffic sells in a season | 10% to 60%, in at least 95% of seasons | 18.2% on average, 15.6% to 32.7%, inside in 100.0% of seasons | hit |
| 181 | F3. Two stalls of a kind anywhere at today's fair: the one with more foot traffic has more plays wanted | every pair | 5 of 5 pairs | hit |
| 182a | F4. The fair's share of game sales in a first season, the run-down fair, the balanced manager on standard | $25,000 to $40,000 | $37,800 | hit |
| 182b | F4. The fair's share of game sales in a first season, today's fair, the balanced manager on standard | $90,000 to $140,000 | $111,900 | hit |
| 182c | F4. The stall with the most sales, share of all game sales | at most a quarter at either fair | the run-down fair 24.0%; today's fair 12.2% | hit |
| 183 | F5. The books of all stalls against the fair's line, and every play that went on to another stall, by the hour, the day and the season, every manager and level at both fairs | the same to the cent | 1,466 seasons, no gap of half a cent | hit |
| 184 | F6. A first season against the code from before Addendum 15, every manager and level at both fairs, twenty seeds each, less the stalls, their line and the totals that hold it | nothing changes | 0 of 30 groups of runs changed | hit |
| 185 | F7. Three seasons without the rule against the code from before the stalls were there, every manager and level at both fairs, five seeds each | nothing changes | 0 of 30 groups of runs changed | hit |

All 14 hit.

### The numbers

#### The kinds of stall, before and now

| kind | at once before | now | minutes a round before | now | most plays an hour before | now | pull before: families, adults, seniors, teens | now |
|---|---|---|---|---|---|---|---|---|
| water-race | 10 | 10 | 4 | 8 | 150 | 75 | 1.3, 0.9, 0.6, 1.2 | 1.3, 0.9, 0.6, 1.2 |
| balloons | 4 | 4 | 2 | 3.5 | 120 | 68.6 | 0.8, 1.1, 0.7, 1.2 | 0.8, 1.1, 0.7, 1.2 |
| bottles | 3 | 3 | 5 | 4.5 | 36 | 40 | 0.6, 1.1, 0.6, 1.1 | 0.5, 1.3, 0.6, 1.3 |
| three-games | 6 | 3 | 3 | 3 | 120 | 60 | 0.9, 1, 0.8, 1.2 | 0.9, 1, 0.8, 1.2 |
| duck-pond | 8 | 8 | 3 | 6 | 160 | 80 | 1.6, 0.2, 0.7, 0.1 | 1.6, 0.4, 0.7, 0.5 |
| star-toss | 6 | 6 | 1.5 | 2 | 240 | 180 | 1, 1, 1, 1.2 | 1, 1, 1, 1.2 |
| pony-dash | 7 | 7 | 4 | 8 | 105 | 52.5 | 1.4, 0.7, 0.9, 0.8 | 1.4, 0.7, 0.9, 0.8 |
| prize-patch | 4 | 3 | 1.5 | 3 | 160 | 60 | 1, 0.5, 0.9, 0.5 | 1, 0.5, 0.9, 0.5 |

Prices, prizes and crews are as they were.

#### The foot traffic past each stall, from the map

| stall | kind | to the middle of the main walk | behind food stands | to a wristband hut | ride beside it | to the edge of that ride | from the walk | from the hut | from the ride | foot traffic |
|---|---|---|---|---|---|---|---|---|---|---|
| midway-main-1 | water-race | 17 | no | 32 | wheel | 22 | 0.72 | 0.29 | 0.23 | 1.25 |
| midway-main-2 | balloons | 27 | yes | 15 | tents | 10 | 0.22 | 0.38 | 0.2 | 0.8 |
| midway-main-3 | bottles | 27 | yes | 32 | tents | 13 | 0.23 | 0.29 | 0.17 | 0.7 |
| midway-main-4 | three-games | 27 | yes | 49 | tents | 26 | 0.23 | 0.21 | 0.11 | 0.55 |
| midway-main-5 | duck-pond | 27 | yes | 67 | tents | 11 | 0.23 | 0.16 | 0.19 | 0.55 |
| midway-main-6 | star-toss | 17 | no | 48 | wheel | 25 | 0.71 | 0.22 | 0.21 | 1.15 |
| midway-small-1 | pony-dash | 16 | no | 51 | funhouse | 17 | 0.76 | 0.21 | 0.16 | 1.15 |
| midway-small-2 | balloons | 17 | no | 45 | funhouse | 19 | 0.72 | 0.23 | 0.16 | 1.1 |
| midway-small-3 | prize-patch | 18 | no | 44 | funhouse | 29 | 0.7 | 0.23 | 0.11 | 1.05 |
| little-acorn-land-1 | duck-pond | 11 | no | 76 | carousel | 24 | 0.96 | 0.13 | 0.13 | 1.25 |
| little-acorn-land-2 | star-toss | 11 | no | 174 | small | 20 | 0.95 | 0.02 | 0.1 | 1.1 |
| little-acorn-land-3 | bottles | 13 | no | 34 | small | 23 | 0.89 | 0.28 | 0.09 | 1.25 |
| little-acorn-land-4 | pony-dash | 22 | no | 148 | small | 14 | 0.58 | 0.04 | 0.12 | 0.75 |

Traffic = walk + hut + ride, rounded to 0.05, and 1 is a usual stall. Distances are in metres. The weights are in `PASSING` in src/runners/foot_traffic.ts.

### How the stalls fill

#### All stalls of a fair in its first season, before and now

| fair | what | Addendum 14 | now |
|---|---|---|---|
| the run-down fair | plays | 9,548 | 26,623 |
| the run-down fair | sales $ | 39,420 | 107,970 |
| the run-down fair | the fair's share $ | 13,800 | 37,790 |
| the run-down fair | hours a stall was full, all stalls | 0 | 93.6 |
| the run-down fair | % of open hours | 0 | 9.5 |
| the run-down fair | plays for every 100 guests | 1.6 | 4.5 |
| the run-down fair | lowest and highest share in one season $ | 4830 to 17300 | 13260 to 46720 |
| today's fair | plays | 33,814 | 81,306 |
| today's fair | sales $ | 141,120 | 319,840 |
| today's fair | the fair's share $ | 49,390 | 111,940 |
| today's fair | hours a stall was full, all stalls | 17.4 | 541.6 |
| today's fair | % of open hours | 0.8 | 25.3 |
| today's fair | plays for every 100 guests | 3.2 | 7.8 |
| today's fair | lowest and highest share in one season $ | 17300 to 61470 | 41890 to 134370 |

The balanced manager on standard, the mean of 1000 seeds. Before is what Addendum 14 measured on 1,000.

#### How each kind fills

| fair | kind | stalls | most plays an hour | open hours it was full % | plays wanted there that were lost % | dry Saturdays on which it was full at all % | the hour at which it was first full on half of those |
|---|---|---|---|---|---|---|---|
| the run-down fair | water-race | 1 | 75 | 14.1 | 8.2 | 99.9 | 18:00 |
| the run-down fair | balloons | 1 | 68.6 | 8.7 | 1.4 | 99.9 | 18:00 |
| the run-down fair | bottles | 1 | 40 | 15.3 | 9.8 | 99.9 | 18:00 |
| the run-down fair | duck-pond | 1 | 80 | 3.2 | 0.4 | 78.9 | 18:00 |
| the run-down fair | star-toss | 1 | 180 | 0 | 0 | 0 | never |
| the run-down fair | pony-dash | 1 | 52.5 | 15.5 | 9 | 99.9 | 18:00 |
| today's fair | water-race | 1 | 75 | 27.4 | 21.9 | 99.9 | 17:00 |
| today's fair | balloons | 2 | 68.6 | 24.1 | 17.2 | 99.9 | 18:00 |
| today's fair | bottles | 2 | 40 | 41 | 19.6 | 99.9 | 14:00 |
| today's fair | three-games | 1 | 60 | 19.5 | 6.1 | 99.9 | 18:00 |
| today's fair | duck-pond | 2 | 80 | 25 | 6.8 | 99.9 | 17:00 |
| today's fair | star-toss | 2 | 180 | 8.1 | 0.4 | 98.9 | 18:00 |
| today's fair | pony-dash | 2 | 52.5 | 32.8 | 14.9 | 99.9 | 16:00 |
| today's fair | prize-patch | 1 | 60 | 20.4 | 7.5 | 99.9 | 18:00 |

#### Every stall: who came, who played and who was turned away

| fair | stall | kind | foot traffic | plays wanted there | plays | of them by guests who found another stall full | wanted there and played at another stall | lost | open hours it was full % |
|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | midway-main-1 | water-race | 1.25 | 5,659 | 5,147 | 2 | 52 | 462 | 14.1 |
| the run-down fair | midway-main-2 | balloons | 0.8 | 3,420 | 3,519 | 147 | 0 | 48 | 8.7 |
| the run-down fair | midway-main-3 | bottles | 0.7 | 3,077 | 2,734 | 0 | 41 | 302 | 15.3 |
| the run-down fair | midway-small-1 | pony-dash | 1.15 | 4,230 | 3,792 | 0 | 56 | 382 | 15.5 |
| the run-down fair | little-acorn-land-1 | duck-pond | 1.25 | 6,518 | 6,469 | 0 | 24 | 24 | 3.2 |
| the run-down fair | little-acorn-land-2 | star-toss | 1.1 | 4,937 | 4,961 | 24 | 0 | 0 | 0 |
| today's fair | midway-main-1 | water-race | 1.25 | 10,050 | 7,225 | 1 | 620 | 2,206 | 27.4 |
| today's fair | midway-main-2 | balloons | 0.8 | 6,069 | 5,230 | 45 | 133 | 751 | 22.5 |
| today's fair | midway-main-3 | bottles | 0.7 | 5,456 | 3,771 | 0 | 369 | 1,317 | 28.7 |
| today's fair | midway-main-4 | three-games | 0.55 | 4,154 | 4,039 | 160 | 23 | 251 | 19.5 |
| today's fair | midway-main-5 | duck-pond | 0.55 | 2,912 | 3,628 | 715 | 0 | 0 | 7.8 |
| today's fair | midway-main-6 | star-toss | 1.15 | 8,899 | 9,949 | 1,122 | 2 | 70 | 12.4 |
| today's fair | midway-small-1 | pony-dash | 1.15 | 7,518 | 5,317 | 0 | 504 | 1,698 | 29.3 |
| today's fair | midway-small-2 | balloons | 1.1 | 8,345 | 6,171 | 4 | 450 | 1,727 | 25.7 |
| today's fair | midway-small-3 | prize-patch | 1.05 | 4,677 | 4,379 | 102 | 46 | 353 | 20.4 |
| today's fair | little-acorn-land-1 | duck-pond | 1.25 | 11,469 | 9,731 | 22 | 786 | 974 | 42.1 |
| today's fair | little-acorn-land-2 | star-toss | 1.1 | 8,676 | 10,711 | 2,035 | 0 | 0 | 3.9 |
| today's fair | little-acorn-land-3 | bottles | 1.25 | 7,288 | 5,118 | 0 | 990 | 1,181 | 53.2 |
| today's fair | little-acorn-land-4 | pony-dash | 0.75 | 6,739 | 6,038 | 45 | 326 | 420 | 36.3 |

Plays wanted there = plays - those by guests from another stall + those played elsewhere + lost.

#### When the stalls are full

| fair | hour | full stalls on a Saturday, mean | full stalls on the Tuesday, mean | most on any Tuesday |
|---|---|---|---|---|
| the run-down fair | 9:00 | 0 | 0 | 0 |
| the run-down fair | 10:00 | 0 | 0 | 0 |
| the run-down fair | 11:00 | 0 | 0 | 0 |
| the run-down fair | 12:00 | 0 | 0 | 0 |
| the run-down fair | 13:00 | 0 | 0 | 0 |
| the run-down fair | 14:00 | 0 | 0 | 0 |
| the run-down fair | 15:00 | 0 | 0 | 0 |
| the run-down fair | 16:00 | 0 | 0 | 0 |
| the run-down fair | 17:00 | 0 | 0 | 0 |
| the run-down fair | 18:00 | 3.7 | 0 | 1 |
| the run-down fair | 19:00 | 3.9 | 1.4 | 3 |
| the run-down fair | 20:00 | 3.9 | 1 | 3 |
| the run-down fair | 21:00 | 4 | 0 | 2 |
| the run-down fair | 22:00 | 0 | 0 | 0 |
| today's fair | 9:00 | 0 | 0 | 0 |
| today's fair | 10:00 | 0 | 0 | 0 |
| today's fair | 11:00 | 1.1 | 0 | 0 |
| today's fair | 12:00 | 2 | 0 | 0 |
| today's fair | 13:00 | 2.2 | 0.4 | 2 |
| today's fair | 14:00 | 2.2 | 0.7 | 2 |
| today's fair | 15:00 | 2.2 | 0.7 | 2 |
| today's fair | 16:00 | 2.6 | 0.7 | 2 |
| today's fair | 17:00 | 5 | 1.6 | 3 |
| today's fair | 18:00 | 10.2 | 6.9 | 10 |
| today's fair | 19:00 | 10.6 | 8.4 | 11 |
| today's fair | 20:00 | 10.7 | 8 | 11 |
| today's fair | 21:00 | 10.6 | 6.7 | 10 |
| today's fair | 22:00 | 4 | 1 | 5 |

Whatever the weather. Today's fair has 13 stalls and the run-down fair 6.

### Where a stall stands

#### Two stalls of the same game in one zone

| fair | kind | more foot traffic | less | sales $ | sales $ of the other | more, mean % | least in a season % | most % | seasons from 10% to 60% % |
|---|---|---|---|---|---|---|---|---|---|
| today's fair | balloons | midway-small-2 (1.1) | midway-main-2 (0.8) | 30,860 | 26,150 | 18.2 | 15.6 | 32.7 | 100 |

The run-down fair has no two of a kind in one zone.

#### Two stalls of a kind anywhere at the fair: foot traffic and plays wanted

| kind | stall | foot traffic | plays wanted | the other | foot traffic | plays wanted | the same zone |
|---|---|---|---|---|---|---|---|
| star-toss | midway-main-6 | 1.15 | 8,899 | little-acorn-land-2 | 1.1 | 8,676 | no |
| pony-dash | midway-small-1 | 1.15 | 7,518 | little-acorn-land-4 | 0.75 | 6,739 | no |
| balloons | midway-small-2 | 1.1 | 8,345 | midway-main-2 | 0.8 | 6,069 | yes |
| duck-pond | little-acorn-land-1 | 1.25 | 11,469 | midway-main-5 | 0.55 | 2,912 | no |
| bottles | little-acorn-land-3 | 1.25 | 7,288 | midway-main-3 | 0.7 | 5,456 | no |

### Sales

#### Sales of every stall, before and now

| fair | stall | kind | sales $ before | now | the fair's share $ before | now | % of all sales now | the carnival keeps $ now |
|---|---|---|---|---|---|---|---|---|
| the run-down fair | midway-main-1 | water-race | 8,340 | 25,730 | 2,920 | 9,010 | 23.8 | 8,300 |
| the run-down fair | midway-main-2 | balloons | 7,860 | 17,600 | 2,750 | 6,160 | 16.3 | 6,020 |
| the run-down fair | midway-main-3 | bottles | 7,160 | 13,670 | 2,510 | 4,790 | 12.7 | 2,200 |
| the run-down fair | midway-small-1 | pony-dash | 5,420 | 15,170 | 1,900 | 5,310 | 14 | 5,230 |
| the run-down fair | little-acorn-land-1 | duck-pond | 7,190 | 25,880 | 2,520 | 9,060 | 24 | 5,870 |
| the run-down fair | little-acorn-land-2 | star-toss | 3,450 | 9,920 | 1,210 | 3,470 | 9.2 | 3,360 |
| today's fair | midway-main-1 | water-race | 14,820 | 36,120 | 5,190 | 12,640 | 11.3 | 13,190 |
| today's fair | midway-main-2 | balloons | 13,960 | 26,150 | 4,890 | 9,150 | 8.2 | 9,870 |
| today's fair | midway-main-3 | bottles | 11,950 | 18,850 | 4,180 | 6,600 | 5.9 | 3,760 |
| today's fair | midway-main-4 | three-games | 13,910 | 20,200 | 4,870 | 7,070 | 6.3 | 4,890 |
| today's fair | midway-main-5 | duck-pond | 5,310 | 14,510 | 1,860 | 5,080 | 4.5 | 2,460 |
| today's fair | midway-main-6 | star-toss | 5,700 | 19,900 | 2,000 | 6,960 | 6.2 | 8,650 |
| today's fair | midway-small-1 | pony-dash | 9,640 | 21,270 | 3,370 | 7,440 | 6.6 | 8,100 |
| today's fair | midway-small-2 | balloons | 13,960 | 30,860 | 4,890 | 10,800 | 9.6 | 11,990 |
| today's fair | midway-small-3 | prize-patch | 8,200 | 21,900 | 2,870 | 7,660 | 6.8 | 3,580 |
| today's fair | little-acorn-land-1 | duck-pond | 12,650 | 38,920 | 4,430 | 13,620 | 12.2 | 9,780 |
| today's fair | little-acorn-land-2 | star-toss | 6,060 | 21,420 | 2,120 | 7,500 | 6.7 | 9,460 |
| today's fair | little-acorn-land-3 | bottles | 11,320 | 25,590 | 3,960 | 8,960 | 8 | 5,780 |
| today's fair | little-acorn-land-4 | pony-dash | 13,630 | 24,150 | 4,770 | 8,450 | 7.6 | 9,450 |

### The older goals again

#### The goals of table 116 with stalls that get full, beside what Addendum 14 measured

34 of 41 are hit, where 35 were. 142 was hit and is now missed.

| row it measures again | first measured as | goal | asked | Addendum 14 | now | Addendum 14 | now | moved by over a tenth of its value |
|---|---|---|---|---|---|---|---|---|
| 135 |  | A1. Easy and standard: each of the nine cards on the Monday, first season against no theme | at least level, within $2,000, for all nine at both fairs | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,400; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,200; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,500; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,500 | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,600 | hit | hit |  |
| 136 |  | A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it | nothing changes, so a theme day there costs what it did | 0 of 80 runs changed. the run-down fair: Family Discount Day -$31,000 to Cause Day -$1,000; today's fair: Family Discount Day -$62,000 to Kids Day $15,800 | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,800 to Cause Day -$1,000; today's fair: Family Discount Day -$61,700 to Kids Day $16,000 | hit | hit |  |
| 137a |  | A3. The same card on the second Saturday against the Monday, easy and standard, both fairs | earns less, for every card | 36 of 36 | 36 of 36 | hit | hit |  |
| 137b |  | A3. The best twelve themed days found against the best six, standard | no more money in the first season | the run-down fair -$8,400 against $2,800; today's fair $51,400 against $61,900 | the run-down fair -$7,900 against $3,300; today's fair $52,300 against $62,800 | hit | hit | $2,800 to $3,300 |
| 137c |  | A3. Extra guests of the second run of a card against a first run on the same day | fewer, for every card | 59.7% to 69.6% | 59.7% to 69.6% | hit | hit |  |
| 137d |  | A3. The most that any card earns on the Monday, standard | at most $60,000 at either fair | the run-down fair: Family Discount Day $2,200; today's fair: Kids Day $22,500 | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,600 | hit | hit |  |
| 138 |  | A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it | nothing changes | 0 of 240 runs changed | 0 of 240 runs changed | hit | hit |  |
| 139 |  | B1. The balanced manager with his calendar against none, first season, easy and standard | more money, and guests no less satisfied | the run-down fair on easy $193,000 against $160,000, satisfaction 59.6 against 58.3; the run-down fair on standard $172,000 against $141,000, satisfaction 58.7 against 57.5; today's fair on easy $1,354,000 against $1,156,000, satisfaction 73.1 against 71.8; today's fair on standard $1,274,000 against $1,102,000, satisfaction 72.3 against 71.0 | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,416,000 against $1,219,000, satisfaction 73.1 against 71.8; today's fair on standard $1,337,000 against $1,165,000, satisfaction 72.3 against 71.0 | hit | hit | $193,000 to $217,000; $160,000 to $183,000; $172,000 to $196,000; $141,000 to $165,000 |
| 140 |  | B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run | none of them worse | the run-down fair on easy $8.70M against $8.00M, name 94.8% against 92.0%, visitors 897,665 against 832,178, ended 0.2% against 0.4%; the run-down fair on standard $7.55M against $6.87M, name 92.6% against 89.9%, visitors 876,954 against 815,118, ended 6.5% against 9.0%; today's fair on easy $6.99M against $4.90M, name 101.3% against 99.6%, visitors 1,023,724 against 979,485, ended 4.5% against 8.4%; today's fair on standard $5.79M against $4.01M, name 100.3% against 98.8%, visitors 1,012,018 against 971,662, ended 11.7% against 21.0% | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $7.38M against $5.29M, name 101.4% against 99.6%, visitors 1,024,968 against 979,208, ended 3.4% against 6.8%; today's fair on standard $6.19M against $4.43M, name 100.3% against 98.9%, visitors 1,012,706 against 973,113, ended 10.1% against 17.6% | hit | hit | 0.4% to 0.3%; 6.5% to 5.1%; 4.5% to 3.4%; 8.4% to 6.8%; $4.01M to $4.43M; 11.7% to 10.1%; 21.0% to 17.6% |
| 141 |  | B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs | nothing changes | 0 of 1,200 runs changed | 0 of 1,200 runs changed | hit | hit |  |
| 142 |  | B4. With the calendars: how often the lender ends the balanced manager's run on hard, run-down fair, ten seasons | 20% to 30%, about one run in four | 20.4% | 17.1% | hit | missed | 20.4% to 17.1% |
| 143a |  | B4. Easy: what his calendar adds to the balanced manager's first season, the run-down fair | moves it by at most $100,000 | $33,000 | $34,000 | hit | hit |  |
| 143b |  | B4. Easy: what his calendar adds to the balanced manager's first season, today's fair | moves it by at most $100,000 | $197,000 | $197,000 | missed | missed |  |
| 144 | 113 | L1. Standard named against no level said, both fairs, six seasons | nothing changes | 0 of 200 seeds changed | 0 of 200 seeds changed | hit | hit |  |
| 145 | 114a | L2. Money over six seasons on easy, standard and hard, five managers at both fairs | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$2.99M, -$2.13M, -$2.78M; greedy at today's fair -$17.36M, -$11.44M, -$13.62M; no security at today's fair -$4.52M, -$3.78M, -$4.83M | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.09M, -$2.77M; greedy at today's fair -$17.20M, -$11.32M, -$13.78M; no security at today's fair -$4.35M, -$3.66M, -$4.83M | missed | missed |  |
| 146 | 114b | L2. How often the lender ends the run within ten seasons, the same | does not fall from level to level for any of the ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 147 | 114c | L2. Money in the first season, which every run plays, the same | falls from level to level for all ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 148 | 115a | L3. Easy: how often the lender ends the run | at most half as often as on standard | 0.2% against 6.5% | 0.2% against 5.1% | hit | hit | 6.5% to 5.1% |
| 149 | 115b | L3. The same for the default settings | at most two thirds as often | 17.0% against 46.5% | 11.0% against 39.5% | hit | hit | 17.0% to 11.0%; 46.5% to 39.5% |
| 150 | 116 | L4. Easy is still a game: the greedy manager and the one with no security against the balanced one | both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended | -$2.99M and $4.51M against $8.70M; ended 100.0% and 8.5% against 0.2% | -$2.94M and $4.80M against $9.03M; ended 100.0% and 7.5% against 0.2% | hit | hit | 8.5% to 7.5% |
| 151 | 117 | L5. Hard bites: how often the lender ends the run | two to four times as often as on standard, and in at most 35% of runs | 20.4% against 6.5%, 3.1 times | 17.1% against 5.1%, 3.4 times | hit | hit | 20.4% to 17.1%; 6.5% to 5.1% |
| 152 | 118a | L6. Hard can be won: the loan is paid by season six | in at least 40% of runs | 75.9% | 79.7% | hit | hit |  |
| 153 | 118b | L6. The next fair is reached within ten seasons | in at least a third as many runs as on standard | 62.4% against 91.9% | 67.6% against 93.7% | hit | hit |  |
| 154 | 119 | L7. Each part of hard by itself: its share of the extra runs that the lender ends | none over half | interest 23.7%, unrest 5.8%, things that break 30.2%, after closing 2.9%, overcharging 0.0% | interest 28.3%, unrest 5.8%, things that break 35.0%, after closing 6.7%, overcharging 0.0% | hit | hit | 23.7% to 28.3%; 30.2% to 35.0%; 2.9% to 6.7% |
| 155 | 120 | L8. The first season on hard: the loan payment is not missed | in at least 85% of runs | 80.3%, on standard 88.3%. The first season brings $110,000 against $172,000 | 82.2%, on standard 89.3%. The first season brings $134,000 against $196,000 | missed | missed | $110,000 to $134,000; $172,000 to $196,000 |
| 156 | 121 | L9. Today's fair on easy, standard and hard | no goal, so it always counts as hit | first season $1,354,000, $1,274,000, $1,026,000; six seasons $6.99M, $5.79M, $2.83M; ended 7.3%, 16.9%, 48.3%; loan paid by season six 93.6%, 89.2%, 64.9%; next fair 66.2%, 51.1%, 9.4% | first season $1,416,000, $1,337,000, $1,088,000; six seasons $7.38M, $6.19M, $3.19M; ended 6.5%, 14.2%, 44.9%; loan paid by season six 94.6%, 90.9%, 68.2%; next fair 70.8%, 56.7%, 13.0% | hit | hit | $2.83M to $3.19M; 7.3% to 6.5%; 16.9% to 14.2%; 51.1% to 56.7%; 9.4% to 13.0% |
| 157 | 122a | E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | missed | missed |  |
| 158 | 122b | E1. Easy: how long rides are down, first season, against standard | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | 25.0% and 25.0% | hit | hit |  |
| 159 | 122c | E1. The same in the hours that broken rides stand still, run-down fair | the same share, within 5 points | 13.8%, 355 hours to 306 | 13.8%, 355 hours to 306 | missed | missed |  |
| 160 | 123 | E2. Easy is still a game with calmer evenings: how far the greedy manager and the one with no security end under the balanced one | goal 116 stays hit: at least $1.0M each over six seasons | $11.69M and $4.20M. In the first season alone no security brings $97,000 against $193,000 | $11.98M and $4.24M. In the first season alone no security brings $121,000 against $217,000 | hit | hit | $97,000 to $121,000; $193,000 to $217,000 |
| 161 | 124 | E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | 4 of 4 hit, 114a 7 of 10 | hit | hit |  |
| 162 | 125 | E4. Today's fair on easy, five managers | no goal, so it always counts as hit | balanced: first season $1,354,000, six seasons $6.99M, ended 7.3%, loan paid by season six 93.6%, next fair 66.2%; cautious: first season $589,000, six seasons $3.37M, ended 28.0%, loan paid by season six 65.5%, next fair 20.0%; default settings: first season $623,000, six seasons $3.20M, ended 31.5%, loan paid by season six 64.5%, next fair 30.0%; greedy: first season $2,459,000, six seasons -$17.36M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $741,000, six seasons -$4.52M, ended 100.0%, loan paid by season six 1.5%, next fair 0.0% | balanced: first season $1,416,000, six seasons $7.38M, ended 6.5%, loan paid by season six 94.6%, next fair 70.8%; cautious: first season $653,000, six seasons $3.76M, ended 25.0%, loan paid by season six 70.5%, next fair 28.0%; default settings: first season $686,000, six seasons $3.61M, ended 27.5%, loan paid by season six 70.0%, next fair 36.0%; greedy: first season $2,518,000, six seasons -$17.20M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $802,000, six seasons -$4.35M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | hit | hit | 7.3% to 6.5%; $589,000 to $653,000; $3.37M to $3.76M; 28.0% to 25.0%; 20.0% to 28.0%; $623,000 to $686,000; $3.20M to $3.61M; 31.5% to 27.5%; 30.0% to 36.0%; 1.5% to 2.0% |
| 163 | 126 | H1. Hard, today's fair, a price a quarter over the worth, first season against his own price | between $50,000 and $300,000 less | -$213,000, before $283,000. A quarter over his own price -$472,000, before $221,000 | -$216,000, before $281,000. A quarter over his own price -$477,000, before $218,000 | hit | hit |  |
| 164 | 127 | H2. The same at the run-down fair | no gain | -$243,000, before $135,000 | -$247,000, before $133,000 | hit | hit |  |
| 165 | 128 | H3. Hard: one 50 cent step over the worth, first season, run-down and today's fair | costs under $40,000 | it still earns $48,000 and $127,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | it still earns $47,000 and $126,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | hit | hit |  |
| 166 | 129 | H4. Hard: 10%, a quarter and half over the worth, against his own price | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season -$1,000, -$243,000, -$889,000 and -$2,000, -$213,000, -$1,439,000; six seasons -$0.24M, -$3.63M, -$6.42M and -$1.74M, -$5.22M, -$9.30M | first season -$2,000, -$247,000, -$897,000 and -$3,000, -$216,000, -$1,450,000; six seasons -$0.33M, -$3.82M, -$6.85M and -$1.80M, -$5.47M, -$9.74M | hit | hit | -$1,000 to -$2,000; -$2,000 to -$3,000; -$0.24M to -$0.33M |
| 167 | 130 | H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run | no goal, so it always counts as hit | the run-down fair -$172,000, -$2.78M, 100.0%, before $183,000, -$2.49M, 100.0%; today's fair $447,000, -$13.62M, 100.0%, before $1,030,000, -$12.43M, 100.0% | the run-down fair -$153,000, -$2.77M, 100.0%, before $203,000, -$2.46M, 100.0%; today's fair $501,000, -$13.78M, 100.0%, before $1,085,000, -$12.35M, 100.0% | hit | hit | -$172,000 to -$153,000; $183,000 to $203,000; $447,000 to $501,000 |
| 168 | 131 | H6. Hard: runs that changed for managers whose price never passes the grace | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,026,000, $2.83M, 48.3%, before $1,063,000, $3.11M, 45.0% | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,088,000, $3.19M, 44.9%, before $1,125,000, $3.48M, 41.0% | hit | hit | $2.83M to $3.19M; $3.11M to $3.48M |
| 169 | 132 | E5. Easy: the first season with no security against the balanced manager's, on the same seeds | at most $25,000 above it | $97,000 against $214,000 | $121,000 against $238,000 | hit | hit | $97,000 to $121,000; $214,000 to $238,000 |
| 170 | 133 | E6. The same over six seasons, and how often the lender ends the run | at least $2.0M under it, and ended more often | $4.21M under, ended 8.5% against 0.0% | $4.27M under, ended 7.5% against 0.0% | hit | hit | 8.5% to 7.5% |
| 171 | 134 | H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair | at least $5,000 less at both | -$1,000 and -$2,000, before $123,000 and $193,000 | -$2,000 and -$3,000, before $123,000 and $192,000 | missed | missed | -$1,000 to -$2,000; -$2,000 to -$3,000 |

Measured on the same seeds. The rows of targets.csv stay as they are.

# Part 16. Addendum 16: restrooms and shade that count at today's fair

One rule, `balance.todaysGrounds`, off in every older run and part of the game's rules. With it restrooms and shade count at a fair that starts as today's has, by the rules of the run-down fair. Until now nobody waited for a restroom there and its shade did nothing. The chairlift, the butter display and the dairy counter stay as they were. The managers have a restroom plan for that fair, and the default settings keep the full crew of attendants they always had. The numbers are in `todaysGrounds` in `src/tunables.ts`, and the reasons are in `design/balance/addendum-16-todays-grounds.md`.

### Targets 186 to 192

| id | target | goal | measured | result |
|---|---|---|---|---|
| 186a | T1. Today's fair with the balanced manager's restroom plan, against the same fair without the rule: money in the first season, standard and easy | within 3% | $1,282,000 against $1,337,000 on standard, -4.1%; $1,358,000 against $1,416,000 on easy, -4.1% | missed |
| 186b | T1. The same in visitors | within 2% | 1,044,990 against 1,044,741 on standard, 0.0%; 1,045,923 against 1,045,788 on easy, 0.0% | hit |
| 187 | T2. Guests who go home over restroom lines at today's fair with his plan, standard | fewer than 1 in 200 | 4,759 of 1,044,990, 1 in 220 | hit |
| 188a | T3. The two Saturdays with no units and no attendants, against his plan, standard | a wait of at least 8 minutes in some zone, more guests gone home, and at least 1 point less satisfaction | the longest wait 13.1 minutes against 12.6, gone home 2,905 a day against 1,935, 3.9 points less | hit |
| 188b | T3. A hot Saturday with the shade today's fair has, against none, with his cooling stations | more satisfied guests | 72.05 points against 72.08; points for the heat -1.98 against -2.00; 2,622 against 2,665 leave for the heat; money $1,086,000 against $1,100,000 | missed |
| 188c | T3. A hot Saturday with the shade today's fair has, against none, with no cooling station | more satisfied guests | 69.08 points against 68.92; points for the heat -5.68 against -6.00; 7,733 against 8,557 leave for the heat; money $1,076,000 against $1,086,000 | hit |
| 189 | T4. The balanced, the cautious and the greedy manager: what they spend on units and attendants, and the points their guests take off for restrooms | each spends less than the one before and loses more points | $81,000, $57,000, $0; -1.3, -1.7, -4.7 points; gone home 1 in 220, 1 in 208, 1 in 350; longest wait at weekends 11.4, 11.8, 10.3 minutes; first season $1,282,000, $516,000, $2,067,000, without the rule $1,337,000, $547,000, $2,041,000 | hit |
| 190 | T5. Six seasons of the balanced manager at today's fair on standard, with the rule against without it | no goal, so it always counts as hit | money $5.93M against $6.32M; the fair's name 100.5% against 100.4%; visitors in season six 1,010,873 against 1,010,558; ended by the lender 12.0% against 9.5% | hit |
| 191 | T6. Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each | nothing changes | 0 of 30 groups of runs changed | hit |
| 192 | T6. Six seasons of the run-down fair with the rule and without it, every manager and level | nothing changes | 0 of 600 runs changed, 2,832 seasons | hit |

- 186a is missed: about 4% is left after today's fair was corrected for the attendants it already had. It is the rent of his portable units, which keep guests from going home, and what guests spend less while they rest in the shade. Table 130 has each by itself.
- 188b is missed: he has a cooling station in every zone but one, and a station does what shade does. What is left is that guests on their way to the shade crowd into fewer zones, where the lines for food and restrooms grow by about as much.

### What the fair has and what the managers do

#### Restrooms and shade at today's fair by zone

| zone | buildings | open | visits an hour they can serve | open at the run-down fair | depth of shade, 0 to 1 | shaded places | at the run-down fair |
|---|---|---|---|---|---|---|---|
| Gate Plaza | 3 | 3 | 1,296 | 2 | 0.35 | 700 | 700 |
| Food Row | 0 | 0 | 0 | 0 | 0.25 | 500 | 500 |
| Midway | 0 | 0 | 0 | 0 | 0.2 | 300 | 300 |
| Kiddieland and Park | 3 | 3 | 1,296 | 2 | 0.9 | 4,500 | 2,250 |
| Barns and Exhibits | 15 | 15 | 6,480 | 10 | indoors | indoors | indoors |
| Concert Hall | 2 | 2 | 864 | 1 | indoors | indoors | indoors |

#### What each manager does about restrooms and shade at today's fair

| manager | portable units | where | rent $ | attendants, Monday to Friday | at weekends | their wages for the season $ | rent and wages $ | trees, a zone each winter |
|---|---|---|---|---|---|---|---|---|
| balanced, and no security | 45 | 20 in Food Row, 20 in Midway, 5 in Kiddieland and Park | 28,100 | 46 | 55 | 53,200 | 81,200 | Food Row, then Gate Plaza, then Midway |
| cautious | 10 | 5 in Food Row, 5 in Midway | 6,700 | 46 | 46 | 49,900 | 56,600 | none |
| greedy | 0 | none | 0 | 0 | 0 | 0 | 0 | none |
| default settings | 0 | none | 0 | 46 | 46 | 49,900 | 49,900 | none |

One unit in twenty in each zone is accessible. 46 attendants are a full crew for 23 buildings. The default settings have no plan of their own: a full crew every day is what they always had, and it counts here now.

### A first season

#### Today's fair with the rule and without it, first season

| level | season 1 net $, without | with | the rule $ | the rule % | visitors, without | with | the rule % | satisfaction, without | with | guests gone home over the lines | of all visitors |
|---|---|---|---|---|---|---|---|---|---|---|---|
| easy | 1,416,400 | 1,358,200 | -58,200 | -4.1 | 1,045,788 | 1,045,923 | 0.01 | 73.1 | 73.2 | 4,693 | 1 in 223 |
| standard | 1,337,000 | 1,282,300 | -54,700 | -4.1 | 1,044,741 | 1,044,990 | 0.02 | 72.3 | 72.4 | 4,759 | 1 in 220 |
| hard | 1,088,100 | 1,036,100 | -52,000 | -4.8 | 1,036,203 | 1,036,512 | 0.03 | 71.1 | 71.2 | 4,557 | 1 in 227 |

The balanced manager with his plan, 1000 seeds.

#### What each part costs today's fair, first season on standard

| what counts and what he does | season 1 net $ | against the fair without the rule $ | % | units $ | attendants $ | gone home | points for the lines | points for the state of the buildings | satisfaction |
|---|---|---|---|---|---|---|---|---|---|
| neither counts: the fair without the rule | 1,337,000 | 0 | 0 | 0 | 0 | none | 0 | 0 | 72.3 |
| only the shade counts | 1,362,900 | 25,900 | 1.9 | 0 | 0 | none | 0 | 0 | 73.6 |
| both count, no units and no attendants | 1,361,700 | 24,700 | 1.8 | 0 | 0 | 1 in 123 | -0.92 | -4.24 | 68.6 |
| his units and no attendants | 1,335,400 | -1,600 | -0.1 | 28,100 | 0 | 1 in 220 | -0.68 | -4 | 69 |
| the least that keeps it under 1 in 200: 40 units and no attendants | 1,338,800 | 1,800 | 0.1 | 24,700 | 0 | 1 in 206 | -0.71 | -4.02 | 69 |
| his attendants and no units | 1,308,500 | -28,500 | -2.1 | 0 | 53,200 | 1 in 123 | -0.92 | -0.5 | 72.3 |
| his own plan | 1,282,300 | -54,700 | -4.1 | 28,100 | 53,200 | 1 in 220 | -0.68 | -0.62 | 72.4 |

The balanced manager, 1000 seeds. The shade costs money because guests who rest in it spend 65% of what the others do.

#### The wait for a restroom at today's fair, first season on standard

| what the balanced manager does | zone | Monday to Friday, minutes | weekends | the two Saturdays |
|---|---|---|---|---|
| his own plan | Gate Plaza | 0.5 | 5.7 | 8.9 |
| his own plan | Food Row | 3.4 | 11.3 | 12.5 |
| his own plan | Midway | 3.6 | 11.4 | 12.6 |
| his own plan | Kiddieland and Park | 1.2 | 9 | 11.1 |
| his own plan | Barns and Exhibits | 0 | 0 | 0 |
| his own plan | Concert Hall | 2.7 | 8.7 | 12 |
| no units and no attendants | Gate Plaza | 0.6 | 6.2 | 9.1 |
| no units and no attendants | Food Row | 5.8 | 12.7 | 13.1 |
| no units and no attendants | Midway | 6.1 | 12.6 | 13.1 |
| no units and no attendants | Kiddieland and Park | 2.4 | 10.4 | 11.8 |
| no units and no attendants | Barns and Exhibits | 0 | 0 | 0 |
| no units and no attendants | Concert Hall | 4 | 9.2 | 12 |

The longest hour of a day, on average over the days, 1000 seeds. A wait is the walk to another zone and the line. A guest gives up after 12 minutes in line.

#### A hot Saturday at today's fair with its shade and with none

| cooling | shade | hours that guests rest in it | points for the heat | satisfaction | guests who need help | guests who leave for the heat | hours a guest stays | the day's money $ |
|---|---|---|---|---|---|---|---|---|
| his cooling stations | the shade today's fair has | 38,689 | -1.98 | 72.05 | 1 | 2,622 | 4.14 | 1,085,900 |
| his cooling stations | none | 0 | -2 | 72.08 | 1 | 2,665 | 4.13 | 1,099,900 |
| no cooling station | the shade today's fair has | 37,212 | -5.68 | 69.08 | 3 | 7,733 | 3.93 | 1,075,600 |
| no cooling station | none | 0 | -6 | 68.92 | 3.1 | 8,557 | 3.9 | 1,086,400 |

The second Saturday by itself, the balanced manager on standard, 300 seeds. He has a cooling station in every zone but the Concert Hall, and a station does what shade does.

#### Each manager at today's fair, first season on standard

| manager | units and attendants $ | longest wait of any zone, Monday to Friday | at weekends | guests gone home | of all visitors | state of the buildings % | points for the lines | points for their state | satisfaction, without the rule | with it | season 1 net $, without | with | the rule $ | against the balanced manager $ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| balanced | 81,200 | 3.6 | 11.4 | 4,759 | 1 in 220 | 93 | -0.68 | -0.62 | 72.3 | 72.4 | 1,337,000 | 1,282,300 | -54,700 | 0 |
| cautious | 56,600 | 4.9 | 11.8 | 4,920 | 1 in 208 | 82 | -0.7 | -1.01 | 74 | 73.6 | 547,000 | 516,000 | -31,100 | -766,300 |
| greedy | 0 | 3.3 | 10.3 | 2,577 | 1 in 350 | 11 | -0.5 | -4.16 | 50.3 | 46.9 | 2,040,700 | 2,067,300 | 26,500 | 785,000 |
| no security | 81,200 | 3.4 | 10.1 | 4,004 | 1 in 249 | 93 | -0.59 | -0.61 | 64.5 | 64.6 | 285,900 | 258,000 | -27,900 | -1,024,300 |
| default settings | 49,900 | 5.5 | 12.1 | 6,242 | 1 in 164 | 81 | -0.77 | -1 | 73.5 | 73.1 | 559,600 | 542,400 | -17,200 | -739,900 |

1000 seeds.

### Six seasons

#### Six seasons at today's fair with the rule and without it, on standard

| manager | the rule | six seasons $M | the fair's name after them % | visitors in season six | satisfaction in season six | lender ends it within six % | loan paid by season six % |
|---|---|---|---|---|---|---|---|
| balanced | without the rule | 6.32 | 100.4 | 1,011,000 | 74 | 9.5 | 92 |
| balanced | with it | 5.93 | 100.5 | 1,011,000 | 74 | 12 | 88.5 |
| cautious | without the rule | 2.91 | 101.4 | 1,018,000 | 74.1 | 33 | 62.5 |
| cautious | with it | 2.41 | 101 | 1,011,000 | 73.8 | 36 | 56.5 |
| greedy | without the rule | -11.32 | 80 | no run | no run | 100 | 0 |
| greedy | with it | -11.25 | 80 | no run | no run | 100 | 0 |
| no security | without the rule | -3.66 | 81.8 | no run | no run | 100 | 0.5 |
| no security | with it | -3.77 | 82.1 | no run | no run | 100 | 0.5 |
| default settings | without the rule | 2.48 | 100 | 1,012,000 | 73.3 | 34.5 | 57.5 |
| default settings | with it | 2.14 | 99.8 | 1,007,000 | 73 | 38.5 | 52.5 |

200 seeds. A run that the lender ends keeps the seasons it had. Visitors and satisfaction are of the runs that reached season six.

#### Restroom plans weighed for the balanced manager at today's fair, on standard

| plan | season 1 net $ | gone home | season 1 satisfaction | six seasons $M | the fair's name after them % | visitors in season six | satisfaction in season six | lender ends it within six % | loan paid by season six % |
|---|---|---|---|---|---|---|---|---|---|
| nothing at all | 1,437,000 | 1 in 122 | 68.6 | 3.67 | 95.9 | 961,000 | 70.4 | 23.5 | 81.5 |
| half a crew, 23 every day, and his units | 1,384,000 | 1 in 219 | 69.9 | 4.33 | 97.6 | 979,000 | 71.9 | 20 | 85 |
| a full crew, 46 every day, and no units | 1,387,000 | 1 in 122 | 71.7 | 5.61 | 99.8 | 1,002,000 | 73.4 | 12.5 | 89 |
| a full crew and his units | 1,359,000 | 1 in 219 | 71.9 | 5.57 | 100 | 1,004,000 | 73.6 | 13 | 88.5 |
| 55 every day and his units | 1,350,000 | 1 in 219 | 72.6 | 6.06 | 100.7 | 1,014,000 | 74.2 | 12 | 88.5 |
| his own without the trees | 1,356,000 | 1 in 219 | 72.4 | 5.92 | 100.5 | 1,011,000 | 74 | 12 | 88.5 |
| his own | 1,356,000 | 1 in 219 | 72.4 | 5.93 | 100.5 | 1,011,000 | 74 | 12 | 88.5 |
| his own with 100 units | 1,324,000 | 1 in 516 | 72.5 | 5.75 | 100.5 | 1,011,000 | 74 | 13.5 | 88 |

200 seeds.

### The older goals that speak of today's fair

#### The goals of Addenda 12 and 13 that speak of today's fair, with its restrooms and shade counted, beside what they were

22 of 26 are hit, where 22 were. None went from hit to missed or the other way.

| row it measures again | first measured as | goal | asked | before | now | before | now | moved by over a tenth of its value |
|---|---|---|---|---|---|---|---|---|
| 135 |  | A1. Easy and standard: each of the nine cards on the Monday, first season against no theme | at least level, within $2,000, for all nine at both fairs | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,600 | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,500 | hit | hit |  |
| 136 |  | A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it | nothing changes, so a theme day there costs what it did | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,800 to Cause Day -$1,000; today's fair: Family Discount Day -$61,700 to Kids Day $16,000 | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,800 to Cause Day -$1,000; today's fair: Family Discount Day -$61,300 to Kids Day $15,900 | hit | hit |  |
| 137a |  | A3. The same card on the second Saturday against the Monday, easy and standard, both fairs | earns less, for every card | 36 of 36 | 36 of 36 | hit | hit |  |
| 137b |  | A3. The best twelve themed days found against the best six, standard | no more money in the first season | the run-down fair -$7,900 against $3,300; today's fair $52,300 against $62,800 | the run-down fair -$7,900 against $3,300; today's fair $52,100 against $62,300 | hit | hit |  |
| 137c |  | A3. Extra guests of the second run of a card against a first run on the same day | fewer, for every card | 59.7% to 69.6% | 59.7% to 69.6% | hit | hit |  |
| 137d |  | A3. The most that any card earns on the Monday, standard | at most $60,000 at either fair | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,600 | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,500 | hit | hit |  |
| 138 |  | A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it | nothing changes | 0 of 240 runs changed | 0 of 240 runs changed | hit | hit |  |
| 139 |  | B1. The balanced manager with his calendar against none, first season, easy and standard | more money, and guests no less satisfied | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,416,000 against $1,219,000, satisfaction 73.1 against 71.8; today's fair on standard $1,337,000 against $1,165,000, satisfaction 72.3 against 71.0 | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,358,000 against $1,158,000, satisfaction 73.2 against 71.9; today's fair on standard $1,282,000 against $1,105,000, satisfaction 72.4 against 71.1 | hit | hit |  |
| 140 |  | B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run | none of them worse | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $7.38M against $5.29M, name 101.4% against 99.6%, visitors 1,024,968 against 979,208, ended 3.4% against 6.8%; today's fair on standard $6.19M against $4.43M, name 100.3% against 98.9%, visitors 1,012,706 against 973,113, ended 10.1% against 17.6% | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $6.99M against $4.92M, name 101.5% against 99.8%, visitors 1,023,769 against 979,637, ended 4.8% against 9.0%; today's fair on standard $5.83M against $4.03M, name 100.4% against 99.1%, visitors 1,012,159 against 972,300, ended 12.1% against 21.0% | hit | hit | 3.4% to 4.8%; 6.8% to 9.0%; 10.1% to 12.1%; 17.6% to 21.0% |
| 141 |  | B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs | nothing changes | 0 of 1,200 runs changed | 0 of 1,200 runs changed | hit | hit |  |
| 143b |  | B4. Easy: what his calendar adds to the balanced manager's first season, today's fair | moves it by at most $100,000 | $197,000 | $200,000 | missed | missed |  |
| 144 | 113 | L1. Standard named against no level said, both fairs, six seasons | nothing changes | 0 of 200 seeds changed | 0 of 200 seeds changed | hit | hit |  |
| 145 | 114a | L2. Money over six seasons on easy, standard and hard, five managers at both fairs | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.09M, -$2.77M; greedy at today's fair -$17.20M, -$11.32M, -$13.78M; no security at today's fair -$4.35M, -$3.66M, -$4.83M | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.09M, -$2.77M; greedy at today's fair -$17.19M, -$11.25M, -$13.71M; no security at today's fair -$4.48M, -$3.77M, -$4.82M | missed | missed |  |
| 146 | 114b | L2. How often the lender ends the run within ten seasons, the same | does not fall from level to level for any of the ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 147 | 114c | L2. Money in the first season, which every run plays, the same | falls from level to level for all ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 156 | 121 | L9. Today's fair on easy, standard and hard | no goal, so it always counts as hit | first season $1,416,000, $1,337,000, $1,088,000; six seasons $7.38M, $6.19M, $3.19M; ended 6.5%, 14.2%, 44.9%; loan paid by season six 94.6%, 90.9%, 68.2%; next fair 70.8%, 56.7%, 13.0% | first season $1,358,000, $1,282,000, $1,036,000; six seasons $6.99M, $5.83M, $2.90M; ended 7.8%, 16.6%, 48.7%; loan paid by season six 93.7%, 89.3%, 65.6%; next fair 66.4%, 51.6%, 10.1% | hit | hit | 6.5% to 7.8%; 14.2% to 16.6%; 13.0% to 10.1% |
| 157 | 122a | E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.98, tense 3.07 to 1.71; today's fair, half: restless 8.09 to 6.61, tense 5.05 to 3.64 | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.91, tense 3.00 to 1.62; today's fair, half: restless 8.10 to 6.62, tense 5.02 to 3.60 | missed | missed |  |
| 158 | 122b | E1. Easy: how long rides are down, first season, against standard | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | 25.0% and 25.0% | hit | hit |  |
| 161 | 124 | E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | 4 of 4 hit, 114a 7 of 10 | hit | hit |  |
| 162 | 125 | E4. Today's fair on easy, five managers | no goal, so it always counts as hit | balanced: first season $1,416,000, six seasons $7.38M, ended 6.5%, loan paid by season six 94.6%, next fair 70.8%; cautious: first season $653,000, six seasons $3.76M, ended 25.0%, loan paid by season six 70.5%, next fair 28.0%; default settings: first season $686,000, six seasons $3.61M, ended 27.5%, loan paid by season six 70.0%, next fair 36.0%; greedy: first season $2,518,000, six seasons -$17.20M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $802,000, six seasons -$4.35M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | balanced: first season $1,358,000, six seasons $6.99M, ended 7.8%, loan paid by season six 93.7%, next fair 66.4%; cautious: first season $622,000, six seasons $3.20M, ended 30.5%, loan paid by season six 64.0%, next fair 20.0%; default settings: first season $670,000, six seasons $3.17M, ended 31.0%, loan paid by season six 65.5%, next fair 26.5%; greedy: first season $2,540,000, six seasons -$17.19M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $769,000, six seasons -$4.48M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | hit | hit | 6.5% to 7.8%; $3.76M to $3.20M; 25.0% to 30.5%; 28.0% to 20.0%; $3.61M to $3.17M; 27.5% to 31.0%; 36.0% to 26.5% |
| 163 | 126 | H1. Hard, today's fair, a price a quarter over the worth, first season against his own price | between $50,000 and $300,000 less | -$216,000, before $281,000. A quarter over his own price -$477,000, before $218,000 | -$216,000, before $281,000. A quarter over his own price -$476,000, before $216,000 | hit | hit |  |
| 165 | 128 | H3. Hard: one 50 cent step over the worth, first season, run-down and today's fair | costs under $40,000 | it still earns $47,000 and $126,000 more than a price at the worth. The steeper number took $36,000 and $37,000 of that | it still earns $47,000 and $122,000 more than a price at the worth. The steeper number took $36,000 and $38,000 of that | hit | hit |  |
| 166 | 129 | H4. Hard: 10%, a quarter and half over the worth, against his own price | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season -$2,000, -$247,000, -$897,000 and -$3,000, -$216,000, -$1,450,000; six seasons -$0.33M, -$3.82M, -$6.85M and -$1.80M, -$5.47M, -$9.74M | first season -$2,000, -$247,000, -$897,000 and -$3,000, -$216,000, -$1,445,000; six seasons -$0.33M, -$3.82M, -$6.85M and -$1.67M, -$5.20M, -$9.32M | hit | hit |  |
| 167 | 130 | H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run | no goal, so it always counts as hit | the run-down fair -$153,000, -$2.77M, 100.0%, before $203,000, -$2.46M, 100.0%; today's fair $501,000, -$13.78M, 100.0%, before $1,085,000, -$12.35M, 100.0% | the run-down fair -$153,000, -$2.77M, 100.0%, before $203,000, -$2.46M, 100.0%; today's fair $533,000, -$13.71M, 100.0%, before $1,112,000, -$12.27M, 100.0% | hit | hit |  |
| 168 | 131 | H6. Hard: runs that changed for managers whose price never passes the grace | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,088,000, $3.19M, 44.9%, before $1,125,000, $3.48M, 41.0% | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,036,000, $2.90M, 48.7%, before $1,074,000, $3.22M, 43.4% | hit | hit |  |
| 171 | 134 | H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair | at least $5,000 less at both | -$2,000 and -$3,000, before $123,000 and $192,000 | -$2,000 and -$3,000, before $123,000 and $192,000 | missed | missed |  |

"Before" is table 126, with the game stalls that get full. The rows of targets.csv stay as they are.

# Part 17. Addendum 17: overcharging and hard that bite again

One rule, `balance.levelsAgain`, off in every older run and part of the game's rules. It changes no rule of the fair, only some numbers of the levels standard and hard, which are in `levelsAgain` in `src/tunables.ts`. Easy is as it was. The reasons are in `design/balance/addendum-17-hard-again.md`.

### Targets 193 to 200

| id | target | goal | measured | result |
|---|---|---|---|---|
| 193a | Standard, run-down fair, a price a quarter over the worth, held for six seasons in the game's twelve forecast fairs, against the manager's own | less money | -$0.23M, where it was $0.18M | hit |
| 193b | The same on 200 seeds | about $1.0M less, $0.8M to $1.2M | -$1.06M, where it was -$0.73M | hit |
| 194 | Hard: a price a tenth over the worth against the manager's own, first season, run-down and today's fair | at least $5,000 less at both | -$8,000 and -$12,000, where it was -$2,000 and -$3,000 | hit |
| 195a | Hard, run-down fair: the lender ends the balanced manager's run within ten seasons | 23% to 27% | 25.6%, where it was 17.1% | hit |
| 195b | The same at today's fair | 60% to 68% | 61.4%, where it was 48.7% | hit |
| 195c | Hard, run-down fair: the next fair is reached within ten seasons | about 40%, 35% to 45% | 44.0%, where it was 67.6% | hit |
| 196 | Standard at today's fair, the balanced manager | as it was: $1,000 in the first season, half a point in each share | first season $1,282,000, where it was $1,282,000; six seasons $5.83M, where it was $5.83M; ended 16.6%, where it was 16.6%; next fair 51.7%, where it was 51.6% | hit |
| 197 | Standard at the run-down fair, six seasons of the four managers who do not overcharge | nothing changes | 0 of 160 runs changed | hit |
| 198 | Easy, six seasons of every manager at both fairs | nothing changes | 0 of 400 runs changed | hit |
| 199 | Three seasons without the rule against the code from before it, every manager and level at both fairs, five seeds each | nothing changes | 0 of 30 groups of runs changed | hit |
| 200 | Hard against standard, run-down fair: how often the lender ends the balanced manager's run. Takes the place of goal 117, and so of row 151 | four to six times as often as on standard, about five, and in at most 35% of runs | 25.6% against 5.1%, 5.0 times, where it was 17.1% against 5.1%, 3.4 times | hit |

All 11 hit.

### The numbers

#### The level numbers that changed

| level | number | what it does | before | now |
|---|---|---|---|---|
| standard | stayHome | times how steeply guests stay home for a price past the grace | 1 | 1.2 |
| hard | stayHome | times how steeply guests stay home for a price past the grace | 2.8 | 2.9 |
| hard | interest | added to the lender's 8% a year | 0.04 | 0.06 |
| hard | breakdowns | times the share of the time that rides are down | 1.4 | 1.8 |

Every other number of a level is as it was, and so is all of easy.

### The managers

#### The managers with the new level numbers and with the older ones

| fair | level | manager | numbers | season 1 net $ | first payment not missed % | six seasons $M | lender ends it within six % | within ten % | loan paid by season six % | next fair reached within ten % |
|---|---|---|---|---|---|---|---|---|---|---|
| the run-down fair | standard | balanced | before | 196,000 | 89.3 | 7.96 | 5.1 | 5.1 | 94.2 | 93.7 |
| the run-down fair | standard | balanced | now | 196,000 | 89.3 | 7.96 | 5.1 | 5.1 | 94.2 | 93.7 |
| the run-down fair | hard | balanced | before | 134,000 | 82.2 | 5.42 | 17 | 17.1 | 79.7 | 67.6 |
| the run-down fair | hard | balanced | now | 117,000 | 78.9 | 4.41 | 25.3 | 25.6 | 69.6 | 44 |
| the run-down fair | hard | cautious | before | 36,000 | 74.5 | 2.37 | 42.5 | 44 | 44.5 | 0 |
| the run-down fair | hard | cautious | now | 19,000 | 71 | 1.81 | 58 | 60.5 | 29.5 | 0 |
| the run-down fair | hard | default settings | before | 173,000 | 84.5 | 1.05 | 78 | 79.5 | 17.5 | 0 |
| the run-down fair | hard | default settings | now | 156,000 | 81 | 0.75 | 85.5 | 87.5 | 10.5 | 0 |
| the run-down fair | hard | greedy | before | -153,000 | 48 | -2.77 | 100 | 100 | 0 | 0 |
| the run-down fair | hard | greedy | now | -186,000 | 43 | -2.76 | 100 | 100 | 0 | 0 |
| the run-down fair | hard | no security | before | -649,000 | 12 | -1.34 | 100 | 100 | 0 | 0 |
| the run-down fair | hard | no security | now | -665,000 | 11.5 | -1.38 | 100 | 100 | 0 | 0 |
| today's fair | standard | balanced | before | 1,282,000 | 97.4 | 5.83 | 12.1 | 16.6 | 89.3 | 51.6 |
| today's fair | standard | balanced | now | 1,282,000 | 97.4 | 5.83 | 12.1 | 16.6 | 89.3 | 51.7 |
| today's fair | hard | balanced | before | 1,036,000 | 94.7 | 2.9 | 36.5 | 48.7 | 65.6 | 10.1 |
| today's fair | hard | balanced | now | 987,000 | 93.4 | 2.09 | 48.2 | 61.4 | 53.2 | 4.1 |
| today's fair | hard | cautious | before | 508,000 | 86 | 1.35 | 56.5 | 72 | 34.5 | 2 |
| today's fair | hard | cautious | now | 461,000 | 84 | 0.61 | 74.5 | 85 | 19.5 | 0 |
| today's fair | hard | default settings | before | 499,000 | 87 | 0.6 | 71 | 86.5 | 24 | 1.5 |
| today's fair | hard | default settings | now | 453,000 | 83.5 | 0.07 | 84 | 93 | 12 | 0 |
| today's fair | hard | greedy | before | 533,000 | 82 | -13.71 | 100 | 100 | 0 | 0 |
| today's fair | hard | greedy | now | 465,000 | 79 | -13.66 | 100 | 100 | 0 | 0 |
| today's fair | hard | no security | before | -609,000 | 31.5 | -4.82 | 100 | 100 | 0 | 0 |
| today's fair | hard | no security | now | -652,000 | 27 | -4.78 | 100 | 100 | 0 | 0 |

The game's rules and the loan, ten seasons. 1000 seeds for the balanced manager and 200 for the others. Easy does not change.

### Overcharging

#### Overcharging at the run-down fair on standard, over six seasons

| seasons played on | numbers | admission | season 1 net $ | against his own $ | six seasons $M | against his own $M | lender ends it within six % |
|---|---|---|---|---|---|---|---|
| the game's twelve forecast fairs | before | his own | 147,000 | 0 | 7.46 | 0 | 16.7 |
| the game's twelve forecast fairs | before | a quarter over | 268,000 | 121,000 | 7.64 | 0.18 | 8.3 |
| the game's twelve forecast fairs | now | his own | 147,000 | 0 | 7.46 | 0 | 16.7 |
| the game's twelve forecast fairs | now | a quarter over | 223,000 | 77,000 | 7.23 | -0.23 | 8.3 |
| 200 seeds | before | his own | 218,000 | 0 | 8.05 | 0 | 4.5 |
| 200 seeds | before | 10% over the worth | 332,000 | 114,000 | 7.42 | -0.63 | 5 |
| 200 seeds | before | a quarter over | 334,000 | 117,000 | 7.32 | -0.73 | 8 |
| 200 seeds | before | half over | 27,000 | -190,000 | 2.37 | -5.68 | 48 |
| 200 seeds | before | a quarter over in the first season only | 334,000 | 117,000 | 7.54 | -0.51 | 9 |
| 200 seeds | now | his own | 218,000 | 0 | 8.05 | 0 | 4.5 |
| 200 seeds | now | 10% over the worth | 317,000 | 100,000 | 7.4 | -0.64 | 5 |
| 200 seeds | now | a quarter over | 289,000 | 72,000 | 6.99 | -1.06 | 10 |
| 200 seeds | now | half over | -62,000 | -279,000 | 1.36 | -6.69 | 68 |
| 200 seeds | now | a quarter over in the first season only | 289,000 | 72,000 | 7.41 | -0.64 | 9.5 |
| 1000 seeds | before | his own | 196,000 | 0 | 7.96 | 0 | 5.1 |
| 1000 seeds | before | a quarter over | 312,000 | 117,000 | 7.34 | -0.62 | 8 |
| 1000 seeds | now | his own | 196,000 | 0 | 7.96 | 0 | 5.1 |
| 1000 seeds | now | a quarter over | 268,000 | 72,000 | 6.97 | -0.99 | 10 |

The balanced manager. The price is worked out from the first season's worth, in steps of 50 cents, and held for six seasons unless said. A run that the lender ends keeps the seasons it had.

#### Overcharging on hard, first season

| fair | numbers | admission | season 1 net $ | against his own $ |
|---|---|---|---|---|
| the run-down fair | before | his own | 134,000 | 0 |
| the run-down fair | before | 10% over the worth | 132,000 | -2,000 |
| the run-down fair | before | a quarter over | -113,000 | -247,000 |
| the run-down fair | before | half over | -763,000 | -897,000 |
| the run-down fair | now | his own | 117,000 | 0 |
| the run-down fair | now | 10% over the worth | 109,000 | -8,000 |
| the run-down fair | now | a quarter over | -147,000 | -264,000 |
| the run-down fair | now | half over | -811,000 | -928,000 |
| today's fair | before | his own | 1,036,000 | 0 |
| today's fair | before | 10% over the worth | 1,034,000 | -3,000 |
| today's fair | before | a quarter over | 820,000 | -216,000 |
| today's fair | before | half over | -409,000 | -1,445,000 |
| today's fair | now | his own | 987,000 | 0 |
| today's fair | now | 10% over the worth | 976,000 | -12,000 |
| today's fair | now | a quarter over | 750,000 | -238,000 |
| today's fair | now | half over | -500,000 | -1,488,000 |

The balanced manager, 1000 seeds.

### The older goals

#### The goals of Addenda 12 and 13 with the new level numbers, beside what they were

35 of 41 are hit, where 34 were. 142 was missed and is now hit. 151 was hit and is now missed. 171 was missed and is now hit.

| row it measures again | first measured as | goal | asked | before | now | before | now | moved by over a tenth of its value |
|---|---|---|---|---|---|---|---|---|
| 135 |  | A1. Easy and standard: each of the nine cards on the Monday, first season against no theme | at least level, within $2,000, for all nine at both fairs | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,500 | 36 of 36, before 14. the run-down fair on easy: Sensory Friendly Morning -$1,600 to Family Discount Day $2,600; the run-down fair on standard: Sensory Friendly Morning -$1,600 to Family Discount Day $2,300; today's fair on easy: Sensory Friendly Morning -$400 to Kids Day $22,600; today's fair on standard: Sensory Friendly Morning -$400 to Kids Day $22,500 | hit | hit |  |
| 136 |  | A2. Hard: two seasons with a full calendar of cards, with the calendar rule and without it | nothing changes, so a theme day there costs what it did | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,800 to Cause Day -$1,000; today's fair: Family Discount Day -$61,300 to Kids Day $15,900 | 0 of 80 runs changed. the run-down fair: Family Discount Day -$30,900 to Cause Day -$1,000; today's fair: Family Discount Day -$61,300 to Kids Day $16,000 | hit | hit |  |
| 137a |  | A3. The same card on the second Saturday against the Monday, easy and standard, both fairs | earns less, for every card | 36 of 36 | 36 of 36 | hit | hit |  |
| 137b |  | A3. The best twelve themed days found against the best six, standard | no more money in the first season | the run-down fair -$7,900 against $3,300; today's fair $52,100 against $62,300 | the run-down fair -$7,900 against $3,300; today's fair $52,100 against $62,300 | hit | hit |  |
| 137c |  | A3. Extra guests of the second run of a card against a first run on the same day | fewer, for every card | 59.7% to 69.6% | 59.7% to 69.6% | hit | hit |  |
| 137d |  | A3. The most that any card earns on the Monday, standard | at most $60,000 at either fair | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,500 | the run-down fair: Family Discount Day $2,300; today's fair: Kids Day $22,500 | hit | hit |  |
| 138 |  | A4. Two seasons with deal days and shows and no theme, with the calendar rule and without it | nothing changes | 0 of 240 runs changed | 0 of 240 runs changed | hit | hit |  |
| 139 |  | B1. The balanced manager with his calendar against none, first season, easy and standard | more money, and guests no less satisfied | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,358,000 against $1,158,000, satisfaction 73.2 against 71.9; today's fair on standard $1,282,000 against $1,105,000, satisfaction 72.4 against 71.1 | the run-down fair on easy $217,000 against $183,000, satisfaction 59.6 against 58.3; the run-down fair on standard $196,000 against $165,000, satisfaction 58.7 against 57.5; today's fair on easy $1,358,000 against $1,158,000, satisfaction 73.2 against 71.9; today's fair on standard $1,282,000 against $1,105,000, satisfaction 72.4 against 71.1 | hit | hit |  |
| 140 |  | B2. The same over six seasons: money, the fair's name, visitors in season six, how often the lender ends the run | none of them worse | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $6.99M against $4.92M, name 101.5% against 99.8%, visitors 1,023,769 against 979,637, ended 4.8% against 9.0%; today's fair on standard $5.83M against $4.03M, name 100.4% against 99.1%, visitors 1,012,159 against 972,300, ended 12.1% against 21.0% | the run-down fair on easy $9.03M against $8.31M, name 95.0% against 92.2%, visitors 900,083 against 835,747, ended 0.2% against 0.3%; the run-down fair on standard $7.96M against $7.21M, name 92.9% against 90.2%, visitors 879,896 against 818,727, ended 5.1% against 8.3%; today's fair on easy $6.99M against $4.92M, name 101.5% against 99.8%, visitors 1,023,769 against 979,637, ended 4.8% against 9.0%; today's fair on standard $5.83M against $4.03M, name 100.4% against 99.1%, visitors 1,012,152 against 972,299, ended 12.1% against 21.0% | hit | hit |  |
| 141 |  | B3. Six seasons of each manager with his calendar cleared, against the same manager without the calendar rule, every level, both fairs | nothing changes | 0 of 1,200 runs changed | 0 of 1,200 runs changed | hit | hit |  |
| 142 |  | B4. With the calendars: how often the lender ends the balanced manager's run on hard, run-down fair, ten seasons | 20% to 30%, about one run in four | 17.1% | 25.6% | missed | hit | 17.1% to 25.6% |
| 143a |  | B4. Easy: what his calendar adds to the balanced manager's first season, the run-down fair | moves it by at most $100,000 | $34,000 | $34,000 | hit | hit |  |
| 143b |  | B4. Easy: what his calendar adds to the balanced manager's first season, today's fair | moves it by at most $100,000 | $200,000 | $200,000 | missed | missed |  |
| 144 | 113 | L1. Standard named against no level said, both fairs, six seasons | nothing changes | 0 of 200 seeds changed | 0 of 200 seeds changed | hit | hit |  |
| 145 | 114a | L2. Money over six seasons on easy, standard and hard, five managers at both fairs | falls from level to level for all ten | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.09M, -$2.77M; greedy at today's fair -$17.19M, -$11.25M, -$13.71M; no security at today's fair -$4.48M, -$3.77M, -$4.82M | 7 of 10. Not for greedy at the run-down fair -$2.94M, -$2.19M, -$2.76M; greedy at today's fair -$17.19M, -$11.50M, -$13.66M; no security at today's fair -$4.48M, -$3.78M, -$4.78M | missed | missed |  |
| 146 | 114b | L2. How often the lender ends the run within ten seasons, the same | does not fall from level to level for any of the ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 147 | 114c | L2. Money in the first season, which every run plays, the same | falls from level to level for all ten | 10 of 10 | 10 of 10 | hit | hit |  |
| 148 | 115a | L3. Easy: how often the lender ends the run | at most half as often as on standard | 0.2% against 5.1% | 0.2% against 5.1% | hit | hit |  |
| 149 | 115b | L3. The same for the default settings | at most two thirds as often | 11.0% against 39.5% | 11.0% against 39.5% | hit | hit |  |
| 150 | 116 | L4. Easy is still a game: the greedy manager and the one with no security against the balanced one | both at least $1.0M worse over six seasons and ended more often, and most greedy runs are ended | -$2.94M and $4.80M against $9.03M; ended 100.0% and 7.5% against 0.2% | -$2.94M and $4.80M against $9.03M; ended 100.0% and 7.5% against 0.2% | hit | hit |  |
| 151 | 117 | L5. Hard bites: how often the lender ends the run | two to four times as often as on standard, and in at most 35% of runs | 17.1% against 5.1%, 3.4 times | 25.6% against 5.1%, 5.0 times | hit | missed | 17.1% to 25.6%; 3.4 to 5.0 |
| 152 | 118a | L6. Hard can be won: the loan is paid by season six | in at least 40% of runs | 79.7% | 69.6% | hit | hit | 79.7% to 69.6% |
| 153 | 118b | L6. The next fair is reached within ten seasons | in at least a third as many runs as on standard | 67.6% against 93.7% | 44.0% against 93.7% | hit | hit | 67.6% to 44.0% |
| 154 | 119 | L7. Each part of hard by itself: its share of the extra runs that the lender ends | none over half | interest 28.3%, unrest 5.8%, things that break 35.0%, after closing 6.7%, overcharging 0.0% | interest 27.3%, unrest 3.4%, things that break 29.8%, after closing 3.9%, overcharging 0.0% | hit | hit | 5.8% to 3.4%; 35.0% to 29.8%; 6.7% to 3.9% |
| 155 | 120 | L8. The first season on hard: the loan payment is not missed | in at least 85% of runs | 82.2%, on standard 89.3%. The first season brings $134,000 against $196,000 | 78.9%, on standard 89.3%. The first season brings $117,000 against $196,000 | missed | missed | $134,000 to $117,000 |
| 156 | 121 | L9. Today's fair on easy, standard and hard | no goal, so it always counts as hit | first season $1,358,000, $1,282,000, $1,036,000; six seasons $6.99M, $5.83M, $2.90M; ended 7.8%, 16.6%, 48.7%; loan paid by season six 93.7%, 89.3%, 65.6%; next fair 66.4%, 51.6%, 10.1% | first season $1,358,000, $1,282,000, $987,000; six seasons $6.99M, $5.83M, $2.09M; ended 7.8%, 16.6%, 61.4%; loan paid by season six 93.7%, 89.3%, 53.2%; next fair 66.4%, 51.7%, 4.1% | hit | hit | $2.90M to $2.09M; 48.7% to 61.4%; 65.6% to 53.2%; 10.1% to 4.1% |
| 157 | 122a | E1. Easy: nights of 12 on which a zone turns restless and turns tense, first season, against standard | each at least a fifth fewer at both fairs, with his own officers and with half | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.91, tense 3.00 to 1.62; today's fair, half: restless 8.10 to 6.62, tense 5.02 to 3.60 | the run-down fair, his own officers: restless 1.30 to 0.46, tense 0.24 to 0.09; the run-down fair, half: restless 3.95 to 2.34, tense 1.37 to 0.56; today's fair, his own officers: restless 5.63 to 3.91, tense 3.00 to 1.62; today's fair, half: restless 8.10 to 6.62, tense 5.02 to 3.60 | missed | missed |  |
| 158 | 122b | E1. Easy: how long rides are down, first season, against standard | about 25.0% less, in the points off for it at both fairs | 25.0% and 25.0% | 25.0% and 25.0% | hit | hit |  |
| 159 | 122c | E1. The same in the hours that broken rides stand still, run-down fair | the same share, within 5 points | 13.8%, 355 hours to 306 | 13.8%, 355 hours to 306 | missed | missed |  |
| 160 | 123 | E2. Easy is still a game with calmer evenings: how far the greedy manager and the one with no security end under the balanced one | goal 116 stays hit: at least $1.0M each over six seasons | $11.98M and $4.24M. In the first season alone no security brings $121,000 against $217,000 | $11.98M and $4.24M. In the first season alone no security brings $121,000 against $217,000 | hit | hit |  |
| 161 | 124 | E3. Goals 114b, 114c, 115a and 115b, and the known miss 114a | the four stay hit, and 114a stays at 7 of 10 or better | 4 of 4 hit, 114a 7 of 10 | 4 of 4 hit, 114a 7 of 10 | hit | hit |  |
| 162 | 125 | E4. Today's fair on easy, five managers | no goal, so it always counts as hit | balanced: first season $1,358,000, six seasons $6.99M, ended 7.8%, loan paid by season six 93.7%, next fair 66.4%; cautious: first season $622,000, six seasons $3.20M, ended 30.5%, loan paid by season six 64.0%, next fair 20.0%; default settings: first season $670,000, six seasons $3.17M, ended 31.0%, loan paid by season six 65.5%, next fair 26.5%; greedy: first season $2,540,000, six seasons -$17.19M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $769,000, six seasons -$4.48M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | balanced: first season $1,358,000, six seasons $6.99M, ended 7.8%, loan paid by season six 93.7%, next fair 66.4%; cautious: first season $622,000, six seasons $3.20M, ended 30.5%, loan paid by season six 64.0%, next fair 20.0%; default settings: first season $670,000, six seasons $3.17M, ended 31.0%, loan paid by season six 65.5%, next fair 26.5%; greedy: first season $2,540,000, six seasons -$17.19M, ended 100.0%, loan paid by season six 0.0%, next fair 0.0%; no security: first season $769,000, six seasons -$4.48M, ended 100.0%, loan paid by season six 2.0%, next fair 0.0% | hit | hit |  |
| 163 | 126 | H1. Hard, today's fair, a price a quarter over the worth, first season against his own price | between $50,000 and $300,000 less | -$216,000, before $281,000. A quarter over his own price -$476,000, before $216,000 | -$238,000, before $228,000. A quarter over his own price -$504,000, before $145,000 | hit | hit | -$216,000 to -$238,000; $281,000 to $228,000; $216,000 to $145,000 |
| 164 | 127 | H2. The same at the run-down fair | no gain | -$247,000, before $133,000 | -$264,000, before $91,000 | hit | hit | $133,000 to $91,000 |
| 165 | 128 | H3. Hard: one 50 cent step over the worth, first season, run-down and today's fair | costs under $40,000 | it still earns $47,000 and $122,000 more than a price at the worth. The steeper number took $36,000 and $38,000 of that | it still earns $46,000 and $120,000 more than a price at the worth. The steeper number took $34,000 and $36,000 of that | hit | hit |  |
| 166 | 129 | H4. Hard: 10%, a quarter and half over the worth, against his own price | each higher price ends worse than the lower one, in the first season and over six, at both fairs | first season -$2,000, -$247,000, -$897,000 and -$3,000, -$216,000, -$1,445,000; six seasons -$0.33M, -$3.82M, -$6.85M and -$1.67M, -$5.20M, -$9.32M | first season -$8,000, -$264,000, -$928,000 and -$12,000, -$238,000, -$1,488,000; six seasons -$0.14M, -$3.62M, -$5.95M and -$1.67M, -$4.71M, -$8.58M | hit | hit | -$2,000 to -$8,000; -$3,000 to -$12,000; -$216,000 to -$238,000; -$0.33M to -$0.14M; -$6.85M to -$5.95M |
| 167 | 130 | H5. The greedy manager on hard: first season, six seasons, how often the lender ends the run | no goal, so it always counts as hit | the run-down fair -$153,000, -$2.77M, 100.0%, before $203,000, -$2.46M, 100.0%; today's fair $533,000, -$13.71M, 100.0%, before $1,112,000, -$12.27M, 100.0% | the run-down fair -$186,000, -$2.76M, 100.0%, before $132,000, -$2.51M, 100.0%; today's fair $465,000, -$13.66M, 100.0%, before $1,010,000, -$12.52M, 100.0% | hit | hit | -$153,000 to -$186,000; $203,000 to $132,000; $533,000 to $465,000 |
| 168 | 131 | H6. Hard: runs that changed for managers whose price never passes the grace | none, and the balanced manager at the run-down fair is one of them | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $1,036,000, $2.90M, 48.7%, before $1,074,000, $3.22M, 43.4% | balanced at the run-down fair 0 of 1,000; cautious at the run-down fair 0 of 200; default settings at the run-down fair 0 of 200; no security at the run-down fair 0 of 200. The balanced manager at today's fair does pass it: $987,000, $2.09M, 61.4%, before $1,023,000, $2.37M, 56.7% | hit | hit | $2.90M to $2.09M; 48.7% to 61.4%; $3.22M to $2.37M; 43.4% to 56.7% |
| 169 | 132 | E5. Easy: the first season with no security against the balanced manager's, on the same seeds | at most $25,000 above it | $121,000 against $238,000 | $121,000 against $238,000 | hit | hit |  |
| 170 | 133 | E6. The same over six seasons, and how often the lender ends the run | at least $2.0M under it, and ended more often | $4.27M under, ended 7.5% against 0.0% | $4.27M under, ended 7.5% against 0.0% | hit | hit |  |
| 171 | 134 | H7. Hard: a price a tenth over the worth, first season against his own price, run-down and today's fair | at least $5,000 less at both | -$2,000 and -$3,000, before $123,000 and $192,000 | -$8,000 and -$12,000, before $109,000 and $171,000 | missed | hit | -$2,000 to -$8,000; -$3,000 to -$12,000; $123,000 to $109,000; $192,000 to $171,000 |

"Before" is table 136 for the goals that speak of today's fair and table 126 for the others. The rows of targets.csv stay as they are.
