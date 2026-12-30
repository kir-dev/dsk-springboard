import { describe, expect, it } from 'vitest';
import type { GymSlot } from '@/api/types';
import { endOptions, isFree, type Rules, selectionFrom, startOptions, toRules, toTakenSlots } from './slots';

const rules: Rules = {
  open: 480,
  close: 1440,
  step: 30,
  maxDuration: 240,
  firstDay: '2026-12-31',
  lastDay: '2027-01-13',
};
const slot = (startTime: string, endTime: string): GymSlot => ({ startTime, endTime, title: 'Edzés', own: false });

// 31 December, 18:00-20:00 and 22:00-24:00 in Budapest
const taken = toTakenSlots([
  slot('2026-12-31T17:00:00Z', '2026-12-31T19:00:00Z'),
  slot('2026-12-31T21:00:00Z', '2026-12-31T23:00:00Z'),
]);
const DAY = '2026-12-31';
const noon = { day: '2026-12-30', minutes: 720 };

describe('gym slots', () => {
  // Tests: reading the rules and slots of the server.
  // Expected: minutes in Budapest time, where closing time and the end of a late booking are 24:00.
  it('converts the answer of the server', () => {
    expect(
      toRules({
        openTime: '08:00:00',
        closeTime: '00:00:00',
        stepMinutes: 30,
        maxDurationMinutes: 240,
        firstBookableDay: rules.firstDay,
        lastBookableDay: rules.lastDay,
      }),
    ).toEqual(rules);
    expect(taken.map(({ day, start, end }) => [day, start, end])).toEqual([
      [DAY, 1080, 1200],
      [DAY, 1320, 1440],
    ]);
  });

  // Tests: the offered starting times of a day with bookings.
  // Expected: taken half hours are missing, the one when a booking ends is there.
  it('offers only free starts', () => {
    const starts = startOptions(DAY, rules, taken, noon);
    expect(starts.at(0)).toBe(480);
    expect(starts).toContain(1050);
    expect(starts).not.toContain(1080);
    expect(starts).not.toContain(1170);
    expect(starts).toContain(1200);
    expect(starts.at(-1)).toBe(1290);
  });

  // Tests: days outside the allowed range, and today for a manager.
  // Expected: nothing outside the range, and today only what is not in the past.
  it('respects the bookable days', () => {
    expect(startOptions('2026-12-30', rules, [], noon)).toEqual([]);
    expect(startOptions('2027-01-14', rules, [], noon)).toEqual([]);
    expect(startOptions('2026-12-30', { ...rules, firstDay: '2026-12-30' }, [], noon).at(0)).toBe(720);
  });

  // Tests: how long a booking can last.
  // Expected: until the longest allowed time, the next booking or closing time, whichever comes first.
  it.each([
    // Four hours are free
    [480, 720],
    // The next booking starts in two hours
    [960, 1080],
    // Between two bookings
    [1200, 1320],
  ])('ends a booking from minute %i at the latest at %i', (start, last) => {
    const ends = endOptions(DAY, start, rules, taken);
    expect([ends.at(0), ends.at(-1)]).toEqual([start + 30, last]);
  });

  // Tests: the length offered first.
  // Expected: one hour, or less if there is no more room.
  it('selects an hour if it fits', () => {
    expect(selectionFrom(DAY, 600, rules, taken).end).toBe(660);
    expect(selectionFrom(DAY, 1050, rules, taken).end).toBe(1080);
  });

  // Tests: whether a selection overlaps a booking.
  // Expected: touching bookings are fine, overlapping ones are not.
  it('notices a taken selection', () => {
    expect(isFree({ day: DAY, start: 1200, end: 1320 }, taken)).toBe(true);
    expect(isFree({ day: DAY, start: 1170, end: 1230 }, taken)).toBe(false);
    expect(isFree({ day: '2027-01-01', start: 1080, end: 1140 }, taken)).toBe(true);
  });
});
