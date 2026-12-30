import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KEPT } from '../../../src/crowd/address.ts';
import { dayAddress, followDay, planAddress, readDay, seasonAddress } from '../../../src/day/address.ts';
import { FAIR_HOURS } from '../../../src/day/clock.ts';
import { DayController } from '../../../src/day/controller.ts';
import { DAY } from '../../../src/day/settings.ts';
import { openSpeed } from '../../../src/day/speed.ts';
import { DayView } from '../../../src/day/view.ts';
import type { Keeper } from '../../../src/keeper.ts';
import { LivePage } from '../live-dom.ts';

const source = (path: string): string => readFileSync(new URL(`../../..${path}`, import.meta.url), 'utf8');
/** An address with everything of a fair in it. */
const FAIR = '?seed=8231&start=rundown&level=hard&manager=gambler&inspection=1&plan=n4.5.8.3.3.4&day=2&clock=14&fix=111s2.112p314';
const [USUAL] = DAY.speeds as [number, ...number[]], FASTEST = DAY.speeds.at(-1)!;

type Held = Keeper & { held: string | null; writes: string[] };
/** A place for the choice that a test can look into: what it holds, and everything that was written to it. */
function keeper(held: string | null = null): Held {
  const k: Held = { held, writes: [], read: () => k.held, write: (value) => { k.writes.push(value); k.held = value; } };
  return k;
}
/** Opens the grounds at an address, as main.ts does: the day, the speed that was remembered, and the panels that tell of a press. */
function visit(search: string, kept?: Keeper) {
  const page = new LivePage(), asked = readDay(search), day = new DayController(asked.settings, undefined, { orders: asked.orders ?? [] }), speed = kept ? openSpeed(kept) : openSpeed();
  day.open(asked.day, true);
  if (asked.hour) day.goTo(asked.hour);
  day.speed(speed.start);
  const view = new DayView(page.host as unknown as HTMLElement, day, { places: DAY.zones, onPhase() {}, onSpeed: speed.remember });
  const buttons = page.host.querySelectorAll('[data-speed]'), press = (times: number): void => buttons.find((b) => b.dataset.speed === String(times))!.press();
  /** The speeds whose button says that it is taken. */
  const taken = (): number[] => buttons.filter((b) => b.attributes.get('aria-pressed') === 'true').map((b) => Number(b.dataset.speed));
  return { page, day, view, press, taken };
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('the speed of the clock', () => {
  it('is the usual one while nothing is remembered, and opening the page writes nothing', () => {
    for (const q of ['', FAIR]) { const k = keeper(), v = visit(q, k); expect(v.day.clock.speed).toBe(USUAL); expect(v.taken()).toEqual([USUAL]); expect(k.writes).toEqual([]); }
    expect(USUAL).toBe(1);
  });
  it('is remembered from a press for the next visit, and nothing but the word of a press is written', () => {
    for (const times of DAY.speeds) {
      const k = keeper(), v = visit(FAIR, k); v.press(times);
      expect(v.day.clock.speed).toBe(times); expect(k.writes).toEqual([`${times}x`]);
      for (const q of ['', FAIR, '?day=3']) { const next = visit(q, k); expect(next.day.clock.speed, q).toBe(times); expect(next.taken()).toEqual([times]); }
      expect(k.writes).toEqual([`${times}x`]);
    }
  });
  it('is the last one pressed', () => {
    const k = keeper(), v = visit('', k), order = [...DAY.speeds].reverse();
    for (const times of order) v.press(times);
    expect(k.writes).toEqual(order.map((t) => `${t}x`)); expect(visit('', k).day.clock.speed).toBe(order.at(-1));
  });
  it('is the usual one when the remembered word is no speed', () => {
    for (const word of ['', 'x', '4', '3x', '0x', '-1x', '04x', '4X', ' 4x', '4x ', '1e1x', 'NaNx', 'fast', 'constructor', '["4x"]']) {
      const k = keeper(word), v = visit('', k); expect(v.day.clock.speed, word).toBe(USUAL); expect(v.taken()).toEqual([USUAL]); expect(k).toMatchObject({ held: word, writes: [] });
    }
  });
  it('does not start the clock when it is remembered: the day waits for Play, and then runs that much quicker', () => {
    /** Where the clock stands a second after Play, with this word remembered. */
    const after = (word: string | null): number => {
      const v = visit('?day=2', keeper(word)); v.view.tick(1);
      expect(v.day.clock).toMatchObject({ hour: 0, playing: false }); expect(v.page.body.dataset.phase).toBe('waiting');
      v.page.get('day-play').press(); expect(v.day.clock.playing).toBe(true); v.view.tick(1);
      return v.day.clock.hour;
    };
    expect(after(null)).toBeGreaterThan(0); expect(after(`${FASTEST}x`)).toBeCloseTo(after(null) * FASTEST);
  });
  it('does not start a waiting clock at a press either, and stays when the player goes to another day', () => {
    const k = keeper(), v = visit('?day=2', k); v.press(FASTEST);
    expect(v.day.clock).toMatchObject({ hour: 0, playing: false });
    v.page.get('day-list').querySelectorAll('[data-day]')[0]!.press(); expect(v.day.clock.speed).toBe(FASTEST);
    v.page.get('day-play').press(); v.page.get('day-again').press(); expect(v.day.clock.speed).toBe(FASTEST);
    expect(k.writes).toEqual([`${FASTEST}x`]);
  });
  it('cannot be asked for by the address, and is in no link', () => {
    const k = keeper('2x');
    for (const q of ['?speed=4', '?speed=4x', '?clock-speed=4x']) expect(visit(q, k).day.clock.speed).toBe(2);
    const { settings } = readDay(FAIR);
    for (const link of [followDay(FAIR, settings, 1, []), dayAddress(settings, 1), seasonAddress(settings), planAddress(settings)]) expect(link).not.toMatch(/speed|\dx/);
  });
});

describe('what is kept of it in the browser', () => {
  /** A visit that plays a day through with a press on everything of the bar, and all that the browser then holds. */
  function played(store: Map<string, string>): void {
    vi.stubGlobal('localStorage', { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, value); } });
    const v = visit(FAIR); expect([...store]).toEqual([]);
    v.press(FASTEST); v.page.get('day-play').press();
    for (let s = 0; s <= FAIR_HOURS * DAY.secondsPerHour && !v.day.over; s++) v.view.tick(1);
    expect(v.day.over).toBe(true);
    v.page.get('day-list').querySelectorAll('[data-day]')[3]!.press(); v.view.tick(1);
  }
  it('is one word under one name of its own, and nothing of a fair, after a whole day and the next', () => {
    const store = new Map<string, string>(); played(store);
    expect([...store]).toEqual([[DAY.kept.speed, `${FASTEST}x`]]);
    expect(DAY.kept.speed).toBe('state-fair-tycoon.clock-speed');
    expect(new Set([...Object.values(DAY.kept), ...Object.values(KEPT)]).size).toBe(Object.keys(DAY.kept).length + Object.keys(KEPT).length);
    expect(visit('').day.clock.speed).toBe(FASTEST);
  });
  it('is written by a module that is handed nothing of a fair', () => {
    const code = source('/src/day/speed.ts');
    expect([...code.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['../keeper.ts', '../keeper.ts', './settings.ts']);
    expect(code.match(/\.write\(/g)).toHaveLength(1); expect(code).not.toMatch(/state-fair-tycoon\./);
  });
  it('is nothing where the browser refuses or has no such place, and the clock works as it always did', () => {
    const refuse = (): never => { throw new Error('refused'); };
    for (const store of [{ getItem: refuse, setItem: refuse }, undefined]) {
      vi.stubGlobal('localStorage', store);
      const v = visit(''); expect(v.day.clock.speed).toBe(USUAL); v.press(FASTEST); expect(v.day.clock.speed).toBe(FASTEST); expect(v.taken()).toEqual([FASTEST]);
    }
  });
});

describe('the page', () => {
  it('sets the remembered speed on the day before its panels are drawn, and hands every press to the one module', () => {
    const main = source('/src/grounds/main.ts');
    expect(main).toMatch(/pace = openSpeed\(\);/); expect(main).toMatch(/day\.speed\(pace\.start\);/); expect(main).toMatch(/onSpeed: pace\.remember,/);
    expect(main.indexOf('day.speed(pace.start)')).toBeLessThan(main.indexOf('new DayView('));
    // Only the player starts the clock, with Play or the space bar, and both go through the panels.
    expect(main).not.toMatch(/day\.play\(/);
  });
});
