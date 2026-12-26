import { useState } from 'react';

import type { LocalDate } from '@/domain/dates';
import { useEvents } from '@/features/events/state/events';
import { useToday } from '@/services/clock';

import { daysIn, groupByDay, moveBy, titleFor, visibleRange, type CalendarView } from '../domain/calendar';

export function useCalendar() {
  const today = useToday();
  const [view, setView] = useState<CalendarView>('month');
  // Null follows the clock, so a calendar left open overnight moves on to the new day.
  const [chosen, setChosen] = useState<LocalDate | null>(null);
  const date = chosen ?? today;

  const range = visibleRange(view, date);
  const events = useEvents(range.from, range.to);

  return {
    view,
    setView,
    date,
    today,
    title: titleFor(view, date),
    days: daysIn(range),
    eventsByDay: groupByDay(events),
    choose: setChosen,
    move: (step: -1 | 1) => setChosen(moveBy(view, date, step)),
    goToToday: () => setChosen(null),
  };
}
