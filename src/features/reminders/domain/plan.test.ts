import { instantOf } from '@/domain/dates';
import { at } from '@/domain/testing';
import { MAX_LINES } from '@/domain/text';
import { testEvent } from '@/features/events/domain/testing';

import {
  describePlan,
  planReminders,
  readReminder,
  reminderId,
  replacePlan,
  splitReminders,
  type Reminder,
} from './plan';

const settings = { reminderTime: '09:00', reminderLeadDays: 2, remindersChangedAt: null };
const farAhead = at('2027-01-10 12:00');

const momentsOf = (plan: Reminder[]) => plan.map(reminderId);
/** The usual event on 16 January from 6:00 to 11:00 PM, entered or changed at this moment. */
const enteredAt = (moment: string, changes = {}) => testEvent({ updatedAt: instantOf(at(moment)), ...changes });

describe('when reminders come', () => {
  test('daily from two days before the event, and once after it is over', () => {
    expect(momentsOf(planReminders([testEvent()], settings, farAhead))).toEqual([
      '2027-01-14 09:00',
      '2027-01-15 09:00',
      '2027-01-16 09:00',
      '2027-01-17 09:00',
    ]);
  });

  test.each(['confirmed', 'cancelled'] as const)('none for an event that is %s', (status) => {
    expect(planReminders([testEvent({ status })], settings, farAhead)).toEqual([]);
    expect(planReminders([enteredAt('2027-01-16 12:00', { status })], settings, at('2027-01-16 12:00'))).toEqual([]);
  });

  test('a new date moves all of them', () => {
    const moved = testEvent({ eventDate: '2027-02-01' });
    expect(momentsOf(planReminders([moved], settings, farAhead))).toEqual([
      '2027-01-30 09:00',
      '2027-01-31 09:00',
      '2027-02-01 09:00',
      '2027-02-02 09:00',
    ]);
  });

  test('another time of day and another number of days are settings', () => {
    const plan = planReminders([testEvent()], { ...settings, reminderTime: '19:30', reminderLeadDays: 1 }, farAhead);
    expect(momentsOf(plan)).toEqual(['2027-01-15 19:30', '2027-01-16 19:30', '2027-01-17 19:30']);
  });

  test.each([
    ['a minute before the reminder time', '2027-01-15 08:59', '2027-01-15 09:00'],
    ['at the reminder time', '2027-01-15 09:00', '2027-01-16 09:00'],
    ['after the reminder time', '2027-01-15 14:00', '2027-01-16 09:00'],
  ])('planned %s, the next one is the next to come', (_when, now, next) => {
    expect(momentsOf(planReminders([testEvent()], settings, at(now)))[0]).toBe(next);
  });

  test('nothing more after the alert, and nothing for an event entered for the past', () => {
    expect(planReminders([testEvent()], settings, at('2027-01-17 09:00'))).toEqual([]);
    expect(planReminders([testEvent({ eventDate: '2026-12-01' })], settings, farAhead)).toEqual([]);
  });

  test.each([
    ['01:00', '2027-01-18 01:00', 'still runs at the first one after midnight'],
    ['02:00', '2027-01-18 02:00', 'counts as running until the minute it ends'],
    ['02:01', '2027-01-17 02:01', 'is over a minute later'],
  ])('with reminders at %s, the alert about a late party comes at %s: it %s', (reminderTime, last) => {
    const party = testEvent({ startTime: '19:00', endTime: '02:00' });
    const plan = planReminders([party], { ...settings, reminderTime }, farAhead);
    expect(momentsOf(plan).at(-1)).toBe(last);
    expect(plan.map(({ title }) => title)).toEqual([
      ...plan.slice(1).map(() => 'Confirm Sharma Wedding?'),
      'Sharma Wedding passed without confirmation',
    ]);
  });

  test('never two at the same time, however many events there are', () => {
    const events = Array.from({ length: 30 }, (_, index) => testEvent({ id: `E${index}` }));
    const moments = momentsOf(planReminders(events, settings, farAhead));
    expect(new Set(moments).size).toBe(moments.length);
    expect(moments).toHaveLength(4);
  });

  test('stays far below the number of alarms that Android allows', () => {
    const everyWeek = Array.from({ length: 60 }, (_, week) =>
      testEvent({
        id: `W${week}`,
        eventDate: at(new Date(Date.UTC(2027, 0, 16 + week * 7)).toISOString().slice(0, 10)).date,
      }),
    );
    expect(planReminders(everyWeek, settings, farAhead)).toHaveLength(100);
  });
});

describe('an event at short notice', () => {
  const planFrom = (moment: string, changes = {}) =>
    momentsOf(planReminders([enteredAt(moment, changes)], settings, at(moment)));

  test.each([
    ['at noon of its day, an hour later', '2027-01-16 12:00', ['2027-01-16 13:00', '2027-01-17 09:00']],
    ['the evening before, the next morning', '2027-01-15 20:00', ['2027-01-16 09:00', '2027-01-17 09:00']],
    ['just before the daily reminder, with that one', '2027-01-16 08:50', ['2027-01-16 09:00', '2027-01-17 09:00']],
    ['less than an hour before it starts, only after it', '2027-01-16 17:00', ['2027-01-17 09:00']],
    ['while it is running, only after it', '2027-01-16 19:00', ['2027-01-17 09:00']],
  ])('entered %s', (_when, moment, moments) => {
    expect(planFrom(moment)).toEqual(moments);
  });

  test('that starts before the daily reminder gets one the evening before', () => {
    const breakfast = { startTime: '07:00', endTime: '08:30' };
    expect(planFrom('2027-01-15 20:00', breakfast)).toEqual(['2027-01-15 21:00', '2027-01-16 09:00']);
  });

  test('is not reminded of again and again: the extra one stays where it was', () => {
    const event = enteredAt('2027-01-16 12:00');
    expect(momentsOf(planReminders([event], settings, at('2027-01-16 12:30')))).toContain('2027-01-16 13:00');
    expect(momentsOf(planReminders([event], settings, at('2027-01-16 13:00')))).toEqual(['2027-01-17 09:00']);
  });

  test.each([
    ['to an hour that is over', '08:00', ['2027-01-16 09:30', '2027-01-17 08:00']],
    ['to an hour after its start', '19:00', ['2027-01-16 09:30', '2027-01-16 19:00', '2027-01-17 19:00']],
    ['to a later hour before it', '12:00', ['2027-01-16 12:00', '2027-01-17 12:00']],
  ])('keeps a reminder when the reminder time is moved on its day %s', (_where, reminderTime, moments) => {
    const now = at('2027-01-16 08:30');
    const changed = { ...settings, reminderTime, remindersChangedAt: instantOf(now) };
    expect(momentsOf(planReminders([testEvent()], changed, now))).toEqual(moments);
  });

  test.each([
    ['less than an hour before the start', '2027-01-16 17:10'],
    ['while the clock of the phone was days ahead', '2027-02-01 12:00'],
  ])('keeps its extra reminder when the reminder time is changed %s', (_when, changedAt) => {
    const changed = { ...settings, reminderTime: '08:00', remindersChangedAt: instantOf(at(changedAt)) };
    const plan = planReminders([enteredAt('2027-01-16 16:30')], changed, at('2027-01-16 17:15'));
    expect(momentsOf(plan)).toEqual(['2027-01-16 17:30', '2027-01-17 08:00']);
  });

  test('keeps its extra reminder when it is changed itself in the last hour', () => {
    const [createdAt, updatedAt] = ['2027-01-16 16:30', '2027-01-16 17:10'].map((moment) => instantOf(at(moment)));
    const plan = planReminders([testEvent({ createdAt, updatedAt })], settings, at('2027-01-16 17:10'));
    expect(momentsOf(plan)).toEqual(['2027-01-16 17:30', '2027-01-17 09:00']);
  });
});

describe('what reminders say', () => {
  const planFor = (day: string, ...events: ReturnType<typeof testEvent>[]) =>
    planReminders(events, settings, farAhead).find(({ date }) => date === day);

  test.each([
    ['2027-01-14', 'Confirm Sharma Wedding?', 'In 2 days, Sat, 16 Jan, 6:00 PM\nClient: Priya Nair'],
    ['2027-01-15', 'Confirm Sharma Wedding?', 'Tomorrow, Sat, 16 Jan, 6:00 PM\nClient: Priya Nair'],
    ['2027-01-16', 'Confirm Sharma Wedding?', 'Today, Sat, 16 Jan, 6:00 PM\nClient: Priya Nair'],
    [
      '2027-01-17',
      'Sharma Wedding passed without confirmation',
      'It was on Sat, 16 Jan. Confirm or cancel it to close the alert.',
    ],
  ])('one event, on %s', (day, title, body) => {
    expect(planFor(day, testEvent())).toMatchObject({ title, body });
  });

  test('an event that has started already is not announced as ahead', () => {
    const fair = testEvent({ startTime: '08:00', endTime: '20:00' });
    expect(planFor('2027-01-16', fair)?.body).toBe('Started today at 8:00 AM\nClient: Priya Nair');
  });

  test('several events, the next one first, and only those whose reminders have begun', () => {
    const reminder = planFor(
      '2027-01-15',
      testEvent({ id: 'later', name: 'Trade fair', eventDate: '2027-01-18' }),
      testEvent({ id: 'second', name: 'Gala', eventDate: '2027-01-17', startTime: '20:00' }),
      testEvent(),
    );
    expect(reminder).toMatchObject({
      title: '2 events waiting for confirmation',
      body: 'Sharma Wedding: tomorrow, Sat, 16 Jan, 6:00 PM\nGala: in 2 days, Sun, 17 Jan, 8:00 PM',
    });
  });

  test('an event that passed without an answer is named after those that can still be confirmed', () => {
    const gala = testEvent({ id: 'gala', name: 'Gala', eventDate: '2027-01-18' });
    expect(planFor('2027-01-17', testEvent(), gala)).toMatchObject({
      title: '1 event waiting for confirmation, 1 passed without it',
      body: 'Gala: tomorrow, Mon, 18 Jan, 6:00 PM\nSharma Wedding: passed on Sat, 16 Jan',
    });
    expect(planFor('2027-01-17', testEvent(), testEvent({ id: 'E2' }))?.title).toBe(
      '2 events passed without confirmation',
    );
  });

  test('a passed event is mentioned for a week, when a reminder comes anyway', () => {
    const later = testEvent({ id: 'later', name: 'Trade fair', eventDate: '2027-01-25' });
    expect(planFor('2027-01-23', testEvent(), later)?.body).toContain('Sharma Wedding');
    expect(planFor('2027-01-24', testEvent(), later)?.title).toBe('Confirm Trade fair?');
    expect(planFor('2027-01-20', testEvent(), later)).toBeUndefined();
  });

  test('a long list and a long name are cut, and the title still has the full number', () => {
    const name = 'A very long name '.repeat(8);
    const events = Array.from({ length: 12 }, (_, index) => testEvent({ id: `E${index}`, name }));
    const reminder = planFor('2027-01-14', ...events);
    const lines = reminder?.body.split('\n') ?? [];
    expect(reminder?.title).toBe('12 events waiting for confirmation');
    expect(lines).toHaveLength(MAX_LINES);
    expect(lines.at(-1)).toBe('and 5 more');
    expect(lines[0]?.length).toBeLessThan(100);
  });
});

describe('the list of reminders', () => {
  const reminder = (moment: string, title = 'x'): Reminder => ({ ...at(moment), title, body: '' });
  const now = at('2027-01-15 09:00');

  test('a reminder is past from its minute on, the latest first', () => {
    const list = ['2027-01-16 09:00', '2027-01-14 09:00', '2027-01-15 09:00', '2027-01-15 09:01'].map((moment) =>
      reminder(moment),
    );
    const { planned, past } = splitReminders(list, now);
    expect(momentsOf(planned)).toEqual(['2027-01-15 09:01', '2027-01-16 09:00']);
    expect(momentsOf(past)).toEqual(['2027-01-15 09:00', '2027-01-14 09:00']);
  });

  test('a new plan replaces what was planned and leaves the past alone', () => {
    const before = [reminder('2027-01-14 09:00', 'was shown'), reminder('2027-01-16 09:00', 'old plan')];
    const after = replacePlan(before, [reminder('2027-01-17 09:00', 'new plan')], now);
    expect(after.map(({ title }) => title)).toEqual(['was shown', 'new plan']);
  });

  test('the past is kept for a week, and the latest one until the next', () => {
    const before = [reminder('2027-01-07 09:00'), reminder('2027-01-08 09:00'), reminder('2027-01-09 09:00')];
    expect(momentsOf(replacePlan(before, [], now))).toEqual(['2027-01-09 09:00', '2027-01-08 09:00']);
    expect(momentsOf(replacePlan(before, [], at('2027-03-01 09:00')))).toEqual(['2027-01-09 09:00']);
  });

  test('is read back as it was stored, without damaged entries', () => {
    const stored = JSON.parse(JSON.stringify(reminder('2027-01-14 09:00', 'title')));
    expect(readReminder(stored)).toEqual(reminder('2027-01-14 09:00', 'title'));
    for (const damaged of [null, {}, { ...stored, date: '14.1.' }, { ...stored, time: 9 }]) {
      expect(readReminder(damaged)).toBeNull();
    }
  });
});

describe('what the page of an event says', () => {
  test.each([
    ['2027-01-10 12:00', 'Daily from Thu, 14 Jan 2027 at 9:00 AM, until you confirm or cancel the event.'],
    ['2027-01-14 08:59', 'Daily at 9:00 AM, until you confirm or cancel the event.'],
    ['2027-01-16 08:59', 'Daily at 9:00 AM, until you confirm or cancel the event.'],
    ['2027-01-16 09:00', 'The next one comes on Sun, 17 Jan 2027, 9:00 AM, after the event has started.'],
    ['2027-01-17 08:59', 'The next one comes on Sun, 17 Jan 2027, 9:00 AM, after the event has started.'],
    ['2027-01-17 09:00', 'There are no more reminders, because the event is over.'],
  ])('at %s: %s', (now, text) => {
    expect(describePlan(testEvent(), settings, at(now))).toBe(text);
  });

  test('about an event at short notice', () => {
    const event = enteredAt('2027-01-16 12:00');
    expect(describePlan(event, settings, at('2027-01-16 12:00'))).toBe(
      'Once on Sat, 16 Jan 2027, 1:00 PM, because the event is so close.',
    );
    expect(describePlan(event, settings, at('2027-01-16 13:00'))).toMatch(/^The next one comes on Sun/);
  });

  test('agrees with the plan at every hour, whenever the event was entered', () => {
    const hourOf = (hour: number) => {
      const day = 10 + Math.floor(hour / 24);
      return `2027-01-${day} ${String(hour % 24).padStart(2, '0')}:00`;
    };
    for (let entered = 0; entered < 24 * 8; entered += 5) {
      const event = enteredAt(hourOf(entered));
      for (let hour = entered; hour < 24 * 9; hour += 1) {
        const now = at(hourOf(hour));
        const plan = planReminders([event], settings, now);
        const text = describePlan(event, settings, now);
        expect(text.startsWith('There are no more')).toBe(plan.length === 0);
        if (text.startsWith('Once on')) expect(plan).toHaveLength(2);
        if (text.startsWith('The next one')) expect(plan).toHaveLength(1);
        // Whatever the page promises next is what the phone gets next.
        const [next] = plan;
        const before = next && next.date === '2027-01-17' ? 'The next one' : /^(Daily|Once)/;
        if (next) expect(text).toEqual(expect.stringMatching(before));
      }
    }
  });
});
