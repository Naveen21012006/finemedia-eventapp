import type { AppEvent } from '@/features/events/domain/event';
import { useSettings } from '@/features/settings/state/settings';
import { useNow } from '@/services/clock';
import { AppText, Card } from '@/ui';

import { describePlan } from '../domain/plan';
import { ReminderNotice } from './ReminderNotice';

/** Says when reminders about an event come. An event with an answer needs none. */
export function ReminderCard({ event }: { event: AppEvent }) {
  const now = useNow();
  const settings = useSettings();
  if (event.status !== 'pending_confirmation') return null;

  return (
    <>
      <Card>
        <AppText variant="heading">Reminders</AppText>
        <AppText>{describePlan(event, settings, now)}</AppText>
      </Card>
      <ReminderNotice />
    </>
  );
}
