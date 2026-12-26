import { at } from '@/domain/testing';
import { testEvent } from '@/features/events/domain/testing';

import { countByStatus, upcoming, upcomingStats } from './stats';

const events = [
  testEvent({ id: 'last-day', eventDate: '2027-01-22', status: 'confirmed' }),
  testEvent({ id: 'running', eventDate: '2027-01-15', startTime: '19:00', endTime: '02:00', status: 'confirmed' }),
  testEvent({ id: 'over', eventDate: '2027-01-16', startTime: '00:10', endTime: '00:50' }),
  testEvent({ id: 'today', eventDate: '2027-01-16' }),
  testEvent({ id: 'off', eventDate: '2027-01-16', status: 'cancelled' }),
  testEvent({ id: 'later', eventDate: '2027-01-23' }),
];
const now = at('2027-01-16 01:00');

test('lists what is not over yet, the next event first', () => {
  expect(upcoming(events, now).map((event) => event.id)).toEqual(['running', 'today', 'off', 'last-day', 'later']);
});

test('counts what is ahead, including an event that started yesterday, without cancelled ones', () => {
  expect(upcomingStats(events, now)).toEqual({ today: 2, nextSevenDays: 3, pending: 2, confirmed: 2 });
  expect(upcomingStats([], now)).toEqual({ today: 0, nextSevenDays: 0, pending: 0, confirmed: 0 });
});

test('counts by status', () => {
  expect(countByStatus(events)).toEqual({ pending_confirmation: 3, confirmed: 2, cancelled: 1 });
});
