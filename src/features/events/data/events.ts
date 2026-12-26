import { readAll, write } from '@/services/store';

import { readEvent, type AppEvent } from '../domain/event';

export function loadEvents(): AppEvent[] {
  return readAll('events')
    .map(({ data }) => readEvent(data))
    .filter((event) => event !== null);
}

export function saveEvent(event: AppEvent): void {
  write([{ collection: 'events', id: event.id, data: event }]);
}

/** Deletes the records of its WhatsApp messages in the same step. */
export function removeEvent(id: string): void {
  write(
    [],
    [
      { collection: 'events', id },
      { collection: 'messages', id },
    ],
  );
}
