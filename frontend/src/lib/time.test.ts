import { describe, expect, it } from 'vitest';
import { addDays, formatPeriod, isDay, mondayOf, toInstant, toLocal, toLocalEnd, toLocalPeriod } from './time';

describe('time', () => {
  // Tests: whether these tests really run in another time zone than the one of the club.
  // Expected: the clock of the computer is not the one of Budapest.
  it('runs outside Budapest', () => {
    expect(new Date('2026-12-30T11:00:00Z').getHours()).toBe(6);
  });

  // Tests: converting in both directions, in winter and in summer time.
  // Expected: Budapest is one or two hours ahead of UTC, wherever the browser is.
  it.each([
    // Winter: UTC+1
    ['2026-12-30', 600, '2026-12-30T09:00:00.000Z'],
    // Summer: UTC+2
    ['2026-07-01', 600, '2026-07-01T08:00:00.000Z'],
    // The days of the two clock changes, already with the new offset
    ['2027-03-28', 480, '2027-03-28T06:00:00.000Z'],
    ['2026-10-25', 480, '2026-10-25T07:00:00.000Z'],
  ])('converts %s, minute %i', (day, minutes, instant) => {
    expect(toInstant({ day, minutes })).toBe(instant);
    expect(toLocal(instant)).toEqual({ day, minutes });
  });

  // Tests: 24:00, the end of a day.
  // Expected: the server gets the midnight of the next day, and it is shown as 24:00 of the previous one.
  it('handles midnight at the end of the day', () => {
    const instant = toInstant({ day: '2026-12-31', minutes: 1440 });
    expect(instant).toBe('2026-12-31T23:00:00.000Z');
    expect(toLocalEnd(instant)).toEqual({ day: '2026-12-31', minutes: 1440 });
  });

  // Tests: stepping between days and weeks.
  // Expected: works over the end of the year, and Sunday belongs to the week that started six days before.
  it('counts days and weeks', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(mondayOf('2027-01-03')).toBe('2026-12-28');
    expect(mondayOf('2026-12-28')).toBe('2026-12-28');
  });

  // Tests: recognizing days in untrusted text, for example in the URL.
  // Expected: only real dates are accepted.
  it('recognizes days', () => {
    expect(isDay('2026-12-30')).toBe(true);
    expect(isDay('2026-13-30')).toBe(false);
    expect(isDay('tomorrow')).toBe(false);
  });

  // Tests: the text of a period within a day and over several days.
  // Expected: the day is written only once if it is the same.
  it('formats periods', () => {
    const text = (startTime: string, endTime: string) =>
      formatPeriod(toLocalPeriod({ startTime, endTime })).replaceAll('\u00a0', ' ');
    expect(text('2027-01-04T19:00:00Z', '2027-01-04T23:00:00Z')).toBe('2027. jan. 4., H 20:00–24:00');
    expect(text('2027-01-04T09:00:00Z', '2027-01-05T17:00:00Z')).toBe(
      '2027. jan. 4., H 10:00 – 2027. jan. 5., K 18:00',
    );
  });
});
