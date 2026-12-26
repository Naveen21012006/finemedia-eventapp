import {
  addDays,
  daysBetween,
  formatDay,
  formatMonth,
  formatShortDay,
  weekdayIndex,
  type LocalDate,
} from '@/domain/dates';
import type { AppEvent } from '@/features/events/domain/event';
import { byStart } from '@/features/events/domain/schedule';

export const CALENDAR_VIEWS = ['month', 'week', 'day'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

/** First and last date, both included. */
export interface DateRange {
  from: LocalDate;
  to: LocalDate;
}

export function startOfWeek(date: LocalDate): LocalDate {
  return addDays(date, -weekdayIndex(date));
}

export function startOfMonth(date: LocalDate): LocalDate {
  return `${date.slice(0, 8)}01`;
}

/** First day of the month that lies `months` away. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const index = Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 + months;
  const month = String((index % 12) + 1).padStart(2, '0');
  return `${String(Math.floor(index / 12)).padStart(4, '0')}-${month}-01`;
}

export function endOfMonth(date: LocalDate): LocalDate {
  return addDays(addMonths(date, 1), -1);
}

/** Everything the view shows around `date`. A month is filled up to full weeks, Monday to Sunday. */
export function visibleRange(view: CalendarView, date: LocalDate): DateRange {
  if (view === 'day') return { from: date, to: date };
  if (view === 'week') return { from: startOfWeek(date), to: addDays(startOfWeek(date), 6) };
  return { from: startOfWeek(startOfMonth(date)), to: addDays(startOfWeek(endOfMonth(date)), 6) };
}

export function daysIn({ from, to }: DateRange): LocalDate[] {
  return Array.from({ length: daysBetween(from, to) + 1 }, (_, index) => addDays(from, index));
}

/** The date to show after "previous" (-1) or "next" (1). */
export function moveBy(view: CalendarView, date: LocalDate, step: -1 | 1): LocalDate {
  if (view === 'month') return addMonths(date, step);
  return addDays(date, view === 'week' ? step * 7 : step);
}

export function titleFor(view: CalendarView, date: LocalDate): string {
  if (view === 'month') return formatMonth(date);
  if (view === 'day') return formatDay(date);
  const { from, to } = visibleRange('week', date);
  return `${formatShortDay(from).slice(5)} to ${formatDay(to).slice(5)}`;
}

/** Events by date, in order of start time. An event that ends after midnight belongs to the date it starts on. */
export function groupByDay(events: AppEvent[]): Map<LocalDate, AppEvent[]> {
  const days = new Map<LocalDate, AppEvent[]>();
  for (const event of [...events].sort(byStart)) {
    const day = days.get(event.eventDate);
    if (day) day.push(event);
    else days.set(event.eventDate, [event]);
  }
  return days;
}
