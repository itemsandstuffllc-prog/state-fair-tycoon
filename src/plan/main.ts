import { dayAddress, keepAddress, planAddress, readDay, seasonAddress, withManager } from '../day/address.ts';
import { fairName } from '../fair-name.ts';
import { formatCount, formatMoney, formatPercent } from '../format.ts';
import { PLAN_LABELS as W, busLine, dayText, forecastLines, forecastNote, forecastSpoken, groundsNote, ideaText, lotsText, priceText, stepText, ticketLine, whoseBuses, whoseLine, worthLine } from '../labels.ts';
import { el } from '../page.ts';
import { openFair, policyFor } from '../season-run.ts';
import { STARTS, managerFromUrl } from '../settings.ts';
import type { Settings } from '../settings.ts';
import { busBill, busLot, gateWorth, otherTickets, parkingSpaces, scaleOf } from './facts.ts';
import type { Deal } from './facts.ts';
import { forecast, ideasFor, inSlices, keyOf } from './forecast.ts';
import type { Forecast } from './forecast.ts';
import { PLAN, filled, ownParts, pricesOf, samePlan, stepLots, stepPrice } from './plan.ts';
import type { PricePart, Prices } from './plan.ts';
import { setUpTabs } from './tabs.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const asked = readDay(location.search), given = asked.orders ?? [], base: Settings = { ...asked.settings, manager: managerFromUrl(location.search) };
const { plan: _, ...unplanned } = base;
const opening = openFair(base), policy = policyFor(unplanned, opening), managers = pricesOf(policy), worth = gateWorth(opening, policy), lot = busLot(opening);
let prices = filled(base.plan, managers);

/** The season with the prices as they stand. */
const settings = (): Settings => { const plan = ownParts(prices, managers); return { ...unplanned, ...(plan ? { plan } : {}) }; };
// The orders of the grounds page were given under the prices the page was opened with, so they are for no others.
const same = (): boolean => samePlan(prices, base.plan, managers);

/** Sets some prices, and brings the page, its address and its links up to date. */
function set(changed: Partial<Prices>): void {
  prices = { ...prices, ...changed };
  show();
  keepAddress(`?${planAddress(settings(), same() ? given : []).split('?')[1]!}`);
  expectSoon();
}

/** Builds the minus, the price and the plus of one part, and gives what brings them up to date. */
function stepper(part: PricePart, note?: string): () => void {
  const { least, most } = PLAN.steps[part];
  const button = (way: -1 | 1): HTMLButtonElement => {
    const b = el('button', { type: 'button', 'aria-label': stepText(part, way) }, way > 0 ? '+' : '\u2212');
    b.addEventListener('click', () => { const next = stepPrice(part, prices[part], way, managers[part]); if (next !== prices[part]) set({ [part]: next }); });
    return b;
  };
  const less = button(-1), more = button(1), output = el('output', { 'aria-label': W.spoken[part] }), whose = el('small', { class: 'whose' });
  get(part).classList.add('price');
  get(part).append(el('div', {}, el('h2', { id: `${part}-title` }, W.parts[part]), ...(note ? [el('small', {}, note)] : [])), el('div', { class: 'hand' }, less, output, more), whose);
  return () => {
    const price = prices[part];
    output.textContent = priceText(part, price);
    whose.textContent = whoseLine(part, price, managers[part], base.manager);
    whose.classList.toggle('own', price !== managers[part]);
    less.setAttribute('aria-disabled', String(price <= least));
    more.setAttribute('aria-disabled', String(price >= most));
  };
}

const steppers = [stepper('gatePrice', W.gateNote), stepper('parkingPrice'), stepper('wristband')];
const days = managers.parkAndRide.map((_lots, day) => {
  const lots = el('span', {}), { short, long } = dayText(day), button = el('button', { type: 'button' }, short, lots);
  button.addEventListener('click', () => set({ parkAndRide: prices.parkAndRide.map((n, d) => (d === day ? stepLots(n) : n)) }));
  return () => {
    const n = prices.parkAndRide[day]!;
    button.dataset.lots = String(n);
    button.setAttribute('aria-label', `${long}: ${lotsText(n)}`);
    lots.textContent = lotsText(n);
    return button;
  };
});
get('days').append(...days.map((showDay) => showDay()));

/** Shows the prices as they stand, and all that follows from them at once. The forecast comes a moment later. */
function show(): void {
  for (const showPart of steppers) showPart();
  for (const showDay of days) showDay();
  const scale = scaleOf(prices.gatePrice, worth), bars = get('scale');
  bars.style.setProperty('--at', String(scale.at));
  (bars.querySelector('[data-deal="good"]') as HTMLElement).style.width = `${scale.band[0] * 100}%`;
  (bars.querySelector('[data-deal="about"]') as HTMLElement).style.width = `${(scale.band[1] - scale.band[0]) * 100}%`;
  (Object.keys(W.scale) as Deal[]).forEach((deal, i) => { const name = bars.querySelectorAll('span')[i]!; name.textContent = W.scale[deal]; name.classList.toggle('here', deal === scale.deal); });
  get('worth').textContent = worthLine(prices.gatePrice, scale);
  get('tickets').textContent = ticketLine(otherTickets(prices.gatePrice));
  get('bill').textContent = busLine(busBill(prices.parkAndRide, opening), lot);
  const ownDays = ownParts(prices, managers)?.parkAndRide !== undefined;
  get('buses-whose').textContent = whoseBuses(ownDays, busBill(managers.parkAndRide, opening).days, base.manager);
  get('buses-whose').classList.toggle('own', ownDays);
  get('reset').setAttribute('aria-disabled', String(ownParts(prices, managers) === undefined));
  get('orders').textContent = given.length === 0 ? '' : same() ? W.ordersKept : W.ordersLeft;
  const now = settings(), orders = same() ? given : [];
  get<HTMLAnchorElement>('run-link').href = withManager(seasonAddress(now, orders), now);
  get<HTMLAnchorElement>('grounds-link').href = dayAddress(now, orders.at(-1)?.day ?? 0, orders);
}

// What has been worked out so far, by its prices. The seasons of a forecast are always the same, so it holds for as long as the page is open.
const known = new Map<string, Forecast>();
let work = new AbortController(), waiting = 0;

async function look(at: Prices, pause: () => Promise<void>, signal: AbortSignal): Promise<Forecast> {
  const key = keyOf(at), found = known.get(key) ?? await forecast(base, at, pause, signal);
  known.set(key, found);
  return found;
}

/** Works out what to expect once the tapping has stopped for a moment. What was being worked out before is dropped. */
function expectSoon(wait = PLAN.forecast.pause): void {
  work.abort();
  clearTimeout(waiting);
  work = new AbortController();
  const { signal } = work;
  get('forecast').setAttribute('aria-busy', 'true');
  get('idea-list').setAttribute('aria-busy', 'true');
  get('forecast-note').textContent = known.size === 0 ? W.working : W.again;
  waiting = window.setTimeout(() => { expect(signal).catch((error: unknown) => { if (signal.aborted) return; get('forecast-note').textContent = W.failed; console.error(error); }); }, wait);
}

/** Works out the forecast for the prices as they stand, shows it, and then does the same for the changes the player might make. */
async function expect(signal: AbortSignal): Promise<void> {
  const began = performance.now(), pause = inSlices(), first = known.size === 0, at = prices;
  const theirs = await look(managers, pause, signal), mine = await look(at, pause, signal);
  signal.throwIfAborted();
  const lines = forecastLines(mine, theirs, ownParts(at, managers) !== undefined), box = get('forecast');
  box.replaceChildren(...lines.map(({ label, text, note }) => el('div', {}, el('dt', {}, label), el('dd', {}, text), ...(note ? [el('dd', { class: 'soft' }, note)] : []))));
  box.setAttribute('aria-busy', 'false');
  // For whoever times the page: the milliseconds the figures took, and with the ideas too.
  box.dataset.took = (performance.now() - began).toFixed(0);
  get('forecast-note').textContent = forecastNote(mine, base.manager, given.length > 0 && same());
  if (!first) get('spoken').textContent = forecastSpoken(lines);
  const ideas: HTMLElement[] = [];
  for (const idea of ideasFor(at)) { const { title, text } = ideaText(idea, await look(idea.prices, pause, signal), mine); ideas.push(el('div', {}, el('dt', {}, title), el('dd', {}, text))); }
  signal.throwIfAborted();
  get('idea-list').replaceChildren(...ideas);
  get('idea-list').setAttribute('aria-busy', 'false');
  get('ideas').hidden = ideas.length === 0;
  box.dataset.all = (performance.now() - began).toFixed(0);
}

document.title = `${W.title}: ${fairName()}`;
get('fair-name').textContent = fairName();
get('season-line').textContent = `${W.season} · ${STARTS[base.start]} · ${W.seed} ${base.seed}`;
get('standing').append(...[[W.cash, formatMoney(opening.cash)], [W.loan, formatMoney(opening.loan.payment)], [W.name, formatPercent(opening.reputation)]].map(([name, value]) => el('div', {}, el('dt', {}, name!), el('dd', {}, value!))));
get('spaces').textContent = `${formatCount(parkingSpaces(opening, policy))} spaces.`;
get('wristband-note').textContent = W.wristbandNote;
for (const [id, text] of [['expect-title', W.expect], ['ideas-title', W.ideas], ['buses-title', W.buses], ['buses-note', W.busesNote], ['run-link', W.run], ['grounds-link', W.grounds], ['reset', W.reset]] as const) get(id).textContent = text;
get('grounds-note').textContent = groundsNote(base.manager) ?? '';
get('grounds-note').hidden = groundsNote(base.manager) === null;
get('reset').addEventListener('click', () => { if (ownParts(prices, managers)) set(managers); });
setUpTabs(get('tabs'), [{ id: 'prices', name: W.tabs.prices, panel: get('prices') }, { id: 'vendors', name: W.tabs.vendors }, { id: 'staff', name: W.tabs.staff }, { id: 'security', name: W.tabs.security }]);
show();
expectSoon(0);
