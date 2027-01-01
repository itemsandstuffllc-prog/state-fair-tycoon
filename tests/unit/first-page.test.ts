import { afterEach, describe, expect, it, vi } from 'vitest';
import { seasonAddress } from '../../src/day/address.ts';
import { opensWith } from '../../src/labels.ts';
import { openFair } from '../../src/season-run.ts';
import { DEFAULT_SETTINGS } from '../../src/settings.ts';
import front from '../../index.html?raw';
import { Fake, fakePage } from './page-dom.ts';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
/** Opens the first page at an address. */
async function open(search = '') {
  const page = fakePage(search);
  page.get('inspection').append(new Fake('option'), new Fake('option'));
  await import('../../src/main.ts');
  return page;
}
const more = front.slice(front.indexOf('<details id="more"'), front.indexOf('</details>'));

describe('the first page', () => {
  it('leads to the map with its one main button, and back to it once orders were given there', async () => {
    expect(front.match(/class="main"/g)).toHaveLength(1); expect(front).toMatch(/<a id="grounds-link" class="main"/);
    const first = await open(); expect(first.get('grounds-link').textContent).toBe('Open the gates'); expect(first.get('grounds-link').href).toMatch(/^\.\/grounds\.html\?seed=1&start=rundown&day=1$/);
    vi.resetModules();
    const back = await open(`?${seasonAddress(DEFAULT_SETTINGS, [{ day: 1, hour: 2, order: { kind: 'lots', to: 1 } }]).split('?')[1]!}`);
    expect(back.get('grounds-link').textContent).toBe('Back to the grounds'); expect(back.get('grounds-link').href).toContain('day=2');
  });
  it('keeps the seed and the test page out of sight until they are asked for', () => {
    for (const id of ['id="seed"', 'id="manager"', 'id="inspection"', 'id="settings-line"', 'people.html']) { expect(more, id).toContain(id); expect(front.split(id)).toHaveLength(2); }
    expect(more).not.toMatch(/<details[^>]* open/);
  });
  it('opens that part when the seed in it makes no sense, so that the player sees what to mend', async () => {
    const page = await open(); page.get('seed').value = 'x'; await page.get('controls').tell('submit');
    expect((page.get('more') as unknown as { open?: boolean }).open).toBe(true); expect(page.get('status').textContent).toContain('whole number');
  });
  it('says what each fair opens with, as the simulation has it', async () => {
    for (const start of ['rundown', 'today'] as const) for (const level of [undefined, 'easy', 'hard'] as const) {
      const fair = openFair({ ...DEFAULT_SETTINGS, start, ...(level ? { level } : {}) }), page = await open(`?start=${start}${level ? `&level=${level}` : ''}`);
      expect(page.get('opens-with').textContent).toBe(opensWith(fair.cash, fair.loan.balance)); vi.resetModules();
    }
    expect(opensWith(600_000, 2_000_000)).toBe('Opens with $600,000 in cash and a $2,000,000 loan to pay back.');
    expect(opensWith(600_000, 0)).toBe('Opens with $600,000 in cash and no loan.');
  });
});
