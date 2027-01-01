/**
 * The goals in parts, for the long test: played whole they take over two hours. Each part plays the labs its own goals read and checks those goals and no
 * others. test/goal_parts.test.ts sees to it that every row of results/targets.csv is checked by one part, in the order of that file.
 */
// The runners import each other in a ring, which has to be entered here.
import { runEarlierLab } from './lab.ts';
import type { Lab } from './lab.ts';
import { runActsLab } from './acts.ts';
import { runBalanceLab } from './balance.ts';
import { runCalendarLab } from './calendar.ts';
import { runGamesLab } from './games.ts';
import { runGroundsLab } from './grounds.ts';
import { runHoursLab } from './hours.ts';
import { runLaterLab } from './later.ts';
import { runLevelsLab } from './levels.ts';
import { runLinesLab } from './lines.ts';
import { runMoodLab } from './mood.ts';
import { runNightsLab } from './nights.ts';
import { runOverchargeLab } from './overcharge.ts';
import { runShakedownLab } from './shakedown.ts';
import { runStallsLab } from './stalls_full.ts';
import { runTodaysGroundsLab } from './todays_grounds.ts';
import { runLevelsAgainLab } from './levels_again.ts';
import { checkBalanceTargets, checkCalendarTargets, checkGamesTargets, checkLaterTargets, checkLevelTargets, checkLevelsAgainTargets, checkNightTargets, checkOverchargeTargets, checkShakedownTargets, checkStallTargets, checkTodaysGroundsTargets, earlyTargets } from './targets.ts';
import type { Target } from './targets.ts';

type Metrics = Record<string, number>;
/** `id` is the part's name in its file and its command: part 2a is test/goals/part2a.test.ts and goals:2a. */
export interface GoalPart { id: string; name: string; labs: readonly ((n: number) => Lab)[]; check: (m: Metrics) => Target[] }
export const GOAL_PARTS: readonly GoalPart[] = [
  {
    id: '1', name: 'the spec and Addenda 1 to 7', labs: [runEarlierLab, runHoursLab, runLinesLab, runMoodLab, runActsLab, runGroundsLab, runBalanceLab],
    check: (m) => { const early = earlyTargets(m); return [...early, ...checkBalanceTargets(m, early)]; },
  },
  { id: '2a', name: 'Addenda 8 to 10', labs: [runLaterLab, runShakedownLab, runOverchargeLab], check: (m) => [checkLaterTargets, checkShakedownTargets, checkOverchargeTargets].flatMap((f) => f(m)) },
  { id: '2b', name: 'Addenda 11 and 12', labs: [runNightsLab, runLevelsLab], check: (m) => [...checkNightTargets(m), ...checkLevelTargets(m)] },
  { id: '3', name: 'Addenda 13 and 14', labs: [runCalendarLab, runGamesLab], check: (m) => [...checkCalendarTargets(m), ...checkGamesTargets(m)] },
  { id: '4', name: 'Addendum 15', labs: [runStallsLab], check: checkStallTargets },
  { id: '5', name: 'Addendum 16', labs: [runTodaysGroundsLab], check: checkTodaysGroundsTargets },
  { id: '6', name: 'Addendum 17', labs: [runLevelsAgainLab], check: checkLevelsAgainTargets },
];
/** Plays a part's labs one after the other, keeping only their numbers. */
export const playPart = (part: GoalPart, n: number): Metrics => { const m: Metrics = {}; for (const lab of part.labs) Object.assign(m, lab(n).metrics); return m; };
