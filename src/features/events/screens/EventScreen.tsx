import { formatInstant } from '@/domain/dates';
import { ReminderCard } from '@/features/reminders/components/ReminderCard';
import { GroupNotice } from '@/features/whatsapp/components/GroupNotice';
import { AppText, Card, colors, Screen } from '@/ui';

import { EventActions } from '../components/EventActions';
import { EventFacts } from '../components/EventFacts';
import { MissingEvent } from '../components/MissingEvent';
import type { AppEvent } from '../domain/event';
import { useEvent } from '../state/events';

export function EventScreen({ id }: { id: string }) {
  const event = useEvent(id);

  return (
    <Screen>
      {event ? (
        <>
          <EventFacts event={event} />
          <GroupNotice event={event} />
          {event.internalNotes ? (
            <Card>
              <AppText variant="heading">Internal notes</AppText>
              <AppText>{event.internalNotes}</AppText>
            </Card>
          ) : null}
          <EventActions event={event} />
          <ReminderCard event={event} />
          <History event={event} />
        </>
      ) : (
        <MissingEvent />
      )}
    </Screen>
  );
}

function History({ event }: { event: AppEvent }) {
  const lines = [
    `Created: ${formatInstant(event.createdAt)}`,
    `Last changed: ${formatInstant(event.updatedAt)}`,
    ...(event.confirmedAt ? [`Confirmed: ${formatInstant(event.confirmedAt)}`] : []),
    ...(event.cancelledAt ? [`Cancelled: ${formatInstant(event.cancelledAt)}`] : []),
  ];
  return (
    <Card>
      <AppText variant="heading">History</AppText>
      {lines.map((line) => (
        <AppText key={line} variant="small" color={colors.textMuted}>
          {line}
        </AppText>
      ))}
    </Card>
  );
}
