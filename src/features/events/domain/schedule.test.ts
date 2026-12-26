import { at } from '@/domain/testing';

import { byStart, endOf, endsNextDay, formatTimeRange, hasPassed, isExpired } from './schedule';
import { testEvent } from './testing';

const lateParty = testEvent({ startTime: '19:00', endTime: '02:00' });

test('an end time at or before the start time falls on the next day', () => {
  expect(endsNextDay(testEvent())).toBe(false);
  expect(endOf(testEvent())).toEqual(at('2027-01-16 23:00'));
  expect(endsNextDay(lateParty)).toBe(true);
  expect(endOf(lateParty)).toEqual(at('2027-01-17 02:00'));
  expect(endOf(testEvent({ startTime: '10:00', endTime: '10:00' }))).toEqual(at('2027-01-17 10:00'));
});

test('an event has passed one minute after its end', () => {
  expect(hasPassed(testEvent(), at('2027-01-16 23:00'))).toBe(false);
  expect(hasPassed(testEvent(), at('2027-01-16 23:01'))).toBe(true);
  expect(hasPassed(lateParty, at('2027-01-17 02:00'))).toBe(false);
  expect(hasPassed(lateParty, at('2027-01-17 02:01'))).toBe(true);
});

test('only an unanswered event expires', () => {
  const later = at('2027-01-17 09:00');
  expect(isExpired(testEvent(), later)).toBe(true);
  expect(isExpired(testEvent({ status: 'confirmed' }), later)).toBe(false);
  expect(isExpired(testEvent({ status: 'cancelled' }), later)).toBe(false);
  expect(isExpired(testEvent(), at('2027-01-16 09:00'))).toBe(false);
});

test('events sort by date, start time and name', () => {
  const sorted = [
    testEvent({ id: 'd', eventDate: '2027-01-17', startTime: '08:00' }),
    testEvent({ id: 'c', startTime: '18:00', name: 'B' }),
    testEvent({ id: 'b', startTime: '18:00', name: 'A' }),
    testEvent({ id: 'a', startTime: '09:00', name: 'Z' }),
  ].sort(byStart);
  expect(sorted.map((event) => event.id)).toEqual(['a', 'b', 'c', 'd']);
});

test('the time range says when an event ends on the next day', () => {
  expect(formatTimeRange(testEvent())).toBe('6:00 PM to 11:00 PM');
  expect(formatTimeRange(lateParty)).toBe('7:00 PM to 2:00 AM (next day)');
});
