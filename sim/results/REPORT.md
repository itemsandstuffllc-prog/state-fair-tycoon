# State Fair Tycoon balance report: Ohio, model v0

Written by `npm run experiments` from 1,000 seeds per distribution. Longer side tests use 400 to 600 seeds. Every table is also a CSV in this folder. With 1,000 seeds, a percentage near 50% carries about 1.6 points of sampling error and one near 20% about 1.3.

Dollar figures come from the model. Only the "real anchor" column and the constants marked ANCHOR in `src/tunables.ts` are real-world numbers.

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
| Korbel Campground | Camping income | 1,350,000 | 45,000 | 1 | 343,940 | 4.9 |
| North Shuttle Lot | Park-and-ride buses cost less and carry more | 260,000 | 12,000 | 0 | 29,116 | 8.9 |
| South Midway | More rides and Midway room, busier nights | 1,600,000 | 90,000 | 1 | 524,984 | 4 |
| Velma Food Frontage | Sixteen more prime food lots | 900,000 | 40,000 | 1 | 273,662 | 4.3 |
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

## What the addendum changed

The addendum arrived before the simulation code was running, so its features were built in from the start. Tuning them did force these changes:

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
