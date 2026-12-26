import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';

import { dayOf } from '../data/alarms';
import { recordCheck } from './reminders';

/** Opens the confirmation centre when a reminder is tapped, also when that starts the app. */
export function useReminderTaps(isReady: boolean): void {
  const router = useRouter();
  const response = useLastNotificationResponse();

  useEffect(() => {
    if (!isReady || !response) return;
    // Whoever taps a reminder has seen it, so the app does not have to ask.
    const seenOn = dayOf(response.notification.request.identifier);
    if (seenOn) recordCheck({ seenOn, missed: '' });
    clearLastNotificationResponse();
    // Goes back to the tabs instead of adding a second set of them. A form with unsaved changes asks first.
    router.dismissTo('/confirmations');
  }, [isReady, response, router]);
}
