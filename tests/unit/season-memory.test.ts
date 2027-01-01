import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Keeper } from '../../src/keeper.ts';
import { arriveAt, recalled } from '../../src/season-memory.ts';

const FIX = 'fix=109p314', HERE = '?seed=4&start=rundown';
function tab(held: string | null = null): Keeper & { held: string | null } { return { held, read() { return this.held; }, write(value) { this.held = value; } }; }

/** Puts a browser in place that has come to an address in one way or another. Gives every address the page has kept or opened. */
function browser(search: string, type: string) {
  const kept: string[] = [], opened: string[] = [], place = { search, replace: (to: string) => { opened.push(to); } }, heard: ((e: { persisted: boolean }) => void)[] = [];
  vi.stubGlobal('location', place);
  vi.stubGlobal('performance', { getEntriesByType: () => [{ type }] });
  vi.stubGlobal('history', { replaceState: (_: unknown, __: string, to: string) => { kept.push(to); place.search = to; } });
  vi.stubGlobal('addEventListener', (name: string, f: (e: { persisted: boolean }) => void) => { if (name === 'pageshow') heard.push(f); });
  return { kept, opened, place, show: (persisted: boolean) => { for (const f of heard) f({ persisted }); } };
}
afterEach(() => { vi.unstubAllGlobals(); });

describe('the choices of a season on the way back', () => {
  it('are the latest ones of the same season, and the rest of the address stays', () => {
    expect(recalled(`${HERE}&tab=staff`, `${HERE}&inspection=1&plan=g11&${FIX}&day=3`)).toBe(`${HERE}&tab=staff&inspection=1&plan=g11&${FIX}`);
    // What was taken back since is taken back here as well.
    expect(recalled(`${HERE}&inspection=1&${FIX}`, HERE)).toBe(HERE);
  });
  it('are taken for a page that opened with the usual season and says nothing of it', () => {
    expect(recalled('', '?seed=1&start=rundown&day=1&inspection=1')).toBe('?inspection=1');
  });
  it('are never those of another season', () => {
    for (const other of ['?seed=5&start=rundown', '?seed=4&start=today', `${HERE}&level=hard`, `${HERE}&manager=greedy`]) expect(recalled(HERE, `${other}&inspection=1`), other).toBe(HERE);
    expect(recalled(HERE, null)).toBe(HERE); expect(recalled(HERE, 'nonsense')).toBe(HERE);
  });
});

describe('a page that is arrived at', () => {
  it('takes the latest choices with the Back button, and its address as it is in every other way', () => {
    for (const [type, want] of [['back_forward', [`${HERE}&inspection=1`]], ['navigate', []], ['reload', []]] as const) {
      const b = browser(HERE, type); arriveAt(tab(`${HERE}&inspection=1&day=2`));
      expect(b.kept, type).toEqual(want);
    }
  });
  it('remembers the season it was opened with', () => {
    const t = tab(`${HERE}&inspection=1`); browser(`${HERE}&${FIX}`, 'navigate'); arriveAt(t);
    expect(t.held).toBe(`${HERE}&${FIX}`);
  });
  it('opens anew when the browser had kept it whole and its choices are old', () => {
    const t = tab(), b = browser(HERE, 'navigate'); arriveAt(t);
    b.show(false); b.show(true); expect(b.opened).toEqual([]);
    t.held = `${HERE}&inspection=1`; b.show(true);
    expect(b.opened).toEqual([`${HERE}&inspection=1`]);
  });
});
