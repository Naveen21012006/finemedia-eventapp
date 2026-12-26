import type { AppEvent } from '@/features/events/domain/event';
import { hasPassed } from '@/features/events/domain/schedule';
import { useNow } from '@/services/clock';
import { Notice } from '@/ui';

import { useGroupState } from '../state/messages';

/** What the group may not know: it may have no message yet, or one that is not true any more. */
export function GroupNotice({ event }: { event: AppEvent }) {
  const isOver = hasPassed(event, useNow());
  const { wasShared, hasOldMessage, isPosted } = useGroupState(event);
  if (isOver) return null;

  if (event.status === 'confirmed') {
    if (!wasShared) {
      return (
        <Notice
          tone="info"
          title="Not shared from this app yet"
          message="Open the WhatsApp message and share it, unless your group has it already."
        />
      );
    }
    if (hasOldMessage) {
      return (
        <Notice
          tone="warning"
          title="The WhatsApp message is out of date"
          message="It has changed since it was shared, or the event was confirmed again. Share it again."
        />
      );
    }
    return isPosted ? null : (
      <Notice
        tone="info"
        title="Not marked as sent yet"
        message="Open the WhatsApp message and say whether you posted it."
      />
    );
  }
  if (!wasShared) return null;
  const state = event.status === 'cancelled' ? 'is cancelled now' : 'is waiting for confirmation again';
  return (
    <Notice
      tone="warning"
      title="Tell your WhatsApp group"
      message={`If you posted the confirmation of this event, tell the group that it ${state}.`}
    />
  );
}
