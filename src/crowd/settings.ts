import data from './crowd.json';

/**
 * Every count, share, speed and time of the people on the grounds. The numbers live in crowd.json, in metres and in seconds of the fair's clock at normal speed.
 * The shares of the gates and of the tractor are design choices: the simulation tells how many come by bus, and nothing else about where people come in.
 */
export const CROWD = data;

/** How many people are drawn at most, by name. */
export type Level = keyof typeof data.levels;
