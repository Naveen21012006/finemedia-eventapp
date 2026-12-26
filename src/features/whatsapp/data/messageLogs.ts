import { readAll, write } from '@/services/store';

import { readLog, type MessageLog } from '../domain/log';

/** The records of all messages, by event. */
export function loadLogs(): Record<string, MessageLog[]> {
  const read = (data: unknown) => (Array.isArray(data) ? data.map(readLog).filter((log) => log !== null) : []);
  return Object.fromEntries(readAll('messages').map(({ id, data }) => [id, read(data)]));
}

export function saveLogs(eventId: string, logs: MessageLog[]): void {
  write([{ collection: 'messages', id: eventId, data: logs }]);
}
