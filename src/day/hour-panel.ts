import { formatCount, formatHour, formatMoney, formatTime } from '../format.ts';
import { DAY_LABELS as WORDS, MOOD_LABELS, ZONE_LABELS } from '../labels.ts';
import { weatherText } from '../day-report.ts';
import { el } from '../page.ts';
import { FIRST_HOUR } from './clock.ts';
import type { DayController } from './controller.ts';
import words from './faults.json';
import { DAY } from './settings.ts';

/** The time of day to show for an hour counted from opening. */
export const clockText = (hour: number): string => formatTime(FIRST_HOUR + hour, DAY.clockStep);

const FIGURES = ['guests', 'arrivals', 'satisfaction', 'income', 'costs', 'net'] as const;

/** The panel that tells how the day is going, hour by hour. */
export class HourPanel {
  readonly body = el('div', { class: 'scroll' });
  private readonly time = el('p', { class: 'when' });
  private readonly figures = Object.fromEntries(FIGURES.map((k) => [k, el('dd', {}, '-')])) as Record<(typeof FIGURES)[number], HTMLElement>;
  private readonly hours = el('span');
  private readonly story = el('div', { role: 'status' });
  private readonly lines = el('dl', { class: 'rows' });
  private readonly moods = el('dl', { class: 'rows moods' });
  private readonly night = el('section', { hidden: '' }, el('h3', {}, WORDS.moods), this.moods);
  private told = -1;

  constructor() {
    this.body.append(
      this.time,
      el('dl', { class: 'tiles' }, ...FIGURES.map((k) => el('div', {}, el('dt', {}, WORDS[k]), this.figures[k]))),
      el('p', { class: 'soft' }, WORDS.people),
      el('section', {}, el('h3', {}, `${WORDS.why} `, this.hours), this.story),
      el('section', {}, el('h3', {}, WORDS.lines), this.lines),
      this.night,
    );
  }

  /** Writes the numbers for this moment, and the words when a new hour has begun. */
  update(day: DayController): void {
    const now = day.shown, set = (k: (typeof FIGURES)[number], text: string): void => { this.figures[k].textContent = text; };
    this.time.textContent = `${clockText(day.clock.hour)}, ${weatherText(day.context)}`;
    set('guests', now ? formatCount(now.guests) : '0');
    set('arrivals', now ? formatCount(now.arrivals) : '0');
    set('satisfaction', now ? now.satisfaction.toFixed(1) : '-');
    for (const k of ['income', 'costs', 'net'] as const) set(k, formatMoney(now ? now[k] : 0));
    // Words change once an hour, so a screen reader hears them once.
    const hour = day.readings.length;
    if (hour === this.told && hour > 0) return;
    this.told = hour;
    // Before the gates open every figure is still empty, so what the night left and what to press stand above them.
    this.body.dataset.first = !now && day.morning.length > 0 ? 'story' : 'figures';
    const from = FIRST_HOUR + hour - 1;
    this.hours.textContent = now ? `${formatHour(from)} to ${formatHour(from + 1)}` : '';
    this.story.replaceChildren(...day.morning.map((text) => el('p', { class: 'found' }, text)), el('p', {}, (day.stories.at(-1) ?? [WORDS.waiting, ...(day.canInspect ? [words.labels.waiting] : [])]).join(' ')));
    this.lines.replaceChildren(...(now?.lines.length ? now.lines.map((l) => el('div', {}, el('dt', {}, l.label), el('dd', {}, `${formatCount(l.minutes)} ${WORDS.minutes}`))) : [el('div', {}, el('dt', {}, WORDS.noLines))]));
    this.night.hidden = !now?.moods;
    this.moods.replaceChildren(...(now?.moods ?? []).map((m, z) => el('div', { 'data-mood': m }, el('dt', {}, ZONE_LABELS[z]!), el('dd', {}, MOOD_LABELS[m]))));
  }
}
