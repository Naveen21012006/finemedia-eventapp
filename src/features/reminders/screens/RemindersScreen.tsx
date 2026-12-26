import { useRouter } from 'expo-router';

import { formatMoment, formatTime } from '@/domain/dates';
import { countOf } from '@/domain/text';
import { useSettings } from '@/features/settings/state/settings';
import { AppText, Card, colors, ListRow, ListScreen, StateView } from '@/ui';

import { ReminderHelp } from '../components/ReminderHelp';
import { ReminderNotice } from '../components/ReminderNotice';
import { isTrusted } from '../domain/check';
import { reminderId, type Reminder } from '../domain/plan';
import { useReminderLists, useReminders } from '../state/reminders';

const SHOWN = 10;

export function RemindersScreen() {
  const router = useRouter();
  const { planned, past } = useReminderLists();
  const { reminderTime, reminderLeadDays } = useSettings();
  // Until somebody has seen a reminder on this phone, the help matters more than the list.
  const helpFirst = useReminders(({ check }) => !isTrusted(check));
  const notifications = useReminders((state) => state.notifications);
  // Starts afresh when the permission changes, because an answer to the test before that is not true any more.
  const help = <ReminderHelp key={notifications} />;

  return (
    <ListScreen<Reminder>
      sections={[
        { title: 'Next reminders', data: planned.slice(0, SHOWN) },
        { title: 'Past reminders', data: past },
      ]}
      keyOf={reminderId}
      renderItem={(reminder) => (
        <Card
          onPress={() => router.navigate('/confirmations')}
          label={`${formatMoment(reminder)}. ${reminder.title}. ${reminder.body}`}
        >
          <AppText variant="caption" color={colors.textMuted}>
            {formatMoment(reminder)}
          </AppText>
          <AppText variant="emphasis">{reminder.title}</AppText>
          <AppText variant="small" color={colors.textMuted}>
            {reminder.body}
          </AppText>
        </Card>
      )}
      header={
        <>
          <ReminderNotice />
          {helpFirst ? help : null}
          <Card>
            <ListRow
              icon="clock"
              title={`Daily at ${formatTime(reminderTime)}`}
              detail={`From ${countOf(reminderLeadDays, 'day')} before an event, until you confirm or cancel it`}
              onPress={() => router.push('/company')}
            />
          </Card>
        </>
      }
      empty={
        <StateView kind="empty" title="No reminders planned" message="They appear here as soon as an event waits." />
      }
      footer={helpFirst ? undefined : help}
    />
  );
}
