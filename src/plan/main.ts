import { levelOf } from '@sim/core/levels.ts';
import type { SeasonRun } from '../season-run.ts';
import { dayAddress, keepAddress, planAddress, readDay, runAddress } from '../day/address.ts';
import { fairName } from '../fair-name.ts';
import { formatCount, formatMoney, formatPercent } from '../format.ts';
import { PLAN_LABELS as W, busLine, dayText, fairText, forecastLines, forecastNote, forecastSpoken, ideaText, lotsText, priceText, stepText, ticketLine, whoseBuses, whoseLine, worthLine, worthText, yearsLines } from '../labels.ts';
import { el } from '../page.ts';
import { arriveAt } from '../season-memory.ts';
import { openFair, policyFor } from '../season-run.ts';
import type { Settings } from '../settings.ts';
import { busBill, busLot, gateWorth, otherTickets, parkingSpaces, scaleOf } from './facts.ts';
import type { Deal } from './facts.ts';
import type { RateOutlook } from '../labels.ts';
import { calendarTab } from './calendar.ts';
import { comfortSeason } from './care.ts';
import type { ComfortSeason } from './care.ts';
import { comfortTab } from './comfort.ts';
import { crewSeason } from './crews.ts';
import type { CrewSeason } from './crews.ts';
import { averageOf, ideasFor, inSlices, keyOf, playForecast } from './forecast.ts';
import type { Forecast } from './forecast.ts';
import { calendarSeason } from './events.ts';
import type { CalendarSeason } from './events.ts';
import { nightSeason } from './nights.ts';
import type { NightSeason } from './nights.ts';
import { eveningsOf, stageSeason } from './stage.ts';
import type { StageSeason } from './stage.ts';
import { securityTab } from './security.ts';
import { staffTab } from './staff.ts';
import { PLAN, filled, ownParts, pricesOf, samePlan, stepLots, stepPrice, withPlan } from './plan.ts';
import type { Plan, PricePart, Prices } from './plan.ts';
import { fitted } from './relief.ts';
import { menuPrices, standSeason } from './stands.ts';
import type { StandSeason } from './stands.ts';
import { setUpTabs, tabIn, withTab } from './tabs.ts';
import { lineRows, vendorsTab } from './vendors.ts';
import { forecastYears } from './years.ts';
import type { Years } from './years.ts';

const get = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

arriveAt();
const asked = readDay(location.search), given = asked.orders ?? [], base = asked.settings;
const { plan: asWritten, ...unplanned } = base;
// What the fair has no use for is left out, so that nothing is shown as a choice that changes nothing.
const opening = openFair(base), planned = fitted(asWritten, opening), policy = policyFor(unplanned, opening), managers = pricesOf(policy), lot = busLot(opening);
let prices = filled(planned, managers);
const OPEN_TABS = ['prices', 'vendors', 'staff', 'security', 'calendar', 'comfort'];
let tab = tabIn(location.search, OPEN_TABS);

/** What guests think the gate is worth. Concerts are part of it, so a bill of the player's counts. The rest of his plan is as it was before opening. */
const worthWith = ({ bill }: Prices['calendar']): number => gateWorth(opening, bill ? { ...policy, bill: [...bill] } : policy);

/** The season with the prices as they stand. */
const settings = (): Settings => { const plan = ownParts(prices, managers); return { ...unplanned, ...(plan ? { plan } : {}) }; };
// The orders of the grounds page were given under the prices the page was opened with, so they are for no others.
const same = (): boolean => samePlan(prices, planned, managers);

/** Sets some prices, and brings the page, its address and its links up to date. */
function set(changed: Partial<Prices>): void {
  prices = { ...prices, ...changed };
  show();
  keep();
  expectSoon();
}

/** Keeps the choices and the open tab in the page's address. */
function keep(): void { keepAddress(withTab(planAddress(settings(), same() ? given : []).split('?')[1]!, tab, OPEN_TABS)); }

const vendors = vendorsTab({ opening, policy, manager: base.manager, managers: managers.commission, set: (commission) => set({ commission }), outlook, shown });
const staff = staffTab({
  opening, policy, manager: base.manager, set: (crews) => set({ staff: crews }), orders: () => given.length > 0 && same(), shown,
  look: (crews) => look({ ...prices, staff: crews }, work.signal), years: async (crews) => (await ahead({ ...prices, staff: crews }, work.signal)).years,
});
const security = securityTab({
  policy, manager: base.manager, managers: managers.security, set: (now) => set({ security: now }), orders: () => given.length > 0 && same(), shown,
  look: (now) => look({ ...prices, security: now }, work.signal), years: async (now) => (await ahead({ ...prices, security: now }, work.signal)).years,
});
const calendar = calendarTab({
  opening, manager: base.manager, managers: managers.calendar, policy: () => withPlan(policy, prices, opening), set: (now) => set({ calendar: now }), orders: () => given.length > 0 && same(), shown,
  look: (now) => look({ ...prices, calendar: now }, work.signal), years: async (now) => (await ahead({ ...prices, calendar: now }, work.signal)).years,
  concerts: policy.concerts, worth: () => ({ mine: worthWith(prices.calendar), theirs: worthWith(managers.calendar) }), evenings: () => eveningsOf(base, prices), pause: () => pause(), again: () => expectSoon(0),
});
const comfort = comfortTab({
  opening, policy, manager: base.manager, managers: managers.comfort, set: (now) => set({ comfort: now }), orders: () => given.length > 0 && same(), shown,
  look: (now) => look({ ...prices, comfort: now }, work.signal), years: async (now) => (await ahead({ ...prices, comfort: now }, work.signal)).years,
});

/** The player's own prices, without the share of food sales, the crews, security, the calendar and comfort, which are the other tabs'. */
const ownPrices = (): Plan | undefined => ownParts({ ...prices, commission: managers.commission, staff: managers.staff, security: managers.security, calendar: managers.calendar, comfort: managers.comfort }, managers);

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
  vendors.show(prices.commission);
  staff.show(prices.staff);
  security.show(prices.security);
  calendar.show(prices.calendar);
  comfort.show(prices.comfort);
  const worth = worthWith(prices.calendar), scale = scaleOf(prices.gatePrice, worth, levelOf(opening)), bars = get('scale');
  bars.style.setProperty('--at', String(scale.at));
  (bars.querySelector('[data-deal="good"]') as HTMLElement).style.width = `${scale.band[0] * 100}%`;
  (bars.querySelector('[data-deal="about"]') as HTMLElement).style.width = `${(scale.band[1] - scale.band[0]) * 100}%`;
  (Object.keys(W.scale) as Deal[]).forEach((deal, i) => { const name = bars.querySelectorAll('span')[i]!; name.textContent = W.scale[deal]; name.classList.toggle('here', deal === scale.deal); });
  get('worth').textContent = `${worthText(worth)} ${worthLine(prices.gatePrice, scale)}`;
  get('tickets').textContent = ticketLine(otherTickets(prices.gatePrice));
  get('bill').textContent = busLine(busBill(prices.parkAndRide, opening), lot);
  const ownDays = ownParts(prices, managers)?.parkAndRide !== undefined;
  get('buses-whose').textContent = whoseBuses(ownDays, busBill(managers.parkAndRide, opening).days, base.manager);
  get('buses-whose').classList.toggle('own', ownDays);
  get('reset').setAttribute('aria-disabled', String(ownPrices() === undefined));
  get('orders').textContent = given.length === 0 ? '' : same() ? W.ordersKept : W.ordersLeft;
  const now = settings(), orders = same() ? given : [];
  for (const id of ['run-link', 'rate-run-link', 'crew-run-link', 'guard-run-link', 'cal-run-link', 'com-run-link']) get<HTMLAnchorElement>(id).href = runAddress(now, orders);
  for (const id of ['grounds-link', 'rate-grounds-link', 'crew-grounds-link', 'cal-grounds-link', 'com-grounds-link']) get<HTMLAnchorElement>(id).href = dayAddress(now, orders.at(-1)?.day ?? 0, orders);
  // This one always opens the first day.
  get<HTMLAnchorElement>('guard-open').href = dayAddress(now, 0, orders);
}

/** What has been worked out for one plan. The seasons that were played are kept only until they have been followed over the years. */
interface Known { season: Forecast; stands: StandSeason; crews: CrewSeason; nights: NightSeason; calendar: CalendarSeason; stage: StageSeason; comfort: ComfortSeason; runs: SeasonRun[] | null; years?: Years }

// By the prices of the plan. The seasons of a forecast are always the same, so it holds for as long as the page is open.
const known = new Map<string, Known>();
let work = new AbortController(), waiting = 0, pause = inSlices(), first = true;

/** The forecast of this season with some prices. */
async function look(at: Prices, signal: AbortSignal): Promise<Known> {
  const key = keyOf(at), had = known.get(key);
  if (had) return had;
  const runs = await playForecast(base, at, pause, signal), found: Known = { season: averageOf(runs), stands: standSeason(runs), crews: crewSeason(runs), nights: nightSeason(runs), calendar: calendarSeason(runs), stage: stageSeason(runs), comfort: comfortSeason(runs), runs };
  known.set(key, found);
  return found;
}

/** The forecast over the years with some prices. It goes on from the seasons that were played for this one. */
async function ahead(at: Prices, signal: AbortSignal): Promise<Required<Known>> {
  const found = await look(at, signal);
  if (found.runs) { found.years = await forecastYears(found.runs, ownParts(at, managers), pause, signal); found.runs = null; }
  return found as Required<Known>;
}

/** All that the Vendors tab shows of a rate, with the player's prices as they stand. */
async function outlook(commission: number): Promise<RateOutlook> {
  const { signal } = work, { season, stands, years } = await ahead({ ...prices, commission }, signal);
  signal.throwIfAborted();
  return { rate: commission, menu: menuPrices(opening, policy, commission), season, stands, years };
}

/** Tells a screen reader about a forecast, but not about the one the page opens with. */
function shown(spoken: string): void { if (!first) get('spoken').textContent = spoken; first = false; }

/** Works out what to expect once the tapping has stopped for a moment. What was being worked out before is dropped. */
function expectSoon(wait = PLAN.forecast.pause): void {
  work.abort();
  clearTimeout(waiting);
  work = new AbortController();
  const { signal } = work, say = known.size === 0 ? W.working : W.again, page = document.body;
  if (tab === 'vendors') vendors.busy(say);
  else if (tab === 'staff') staff.busy(say);
  else if (tab === 'security') security.busy(say);
  else if (tab === 'calendar') calendar.busy(say);
  else if (tab === 'comfort') comfort.busy(say);
  else { for (const id of ['forecast', 'years', 'idea-list']) get(id).setAttribute('aria-busy', 'true'); get('forecast-note').textContent = say; }
  waiting = window.setTimeout(() => {
    const began = performance.now();
    pause = inSlices();
    // For whoever times the page: the milliseconds until everything on the open tab was worked out.
    (tab === 'vendors' ? vendors.expect(prices.commission) : tab === 'staff' ? staff.expect(prices.staff, signal) : tab === 'security' ? security.expect(prices.security, signal) : tab === 'calendar' ? calendar.expect(prices.calendar, signal) : tab === 'comfort' ? comfort.expect(prices.comfort, signal) : expect(signal)).then(() => { page.dataset.all = (performance.now() - began).toFixed(0); }).catch((error: unknown) => {
      if (signal.aborted) return;
      get(tab === 'vendors' ? 'rate-expect-title' : tab === 'staff' ? 'crew-forecast-note' : tab === 'security' ? 'guard-forecast-note' : tab === 'calendar' ? 'cal-forecast-note' : tab === 'comfort' ? 'com-forecast-note' : 'forecast-note').textContent = W.failed;
      console.error(error);
    });
  }, wait);
}

/** Works out the forecast for the prices as they stand and shows it, then the years after it, and then does the same for the changes the player might make. */
async function expect(signal: AbortSignal): Promise<void> {
  const began = performance.now(), at = prices, parts = ownParts(at, managers), own = parts !== undefined, others = parts?.staff !== undefined || parts?.security !== undefined || parts?.calendar !== undefined || parts?.comfort !== undefined, than = others ? W.theirPlan : at.commission === managers.commission ? W.theirPrices : W.theirAll;
  const theirs = await look(managers, signal), mine = await look(at, signal);
  signal.throwIfAborted();
  const lines = forecastLines(mine.season, theirs.season, own, than), box = get('forecast'), took = (): string => (performance.now() - began).toFixed(0);
  box.replaceChildren(...lineRows(lines));
  box.setAttribute('aria-busy', 'false');
  box.dataset.took = took();
  get('forecast-note').textContent = forecastNote(mine.season, base.manager, given.length > 0 && same());
  const later = yearsLines((await ahead(at, signal)).years, (await ahead(managers, signal)).years, own, than, others ? W.yourPlan : W.these);
  signal.throwIfAborted();
  get('years').replaceChildren(...later.map((line) => el('p', {}, line)));
  get('years').setAttribute('aria-busy', 'false');
  get('years').dataset.took = took();
  shown(`${forecastSpoken(lines)} ${later.join(' ')}`);
  const ideas: HTMLElement[] = [];
  for (const idea of ideasFor(at)) { const { title, text } = ideaText(idea, (await look(idea.prices, signal)).season, mine.season); ideas.push(el('div', {}, el('dt', {}, title), el('dd', {}, text))); }
  signal.throwIfAborted();
  get('idea-list').replaceChildren(...ideas);
  get('idea-list').setAttribute('aria-busy', 'false');
  get('ideas').hidden = ideas.length === 0;
}

document.title = `${W.title}: ${fairName()}`;
get('fair-name').textContent = fairName();
get('season-line').textContent = `${W.season} · ${fairText(base)} · ${W.seed} ${base.seed}`;
get('standing').append(...[[W.cash, formatMoney(opening.cash)], [W.loan, formatMoney(opening.loan.payment)], [W.name, formatPercent(opening.reputation)]].map(([name, value]) => el('div', {}, el('dt', {}, name!), el('dd', {}, value!))));
get('spaces').textContent = `${formatCount(parkingSpaces(opening, policy))} spaces.`;
get('wristband-note').textContent = W.wristbandNote;
for (const [id, text] of [['expect-title', W.expect], ['ideas-title', W.ideas], ['buses-title', W.buses], ['buses-note', W.busesNote], ['run-link', W.run], ['grounds-link', W.grounds], ['rate-run-link', W.run], ['rate-grounds-link', W.grounds], ['crew-run-link', W.run], ['crew-grounds-link', W.grounds], ['cal-run-link', W.run], ['cal-grounds-link', W.grounds], ['com-run-link', W.run], ['com-grounds-link', W.grounds], ['reset', W.reset]] as const) get(id).textContent = text;
get('reset').addEventListener('click', () => { if (ownPrices()) set({ ...managers, commission: prices.commission, staff: prices.staff, security: prices.security, calendar: prices.calendar, comfort: prices.comfort }); });
setUpTabs(get('tabs'), [{ id: 'prices', name: W.tabs.prices, panel: get('prices') }, { id: 'vendors', name: W.tabs.vendors, panel: get('vendors') }, { id: 'staff', name: W.tabs.staff, panel: get('staff') }, { id: 'security', name: W.tabs.security, panel: get('security') }, { id: 'calendar', name: W.tabs.calendar, panel: get('calendar') }, { id: 'comfort', name: W.tabs.comfort, panel: get('comfort') }], tab, (id) => { tab = id; keep(); expectSoon(0); });
show();
expectSoon(0);
