import { AppState, Linking } from 'react-native';
import { create } from 'zustand';

import { localMoment } from '@/domain/dates';
import { useEventStore } from '@/features/events/state/events';
import { useSettings } from '@/features/settings/state/settings';
import { useNow } from '@/services/clock';
import { AppError } from '@/services/errors';

import { askPermission, clearShown, readPermission, setAlarms, setTestAlarm } from '../data/alarms';
import { loadCheck, loadReminders, saveCheck, saveReminders } from '../data/history';
import { reminderToAskAbout, UNCHECKED, type PhoneCheck } from '../domain/check';
import { planReminders, reminderId, replacePlan, splitReminders, type Reminder } from '../domain/plan';

interface Reminders {
  /** Whether this phone shows notifications of the app. `ask`: not yet, but Android can still show its question. */
  notifications: 'checking' | 'ask' | 'on' | 'off';
  /** The phone did not accept the last plan. */
  hasFailed: boolean;
  /** The planned ones and the past ones of the last days. */
  reminders: Reminder[];
  check: PhoneCheck;
}

export const useReminders = create<Reminders>(() => ({
  notifications: 'checking',
  hasFailed: false,
  reminders: [],
  check: UNCHECKED,
}));

async function checkPermission(): Promise<void> {
  let notifications: Reminders['notifications'] = 'off';
  try {
    notifications = await readPermission();
  } catch (error) {
    console.warn('The notification settings could not be read', error);
  }
  const { notifications: before, reminders, check } = useReminders.getState();
  const unanswered = reminderToAskAbout(splitReminders(reminders, localMoment(new Date())).past, check);
  // Without permission it cannot have appeared, so there is nothing to ask about.
  if (unanswered && [before, notifications].some((state) => state === 'ask' || state === 'off')) {
    recordCheck({ missed: reminderId(unanswered) });
  }
  useReminders.setState({ notifications });
}

async function planOnce(): Promise<void> {
  const now = localMoment(new Date());
  const plan = planReminders(Object.values(useEventStore.getState()), useSettings.getState(), now);
  const reminders = replacePlan(useReminders.getState().reminders, plan, now);
  useReminders.setState({ reminders });
  await setAlarms(plan);
  saveReminders(reminders);
}

let isRunning = false;
let isOutdated = false;

/** Brings the reminders in line with the events and settings. What changes in the meantime leads to another round. */
export async function planAgain(): Promise<void> {
  isOutdated = true;
  if (isRunning) return;
  isRunning = true;
  // Changes that come together, such as those of a restored backup, get one plan.
  await Promise.resolve();
  try {
    while (isOutdated) {
      isOutdated = false;
      await planOnce();
    }
    useReminders.setState({ hasFailed: false });
  } catch (error) {
    console.warn('The reminders could not be set', error);
    useReminders.setState({ hasFailed: true });
  } finally {
    isRunning = false;
  }
}

/** Plans the reminders now, after every change, and whenever the app comes back to the screen. */
export function startReminders(): () => void {
  useReminders.setState({ reminders: loadReminders(), check: loadCheck() });
  void checkPermission();
  void planAgain();
  const stopEvents = useEventStore.subscribe(() => {
    // What is still on the screen may name an event that has just been answered or moved.
    void clearShown();
    void planAgain();
  });
  const stopSettings = useSettings.subscribe(() => void planAgain());
  const appState = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    void checkPermission();
    void planAgain();
  });
  return () => {
    stopEvents();
    stopSettings();
    appState.remove();
  };
}

/** Lets Android ask, or opens its settings when it does not ask any more. */
export async function turnOnNotifications(): Promise<void> {
  if (useReminders.getState().notifications === 'ask') await askPermission();
  else await openPhoneSettings();
  await checkPermission();
}

/** Android's page for this app, with its notifications and its battery use. */
export const openPhoneSettings = () => Linking.openSettings();

export async function sendTestReminder(): Promise<void> {
  if (useReminders.getState().notifications !== 'on') {
    throw new AppError('Turn on reminders first. Until then, no test can appear.');
  }
  await setTestAlarm({ title: 'Test reminder', body: 'This is how a reminder looks.' });
  recordCheck({ hasTested: true });
}

export function useReminderLists() {
  return splitReminders(
    useReminders(({ reminders }) => reminders),
    useNow(),
  );
}

/** A past reminder of which nobody knows whether it appeared, or null when there is nothing to ask. */
export function useReminderToAskAbout(): Reminder | null {
  const { notifications, check } = useReminders();
  const { past } = useReminderLists();
  return notifications === 'on' ? reminderToAskAbout(past, check) : null;
}

export function recordCheck(changes: Partial<PhoneCheck>): void {
  const check = { ...useReminders.getState().check, ...changes };
  useReminders.setState({ check });
  try {
    saveCheck(check);
  } catch (error) {
    // Not worth a message: the app then asks again after the next start.
    console.warn('The check of the phone could not be stored', error);
  }
}

/** Nobody has seen a reminder on this phone yet, not even tried one. */
export function useNeedsTest(): boolean {
  const { notifications, check } = useReminders();
  // Asking about a real reminder says more than a test.
  const hasQuestion = useReminderToAskAbout() !== null;
  return notifications === 'on' && check.seenOn === '' && !check.hasTested && !hasQuestion;
}
