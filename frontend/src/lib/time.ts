/**
 * The API sends UTC instants, but the opening hours and the days are meant in Budapest, wherever the browser is.
 * Inside the frontend a moment is a calendar day and the minutes since its midnight; 1440 is the end of the day.
 */
export const TIME_ZONE = 'Europe/Budapest';
export const MINUTES_PER_DAY = 24 * 60;

/** Calendar day as YYYY-MM-DD, so days can be compared as strings. */
export type Day = string;

export interface LocalMoment {
  day: Day;
  minutes: number;
}

export interface LocalPeriod {
  start: LocalMoment;
  end: LocalMoment;
}

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function toLocal(instant: string | Date): LocalMoment {
  const parts = Object.fromEntries(partsFormat.formatToParts(new Date(instant)).map((p) => [p.type, p.value]));
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Like [toLocal], but midnight belongs to the day that ends with it. */
export function toLocalEnd(instant: string | Date): LocalMoment {
  const local = toLocal(instant);
  return local.minutes === 0 ? { day: addDays(local.day, -1), minutes: MINUTES_PER_DAY } : local;
}

const asUtc = ({ day, minutes }: LocalMoment) => Date.parse(`${day}T00:00:00Z`) + minutes * 60_000;

export function toInstant(moment: LocalMoment): string {
  const wanted = asUtc(moment);
  // The offset depends on the moment itself, the second round corrects it around a clock change.
  let instant = wanted;
  for (let round = 0; round < 2; round++) {
    instant += wanted - asUtc(toLocal(new Date(instant)));
  }
  return new Date(instant).toISOString();
}

export const toInstants = (period: LocalPeriod) => ({
  startTime: toInstant(period.start),
  endTime: toInstant(period.end),
});

export const toLocalPeriod = (period: { startTime: string; endTime: string }): LocalPeriod => ({
  start: toLocal(period.startTime),
  end: toLocalEnd(period.endTime),
});

export function compareMoments(a: LocalMoment, b: LocalMoment): number {
  return asUtc(a) - asUtc(b);
}

export const now = (): LocalMoment => toLocal(new Date());

export const today = (): Day => now().day;

export function addDays(day: Day, count: number): Day {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * MINUTES_PER_DAY * 60_000).toISOString().slice(0, 10);
}

export function mondayOf(day: Day): Day {
  const sinceMonday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -sinceMonday);
}

export const isDay = (value: unknown): value is Day =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export function range(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, index) => from + index * step);
}

// Formatting

const pad = (value: number) => String(value).padStart(2, '0');

export const formatMinutes = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions = { dateStyle: 'long' }): string {
  return new Intl.DateTimeFormat('hu-HU', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}

const SHORT_DAY: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' };

export const formatShortDay = (day: Day) => formatDay(day, SHORT_DAY);

export function formatInstant(instant: string): string {
  const { day, minutes } = toLocal(instant);
  return `${formatDay(day, { year: 'numeric', month: 'short', day: 'numeric' })} ${formatMinutes(minutes)}`;
}

export function formatPeriod({ start, end }: LocalPeriod): string {
  // Non-breaking spaces keep the time on the line of its day.
  const from = `${formatShortDay(start.day)}\u00a0${formatMinutes(start.minutes)}`;
  const to = formatMinutes(end.minutes);
  return start.day === end.day ? `${from}–${to}` : `${from} – ${formatShortDay(end.day)}\u00a0${to}`;
}
