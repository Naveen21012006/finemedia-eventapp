import { dismissAllNotificationsAsync, scheduleNotificationAsync } from 'expo-notifications';
import { AppState } from 'react-native';

import { detailsOf } from '@/features/events/domain/event';
import { testEvent } from '@/features/events/domain/testing';
import { changeStatus, createEvent, deleteEvent, updateEvent } from '@/features/events/state/events';
import { planAgain, startReminders, useReminders } from '@/features/reminders/state/reminders';
import { DEFAULT_SETTINGS } from '@/features/settings/domain/settings';
import { saveSettings, useSettings } from '@/features/settings/state/settings';

import { phoneWith, stored } from './phone';
import { scheduled } from './stubs/alarms';

// From the event to the alarm that Android gets, with only Android itself replaced.

let stop: () => void;
const schedule = jest.mocked(scheduleNotificationAsync);
const scheduleAtOnce = schedule.getMockImplementation();
const settle = () => jest.advanceTimersByTimeAsync(10);
const alarms = () => [...scheduled.keys()].map((id) => id.replace('reminder ', '')).sort();
const all = ['2027-01-14 09:00', '2027-01-15 09:00', '2027-01-16 09:00', '2027-01-17 09:00'];

async function startWith(content: Parameters<typeof phoneWith>[0]) {
  phoneWith(content);
  stop = startReminders();
  await settle();
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-01-12T11:00:00Z') });
  jest.spyOn(console, 'warn').mockReturnValue(undefined);
  useReminders.setState({ reminders: [], hasFailed: false });
});
afterEach(() => {
  stop();
  schedule.mockImplementation(scheduleAtOnce);
  jest.restoreAllMocks();
});

test('a new event gets its reminders, and an answer takes them away', async () => {
  await startWith({});
  expect(alarms()).toEqual([]);

  createEvent('E1', detailsOf(testEvent()));
  await settle();
  expect(alarms()).toEqual(all);

  changeStatus('E1', 'confirmed');
  await settle();
  expect(alarms()).toEqual([]);

  changeStatus('E1', 'pending_confirmation');
  await settle();
  expect(alarms()).toEqual(all);

  changeStatus('E1', 'cancelled');
  await settle();
  expect(alarms()).toEqual([]);
});

test('a new date, another reminder time and a deleted event change the reminders at once', async () => {
  await startWith({ events: [testEvent()] });
  updateEvent('E1', { ...detailsOf(testEvent()), eventDate: '2027-01-20' });
  await settle();
  expect(alarms()).toEqual(['2027-01-18 09:00', '2027-01-19 09:00', '2027-01-20 09:00', '2027-01-21 09:00']);

  saveSettings({ ...DEFAULT_SETTINGS, companyName: 'Blue Lantern', reminderTime: '07:30', reminderLeadDays: 1 });
  await settle();
  expect(alarms()).toEqual(['2027-01-19 07:30', '2027-01-20 07:30', '2027-01-21 07:30']);

  deleteEvent('E1');
  await settle();
  expect(alarms()).toEqual([]);
});

test('a new reminder time does not take away the last reminder before an event', async () => {
  await startWith({ events: [testEvent()] });
  jest.setSystemTime(new Date('2027-01-16T07:30:00Z'));
  const form = { ...useSettings.getState(), reminderTime: '08:00' };
  saveSettings(form);
  await settle();
  expect(alarms()).toEqual(['2027-01-16 09:30', '2027-01-17 08:00']);

  // It stays there after a second tap on the button, and when another setting is changed.
  jest.setSystemTime(new Date('2027-01-16T08:00:00Z'));
  for (const change of [{}, { companyName: 'Green Lantern' }, { reminderLeadDays: 3 }]) {
    saveSettings({ ...form, ...change });
    await settle();
    expect(alarms()).toEqual(['2027-01-16 09:30', '2027-01-17 08:00']);
  }
});

test('alarms that Android has dropped are set again when the app comes back', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  await startWith({ events: [testEvent()] });
  scheduled.clear();
  for (const [event, listener] of listen.mock.calls) if (event === 'change') listener('active');
  await settle();
  expect(alarms()).toEqual(all);
});

test('changes in quick succession end with the reminders of the last one', async () => {
  await startWith({ events: [testEvent()] });
  // Android takes its time, so the next change comes while the plan of the last one is still being set.
  schedule.mockImplementation(async (request) => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    scheduled.set(String(request.identifier), request);
    return String(request.identifier);
  });
  updateEvent('E1', { ...detailsOf(testEvent()), eventDate: '2027-01-20' });
  await jest.advanceTimersByTimeAsync(7);
  changeStatus('E1', 'confirmed');
  await jest.advanceTimersByTimeAsync(200);
  expect(alarms()).toEqual([]);
});

test('a reminder that could not be set is reported, and trying again helps', async () => {
  schedule.mockRejectedValueOnce(new Error('Too many alarms'));
  await startWith({ events: [testEvent()] });
  expect(useReminders.getState().hasFailed).toBe(true);
  await planAgain();
  expect(useReminders.getState().hasFailed).toBe(false);
  expect(alarms()).toEqual(all);
});

test('past reminders can still be looked up after the next start', async () => {
  await startWith({ events: [testEvent()] });
  stop();
  jest.setSystemTime(new Date('2027-01-15T11:00:00Z'));
  stop = startReminders();
  await settle();
  changeStatus('E1', 'confirmed');
  await settle();
  const history = stored('reminders').all as { date: string }[];
  expect(history.map(({ date }) => date)).toEqual(['2027-01-15', '2027-01-14']);
});

test('a change to an event takes away the reminders that are still on the screen', async () => {
  await startWith({ events: [testEvent(), testEvent({ id: 'E2' })] });
  expect(dismissAllNotificationsAsync).not.toHaveBeenCalled();
  changeStatus('E1', 'confirmed');
  await settle();
  expect(dismissAllNotificationsAsync).toHaveBeenCalled();
});

test('an event entered on its own day gets a reminder an hour later', async () => {
  await startWith({});
  jest.setSystemTime(new Date('2027-01-16T11:00:00Z'));
  createEvent('E1', detailsOf(testEvent()));
  await settle();
  expect(alarms()).toEqual(['2027-01-16 13:00', '2027-01-17 09:00']);
});
