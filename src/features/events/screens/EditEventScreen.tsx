import { useRouter } from 'expo-router';

import { Screen } from '@/ui';

import { EventForm } from '../components/EventForm';
import { MissingEvent } from '../components/MissingEvent';
import type { AppEvent } from '../domain/event';
import { useEvent } from '../state/events';
import { useEventForm } from '../state/useEventForm';

export function EditEventScreen({ id }: { id: string }) {
  const event = useEvent(id);
  return <Screen>{event ? <Editor event={event} /> : <MissingEvent />}</Screen>;
}

function Editor({ event }: { event: AppEvent }) {
  const router = useRouter();
  const form = useEventForm(event);
  return <EventForm form={form} saveLabel="Save changes" onSaved={() => router.back()} />;
}
