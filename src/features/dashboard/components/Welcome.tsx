import { useRouter } from 'expo-router';

import { formatTime } from '@/domain/dates';
import { countOf } from '@/domain/text';
import { ReminderNotice } from '@/features/reminders/components/ReminderNotice';
import { useSettings } from '@/features/settings/state/settings';
import { AppText, Button, Card, ListRow } from '@/ui';

import { ToDo } from './ToDo';

/** Stands in for the dashboard while the app has no events: says what it is for, and leads to the first event. */
export function Welcome() {
  const router = useRouter();
  const { reminderTime, reminderLeadDays } = useSettings();

  return (
    <>
      <Card>
        <AppText variant="heading">This app reminds you to confirm your events</AppText>
        <AppText>
          {`Enter an event. From ${countOf(reminderLeadDays, 'day')} before it, a reminder comes every day at ${formatTime(reminderTime)} until you confirm or cancel the event.`}
        </AppText>
        <Button label="Enter the first event" onPress={() => router.push('/events/new')} />
      </Card>
      <ReminderNotice />
      <ToDo />
      <Card>
        <ListRow
          icon="backup"
          title="New phone?"
          detail="Restore a backup to get your events back"
          onPress={() => router.push('/backup')}
        />
      </Card>
    </>
  );
}
