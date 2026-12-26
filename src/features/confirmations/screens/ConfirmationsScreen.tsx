import { useRouter } from 'expo-router';

import type { AppEvent } from '@/features/events/domain/event';
import { useEventActions } from '@/features/events/state/events';
import { ListScreen, StateView } from '@/ui';

import { PendingEventCard } from '../components/PendingEventCard';
import { useConfirmations } from '../state/useConfirmations';

export function ConfirmationsScreen() {
  const { waiting, expired } = useConfirmations();

  return (
    <ListScreen<AppEvent>
      sections={[
        { title: 'Waiting for an answer', data: waiting },
        { title: 'Passed without confirmation', data: expired },
      ]}
      keyOf={(event) => event.id}
      renderItem={(event) => <PendingEvent event={event} />}
      empty={<StateView kind="empty" title="Nothing to confirm" message="Every event has an answer." />}
    />
  );
}

function PendingEvent({ event }: { event: AppEvent }) {
  const router = useRouter();
  const { confirm, cancel } = useEventActions(event.id);
  const params = { id: event.id };

  return (
    <PendingEventCard
      event={event}
      confirm={confirm}
      cancel={cancel}
      onOpen={() => router.push({ pathname: '/events/[id]', params })}
      onConfirmed={() => router.push({ pathname: '/events/[id]/message', params })}
    />
  );
}
