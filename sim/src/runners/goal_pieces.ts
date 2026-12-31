/**
 * Measures the goals of Addenda 12 and 13 again with the game's rules, one piece at a time, for a machine on which all of it at once takes too long. Each run adds its
 * numbers to one file, and with all four pieces in it that file can be handed to addendum14.ts and addendum15.ts, which then play none of it themselves.
 * Usage: node src/runners/goal_pieces.ts [seeds] [the file] [levels, prices, cards or calendars]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
// The runners import each other in a ring, which has to be entered here.
import './lab.ts';
import { GOAL_PIECES, runCalendarGoals } from './calendar.ts';
import type { GoalPiece } from './calendar.ts';
import { WITH_GAMES } from './games.ts';

const [, , n, file, piece] = process.argv;
if (!n || !file || !GOAL_PIECES.includes(piece as GoalPiece)) throw new Error(`usage: goal_pieces.ts seeds file ${GOAL_PIECES.join('|')}`);
const mine = runCalendarGoals(Number(n), WITH_GAMES, [piece as GoalPiece]), known = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
writeFileSync(file, JSON.stringify({ ...known, ...mine }));
