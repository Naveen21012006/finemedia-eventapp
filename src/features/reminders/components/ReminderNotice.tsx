import { Button, Card, Notice } from '@/ui';

import { planAgain, turnOnNotifications, useReminders } from '../state/reminders';

/** Says when no reminder can appear, because nothing else would. */
export function ReminderNotice() {
  const { notifications, hasFailed } = useReminders();

  if (notifications === 'ask' || notifications === 'off') {
    const canAsk = notifications === 'ask';
    return (
      <Card>
        <Notice
          tone={canAsk ? 'info' : 'warning'}
          title={canAsk ? 'Allow reminders on this phone' : 'Reminders are off'}
          message={
            canAsk
              ? 'Android will ask for your permission. Without it, no reminder can appear.'
              : 'This phone does not let the app show notifications, so no reminder can appear.'
          }
        />
        <Button label="Turn on reminders" onPress={() => void turnOnNotifications()} />
      </Card>
    );
  }
  if (hasFailed) {
    return (
      <Card>
        <Notice
          tone="error"
          title="The reminders could not be set"
          message="The phone did not accept them, so some may not appear."
        />
        <Button label="Try again" variant="secondary" onPress={() => void planAgain()} />
      </Card>
    );
  }
  return null;
}
