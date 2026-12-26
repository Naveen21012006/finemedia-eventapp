import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  type NotificationChannel,
  type NotificationPermissionsStatus,
} from 'expo-notifications';

import { at } from '@/domain/testing';

import { scheduled } from '../../../../tests/stubs/alarms';
import type { Reminder } from '../domain/plan';
import { readPermission, setAlarms, setTestAlarm } from './alarms';

const reminder = (moment: string, title = 'x'): Reminder => ({ ...at(moment), title, body: 'y' });

describe('alarms', () => {
  beforeEach(() => scheduled.clear());

  test('the phone gets the reminder at that time on its own clock', async () => {
    await setAlarms([reminder('2027-01-14 09:00', 'Hello')]);
    expect(scheduled.get('reminder 2027-01-14 09:00')).toEqual({
      identifier: 'reminder 2027-01-14 09:00',
      content: { title: 'Hello', body: 'y' },
      trigger: { type: 'date', date: new Date('2027-01-14T08:00:00Z'), channelId: 'reminders' },
    });
  });

  test('a new plan takes the place of the old one, and a test on its way stays', async () => {
    await setAlarms([reminder('2027-01-14 09:00', 'old'), reminder('2027-01-15 09:00')]);
    await setTestAlarm({ title: 'Test', body: '' });
    await setAlarms([reminder('2027-01-14 09:00', 'new'), reminder('2027-01-16 09:00')]);
    expect([...scheduled.keys()].sort()).toEqual(['reminder 2027-01-14 09:00', 'reminder 2027-01-16 09:00', 'test']);
    expect(scheduled.get('reminder 2027-01-14 09:00')?.content.title).toBe('new');
  });

  test('what is not wanted any more goes first, in case the app is closed at once', async () => {
    await setAlarms([reminder('2027-01-14 09:00')]);
    const steps: string[] = [];
    jest.mocked(cancelScheduledNotificationAsync).mockImplementationOnce(async () => void steps.push('cancel'));
    jest.mocked(scheduleNotificationAsync).mockImplementationOnce(async () => String(steps.push('set')));
    await setAlarms([reminder('2027-01-15 09:00')]);
    expect(steps).toEqual(['cancel', 'set']);
  });

  test('an empty plan leaves no reminder behind', async () => {
    await setAlarms([reminder('2027-01-14 09:00')]);
    await setAlarms([]);
    expect(scheduled.size).toBe(0);
  });
});

describe('the permission', () => {
  // Android says "denied" from the start, before anybody was asked. Only canAskAgain tells the two apart.
  const answer = (granted: boolean, canAskAgain: boolean) =>
    ({
      status: granted ? 'granted' : 'denied',
      granted,
      canAskAgain,
      expires: 'never',
    }) as NotificationPermissionsStatus;
  const channelWith = (importance: AndroidImportance) => ({ importance }) as NotificationChannel;

  test.each([
    ['before Android has asked', answer(false, true), AndroidImportance.HIGH, 'ask'],
    ['after two refusals, or in the settings of an older phone', answer(false, false), AndroidImportance.HIGH, 'off'],
    ['when allowed', answer(true, true), AndroidImportance.HIGH, 'on'],
    ['when only the reminders were turned off in the settings', answer(true, true), AndroidImportance.NONE, 'off'],
  ])('%s', async (_case, permission, importance, state) => {
    jest.mocked(getPermissionsAsync).mockResolvedValue(permission);
    jest.mocked(setNotificationChannelAsync).mockResolvedValue(channelWith(importance));
    await expect(readPermission()).resolves.toBe(state);
  });

  test('in Expo Go, which knows no channels, counts as it is', async () => {
    jest.mocked(getPermissionsAsync).mockResolvedValue(answer(true, true));
    jest.mocked(setNotificationChannelAsync).mockRejectedValue(new Error('not registered'));
    await expect(readPermission()).resolves.toBe('on');
  });
});
