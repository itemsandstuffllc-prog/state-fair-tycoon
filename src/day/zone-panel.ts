import { formatCount, formatMoney, formatPercent } from '../format.ts';
import { MOOD_LABELS } from '../labels.ts';
import { el } from '../page.ts';
import type { DayController } from './controller.ts';
import type { Hurt } from './zone-hour.ts';
import data from './zones.json';

const W = data.labels;

/** A zone of the map as its panel names it: which zone of the simulation it is, and the name of the one it is counted with, for ground that the simulation has no zone of its own for. */
export interface ZoneChoice { name: string; zone: number; with?: string }

/** What hurts a zone, in a few words with its number. */
export function hurtText({ kind, share }: Hurt): string {
  if (kind === 'litter') return `${W.litter}: ${formatCount(share * 100)} ${W.litterNote}`;
  return `${W[kind]}: ${formatPercent(share)} ${kind === 'crowding' ? W.crowdingNote : kind === 'heat' ? W.heatNote : W.rainNote}`;
}

/** The numbers of one zone for the hour. It opens with a tap on the ground or on the zone's name, and holds no rules. */
export class ZonePanel {
  readonly body = el('div', { class: 'scroll' });
  private readonly note = el('p', { class: 'soft', hidden: '' });
  private readonly rows = Object.fromEntries((['guests', 'line', 'money', 'comfort', 'mood'] as const).map((k) => [k, el('dd', {}, '-')])) as Record<'guests' | 'line' | 'money' | 'comfort' | 'mood', HTMLElement>;
  private readonly night = el('div', { hidden: '' }, el('dt', {}, W.mood), this.rows.mood);
  private readonly hurts = el('ul', { class: 'hurts' });
  private readonly why = el('section', {}, el('h3', {}, W.hurts), this.hurts);
  private choice: ZoneChoice | null = null;
  private said = '';

  constructor() {
    this.body.append(this.note, el('dl', { class: 'rows' }, ...(['guests', 'line', 'money', 'comfort'] as const).map((k) => el('div', {}, el('dt', {}, W[k]), this.rows[k])), this.night), this.why);
  }

  /** Shows another zone, or none. */
  choose(choice: ZoneChoice | null): void { this.choice = choice; this.said = ''; }

  /** Writes the numbers for this moment. */
  update(day: DayController): void {
    const { choice, rows } = this;
    if (!choice) return;
    const now = day.zoneShown(choice.zone), shut = now?.comfort === 'closed', note = [choice.with && `${W.with} ${choice.with}.`, !now && W.waiting, now && day.reading!.guests <= 0 && W.over].filter(Boolean).join(' ');
    this.note.textContent = note;
    this.note.hidden = !note;
    rows.guests.textContent = formatCount(now?.guests ?? 0);
    rows.line.textContent = now?.line ? `${now.line.label}, ${formatCount(now.line.minutes)} ${W.minutes}` : now ? W.noLine : '-';
    rows.money.textContent = formatMoney(now?.money ?? 0);
    rows.comfort.textContent = now ? data.words[now.comfort] : '-';
    rows.comfort.dataset.comfort = now?.comfort ?? '';
    this.night.hidden = !now?.mood;
    if (now?.mood) { rows.mood.textContent = MOOD_LABELS[now.mood]; rows.mood.dataset.comfort = { calm: 'good', restless: 'fair', tense: 'poor', closed: 'closed' }[now.mood]; }
    this.why.hidden = !now || shut;
    const list = (now?.hurts ?? []).map(hurtText), said = list.join('|');
    if (said !== this.said || !this.hurts.childNodes.length) { this.said = said; this.hurts.replaceChildren(...(list.length ? list : [W.nothing]).map((t) => el('li', {}, t))); }
  }
}
