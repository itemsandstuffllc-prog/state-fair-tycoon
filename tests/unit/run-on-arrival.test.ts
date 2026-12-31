import { afterEach, describe, expect, it, vi } from 'vitest';
import { planAddress, readDay, runAddress, runAsked, seasonAddress, withoutRun } from '../../src/day/address.ts';
import type { KeptOrder } from '../../src/day/faults.ts';
import { DEFAULT_SETTINGS } from '../../src/settings.ts';
import type { Settings } from '../../src/settings.ts';
import { Fake, fakePage } from './page-dom.ts';

const S: Settings = { ...DEFAULT_SETTINGS, seed: 4, manager: 'cautious', plan: { gatePrice: 11 } }, ORDERS: KeptOrder[] = [{ day: 1, hour: 2, order: { kind: 'lots', to: 1 } }];
const query = (address: string): string => `?${address.split('?')[1]!}`;
const source = (path: string): string => Object.entries(import.meta.glob<string>('/src/**/main.ts', { query: '?raw', import: 'default', eager: true })).find(([f]) => f === path)![1];

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
/** Opens the season page at an address, and lets a season play if one has begun. */
async function open(search: string) {
  const page = fakePage(search);
  // The choices that stand in the page itself.
  page.get('inspection').append(new Fake('option'), new Fake('option'));
  await import('../../src/main.ts');
  const began = page.get('run').disabled;
  if (began) await vi.waitFor(() => { expect(page.get('status').textContent).toMatch(/^Season done/); }, { timeout: 20_000 });
  return { ...page, began };
}

describe('the address of the planning page\'s button', () => {
  it('is the season page\'s own with one word more, which the page takes off again', () => {
    for (const orders of [[], ORDERS]) {
      expect(runAddress(S, orders)).toBe(`${seasonAddress(S, orders)}&run=1`);
      expect(readDay(query(runAddress(S, orders)))).toEqual(readDay(query(seasonAddress(S, orders))));
      expect(withoutRun(query(runAddress(S, orders)))).toBe(query(seasonAddress(S, orders)));
    }
  });
  it('is the only one that asks for a run', () => {
    expect(runAsked(query(runAddress(S)))).toBe(true);
    for (const other of [seasonAddress(S, ORDERS), planAddress(S, ORDERS)]) expect(runAsked(query(other))).toBe(false);
    for (const no of ['', '?run', '?run=0', '?run=yes']) expect(runAsked(no), no).toBe(false);
  });
  it('is on all six of its buttons, and on no other page', () => {
    expect(source('/src/plan/main.ts')).toContain("for (const id of ['run-link', 'rate-run-link', 'crew-run-link', 'guard-run-link', 'cal-run-link', 'com-run-link']) get<HTMLAnchorElement>(id).href = runAddress(now, orders);");
    expect(source('/src/grounds/main.ts')).not.toMatch(/runAddress|run=1/);
  });
});

describe('the season page', () => {
  it('runs the season by itself when that button leads to it, with the plan and the orders', async () => {
    const { began, get, kept } = await open(query(runAddress(S, ORDERS)));
    expect(began).toBe(true);
    // On a phone the choices fill the screen, so the page moves on to what the player came for.
    await vi.waitFor(() => { expect(get('summary').shown).toBe(1); });
    // The word is off the address before anything else, so opening the page again waits for the player.
    expect(kept).toEqual([query(seasonAddress(S, ORDERS))]);
    expect(get('results').hidden).toBe(false); expect(get('run').disabled).toBe(false);
    expect(get('results-title').textContent).toBe('Run-down fair, season one, seed 4, cautious manager');
    expect(get('days').all('tr').filter((r) => r.attributes.get('class') === 'day')).toHaveLength(12);
    expect(get('hand').textContent).toContain('was played with the orders you gave on the grounds');
  });
  it('waits for the player at the address it has kept, and at every other', async () => {
    for (const search of ['', query(seasonAddress(S, ORDERS)), query(seasonAddress(S)), withoutRun(query(runAddress(S)))]) {
      const { began, get, kept } = await open(search);
      expect(began, search).toBe(false); expect(kept).toEqual([]); expect(get('status').textContent).toBe('');
      vi.resetModules();
    }
  });
  it('gives the same season as a press on its own button', async () => {
    const arrived = (await open(query(runAddress(S)))).get('summary').textContent;
    vi.resetModules();
    const page = await open(query(seasonAddress(S)));
    page.get('seed').value = '4'; page.get('start').value = S.start; page.get('manager').value = S.manager;
    await page.get('controls').tell('submit');
    await vi.waitFor(() => { expect(page.get('status').textContent).toMatch(/^Season done/); }, { timeout: 20_000 });
    expect(page.get('summary').shown).toBe(0);
    expect(page.get('summary').textContent).toBe(arrived); expect(arrived).toContain('Attendance');
  });
});
