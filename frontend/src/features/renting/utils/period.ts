import { addDays, compareMoments, type Day, type LocalMoment, type LocalPeriod, range, today } from '@/lib/time';

/** The opening hours of the storage, `dsk.opening-hours` in the settings of the backend. The server checks them again. */
export const OPEN = 8 * 60;
export const CLOSE = 24 * 60;
export const STEP = 30;

const DEFAULT_START = 10 * 60;
const DEFAULT_END = 18 * 60;
const DEFAULT_LENGTH = 60;

/** Rentings have to be requested at least one day ahead. */
export const firstRentingDay = (): Day => addDays(today(), 1);

/** A cart may be older than its period. */
export const isExpired = (period: LocalPeriod) => period.start.day < firstRentingDay();

export const startOptions = () => range(OPEN, CLOSE - STEP, STEP);

export const endOptions = ({ start, end }: LocalPeriod) =>
  range(start.day === end.day ? start.minutes + STEP : OPEN, CLOSE, STEP);

/**
 * Changes one part of the period. The first chosen day fills in the rest, and the end moves along when it would not be
 * after the start any more, so a period is always complete and valid.
 */
export function changePeriod(
  period: LocalPeriod | null,
  change: { start?: Partial<LocalMoment>; end?: Partial<LocalMoment> },
): LocalPeriod {
  const day = change.start?.day ?? change.end?.day ?? firstRentingDay();
  const start = { ...(period?.start ?? { day, minutes: DEFAULT_START }), ...change.start };
  const end = { ...(period?.end ?? { day, minutes: DEFAULT_END }), ...change.end };
  if (compareMoments(end, start) > 0) return { start, end };
  return { start, end: { day: start.day, minutes: Math.min(start.minutes + DEFAULT_LENGTH, CLOSE) } };
}
