import { Linking, View } from 'react-native';

import { formatDay } from '@/domain/dates';
import { EventCard } from '@/features/events/components/EventCard';
import { callLink, type AppEvent } from '@/features/events/domain/event';
import { isExpired } from '@/features/events/domain/schedule';
import { useNow } from '@/services/clock';
import type { Action } from '@/services/useAction';
import { Button, ConfirmButton, spacing } from '@/ui';

interface PendingEventCardProps {
  event: AppEvent;
  confirm: Action<[]>;
  cancel: Action<[]>;
  onOpen: () => void;
  /** Called after an event was confirmed that is still ahead, so its message can be shared. */
  onConfirmed: () => void;
}

/** An event with everything that is needed to get an answer: who to call, and the button for the answer. */
export function PendingEventCard({ event, confirm, cancel, onOpen, onConfirmed }: PendingEventCardProps) {
  const expired = isExpired(event, useNow());
  const call = callLink(event);

  return (
    <View style={{ gap: spacing.sm }}>
      <EventCard event={event} onPress={onOpen} />
      {call ? (
        <Button
          label={`Call ${event.clientName}`}
          variant="secondary"
          onPress={() => void Linking.openURL(call).catch(() => undefined)}
        />
      ) : null}
      <ConfirmButton
        label="Confirm"
        variant={expired ? 'secondary' : 'primary'}
        title={`Confirm ${event.name}?`}
        message={
          expired
            ? `This event was on ${formatDay(event.eventDate)}. Confirming it closes the alert.`
            : `The client agreed to ${formatDay(event.eventDate)}. The reminders stop.`
        }
        confirmLabel="Yes, confirm"
        action={confirm}
        onDone={expired ? undefined : onConfirmed}
      />
      {expired ? (
        <ConfirmButton
          label="Cancel event"
          variant="dangerOutline"
          title={`Cancel ${event.name}?`}
          message="Choose this if it did not take place. It is then shown as cancelled, and the alert is closed."
          confirmLabel="Yes, cancel the event"
          action={cancel}
        />
      ) : null}
    </View>
  );
}
