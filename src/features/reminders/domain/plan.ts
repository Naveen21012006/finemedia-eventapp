import {
  addDays,
  compareMoments,
  formatDay,
  formatMoment,
  formatShortDay,
  formatTime,
  isLocalDate,
  isLocalTime,
  localMoment,
  relativeDay,
  type LocalDate,
  type LocalMoment,
} from '@/domain/dates';
import { isRecord, textOf } from '@/domain/stored';
import { clipName, countOf, joinLines, type Message } from '@/domain/text';
import type { AppEvent } from '@/features/events/domain/event';
import { byStart, endOf, hasPassed, startOf } from '@/features/events/domain/schedule';
import type { AppSettings } from '@/features/settings/domain/settings';

type ReminderSettings = Pick<AppSettings, 'reminderTime' | 'reminderLeadDays' | 'remindersChangedAt'>;

/** One notification: when it comes and what it says. */
export interface Reminder extends LocalMoment, Message {}

const HOUR_MS = 3_600_000;

/** Days for which reminders still name an event that passed without an answer. */
const LOOK_BACK_DAYS = 7;

/** Android allows an app 500 alarms. Every start of the app plans again, so this many are more than enough. */
const MAX_PLANNED = 100;

/** Days for which past reminders can be looked up. */
const HISTORY_DAYS = 7;

const firstReminderDay = (event: AppEvent, { reminderLeadDays }: ReminderSettings) =>
  addDays(event.eventDate, -reminderLeadDays);

const nextDailyDay = ({ reminderTime }: ReminderSettings, after: LocalMoment) =>
  after.time < reminderTime ? after.date : addDays(after.date, 1);

/** The first daily reminder after a moment that names this event. */
function firstDaily(event: AppEvent, settings: ReminderSettings, after: LocalMoment): LocalMoment {
  const [first, next] = [firstReminderDay(event, settings), nextDailyDay(settings, after)];
  return { date: first > next ? first : next, time: settings.reminderTime };
}

/** The day whose reminder is the first to come after the end of the event. It says that nobody confirmed it. */
function alertDay(event: AppEvent, { reminderTime }: ReminderSettings): LocalDate {
  const end = endOf(event);
  return end.time < reminderTime ? end.date : addDays(end.date, 1);
}

/**
 * When an event is entered or changed so late that no daily reminder comes before it starts, one extra reminder comes
 * an hour after that. The same goes for a change of the reminder time, which can take the last one away. Otherwise the
 * first one would only say that the event has passed.
 */
function extraReminder(event: AppEvent, settings: ReminderSettings): LocalMoment | null {
  const start = startOf(event);
  // The latest change first. One that leaves no hour before the event does not take away what an earlier one brought.
  const extras = [event.createdAt, event.updatedAt, settings.remindersChangedAt]
    .filter((change) => change !== null)
    .sort((a, b) => b.getTime() - a.getTime())
    .filter((change) => compareMoments(firstDaily(event, settings, localMoment(change)), start) >= 0)
    .map((change) => localMoment(new Date(change.getTime() + HOUR_MS)));
  return extras.find((extra) => compareMoments(extra, start) < 0) ?? null;
}

/**
 * Every reminder from now on, as things are now: at most one a day at the reminder time, plus those for events at short
 * notice. An event is named from its first reminder day until it has an answer, and after it passed without one.
 */
export function planReminders(events: AppEvent[], settings: ReminderSettings, now: LocalMoment): Reminder[] {
  const pending = events.filter((event) => event.status === 'pending_confirmation').sort(byStart);
  // Two reminders for the same minute are one reminder, whatever the number of events.
  const moments = new Map<string, LocalMoment>();
  const add = (moment: LocalMoment) => moments.set(reminderId(moment), moment);

  for (const event of pending) {
    const extra = extraReminder(event, settings);
    if (extra && compareMoments(extra, now) > 0) add(extra);
    const last = alertDay(event, settings);
    const daily = firstDaily(event, settings, now);
    for (let { date } = daily; date <= last; date = addDays(date, 1)) add({ ...daily, date });
  }

  return [...moments.values()]
    .sort(compareMoments)
    .slice(0, MAX_PLANNED)
    .map((moment) => {
      const waiting = pending.filter(
        (event) => !hasPassed(event, moment) && firstReminderDay(event, settings) <= moment.date,
      );
      const passed = pending.filter(
        (event) => hasPassed(event, moment) && moment.date < addDays(alertDay(event, settings), LOOK_BACK_DAYS),
      );
      return { ...moment, ...describe(waiting, passed, moment) };
    });
}

/** "tomorrow, Sat, 16 Jan, 6:00 PM" or "started today at 8:00 AM" */
function startText(event: AppEvent, moment: LocalMoment): string {
  const day = relativeDay(event.eventDate, moment.date).toLowerCase();
  const time = formatTime(event.startTime);
  if (compareMoments(startOf(event), moment) <= 0) return `started ${day} at ${time}`;
  return `${day}, ${formatShortDay(event.eventDate)}, ${time}`;
}

function describe(waiting: AppEvent[], passed: AppEvent[], moment: LocalMoment): Message {
  const [first] = waiting.length > 0 ? waiting : passed;
  if (first && waiting.length + passed.length === 1) {
    const name = clipName(first.name);
    if (waiting.length === 0) {
      const body = `It was on ${formatShortDay(first.eventDate)}. Confirm or cancel it to close the alert.`;
      return { title: `${name} passed without confirmation`, body };
    }
    const start = startText(first, moment);
    const body = `${start.charAt(0).toUpperCase()}${start.slice(1)}\nClient: ${clipName(first.clientName)}`;
    return { title: `Confirm ${name}?`, body };
  }

  let title = `${countOf(waiting.length, 'event')} waiting for confirmation`;
  if (waiting.length === 0) title = `${passed.length} events passed without confirmation`;
  else if (passed.length > 0) title += `, ${passed.length} passed without it`;
  return {
    title,
    body: joinLines([
      ...waiting.map((event) => `${clipName(event.name)}: ${startText(event, moment)}`),
      ...passed.map((event) => `${clipName(event.name)}: passed on ${formatShortDay(event.eventDate)}`),
    ]),
  };
}

/** What the page of an event that waits for an answer says about its reminders. */
export function describePlan(event: AppEvent, settings: ReminderSettings, now: LocalMoment): string {
  const daily = firstDaily(event, settings, now);
  if (daily.date > alertDay(event, settings)) return 'There are no more reminders, because the event is over.';
  if (compareMoments(daily, startOf(event)) < 0) {
    const from = daily.date > nextDailyDay(settings, now) ? ` from ${formatDay(daily.date)}` : '';
    return `Daily${from} at ${formatTime(daily.time)}, until you confirm or cancel the event.`;
  }
  const extra = extraReminder(event, settings);
  if (extra && compareMoments(extra, now) > 0) return `Once on ${formatMoment(extra)}, because the event is so close.`;
  return `The next one comes on ${formatMoment(daily)}, after the event has started.`;
}

/** The ID under which the phone keeps a reminder. It makes a duplicate impossible. */
export const reminderId = ({ date, time }: LocalMoment) => `${date} ${time}`;

/** Splits reminders into those still to come and those whose time has come, the latest first. */
export function splitReminders(reminders: Reminder[], now: LocalMoment): { planned: Reminder[]; past: Reminder[] } {
  const sorted = [...reminders].sort(compareMoments);
  const planned = sorted.filter((reminder) => compareMoments(reminder, now) > 0);
  const past = sorted.filter((reminder) => compareMoments(reminder, now) <= 0).reverse();
  return { planned, past };
}

/**
 * The new plan together with what it leaves untouched: the past reminders, as far as they can be looked up. The latest
 * one always stays, because the app may ask whether it appeared.
 */
export function replacePlan(reminders: Reminder[], plan: Reminder[], now: LocalMoment): Reminder[] {
  const oldest = addDays(now.date, -HISTORY_DAYS);
  const { past } = splitReminders(reminders, now);
  return [...past.filter(({ date }, index) => index === 0 || date >= oldest), ...plan];
}

export function readReminder(data: unknown): Reminder | null {
  if (!isRecord(data)) return null;
  const [date, time] = [textOf(data.date), textOf(data.time)];
  if (!isLocalDate(date) || !isLocalTime(time)) return null;
  return { date, time, title: textOf(data.title), body: textOf(data.body) };
}
