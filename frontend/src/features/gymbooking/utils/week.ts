import { addDays, type Day, isDay, mondayOf, today } from '@/lib/time';

/** The week to show, and the first day that can be booked. Users have to book one day ahead, managers do not. */
export function weekOf(asked: string, manager: boolean): { firstDay: Day; monday: Day } {
  // On Sundays users can only book for the next week, so that one is opened.
  const firstDay = manager ? today() : addDays(today(), 1);
  return { firstDay, monday: mondayOf(isDay(asked) ? asked : firstDay) };
}
