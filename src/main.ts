import { setUpCredits } from './credits.ts';
import { dayAddress, keepAddress, planAddress, readDay, runAsked, seasonAddress, withoutRun } from './day/address.ts';
import { fairName } from './fair-name.ts';
import { DayTable, el, seasonSummary } from './page.ts';
import { HAND_LABELS, TO_GROUNDS, fairText, handLine, inspectionText, levelLine, opensWith, planLine, walkText } from './labels.ts';
import { fitted } from './plan/relief.ts';
import { inspectionPriceFor, openFair, playSeason } from './season-run.ts';
import { DEFAULT_SETTINGS, LEVEL_NAMES, MANAGERS, MAX_SEED, STARTS, inspectionFromUrl, levelSetting, parseSeed, sameSeason, startFromUrl } from './settings.ts';
import { formatCount, formatMoney } from './format.ts';
import type { Level } from '@sim/core/types.ts';
import type { ManagerId, Settings } from './settings.ts';
import { arriveAt } from './season-memory.ts';

arriveAt();

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const seed = get<HTMLInputElement>('seed'), start = get<HTMLSelectElement>('start'), level = get<HTMLSelectElement>('level'), manager = get<HTMLSelectElement>('manager'), inspection = get<HTMLSelectElement>('inspection');
const run = get<HTMLButtonElement>('run'), status = get('status'), results = get('results');

/** Lets the browser draw and answer taps before the next day is played. */
const nextTask = (): Promise<void> => new Promise((done) => { setTimeout(done, 0); });

const describe = (s: Settings): string => `${fairText(s)}, season one, seed ${s.seed}${s.inspection ? ', rides inspected' : ''}`;

// The orders of the grounds page come in the address. They were given in one season, and about what went on in it, so they are for no other.
const played = readDay(location.search), given = played.orders ?? [];
const same = (s: Settings): boolean => sameSeason(s, played.settings);
const ordersFor = (s: Settings): typeof given => (same(s) ? given : []);

// What the player set before opening comes in the address too. The form does not change it.
const { plan } = played.settings;

/** The start and the level of the controls. They always make sense, even while the seed does not. */
const fairPicked = (): Pick<Settings, 'start' | 'level'> => ({ start: start.value as Settings['start'], ...levelSetting(level.value as Level) });

/** Reads the controls. Gives null when the seed is not one the simulation can use. */
function readSettings(): Settings | null {
  const value = parseSeed(seed.value);
  return value === null ? null : { seed: value, ...fairPicked(), manager: manager.value as ManagerId, ...(inspection.value ? { inspection: true } : {}), ...(plan ? { plan } : {}) };
}

/** Keeps the header in step with the controls. */
function showSettings(): void {
  const settings = readSettings();
  seed.setAttribute('aria-invalid', String(settings === null));
  get('settings-line').textContent = settings ? describe(settings) : `${fairText(fairPicked())}, season one, no seed yet`;
  get('level-help').textContent = levelLine(level.value as Level);
  const opening = openFair({ ...DEFAULT_SETTINGS, ...fairPicked() });
  get('opens-with').textContent = opensWith(opening.cash, opening.loan.balance);
  // The price follows the start, since each fair has its own rides.
  const price = inspectionPriceFor(settings ?? { ...DEFAULT_SETTINGS, ...fairPicked() }), help = get('inspection-help');
  help.hidden = get('inspection-choice').hidden = price === null;
  if (price !== null) { const text = inspectionText(price), walk = walkText(); inspection.options[1]!.textContent = `Before opening, ${formatMoney(price)}`; help.textContent = `${text.title}: ${text.price} ${text.buys} ${walk.title}: ${walk.from.charAt(0).toLowerCase()}${walk.from.slice(1)}`; }
  if (settings) {
    const orders = ordersFor(settings);
    // It leads back to the last day that was played by hand.
    get<HTMLAnchorElement>('grounds-link').href = dayAddress(settings, orders.at(-1)?.day ?? 0, orders);
    get<HTMLAnchorElement>('plan-link').href = planAddress(settings, orders);
  }
  const own = planLine(fitted(plan, opening), manager.value as ManagerId);
  get('plan-note').textContent = own ?? '';
  get('plan-note').hidden = own === null;
  const note = get('hand-note');
  note.hidden = given.length === 0;
  get('grounds-link').textContent = given.length > 0 && !(settings && !same(settings)) ? TO_GROUNDS.back : TO_GROUNDS.first;
  if (given.length > 0) note.textContent = settings && !same(settings) ? HAND_LABELS.left : HAND_LABELS.kept;
}

/** Runs one season and fills in the page as each day ends. */
async function runSeason(settings: Settings): Promise<void> {
  const orders = ordersFor(settings), table = new DayTable(settings, orders), hand = handLine(orders, settings.manager);
  get('results-title').textContent = `${describe(settings)}, ${MANAGERS[settings.manager].toLowerCase()} manager`;
  get('summary').replaceChildren();
  get('days').replaceChildren(table.element);
  get('hand').textContent = hand ?? '';
  get('hand').hidden = hand === null;
  results.hidden = false;
  // The picture makes room for the report.
  document.body.dataset.report = 'on';
  const began = performance.now();
  const season = await playSeason(settings, {
    onDay: (day) => { table.add(day); status.textContent = `Day ${day.result.day + 1} is done.`; },
    pause: nextTask,
  }, undefined, orders);
  get('summary').replaceChildren(seasonSummary(season, orders));
  status.textContent = `Season done in ${((performance.now() - began) / 1000).toFixed(1)} seconds.`;
}

get('fair-name').textContent = fairName();
document.title = `${fairName()}: State Fair Tycoon`;
for (const [id, name] of Object.entries(STARTS)) start.append(el('option', { value: id }, name));
for (const [id, name] of Object.entries(LEVEL_NAMES)) level.append(el('option', { value: id }, name));
for (const [id, name] of Object.entries(MANAGERS)) manager.append(el('option', { value: id }, name));
seed.value = String(parseSeed(new URLSearchParams(location.search).get('seed') ?? '') ?? DEFAULT_SETTINGS.seed);
inspection.value = inspectionFromUrl(location.search) ? '1' : '';
start.value = startFromUrl(location.search);
level.value = played.settings.level ?? 'standard';
manager.value = played.settings.manager;
showSettings();
setUpCredits(get('credits-open'), get<HTMLDialogElement>('credits'));

get('controls').addEventListener('input', () => {
  showSettings();
  // The address keeps the choices, so opening it again brings them back.
  const settings = readSettings();
  if (settings) keepAddress(`?${seasonAddress(settings, ordersFor(settings)).split('?')[1]!}`);
});
/** Runs the season of the controls, unless one is running or the seed makes no sense. */
async function begin(): Promise<void> {
  if (run.disabled) return;
  const settings = readSettings();
  if (!settings) {
    status.textContent = `The seed must be a whole number from 0 to ${formatCount(MAX_SEED)}.`;
    get<HTMLDetailsElement>('more').open = true;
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
}
get('controls').addEventListener('submit', (event) => { event.preventDefault(); void begin(); });

// The planning page's button has asked for the season already, so it needs no second press here. The wish is taken off the address first.
if (runAsked(location.search)) {
  keepAddress(withoutRun(location.search));
  // On a phone the choices fill the screen, so the page moves on to the figures. On a wide one they are in sight already.
  void begin().then(() => { get('summary').scrollIntoView({ block: 'nearest' }); });
}
