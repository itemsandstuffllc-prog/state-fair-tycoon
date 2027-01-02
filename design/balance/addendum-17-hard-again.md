# Addendum 17: overcharging and hard that bite again

Status: built into the balance simulation on January 1, 2027, and measured. The tables are in Part 17 of `sim/results/REPORT.md`, and the rules are in the last section of `sim/SPEC.md`.

## Where it comes from

The managers' calendars (Addendum 13), the fuller game stalls (Addendum 15) and today's grounds (Addendum 16) all moved the fair's money. Three things that the designer had settled no longer held. On December 31, 2026 he answered:

- Overcharging should bite harder again at the run-down fair. A gate price a quarter over what the fair is worth must lose money over six seasons in the game's own twelve forecast fairs, and about $1.0M at 200 seeds, on standard.
- On hard, `stayHome` goes from 2.8 to 2.9, so that a price a tenth over loses at least $5,000 in the first season at both fairs.
- Hard comes back up: the lender ends about 1 run in 4 at the run-down fair, 60 to 68% at today's, and the next fair is reached in about 40% of runs at the run-down fair.
- Easy, and standard at today's fair, stay as they are.

## 1. What changed

Four numbers, and no rule of the fair. They are in `levelsAgain` in `sim/src/tunables.ts`, behind the rule `levelsAgain`, which is off in every older run and on in the game.

| Level | Number | Before | Now |
|---|---|---|---|
| Standard | `stayHome`, times how steeply guests stay home for a price past the 30 cents that nobody minds | 1 | **1.2** |
| Hard | `stayHome` | 2.8 | **2.9** |
| Hard | `interest`, the lender's rate | 12% | **14%** |
| Hard | `breakdowns`, times the share of the time that rides are down | 1.4 | **1.8** |

**2.9 is the designer's own number.** The other three values are design choices of this job, which he can change.

The first loan payment on hard is $583,000, where it was $555,000.

## 2. Where things stood

Measured on the game as it was on January 1, the balanced manager, 1,000 seeds, ten seasons. A few of the older figures had moved.

| | Told before | Measured |
|---|---|---|
| Hard, run-down fair: the lender ends the run | 17.1% | 17.1% |
| Hard, run-down fair: the next fair is reached | 59% (Addendum 13) | **67.6%** |
| Hard, today's fair: the lender ends the run | 48.7% | 48.7% |
| Hard, a tenth over, first season, run-down and today's | $2,000 and $3,000 less | $2,000 and $3,000 less |
| Standard, run-down fair, a quarter over, six seasons, 200 seeds | $0.51M less (Addendum 13) | **$0.73M less** |
| The same in the twelve forecast fairs | ended ahead | $0.18M ahead |

## 3. What was tried

**Overcharging on standard.** A quarter over the worth at the run-down fair, held for six seasons, against the manager's own price:

| `stayHome` on standard | Twelve forecast fairs | 200 seeds | First season, 200 seeds |
|---|---|---|---|
| 1, as before | $0.18M more | $0.73M less | $117,000 more |
| 1.1 | $0.02M less | $0.88M less | $94,000 more |
| **1.2** | **$0.23M less** | **$1.06M less** | **$72,000 more** |
| 1.3 | $0.39M less | $1.26M less | $50,000 more |
| 1.4 | $0.55M less | $1.45M less | $28,000 more |
| 1.5 | $1.18M less | $1.64M less | $6,000 more |

- **The grudge instead** (`overcharge.grudge`, 0.04) does it too: at 0.15 the two columns are $0.08M and $0.93M less, and at 0.25 $0.14M and $1.19M less. But that number is shared by all three levels, so easy would move.

**Hard, one number at a time.** All with `stayHome` at 2.9, ten seasons, 250 seeds, so a share can be 2 to 3 points off:

| | Run-down: lender ends it | Next fair | Today's: lender ends it |
|---|---|---|---|
| Nothing else | 16.0% | 66.0% | 49.2% |
| Interest 14% | 20.4% | 61.2% | 50.4% |
| Interest 16% | 26.0% | 53.2% | 52.8% |
| `breakdowns` 1.6 | 18.0% | 58.8% | 53.6% |
| `breakdowns` 1.8 | 20.8% | 49.6% | 60.0% |
| `unrest` 1.5, where it is 1.3 | 17.6% | 52.8% | 62.0% |
| Repairs half as long again, damage at twice the price | 20.0% | 62.0% | 49.6% |

**Interest is felt at the run-down fair and hardly at today's. Breakdowns are felt at both, and keep the name down, which the next fair asks for.** So the two together bring all three aims.

**More unrest was the first choice, and it broke the designer's second aim.** With `unrest` at 1.5 and interest at 15% the three shares were 26.1%, 44.3% and 64.1% (1,000 seeds). But a price a tenth over then *gained* $15,000 in the first season at today's fair. A high price keeps people away, a smaller crowd has calmer evenings, and on hard calm evenings were worth more than the lost tickets. Already at 1.4 it gained $2,000. `stayHome` would have had to go past 3.1 to make up for it, and the designer had named 2.9. So `unrest` stays where it was.

**The two together,** 400 seeds:

| `unrest` | Interest | `breakdowns` | Run-down: lender ends it | Next fair | Today's: lender ends it |
|---|---|---|---|---|---|
| **1.3** | **14%** | **1.8** | **26.0%** | **41.8%** | **63.7%** |
| 1.3 | 13% | 2 | 25.0% | 37.0% | 66.3% |
| 1.4 | 14% | 1.6 | 26.8% | 43.8% | 63.0% |
| 1.4 | 15% | 1.6 | 27.3% | 41.3% | 63.5% |

The first was kept: of the two that leave `unrest` alone it has the rides down less often.

## 4. What it does

**Overcharging on standard at the run-down fair,** six seasons, against the manager's own price:

| | Season one, before and now | Six seasons, before and now | Lender ends it, before and now |
|---|---|---|---|
| A quarter over, twelve forecast fairs | $121,000, $77,000 more | $0.18M more, **$0.23M less** | 8.3%, 8.3% |
| A quarter over, 200 seeds | $117,000, $72,000 more | $0.73M, **$1.06M less** | 8.0%, 10.0% |
| A quarter over, 1,000 seeds | $117,000, $72,000 more | $0.62M, $0.99M less | 8.0%, 10.0% |
| A tenth over, 200 seeds | $114,000, $100,000 more | $0.63M, $0.64M less | 5.0%, 5.0% |
| Half over, 200 seeds | $190,000, $279,000 less | $5.68M, $6.69M less | 48.0%, 68.0% |
| A quarter over in the first season only, 200 seeds | $117,000, $72,000 more | $0.51M, $0.64M less | 9.0%, 9.5% |

His own price loses 4.5% of runs on the 200 seeds, and 16.7% of the twelve, which is two of them. **The twelve forecast fairs are few,** so one fair that the lender ends moves their mean by some hundred thousand dollars.

**Hard, the first season,** 1,000 seeds, against the manager's own price:

| | Run-down, before and now | Today's, before and now |
|---|---|---|
| A tenth over | $2,000, **$8,000 less** | $3,000, **$12,000 less** |
| A quarter over | $247,000, $264,000 less | $216,000, $238,000 less |
| Half over | $897,000, $928,000 less | $1,445,000, $1,488,000 less |

**Hard, ten seasons,** 1,000 seeds for the balanced manager and 200 for the others. Before and now:

| Fair | Manager | First season | Six seasons | Lender ends the run | Loan paid by season six | Next fair |
|---|---|---|---|---|---|---|
| Run-down | balanced | $134,000, $117,000 | $5.42M, $4.41M | 17.1%, **25.6%** | 79.7%, 69.6% | 67.6%, **44.0%** |
| | cautious | $36,000, $19,000 | $2.37M, $1.81M | 44.0%, 60.5% | 44.5%, 29.5% | 0%, 0% |
| | default settings | $173,000, $156,000 | $1.05M, $0.75M | 79.5%, 87.5% | 17.5%, 10.5% | 0%, 0% |
| | greedy | -$153,000, -$186,000 | -$2.77M, -$2.76M | 100% | 0% | 0% |
| | no security | -$649,000, -$665,000 | -$1.34M, -$1.38M | 100% | 0% | 0% |
| Today's | balanced | $1,036,000, $987,000 | $2.90M, $2.09M | 48.7%, **61.4%** | 65.6%, 53.2% | 10.1%, 4.1% |
| | cautious | $508,000, $461,000 | $1.35M, $0.61M | 72.0%, 85.0% | 34.5%, 19.5% | 2.0%, 0% |
| | default settings | $499,000, $453,000 | $0.60M, $0.07M | 86.5%, 93.0% | 24.0%, 12.0% | 1.5%, 0% |
| | greedy | $533,000, $465,000 | -$13.71M, -$13.66M | 100% | 0% | 0% |
| | no security | -$609,000, -$652,000 | -$4.82M, -$4.78M | 100% | 0% | 0% |

**Broken rides on hard.** At the run-down fair the points that guests take off for rides that are down are at their cap of 5 already in the first season. So there the new number is felt in ride sales first, and in the score once the rides are better.

**What stays.** Easy is the same to the cent, 400 runs of six seasons. Standard at the run-down fair is the same for every manager who does not overcharge, 160 runs. At today's fair on standard the balanced manager's runs moved by next to nothing: the next fair is reached in 51.7% of them and not 51.6%. He holds a price 50 cents over the worth there, and meets the steeper number when his name slips under 95%. **Managers who overcharge do move on standard,** the greedy one by $0.10M over six seasons at the run-down fair (-$2.09M to -$2.19M) and by $0.25M at today's (-$11.25M to -$11.50M), 200 seeds. The theme days came out to the dollar on easy and standard: no card costs its first season more than $1,600.

## 5. The aims

| | Aim | Measured | |
|---|---|---|---|
| 193a | Standard, run-down, a quarter over in the twelve forecast fairs: less money over six seasons | $0.23M less | hit |
| 193b | The same at 200 seeds: about $1.0M less ($0.8M to $1.2M) | $1.06M less | hit |
| 194 | Hard: a tenth over loses at least $5,000 in the first season at both fairs | $8,000 and $12,000 | hit |
| 195a | Hard, run-down: the lender ends 23% to 27% | 25.6% | hit |
| 195b | Hard, today's: 60% to 68% | 61.4% | hit |
| 195c | Hard, run-down: the next fair in about 40% (35% to 45%) | 44.0% | hit |
| 196 | Standard at today's fair as it was | the same but for 1 run in 1,000 | hit |
| 197 | Standard at the run-down fair as it was without overcharging | 0 of 160 runs changed | hit |
| 198 | Easy as it was | 0 of 400 runs changed | hit |
| 199 | Without the rule nothing moves | 0 of 30 groups of runs changed | hit |
| 200 | Hard ends about five times as many runs as standard (four to six), and at most 35% | 25.6% against 5.1%, 5.0 times | hit |

The ranges in 193b and 195c are this job's reading of "about". With 1,000 seeds a share near 25% is good to about 1.4 points, and one near 50% to 1.6.

**The older goals again.** All 41 goals of Addenda 12 and 13 were measured again on 1,000 seeds, in table 141. 35 are hit, where 34 were:

- **142, hard loses about one run in four at the run-down fair,** and **171, a tenth over loses on hard,** were missed and are hit.
- **151 was hit and is missed.** It asks that hard ends two to four times as many runs as standard. It is 25.6% against 5.1% now, five times. When it was written standard ended 10%. With standard at 5.1%, a run in four on hard and at most four times standard cannot both hold, and the run in four is what the designer asked for.
- The other five misses are the ones from before.

## 6. What the page needs

Done on January 1, 2027. The sentence on the Prices tab now turns at a `stayHome` of 1.5 (`scale.steep` in `src/plan/plan.json`), which is about where a quarter over stops paying in its first season.

- **A sentence for the rule `levelsAgain`** in the house rules (`RULE_LABELS` in `src/labels.ts`). Then the name belongs in the type `BalanceSwitch`, and `LEVELS_AGAIN_RULE` in `sim/src/core/balance.ts` can be a plain string. Until then the line leaves the rule out.
- **One sentence on the Prices tab is wrong on standard until it is changed.** For a price over the worth the page says "it may not pay even this year" wherever `stayHome` is over 1 (`steep` in `src/plan/facts.ts`). That was true of hard only. Standard has 1.2 now, and there a tenth or a quarter over still brings more in the first season. The condition should tell hard from standard, for example `level.trusted > 0`.
- **Four game tests fail until the page follows:** the first payment on hard ($554,819, now $582,567), the interest on hard (12%, now 14%), the sentence above, and the missing sentence for the rule.
- **The interest on hard is 14%.** The page reads it from the fair, so its sentence follows.
- **The sentence for hard** ("The loan costs more, evenings get tense faster, rides break down more often and repairs take longer...") is still true.
- **The forecast** of a price a quarter over at the run-down fair now ends six seasons behind, so its sentence turns from more money to less by itself.

## 7. For the designer

1. **Is one overpriced season costly enough now?** One season a quarter over and then fair prices costs about $0.45M over six seasons, where it was $0.27M (1,000 seeds). Addendum 10 wanted at most $0.5M.
2. **Should a tenth over on standard hurt more as well?** It hardly moved.
3. **Hard is a good deal harder for a cautious manager:** the lender ends 60.5% of his runs at the run-down fair, where it was 44%.
4. **Goal 151,** hard against standard: drop it, or write it again as about five times?

**Decided on January 1, 2027:** question 3, hard stays as it is. Question 4, about five times. That is goal 200. Row 151 keeps its old words, because 117 still holds for the runs without this rule.
