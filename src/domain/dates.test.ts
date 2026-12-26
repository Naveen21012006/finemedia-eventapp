import {
  addDays,
  compareMoments,
  daysBetween,
  formatDay,
  formatInstant,
  formatMonth,
  formatShortDay,
  formatTime,
  instantOf,
  isLocalDate,
  isLocalTime,
  localMoment,
  relativeDay,
  weekdayIndex,
} from './dates';
import { at } from './testing';

test.each([
  ['2027-01-16', true],
  ['2028-02-29', true],
  ['2027-02-29', false],
  ['2027-02-30', false],
  ['2027-13-01', false],
  ['2027-1-6', false],
  ['16-01-2027', false],
  ['2027-01-16T00:00', false],
  ['', false],
])('isLocalDate(%p) is %p', (value, expected) => {
  expect(isLocalDate(value)).toBe(expected);
});

test.each([
  ['00:00', true],
  ['23:59', true],
  ['24:00', false],
  ['9:00', false],
  ['12:60', false],
  ['12:00:00', false],
])('isLocalTime(%p) is %p', (value, expected) => {
  expect(isLocalTime(value)).toBe(expected);
});

test('adding days crosses months, years and leap days', () => {
  expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
  expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(daysBetween('2026-12-25', '2027-01-16')).toBe(22);
  expect(daysBetween('2027-01-16', '2027-01-14')).toBe(-2);
});

test('weekdays start on Monday', () => {
  expect(weekdayIndex('2027-01-11')).toBe(0);
  expect(weekdayIndex('2027-01-17')).toBe(6);
});

// The tests run with the clock of Berlin. It goes forward at 02:00 on 28 March 2027 and back at 03:00 on 31 October.
describe('the clock of the phone', () => {
  test.each([
    ['2027-01-14 09:00', '2027-01-14T08:00:00.000Z'],
    ['2027-01-01 00:00', '2026-12-31T23:00:00.000Z'],
    ['2027-07-14 09:00', '2027-07-14T07:00:00.000Z'],
    ['2027-03-28 01:59', '2027-03-28T00:59:00.000Z'],
    ['2027-03-28 03:00', '2027-03-28T01:00:00.000Z'],
  ])('%s is %s', (moment, instant) => {
    expect(instantOf(at(moment)).toISOString()).toBe(instant);
    expect(localMoment(new Date(instant))).toEqual(at(moment));
  });

  test('a time that the clock skips comes on the same day, an hour later', () => {
    expect(localMoment(instantOf(at('2027-03-28 02:30')))).toEqual(at('2027-03-28 03:30'));
  });

  test('a time that the clock shows twice stays that time', () => {
    expect(localMoment(instantOf(at('2027-10-31 02:30')))).toEqual(at('2027-10-31 02:30'));
  });
});

test('moments compare by date first, then by time', () => {
  expect(compareMoments(at('2027-01-14 23:00'), at('2027-01-15 01:00'))).toBe(-1);
  expect(compareMoments(at('2027-01-15 01:00'), at('2027-01-15 00:59'))).toBe(1);
  expect(compareMoments(at('2027-01-15 01:00'), at('2027-01-15 01:00'))).toBe(0);
});

test('dates and times are written the same way everywhere', () => {
  expect(formatDay('2027-01-16')).toBe('Sat, 16 Jan 2027');
  expect(formatShortDay('2027-01-06')).toBe('Wed, 6 Jan');
  expect(formatMonth('2027-09-01')).toBe('September 2027');
  expect(formatInstant(new Date('2027-01-16T17:05:00Z'))).toBe('Sat, 16 Jan 2027, 6:05 PM');
  expect(['00:00', '09:05', '12:00', '23:59'].map(formatTime)).toEqual(['12:00 AM', '9:05 AM', '12:00 PM', '11:59 PM']);
});

test('relative days', () => {
  const days = ['2027-01-14', '2027-01-15', '2027-01-13', '2027-01-20', '2027-01-04'];
  expect(days.map((day) => relativeDay(day, '2027-01-14'))).toEqual([
    'Today',
    'Tomorrow',
    'Yesterday',
    'In 6 days',
    '10 days ago',
  ]);
});
