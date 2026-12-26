import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { formatDay } from '@/domain/dates';
import { useNow } from '@/services/clock';
import { useGroupState } from '@/features/whatsapp/state/messages';
import { Button, ConfirmButton, spacing } from '@/ui';

import type { AppEvent } from '../domain/event';
import { hasPassed } from '../domain/schedule';
import { useEventActions } from '../state/events';

/** What the admin can do with an event in its present state. */
export function EventActions({ event }: { event: AppEvent }) {
  const router = useRouter();
  const { confirm, cancel, reopen, remove } = useEventActions(event.id);
  const isOver = hasPassed(event, useNow());
  const isPending = event.status === 'pending_confirmation';
  const { wasShared } = useGroupState(event);
  const groupMayHaveIt = wasShared && !isOver && event.status !== 'cancelled';
  // An event that took place must not end up on record as cancelled. If it is over, only the admin knows whether it did.
  const forTheRecord = isOver ? isPending && 'confirm or cancel it' : event.status !== 'cancelled' && 'cancel it';
  const params = { id: event.id };

  return (
    <View style={{ gap: spacing.sm }}>
      {isPending ? (
        <ConfirmButton
          label="Confirm event"
          title="Confirm this event?"
          message={
            isOver
              ? 'The event is over. Confirming it closes the alert.'
              : `The client agreed to ${formatDay(event.eventDate)}. The reminders stop.`
          }
          confirmLabel="Yes, confirm"
          action={confirm}
          onDone={isOver ? undefined : () => router.push({ pathname: '/events/[id]/message', params })}
        />
      ) : null}
      {event.status === 'confirmed' ? (
        <Button label="WhatsApp message" onPress={() => router.push({ pathname: '/events/[id]/message', params })} />
      ) : null}
      {event.status === 'cancelled' ? (
        <ConfirmButton
          label="Reopen event"
          title="Reopen this event?"
          message="It goes back to pending and needs a new confirmation."
          confirmLabel="Yes, reopen"
          action={reopen}
        />
      ) : (
        <Button
          label="Edit"
          variant="secondary"
          onPress={() => router.push({ pathname: '/events/[id]/edit', params })}
        />
      )}
      {event.status === 'confirmed' ? (
        <ConfirmButton
          label="Back to pending"
          variant="secondary"
          title="Take back the confirmation?"
          message={
            isOver
              ? 'The event waits for an answer again. It is over, so no daily reminders come.'
              : 'The event waits for a confirmation again, and reminders start as usual.'
          }
          confirmLabel="Yes, back to pending"
          action={reopen}
        />
      ) : null}
      {event.status !== 'cancelled' ? (
        <ConfirmButton
          label="Cancel event"
          variant="dangerOutline"
          title="Cancel this event?"
          message={`The event stays in the app as cancelled${isPending && !isOver ? ', and its reminders stop' : ''}.`}
          confirmLabel="Yes, cancel the event"
          action={cancel}
        />
      ) : null}
      <ConfirmButton
        label="Delete event"
        variant="dangerOutline"
        title="Delete this event?"
        message={[
          'The event and its notes are gone for good.',
          forTheRecord && `To keep a record, ${forTheRecord} instead.`,
          groupMayHaveIt && 'If you posted its message, your WhatsApp group still has it.',
        ]
          .filter(Boolean)
          .join(' ')}
        confirmLabel="Yes, delete for good"
        action={remove}
        onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </View>
  );
}
