import { describe, expect, it } from 'vitest';
import { TUNABLES as T } from '@sim/tunables.ts';
import { readDay } from '../../../src/day/address.ts';
import { DayController } from '../../../src/day/controller.ts';
import { calledOff, showNow } from '../../../src/day/show.ts';
import { SHOW_NEWS } from '../../../src/labels.ts';
import { skyOf } from '../../../src/day/weather.ts';

const HOUR = T.show.hour;
/** A day of the fair at an address, which counts days from 1. */
const fair = (query: string, day: number): DayController => { const c = new DayController(readDay(`?start=rundown&${query}`).settings); c.open(day - 1); return c; };
/** Every line of the hours so far. */
const told = (c: DayController): string => c.stories.flat().join(' ');
const NEWS = [...Object.values(SHOW_NEWS.on), ...Object.values(SHOW_NEWS.off)];
const SPEAKS = /firework|drone|closing show/i;

describe('when the closing show is in the sky', () => {
  for (const [kind, plan] of [['fireworks', 'ff4b'], ['drones', 'fd4']] as const) it(`is only in its own hour, and nothing tells of it before: ${kind}`, () => {
    const c = fair(`seed=2&plan=${plan}`, 4);
    expect(showNow(c)).toBeNull();
    for (let hour = 0; hour <= HOUR; hour += 0.25) { c.goTo(hour); expect(showNow(c), `hour ${hour}`).toBeNull(); expect(told(c), `hour ${hour}`).not.toMatch(SPEAKS); }
    for (const hour of [HOUR + 0.001, HOUR + 0.5, HOUR + 0.999]) { c.goTo(hour); expect(showNow(c), `hour ${hour}`).toBe(kind); }
    expect(c.stories[HOUR]).toContain(SHOW_NEWS.on[kind]);
    c.goTo(HOUR + 1);
    expect(showNow(c)).toBeNull();
    c.again();
    expect(showNow(c)).toBeNull();
  });
  it('is there at every speed of the clock, from the start of its hour to the end', () => {
    for (const speed of [1, 2, 4]) {
      const c = fair('seed=2&plan=ff4b', 4);
      let seen = 0;
      c.goTo(HOUR - 0.1); c.speed(speed); c.play();
      while (!c.over) { c.tick(0.25); if (showNow(c)) seen += 0.25; }
      expect(seen * speed).toBeGreaterThan(88);
      expect(seen * speed).toBeLessThanOrEqual(90 + speed);
    }
  });
  it('is not there when the grounds have closed before its hour, even if the books say it went up', () => {
    const c = fair('seed=2&plan=ff4b', 4);
    c.goTo(HOUR + 0.5);
    expect(showNow(c)).toBe('fireworks');
    // The same moment of the same night, with grounds that shut at the show's hour or before it.
    for (const closeHour of [HOUR, HOUR - 2]) expect(showNow({ clock: c.clock, readings: c.readings, state: { ...c.state, now: { ...c.state.now, closeHour } } }), `closed at ${closeHour}`).toBeNull();
    expect(showNow({ clock: c.clock, readings: c.readings, state: { ...c.state, now: { ...c.state.now, closeHour: HOUR + 1 } } })).toBe('fireworks');
  });
  it('is not there on a night without one, booked for another night or not at all', () => {
    for (const [query, day] of [['seed=2&plan=ff4b', 5], ['seed=2&plan=f0', 4], ['seed=2', 5]] as const) { const c = fair(query, day); for (let hour = 0; hour <= 14; hour += 0.5) { c.goTo(hour); expect(showNow(c)).toBeNull(); } expect(told(c)).not.toMatch(SPEAKS); }
  });
  it('is not there once the grounds are closed', () => {
    const c = fair('seed=2&plan=ff4b', 4);
    c.goTo(11);
    expect(c.order({ kind: 'closeGrounds', hour: 12 })).toBe(true);
    c.goTo(HOUR + 0.5);
    expect(c.state.now.closeHour).toBeLessThanOrEqual(HOUR);
    expect(showNow(c)).toBeNull();
    expect(c.stories[HOUR]).toEqual(['The grounds are closed for the night.', SHOW_NEWS.off.closed]);
  });
});

describe('a show that is called off', () => {
  // Nights at the run-down fair where the simulation calls a booked show off, each for its own reason.
  for (const [query, day, why] of [['seed=2&plan=ff4b', 11, 'rain'], ['seed=6&plan=ff4', 4, 'storm'], ['seed=4&plan=fd4', 4, 'wind']] as const) it(`is not drawn, and its hour says why and no hour before: ${why}`, () => {
    const c = fair(query, day);
    for (let hour = 0; hour <= HOUR; hour++) { c.goTo(hour); expect(told(c)).not.toMatch(SPEAKS); }
    c.goTo(HOUR + 0.5);
    expect(c.state.now.show).toBe('cancelled');
    expect(calledOff(c.state)).toBe(why);
    expect(showNow(c)).toBeNull();
    expect(c.stories[HOUR]).toContain(SHOW_NEWS.off[why]);
  });
  it('goes by the day itself, not by a weather that the address only asks to look at', () => {
    const c = fair('seed=2&plan=ff4b', 4); c.goTo(HOUR + 0.5);
    expect(skyOf(c.context, 'rain').weather).toBe('rain');
    expect(showNow(c)).toBe('fireworks');
  });
  it('gives the same answer as the simulation on every night of many seasons, and always a line', () => {
    let on = 0, off = 0;
    for (const kind of ['f', 'd']) for (const seed of [2, 4, 7, 10]) for (let day = 1; day <= 12; day++) {
      const c = fair(`seed=${seed}&plan=f${kind}123456789abc`, day); c.goTo(HOUR + 0.5);
      const { show, closeHour } = c.state.now, name = `${kind} ${seed} ${day}`;
      expect(show, name).not.toBe('none');
      if (closeHour <= HOUR) { expect(showNow(c), name).toBeNull(); continue; }
      expect(showNow(c), name).toBe(show === 'on' ? (kind === 'f' ? 'fireworks' : 'drones') : null);
      // What the list of opening week cost may stand behind a line.
      expect(c.stories[HOUR]!.filter((l) => NEWS.some((n) => l.startsWith(n))), name).toHaveLength(1);
      if (show === 'on') on++; else { off++; expect(c.stories[HOUR]!.join(' '), name).toContain(SHOW_NEWS.off[calledOff(c.state)!]); }
    }
    expect(on).toBeGreaterThan(40); expect(off).toBeGreaterThan(15);
  });
  it('says it in plain short sentences', () => { for (const line of NEWS) { expect(line).toMatch(/^[A-Z][^—–]*\.$/); expect(line.length).toBeLessThan(150); } });
});
