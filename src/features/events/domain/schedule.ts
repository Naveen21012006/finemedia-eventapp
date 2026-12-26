import { addDays, compareMoments, formatTime, type LocalMoment } from '@/domain/dates';

import type { AppEvent } from './event';

type Times = Pick<AppEvent, 'eventDate' | 'startTime' | 'endTime'>;

/** An end time at or before the start time means that the event ends after midnight. */
export function endsNextDay({ startTime, endTime }: Pick<Times, 'startTime' | 'endTime'>): boolean {
  return endTime <= startTime;
}

export const startOf = (event: Times): LocalMoment => ({ date: event.eventDate, time: event.startTime });

export function endOf(event: Times): LocalMoment {
  return { date: endsNextDay(event) ? addDays(event.eventDate, 1) : event.eventDate, time: event.endTime };
}

/** An event is over once its end time is behind the current time. */
export function hasPassed(event: Times, now: LocalMoment): boolean {
  return compareMoments(endOf(event), now) < 0;
}

/** Nobody confirmed or cancelled the event before it was over. Its stored status stays pending. */
export function isExpired(event: Times & Pick<AppEvent, 'status'>, now: LocalMoment): boolean {
  return event.status === 'pending_confirmation' && hasPassed(event, now);
}

/** Sorts by date, then start time, then name. */
export function byStart(a: AppEvent, b: AppEvent): number {
  const key = (event: AppEvent) => `${event.eventDate} ${event.startTime} ${event.name}`;
  return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0;
}

/** "6:00 PM to 2:00 AM (next day)" */
export function formatTimeRange(event: Pick<Times, 'startTime' | 'endTime'>): string {
  const range = `${formatTime(event.startTime)} to ${formatTime(event.endTime)}`;
  return endsNextDay(event) ? `${range} (next day)` : range;
}
