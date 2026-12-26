import { endOfMonth, startOfMonth } from '@/features/calendar/domain/calendar';
import { useAllEvents, useEvents } from '@/features/events/state/events';
import { useNow } from '@/services/clock';

import { countByStatus, upcoming, upcomingStats } from '../domain/stats';

export function useDashboard() {
  const now = useNow();
  const events = useAllEvents();
  return {
    today: now.date,
    next: upcoming(events, now),
    stats: upcomingStats(events, now),
    month: countByStatus(useEvents(startOfMonth(now.date), endOfMonth(now.date))),
  };
}
