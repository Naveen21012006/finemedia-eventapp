import { dateOf, isRecord, type StoredDocument } from '@/domain/stored';
import { readAll, replaceAll, write } from '@/services/store';

const ID = 'backup';

const lastBackup = (savedAt: Date): StoredDocument => ({ collection: 'settings', id: ID, data: { savedAt } });

/** Everything that belongs in a backup. Reminders do not: they are about this phone and come from the events. */
export function readDocuments(): StoredDocument[] {
  const settings = readAll('settings').filter(({ id }) => id !== ID);
  return [...readAll('events'), ...readAll('messages'), ...settings];
}

/** `savedAt` is when these documents were saved in a backup, if they ever were. */
export function replaceDocuments(documents: StoredDocument[], savedAt: Date | null): void {
  replaceAll([...documents, ...readAll('reminders'), ...(savedAt ? [lastBackup(savedAt)] : [])]);
}

export function loadLastBackup(): Date | null {
  const data = readAll('settings').find(({ id }) => id === ID)?.data;
  return isRecord(data) ? dateOf(data.savedAt) : null;
}

export const storeLastBackup = (savedAt: Date) => write([lastBackup(savedAt)]);
