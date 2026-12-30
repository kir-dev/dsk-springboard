import { describe, expect, it } from 'vitest';
import { changePeriod, endOptions, isExpired, startOptions } from './period';

const morning = { start: { day: '2027-01-02', minutes: 600 }, end: { day: '2027-01-02', minutes: 720 } };

describe('renting period', () => {
  // Tests: choosing the first day, either at the start or at the end.
  // Expected: the rest is filled in, so there is a complete period at once.
  it.each([
    // The start is chosen first
    [{ start: { day: '2027-01-02' } }],
    // The end is chosen first
    [{ end: { day: '2027-01-02' } }],
  ])('completes the period from %o', (change) => {
    expect(changePeriod(null, change)).toEqual({
      start: { day: '2027-01-02', minutes: 600 },
      end: { day: '2027-01-02', minutes: 1080 },
    });
  });

  // Tests: moving the start behind the end.
  // Expected: the end follows it by an hour, but never after closing time.
  it.each([
    // Later on the same day
    [{ start: { minutes: 780 } }, { day: '2027-01-02', minutes: 840 }],
    // On a later day
    [{ start: { day: '2027-01-05' } }, { day: '2027-01-05', minutes: 660 }],
    // Half an hour before closing time
    [{ start: { minutes: 1410 } }, { day: '2027-01-02', minutes: 1440 }],
  ])('moves the end after %o', (change, end) => {
    expect(changePeriod(morning, change).end).toEqual(end);
  });

  // Tests: moving the end to another day.
  // Expected: the start stays.
  it('keeps the start when the end is still after it', () => {
    expect(changePeriod(morning, { end: { day: '2027-01-04' } }).start).toEqual(morning.start);
  });

  // Tests: the offered times.
  // Expected: half hours between 8 and 24, and on the day of the start only later ends.
  it('offers only valid times', () => {
    expect([startOptions().at(0), startOptions().at(-1)]).toEqual([480, 1410]);
    expect(endOptions(morning).at(0)).toBe(630);
    expect(endOptions({ ...morning, end: { day: '2027-01-03', minutes: 720 } }).at(0)).toBe(480);
    expect(endOptions(morning).at(-1)).toBe(1440);
  });

  // Tests: the rule of one day ahead. Today is 30 December.
  // Expected: today is too late, tomorrow is fine.
  it('expires on the first day', () => {
    const on = (day: string) => ({ start: { day, minutes: 1200 }, end: { day, minutes: 1260 } });
    expect(isExpired(on('2026-12-30'))).toBe(true);
    expect(isExpired(on('2026-12-31'))).toBe(false);
  });
});
