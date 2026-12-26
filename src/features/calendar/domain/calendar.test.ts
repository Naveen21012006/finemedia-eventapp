import { testEvent } from '@/features/events/domain/testing';

import { addMonths, daysIn, groupByDay, moveBy, titleFor, visibleRange } from './calendar';

test('a month is shown in full weeks from Monday to Sunday', () => {
  expect(visibleRange('month', '2027-01-16')).toEqual({ from: '2026-12-28', to: '2027-01-31' });
  // February 2027 starts on a Monday and ends on a Sunday.
  expect(visibleRange('month', '2027-02-10')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  for (let month = 0; month < 48; month += 1) {
    const days = daysIn(visibleRange('month', addMonths('2027-01-01', month)));
    expect(days.length % 7).toBe(0);
    expect(days.length).toBeLessThanOrEqual(42);
  }
});

test('weeks and days', () => {
  expect(visibleRange('week', '2027-01-17')).toEqual({ from: '2027-01-11', to: '2027-01-17' });
  expect(visibleRange('week', '2027-01-18')).toEqual({ from: '2027-01-18', to: '2027-01-24' });
  expect(daysIn(visibleRange('day', '2027-01-16'))).toEqual(['2027-01-16']);
});

test('moving back and forth', () => {
  expect(moveBy('month', '2027-01-31', 1)).toBe('2027-02-01');
  expect(moveBy('month', '2027-01-31', -1)).toBe('2026-12-01');
  expect(moveBy('month', '2026-12-05', 1)).toBe('2027-01-01');
  expect(moveBy('week', '2027-01-16', -1)).toBe('2027-01-09');
  expect(moveBy('day', '2027-01-31', 1)).toBe('2027-02-01');
});

test('titles', () => {
  expect(titleFor('month', '2027-01-16')).toBe('January 2027');
  expect(titleFor('week', '2026-12-30')).toBe('28 Dec to 3 Jan 2027');
  expect(titleFor('day', '2027-01-16')).toBe('Sat, 16 Jan 2027');
});

test('an event that ends after midnight is listed once, on the date it starts', () => {
  const late = testEvent({ id: 'late', startTime: '20:00', endTime: '03:00' });
  const early = testEvent({ id: 'early', startTime: '09:00', endTime: '10:00' });
  const nextDay = testEvent({ id: 'next', eventDate: '2027-01-17' });
  const days = groupByDay([nextDay, late, early]);
  expect(days.get('2027-01-16')?.map((event) => event.id)).toEqual(['early', 'late']);
  expect(days.get('2027-01-17')?.map((event) => event.id)).toEqual(['next']);
  expect(days.size).toBe(2);
});
