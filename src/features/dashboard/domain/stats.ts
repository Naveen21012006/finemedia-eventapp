import { addDays, type LocalMoment } from '@/domain/dates';
import type { EventStatus } from '@/domain/status';
import type { AppEvent } from '@/features/events/domain/event';
import { byStart, hasPassed } from '@/features/events/domain/schedule';

export interface UpcomingStats {
  today: number;
  nextSevenDays: number;
  pending: number;
  confirmed: number;
}

/** Events that are not over yet, the next one first. One that started yesterday and still runs counts. */
export function upcoming(events: AppEvent[], now: LocalMoment): AppEvent[] {
  return events.filter((event) => !hasPassed(event, now)).sort(byStart);
}

/** Counts for the dashboard. Cancelled events are left out, because nobody has to prepare for them. */
export function upcomingStats(events: AppEvent[], now: LocalMoment): UpcomingStats {
  const active = upcoming(events, now).filter((event) => event.status !== 'cancelled');
  const lastDay = addDays(now.date, 6);
  return {
    today: active.filter((event) => event.eventDate <= now.date).length,
    nextSevenDays: active.filter((event) => event.eventDate <= lastDay).length,
    pending: active.filter((event) => event.status === 'pending_confirmation').length,
    confirmed: active.filter((event) => event.status === 'confirmed').length,
  };
}

export function countByStatus(events: AppEvent[]): Record<EventStatus, number> {
  const counts: Record<EventStatus, number> = { pending_confirmation: 0, confirmed: 0, cancelled: 0 };
  for (const event of events) counts[event.status] += 1;
  return counts;
}
