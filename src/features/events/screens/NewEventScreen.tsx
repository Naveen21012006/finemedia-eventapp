import { useRouter } from 'expo-router';

import type { LocalDate } from '@/domain/dates';
import { Screen } from '@/ui';

import { EventForm } from '../components/EventForm';
import { useEventForm } from '../state/useEventForm';

export function NewEventScreen({ date }: { date?: LocalDate }) {
  const router = useRouter();
  const form = useEventForm(null, date ? { eventDate: date } : undefined);

  return (
    <Screen>
      <EventForm
        form={form}
        saveLabel="Create event"
        onSaved={() => router.replace({ pathname: '/events/[id]', params: { id: form.id } })}
      />
    </Screen>
  );
}
