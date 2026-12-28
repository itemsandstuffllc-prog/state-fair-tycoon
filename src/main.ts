import { setUpCredits } from './credits.ts';
import { fairName } from './fair-name.ts';
import { DayTable, el, seasonSummary } from './page.ts';
import { playSeason } from './season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS, MAX_SEED, STARTS, parseSeed, startFromUrl } from './settings.ts';
import { formatCount } from './format.ts';
import type { ManagerId, Settings } from './settings.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const seed = get<HTMLInputElement>('seed'), start = get<HTMLSelectElement>('start'), manager = get<HTMLSelectElement>('manager');
const run = get<HTMLButtonElement>('run'), status = get('status'), results = get('results');

/** Lets the browser draw and answer taps before the next day is played. */
const nextTask = (): Promise<void> => new Promise((done) => { setTimeout(done, 0); });

const describe = (s: Settings): string => `${STARTS[s.start]}, season one, seed ${s.seed}`;

/** Reads the controls. Gives null when the seed is not one the simulation can use. */
function readSettings(): Settings | null {
  const value = parseSeed(seed.value);
  return value === null ? null : { seed: value, start: start.value as Settings['start'], manager: manager.value as ManagerId };
}

/** Keeps the header in step with the controls. */
function showSettings(): void {
  const settings = readSettings();
  seed.setAttribute('aria-invalid', String(settings === null));
  get('settings-line').textContent = settings ? describe(settings) : `${STARTS[start.value as Settings['start']]}, season one, no seed yet`;
}

/** Runs one season and fills in the page as each day ends. */
async function runSeason(settings: Settings): Promise<void> {
  const table = new DayTable(settings);
  get('results-title').textContent = `${describe(settings)}, ${MANAGERS[settings.manager].toLowerCase()} manager`;
  get('summary').replaceChildren();
  get('days').replaceChildren(table.element);
  results.hidden = false;
  const began = performance.now();
  const season = await playSeason(settings, {
    onDay: (day) => { table.add(day); status.textContent = `Day ${day.result.day + 1} is done.`; },
    pause: nextTask,
  });
  get('summary').replaceChildren(seasonSummary(season));
  status.textContent = `Season done in ${((performance.now() - began) / 1000).toFixed(1)} seconds.`;
}

get('fair-name').textContent = fairName();
document.title = `${fairName()}: State Fair Tycoon`;
for (const [id, name] of Object.entries(STARTS)) start.append(el('option', { value: id }, name));
for (const [id, name] of Object.entries(MANAGERS)) manager.append(el('option', { value: id }, name));
seed.value = String(DEFAULT_SETTINGS.seed);
start.value = startFromUrl(location.search);
manager.value = DEFAULT_SETTINGS.manager;
showSettings();
setUpCredits(get('credits-open'), get<HTMLDialogElement>('credits'));

get('controls').addEventListener('input', showSettings);
get('controls').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (run.disabled) return;
  const settings = readSettings();
  if (!settings) {
    status.textContent = `The seed must be a whole number from 0 to ${formatCount(MAX_SEED)}.`;
    seed.focus();
    return;
  }
  run.disabled = true;
  try {
    await runSeason(settings);
  } catch (error) {
    status.textContent = 'The season stopped because of an error. The browser console has the details.';
    console.error(error);
  } finally {
    run.disabled = false;
  }
});
