/** Turns the simulation's numbers into text. Nothing here changes a number. */

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const whole = (x: number): string => Math.abs(Math.round(x)).toLocaleString('en-US');

/** Whole dollars, for example $1,234 or -$1,234. */
export function formatMoney(dollars: number): string {
  return `${Math.round(dollars) < 0 ? '-' : ''}$${whole(dollars)}`;
}

/** A whole number with thousands grouped, for example 62,211. */
export function formatCount(count: number): string {
  return `${Math.round(count) < 0 ? '-' : ''}${whole(count)}`;
}

/** A share of one as a percentage, for example 0.8 as 80%. */
export function formatPercent(share: number, decimals = 0): string {
  return `${(share * 100).toFixed(decimals)}%`;
}

/** Points with their sign and one decimal, for example +3.2. */
export function formatPoints(points: number): string {
  // Half a tenth rounds away from zero, whichever way the sign points.
  const tenths = Math.round(Math.abs(points) * 10) / 10;
  return `${tenths === 0 ? '' : points < 0 ? '-' : '+'}${tenths.toFixed(1)}`;
}

/** A fair day from the simulation's day index (0 is opening day) and weekday (0 is Monday). */
export function formatDay(day: number, weekday: number): string {
  return `Day ${day + 1}, ${WEEKDAYS[weekday]}`;
}

/** An hour of the 24 hour clock as people say it, for example 21 as 9 PM. */
export function formatHour(hour: number): string {
  return `${hour % 12 || 12} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}

/** A time of the 24 hour clock with minutes, for example 15.5 as 3:30 PM. Minutes go down to a whole step. */
export function formatTime(hour: number, step = 1): string {
  const minutes = Math.floor((hour * 60) / step + 1e-6) * step, h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h % 24 < 12 ? 'AM' : 'PM'}`;
}
