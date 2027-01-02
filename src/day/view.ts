import type { Weather } from '@sim/core/types.ts';
import { weatherText } from '../day-report.ts';
import { formatDay } from '../format.ts';
import { CHANGE_LABELS, DAY_LABELS as WORDS, reportTitle } from '../labels.ts';
import { dayReport, el } from '../page.ts';
import { FAIR_HOURS } from './clock.ts';
import { ChangesPanel } from './changes-panel.ts';
import type { DayController } from './controller.ts';
import { writeOrders } from './address.ts';
import { FIX_TITLE, FixPanel } from './fix-panel.ts';
import { HourPanel, clockText } from './hour-panel.ts';
import { clockLight } from './light.ts';
import type { Light, Rgb } from './light.ts';
import { DAY } from './settings.ts';
import { STANDS_TITLE, StandPanel } from './stand-panel.ts';
import type { StandPick } from './stand-panel.ts';
import { ZonePanel } from './zone-panel.ts';
import type { ZoneChoice } from './zone-panel.ts';
import { skyOf } from './weather.ts';
import type { SkyDay } from './weather.ts';

/** What the page round the panels gives and is told. */
export interface DayHooks {
  /** The names on the map of the simulation's six zones, in its order. */
  places: readonly string[];
  /** The weather that the address asks to look at. It changes the light and nothing that is written. */
  weather?: Weather | null;
  /** The day, the ride inspection or the orders are others now, so the page's address has to follow. */
  onAddress?(): void;
  /** Whether the hour panel opens by itself on a morning when something was found after closing. It does when this is left out. */
  newsOpens?(): boolean;
  /** The player has pressed a speed of the clock. */
  onSpeed?(times: number): void;
  /** What the panel of the stands is on now: a stand, a hall or a game stall, or null when it is on none or shut. With `show` the player asks to see it on the map. */
  onStand?(pick: StandPick | null, show: boolean): void;
  /** The player wants to look into a building, or to close it again. */
  onLook?(building: string): void;
  /** The day has left 9:00, ended or gone back to 9:00. */
  onPhase(phase: Phase): void;
}
export type Phase = 'waiting' | 'running' | 'over';

const css = (c: Rgb): string => `rgb(${c.map((x) => Math.round(x * 255)).join(' ')})`;

/** A panel that opens beside the grounds, or slides up from the bottom on a small screen. */
interface Sheet { panel: HTMLElement; button?: HTMLButtonElement }

/** The panels that stand on the left of a wide screen. */
export const LEFT: readonly string[] = ['day-changes', 'day-fix', 'day-stands'];

/** The clock, the day picker, the hour panel and the day report. It holds no rules: it shows a controller and passes taps on. */
export class DayView {
  private readonly day: DayController;
  private readonly hooks: DayHooks;
  private readonly host: HTMLElement;
  private readonly name = el('span', { class: 'name' });
  private readonly time = el('strong');
  private readonly weather = el('span', { class: 'soft' });
  private readonly sky = el('i', { id: 'day-sky', 'aria-hidden': 'true' }, el('b'));
  private readonly pick = el('button', { type: 'button', id: 'day-pick', 'aria-expanded': 'false', 'aria-controls': 'day-list', title: WORDS.pick }, this.sky, this.time, this.name, this.weather);
  private readonly list = el('div', { id: 'day-list', class: 'card', role: 'group', 'aria-label': WORDS.days, hidden: '' });
  /** What picking a day does to the changes made so far. It is there only when there are some. */
  private readonly fresh = el('p', { class: 'soft', hidden: '' }, WORDS.fresh);
  private readonly go = el('button', { type: 'button', id: 'day-play' }, WORDS.play);
  private readonly speeds = DAY.speeds.map((s) => el('button', { type: 'button', 'aria-label': `${WORDS.speed} ${s}x`, 'data-speed': String(s) }, `${s}x`));
  private readonly toggles = el('div', { class: 'toggles' });
  private readonly hour = new HourPanel();
  private readonly changes: ChangesPanel;
  private readonly fix: FixPanel;
  private readonly fixSheet: Sheet;
  private readonly stands: StandPanel;
  private readonly standsSheet: Sheet;
  private readonly fixCount = el('span', { class: 'count' });
  /** What the page's address tells of the day, as it was last written. */
  private told: string | null = null;
  private readonly zone = new ZonePanel();
  private readonly zoneName = el('h2');
  private readonly zoneShut = el('button', { type: 'button', class: 'shut' }, WORDS.close);
  private readonly zoneSheet: Sheet = { panel: el('section', { id: 'day-zone', class: 'card sheet' }, el('header', {}, this.zoneName, this.zoneShut), this.zone.body) };
  private readonly report = el('dialog', { id: 'day-report', class: 'card', 'aria-label': WORDS.report });
  private readonly reopen = el('button', { type: 'button', id: 'day-report-open', hidden: '' }, WORDS.report);
  private readonly sheets: Sheet[] = [];
  private readonly hourSheet: Sheet;
  /** True while the hour panel stands open because the morning opened it, and nobody has touched it since. */
  private byItself = false;
  private phase: Phase | null = null;
  private waited = Infinity;
  private glowing = 0;

  /** Builds the panels in a host element and shows the day as the controller has it. */
  constructor(host: HTMLElement, day: DayController, hooks: DayHooks) {
    this.day = day; this.hooks = hooks; this.host = host;
    const again = el('button', { type: 'button', id: 'day-again' }, WORDS.again, el('small', {}, WORDS.againNote));
    this.list.append(this.fresh, again, ...day.contexts.map((c, i) => el('button', { type: 'button', 'data-day': String(i) }, formatDay(c.day, c.dow), el('small', {}, weatherText(c)))));
    host.append(
      this.pick, this.list,
      el('div', { id: 'day-bar', class: 'card', role: 'group', 'aria-label': WORDS.controls }, this.go, el('div', { class: 'speeds', role: 'group', 'aria-label': WORDS.speed }, ...this.speeds), this.toggles),
      this.report,
    );
    this.pick.classList.add('card');
    this.hour.body.append(this.reopen);
    this.hourSheet = this.addSheet('day-hour', WORDS.hour, this.hour.body);
    this.changes = new ChangesPanel(day, hooks.places, () => this.changed());
    this.addSheet('day-changes', CHANGE_LABELS.title, this.changes.body);
    this.fix = new FixPanel(day, () => this.changed());
    this.fixSheet = this.addSheet('day-fix', FIX_TITLE, this.fix.body);
    this.fixSheet.button!.append(this.fixCount);
    this.stands = new StandPanel(day, (pick, show) => hooks.onStand?.(pick, show), (building) => hooks.onLook?.(building));
    this.standsSheet = this.addSheet('day-stands', STANDS_TITLE, this.stands.body);
    this.standsSheet.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.openSheet(this.standsSheet, false); this.standsSheet.button!.focus({ preventScroll: true }); } });

    // The panel of a zone has no button on the bar: the ground and the list of zones open it.
    this.sheets.push(this.zoneSheet);
    host.append(this.zoneSheet.panel);
    this.zoneShut.addEventListener('click', () => this.showZone(null));
    this.zoneSheet.panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.showZone(null); });
    this.go.addEventListener('click', () => this.toggle());
    for (const b of this.speeds) b.addEventListener('click', () => { const times = Number(b.dataset.speed); day.speed(times); this.refresh(); hooks.onSpeed?.(times); });
    this.pick.addEventListener('click', () => this.showList(!!this.list.hidden));
    again.addEventListener('click', () => { this.again(); this.showList(false); this.changed(); });
    this.list.addEventListener('click', (e) => {
      const chosen = (e.target as HTMLElement).closest<HTMLElement>('[data-day]')?.dataset.day;
      if (chosen === undefined) return;
      day.open(Number(chosen));
      this.arrive();
      day.play();
      this.showList(false);
      this.changed();
    });
    this.list.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.showList(false); this.pick.focus(); } });
    document.addEventListener('pointerdown', (e) => { const at = e.target as Node; if (!this.list.contains(at) && !this.pick.contains(at)) this.showList(false); });
    this.reopen.addEventListener('click', () => this.showReport());
    this.arrive();
    this.changed();
  }

  /**
   * Opens the hour panel when the day that has just come up at 9:00 has something found after closing, unless the player has chosen otherwise. On any other
   * morning it puts away a panel that only an earlier morning had opened. It is called once for each arrival, and before the words are written, so that the
   * panel's status region is there to tell them. The keyboard, the page and the clock stay as they are.
   */
  private arrive(): void {
    const news = this.day.clock.hour === 0 && this.day.found.length > 0 && (this.hooks.newsOpens?.() ?? true);
    if (news && !this.hourSheet.panel.classList.contains('open')) { this.openSheet(this.hourSheet, true); this.byItself = true; }
    else if (!news && this.byItself) this.openSheet(this.hourSheet, false);
  }

  /** Puts the same day back to 9:00, where it arrives anew. */
  private again(): void { this.day.again(); this.arrive(); }

  /** The light of the clock. The page uses it while a day runs. */
  get light(): Light { return clockLight(this.day.clock.hour, this.skyDay); }

  /** The day whose sky is drawn: this one, or one with the weather that the address asks for. */
  get skyDay(): SkyDay { return skyOf(this.day.context, this.hooks.weather ?? null); }

  /** Lets the strip of sky over the clock glow with the clouds of a storm, from 0 to 1. */
  glow(share: number): void { if (share !== this.glowing) this.sky.style.setProperty('--glow', (this.glowing = share).toFixed(3)); }

  /** Plays or holds the day. One that is over stays so: starting it again drops its changes, which takes a button that says it. */
  toggle(): void {
    if (this.day.over) return;
    if (this.day.clock.playing) this.day.pause(); else this.day.play();
    this.changed();
  }

  /** Lets real time pass. The numbers are written a few times a second, not on every picture. */
  tick(seconds: number): void {
    if (!this.day.clock.playing) return;
    const played = this.day.tick(Math.min(seconds, DAY.longestFrame));
    this.waited += seconds;
    if (played || this.waited >= DAY.easeSeconds || !this.day.clock.playing) { this.waited = 0; this.changed(); }
  }

  /** Adds a panel with a button on the bar that opens it and puts it away. */
  addSheet(id: string, title: string, body: HTMLElement): Sheet {
    const button = el('button', { type: 'button', id: `${id}-open`, 'aria-pressed': 'false', 'aria-controls': id }, title), shut = el('button', { type: 'button', class: 'shut' }, WORDS.close);
    const panel = el('section', { id, class: 'card sheet', 'aria-label': title }, el('header', {}, el('h2', {}, title), shut), body), sheet = { panel, button };
    this.sheets.push(sheet);
    this.host.append(panel);
    this.toggles.append(button);
    button.addEventListener('click', () => this.openSheet(sheet, !panel.classList.contains('open')));
    shut.addEventListener('click', () => { this.openSheet(sheet, false); button.focus({ preventScroll: true }); });
    return sheet;
  }

  /** Opens the panel of a zone with its numbers, or puts it away. With focus the keyboard goes along to it. */
  showZone(choice: ZoneChoice | null, focus = false): void {
    if (!choice) { this.openSheet(this.zoneSheet, false); return; }
    this.zoneName.textContent = choice.name;
    this.zoneSheet.panel.setAttribute('aria-label', choice.name);
    this.zone.choose(choice);
    this.zone.update(this.day);
    this.openSheet(this.zoneSheet, true);
    if (focus) this.zoneShut.focus({ preventScroll: true });
  }

  /** Opens the panel of the stands on a stand, on those in a hall or on a game stall. With focus the keyboard goes along to it. */
  showStand(pick: StandPick, focus = false): void {
    this.stands.show(pick);
    if (!this.standsSheet.panel.classList.contains('open')) this.openSheet(this.standsSheet, true);
    if (focus) this.stands.focus();
  }

  /** Tells the panel of the stands which building has its roof off. */
  tellOpen(building: string | null): void { this.stands.tellOpen(building); }

  /** Puts a panel away by its id. */
  closeSheet(id: string): void { const sheet = this.sheets.find((s) => s.panel.id === id); if (sheet) this.openSheet(sheet, false); }

  /** Puts away the panels that stand on the left of a wide screen. */
  closeLeft(): void { for (const id of LEFT) this.closeSheet(id); }

  /** Writes everything again after the day has moved or changed. */
  changed(): void {
    const phase: Phase = this.day.over ? 'over' : this.day.started || this.day.clock.playing ? 'running' : 'waiting';
    this.refresh();
    if (phase === this.phase) return;
    this.phase = phase;
    document.body.dataset.phase = phase;
    this.reopen.hidden = phase !== 'over';
    this.hooks.onPhase(phase);
    if (phase === 'over') this.showReport();
  }

  /** Writes the bar and the hour panel. */
  private refresh(): void {
    const { clock, context, over } = this.day, { top, low } = this.light;
    this.time.textContent = clockText(clock.hour);
    this.name.textContent = formatDay(context.day, context.dow);
    this.weather.textContent = weatherText(context);
    this.go.textContent = clock.playing ? WORDS.pause : WORDS.play;
    this.go.classList.toggle('main', !clock.playing);
    this.go.disabled = over;
    for (const b of this.speeds) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === clock.speed));
    this.list.querySelectorAll<HTMLElement>('[data-day]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.day) === this.day.day)));
    this.sky.style.background = `linear-gradient(${css(top)}, ${css(low)})`;
    this.sky.style.setProperty('--at', `${(100 * clock.hour) / FAIR_HOURS}%`);
    this.sky.classList.toggle('moon', this.light.night > 0.9);
    this.hour.update(this.day);
    this.changes.update();
    this.zone.update(this.day);
    // The stands are worked out only while somebody looks.
    if (this.standsSheet.panel.classList.contains('open')) this.stands.update();
    this.fix.update();
    const { count } = this.fix, { panel, button } = this.fixSheet;
    button!.hidden = count === null;
    this.fixCount.textContent = count ? ` ${count}` : '';
    // Before the gates open there is a choice to make here.
    button!.classList.toggle('choice', this.day.canInspect);
    if (count === null && panel.classList.contains('open')) this.openSheet(this.fixSheet, false);
    const { day, settings, orders, hoursDone } = this.day, tell = [day, hoursDone, settings.inspection, writeOrders(orders)].join(' ');
    this.fresh.hidden = orders.length === 0;
    if (this.told !== null && tell !== this.told) this.hooks.onAddress?.();
    this.told = tell;
  }

  private showList(open: boolean): void {
    this.list.hidden = !open;
    this.pick.setAttribute('aria-expanded', String(open));
  }

  private openSheet({ panel, button }: Sheet, open: boolean): void {
    // On a small screen there is room for one at a time.
    if (open && matchMedia(`(max-width: ${DAY.sheetWidth}px)`).matches) for (const other of this.sheets) if (other.panel !== panel) this.openSheet(other, false);
    // On a wide one two of them share the left side.
    if (open && LEFT.includes(panel.id)) for (const other of this.sheets) if (other.panel !== panel && LEFT.includes(other.panel.id) && other.panel.classList.contains('open')) this.openSheet(other, false);
    if (panel === this.hourSheet.panel) this.byItself = false;
    panel.classList.toggle('open', open);
    // The mark on the map comes and goes with the panel.
    if (panel === this.standsSheet.panel) { if (open) { this.stands.update(); this.stands.tell(); } else this.hooks.onStand?.(null, false); }
    button?.setAttribute('aria-pressed', String(open));
    document.body.classList.toggle('sheet-up', this.sheets.some((s) => s.panel.classList.contains('open')));
    panel.dispatchEvent(new CustomEvent('sheet', { bubbles: true, detail: { id: panel.id, open } }));
  }

  private showReport(): void {
    const { report } = this.day;
    if (!report) return;
    const again = el('button', { type: 'button' }, WORDS.again, el('small', {}, WORDS.againNote)), close = el('button', { type: 'button', class: 'shut' }, WORDS.close);
    again.addEventListener('click', () => { this.report.close(); this.again(); this.changed(); });
    close.addEventListener('click', () => this.report.close());
    this.report.setAttribute('aria-label', reportTitle(this.day.settings.level));
    this.report.replaceChildren(el('header', {}, el('h2', {}, reportTitle(this.day.settings.level)), close), dayReport(report), el('footer', {}, again));
    if (!this.report.open) this.report.showModal();
  }
}
