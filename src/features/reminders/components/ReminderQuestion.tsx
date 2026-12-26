import { useRouter } from 'expo-router';

import { formatMoment } from '@/domain/dates';
import { AppText, Button, Card, colors } from '@/ui';

import { reminderId } from '../domain/plan';
import { recordCheck, useReminderToAskAbout } from '../state/reminders';

/** Finds out whether this phone lets reminders through. Without the question, silence would look like "all done". */
export function ReminderQuestion() {
  const router = useRouter();
  const reminder = useReminderToAskAbout();
  if (!reminder) return null;

  return (
    <Card>
      <AppText variant="heading">Did the reminder appear?</AppText>
      <AppText color={colors.textMuted}>
        {`It was due on ${formatMoment(reminder)}. Some phones hold reminders back, and the app cannot see that.`}
      </AppText>
      <Button label="Yes, I saw it" onPress={() => recordCheck({ seenOn: reminder.date, missed: '' })} />
      <Button
        label="No"
        variant="secondary"
        onPress={() => {
          recordCheck({ missed: reminderId(reminder) });
          router.navigate('/reminders');
        }}
      />
    </Card>
  );
}
