import type { GymCalendar, GymRules, GymSlot } from '@/api/types';
import { type Day, type LocalMoment, MINUTES_PER_DAY, range, toLocal, toLocalEnd } from '@/lib/time';

/** The booking rules of the server, with times as minutes since midnight. */
export interface Rules {
  open: number;
  close: number;
  step: number;
  maxDuration: number;
  firstDay: Day;
  lastDay: Day;
}

/** A taken slot. The server guarantees that it stays within one day. */
export interface TakenSlot {
  day: Day;
  start: number;
  end: number;
  source: GymSlot;
}

/** What the user is about to book. */
export interface Selection {
  day: Day;
  start: number;
  end: number;
}

const DEFAULT_LENGTH = 60;

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export const toRules = (rules: GymRules): Rules => ({
  open: toMinutes(rules.openTime),
  // 00:00 is the end of the day.
  close: toMinutes(rules.closeTime) || MINUTES_PER_DAY,
  step: rules.stepMinutes,
  maxDuration: rules.maxDurationMinutes,
  firstDay: rules.firstBookableDay,
  lastDay: rules.lastBookableDay,
});

export const toTakenSlots = (slots: GymCalendar['slots']): TakenSlot[] =>
  slots.map((source) => {
    const start = toLocal(source.startTime);
    return { day: start.day, start: start.minutes, end: toLocalEnd(source.endTime).minutes, source };
  });

export const isBookable = (day: Day, rules: Rules) => day >= rules.firstDay && day <= rules.lastDay;

/** The free starting times of a day. */
export function startOptions(day: Day, rules: Rules, taken: TakenSlot[], now: LocalMoment): number[] {
  if (!isBookable(day, rules)) return [];
  const ofDay = taken.filter((slot) => slot.day === day);
  return range(rules.open, rules.close - rules.step, rules.step).filter(
    (start) =>
      !ofDay.some((slot) => slot.start <= start && start < slot.end) && (day > now.day || start >= now.minutes),
  );
}

/** From a given start the booking can last until the next taken slot, the longest allowed time or closing time. */
export function endOptions(day: Day, start: number, rules: Rules, taken: TakenSlot[]): number[] {
  const next = taken.filter((slot) => slot.day === day && slot.start >= start).map((slot) => slot.start);
  const last = Math.min(start + rules.maxDuration, rules.close, ...next);
  return range(start + rules.step, last, rules.step);
}

/** One hour from the given start, or less if there is no more room. */
export function selectionFrom(day: Day, start: number, rules: Rules, taken: TakenSlot[]): Selection {
  const ends = endOptions(day, start, rules, taken);
  return { day, start, end: ends.findLast((end) => end <= start + DEFAULT_LENGTH) ?? start + rules.step };
}

/** False when somebody else has booked it since it was selected. */
export const isFree = ({ day, start, end }: Selection, taken: TakenSlot[]) =>
  !taken.some((slot) => slot.day === day && slot.start < end && start < slot.end);
