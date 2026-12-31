import { setUpCredits } from './credits.ts';
import { dayAddress, keepAddress } from './day/address.ts';
import { fairName } from './fair-name.ts';
import { DayTable, el, seasonSummary } from './page.ts';
import { inspectionText, walkText } from './labels.ts';
import { inspectionPriceFor, playSeason } from './season-run.ts';
import { DEFAULT_SETTINGS, MANAGERS, MAX_SEED, STARTS, inspectionFromUrl, parseSeed, settingsQuery, startFromUrl } from './settings.ts';
import { formatCount, formatMoney } from './format.ts';
import type { ManagerId, Settings } from './settings.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const seed = get<HTMLInputElement>('seed'), start = get<HTMLSelectElement>('start'), manager = get<HTMLSelectElement>('manager'), inspection = get<HTMLSelectElement>('inspection');
const run = get<HTMLButtonElement>('run'), status = get('status'), results = get('results');

/** Lets the browser draw and answer taps before the next day is played. */
const nextTask = (): Promise<void> => new Promise((done) => { setTimeout(done, 0); });

const describe = (s: Settings): string => `${STARTS[s.start]}, season one, seed ${s.seed}${s.inspection ? ', rides inspected' : ''}`;

/** Reads the controls. Gives null when the seed is not one the simulation can use. */
function readSettings(): Settings | null {
  const value = parseSeed(seed.value);
  return value === null ? null : { seed: value, start: start.value as Settings['start'], manager: manager.value as ManagerId, ...(inspection.value ? { inspection: true } : {}) };
}

/** Keeps the header in step with the controls. */
function showSettings(): void {
  const settings = readSettings();
  seed.setAttribute('aria-invalid', String(settings === null));
  get('settings-line').textContent = settings ? describe(settings) : `${STARTS[start.value as Settings['start']]}, season one, no seed yet`;
  // The price follows the start, since each fair has its own rides.
  const price = inspectionPriceFor(settings ?? { ...DEFAULT_SETTINGS, start: start.value as Settings['start'] }), help = get('inspection-help');
  help.hidden = get('inspection-choice').hidden = price === null;
  if (price !== null) { const text = inspectionText(price), walk = walkText(); inspection.options[1]!.textContent = `Before opening, ${formatMoney(price)}`; help.textContent = `${text.title}: ${text.price} ${text.buys} ${walk.title}: ${walk.from.charAt(0).toLowerCase()}${walk.from.slice(1)}`; }
  if (settings) get<HTMLAnchorElement>('grounds-link').href = dayAddress(settings, 0);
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
seed.value = String(parseSeed(new URLSearchParams(location.search).get('seed') ?? '') ?? DEFAULT_SETTINGS.seed);
inspection.value = inspectionFromUrl(location.search) ? '1' : '';
start.value = startFromUrl(location.search);
manager.value = DEFAULT_SETTINGS.manager;
showSettings();
setUpCredits(get('credits-open'), get<HTMLDialogElement>('credits'));

get('controls').addEventListener('input', () => {
  showSettings();
  // The address keeps the choices, so opening it again brings them back.
  const settings = readSettings();
  if (settings) keepAddress(`?${new URLSearchParams(settingsQuery(settings))}`);
});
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
