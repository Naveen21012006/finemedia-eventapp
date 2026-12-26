import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  dismissAllNotificationsAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';

import { instantOf, type LocalDate } from '@/domain/dates';
import type { Message } from '@/domain/text';

import { reminderId, type Reminder } from '../domain/plan';

const CHANNEL = 'reminders';
const PREFIX = 'reminder ';
/** Leaves time to swipe the app away, because some phones drop the reminders of an app that was closed like this. */
const TEST_SECONDS = 60;

/** `ask`: Android can still show its question. `off`: only the settings of the phone can help. */
export async function readPermission(): Promise<'ask' | 'on' | 'off'> {
  // Gives back the channel as the person has set it. Expo Go cannot do this, which must not look like "off".
  const options = { name: 'Reminders', importance: AndroidImportance.HIGH };
  const channel = await setNotificationChannelAsync(CHANNEL, options).catch(() => null);
  const { granted, canAskAgain } = await getPermissionsAsync();
  // Before its question, Android already reports "denied". Only `canAskAgain` tells that nobody has refused for good.
  if (!granted) return canAskAgain ? 'ask' : 'off';
  return channel?.importance === AndroidImportance.NONE ? 'off' : 'on';
}

/** Shows Android's question. */
export const askPermission = () => requestPermissionsAsync();

/** The day of a reminder, or null for anything else, such as the test. */
export const dayOf = (identifier: string): LocalDate | null =>
  identifier.startsWith(PREFIX) ? identifier.slice(PREFIX.length, PREFIX.length + 10) : null;

/**
 * Makes the phone show exactly these reminders and no others. Always sets all of them again: the same ID replaces the
 * old alarm, and Android drops alarms without a word, for example when someone stops the app in the phone's settings.
 */
export async function setAlarms(plan: Reminder[]): Promise<void> {
  const wanted = new Set(plan.map((reminder) => PREFIX + reminderId(reminder)));
  // First, because whoever has just confirmed an event may close the app at once.
  for (const { identifier } of await getAllScheduledNotificationsAsync()) {
    if (dayOf(identifier) && !wanted.has(identifier)) await cancelScheduledNotificationAsync(identifier);
  }
  for (const reminder of plan) {
    await scheduleNotificationAsync({
      identifier: PREFIX + reminderId(reminder),
      content: { title: reminder.title, body: reminder.body },
      trigger: { type: SchedulableTriggerInputTypes.DATE, date: instantOf(reminder), channelId: CHANNEL },
    });
  }
}

/** Takes the reminders that were not swiped away yet off the screen. */
export async function clearShown(): Promise<void> {
  try {
    await dismissAllNotificationsAsync();
  } catch (error) {
    // Nothing is lost: the reminder can still be swiped away.
    console.warn('The shown reminders could not be cleared', error);
  }
}

export async function setTestAlarm(message: Message): Promise<void> {
  await scheduleNotificationAsync({
    identifier: 'test',
    content: { ...message },
    trigger: { type: SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: TEST_SECONDS, channelId: CHANNEL },
  });
}
