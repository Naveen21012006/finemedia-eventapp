/** `YYYY-MM-DD`. Sorts and compares correctly as text. */
export type LocalDate = string;

/** `HH:mm`, 24-hour. */
export type LocalTime = string;

/** A moment as the clock of the phone shows it. */
export interface LocalMoment {
  date: LocalDate;
  time: LocalTime;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

// Dates are handled as UTC midnights, so daylight saving time never adds or drops a day.
const toUtc = (date: LocalDate) => new Date(`${date}T00:00:00Z`);
const fromUtc = (date: Date): LocalDate => date.toISOString().slice(0, 10);

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  // "2027-02-30" either fails to parse or rolls over to another day.
  return !Number.isNaN(date.getTime()) && fromUtc(date) === value;
}

export function isLocalTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return fromUtc(result);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

/** 0 is Monday, 6 is Sunday. */
export function weekdayIndex(date: LocalDate): number {
  return (toUtc(date).getUTCDay() + 6) % 7;
}

export function minutesOfDay(time: LocalTime): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

const two = (value: number) => String(value).padStart(2, '0');

/** What the clock of the phone shows at this instant. */
export function localMoment(instant: Date): LocalMoment {
  return {
    date: `${instant.getFullYear()}-${two(instant.getMonth() + 1)}-${two(instant.getDate())}`,
    time: `${two(instant.getHours())}:${two(instant.getMinutes())}`,
  };
}

/** The instant at which the clock of the phone shows this moment. */
export function instantOf({ date, time }: LocalMoment): Date {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number);
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
}

/** Negative when `a` is earlier than `b`, zero when they are the same minute. */
export function compareMoments(a: LocalMoment, b: LocalMoment): number {
  const [left, right] = [`${a.date} ${a.time}`, `${b.date} ${b.time}`];
  return left < right ? -1 : left > right ? 1 : 0;
}

/** "Mon" */
export function weekdayName(date: LocalDate): string {
  return WEEKDAYS[weekdayIndex(date)] ?? '';
}

function monthName(date: LocalDate): string {
  return MONTHS[Number(date.slice(5, 7)) - 1] ?? '';
}

/** "Sat, 16 Jan" */
export function formatShortDay(date: LocalDate): string {
  return `${weekdayName(date)}, ${Number(date.slice(8))} ${monthName(date).slice(0, 3)}`;
}

/** "Sat, 16 Jan 2027" */
export function formatDay(date: LocalDate): string {
  return `${formatShortDay(date)} ${date.slice(0, 4)}`;
}

/** "January 2027" */
export function formatMonth(date: LocalDate): string {
  return `${monthName(date)} ${date.slice(0, 4)}`;
}

/** "6:00 PM" */
export function formatTime(time: LocalTime): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "Sat, 16 Jan 2027, 6:00 PM" */
export function formatMoment({ date, time }: LocalMoment): string {
  return `${formatDay(date)}, ${formatTime(time)}`;
}

/** The same for a point in time, on the clock of the phone. */
export const formatInstant = (instant: Date) => formatMoment(localMoment(instant));

/** "Today", "Tomorrow", "Yesterday", "In 5 days" or "5 days ago" */
export function relativeDay(date: LocalDate, today: LocalDate): string {
  const days = daysBetween(today, date);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}
