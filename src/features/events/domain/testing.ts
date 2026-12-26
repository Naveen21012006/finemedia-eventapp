import { emptyDetails, type AppEvent } from './event';

/** For tests: a pending event on Saturday 16 January 2027, entered on the Sunday before. */
export function testEvent(changes: Partial<AppEvent> = {}): AppEvent {
  return {
    ...emptyDetails,
    id: 'E1',
    name: 'Sharma Wedding',
    category: 'Wedding',
    clientName: 'Priya Nair',
    eventDate: '2027-01-16',
    startTime: '18:00',
    endTime: '23:00',
    venue: 'Grand Hall',
    status: 'pending_confirmation',
    createdAt: new Date('2027-01-10T08:00:00Z'),
    updatedAt: new Date('2027-01-10T08:00:00Z'),
    confirmedAt: null,
    cancelledAt: null,
    ...changes,
  };
}
