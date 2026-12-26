import { instantOf, type LocalMoment } from '@/domain/dates';
import { dateOf, isRecord, textOf, type StoredDocument } from '@/domain/stored';
import { readEvent, type AppEvent } from '@/features/events/domain/event';
import { readLog } from '@/features/whatsapp/domain/log';

const APP = 'event-manager';
/** Goes up when an older app could not read the file any more. */
const VERSION = 1;

const BEGINNING = `{\n "app": "${APP}"`;

const DAY_MS = 86_400_000;
/** After so many days, the dashboard asks for a new backup if something has changed. */
const MAX_DAYS_WITHOUT = 7;

export interface Backup {
  savedAt: Date;
  documents: StoredDocument[];
}

export type BackupProblem = 'foreign' | 'newer' | 'damaged';

function isSound({ collection, id, data }: StoredDocument): boolean {
  if (collection === 'events') return readEvent(data)?.id === id;
  if (collection === 'messages') return Array.isArray(data) && data.every((log) => readLog(log) !== null);
  return collection === 'settings' && isRecord(data);
}

/** Leaves out what the app cannot read itself, so every file it writes can be restored. */
export function writeBackup(documents: StoredDocument[], now: Date): string {
  return JSON.stringify({ app: APP, version: VERSION, savedAt: now, documents: documents.filter(isSound) }, null, 1);
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Checks every part of the file, because restoring it replaces everything in the app. */
export function readBackup(text: string): Backup | BackupProblem {
  const file = parse(text);
  // A download that broke off is no JSON any more, but it still begins like a backup.
  if (file === null && text.startsWith(BEGINNING)) return 'damaged';
  if (!isRecord(file) || file.app !== APP) return 'foreign';
  if (typeof file.version === 'number' && file.version > VERSION) return 'newer';
  const savedAt = dateOf(file.savedAt);
  if (!savedAt || !Array.isArray(file.documents)) return 'damaged';
  const documents = file.documents.map((entry): StoredDocument => {
    const { collection, id, data } = isRecord(entry) ? entry : {};
    return { collection: textOf(collection) as StoredDocument['collection'], id: textOf(id), data };
  });
  return documents.every(isSound) ? { savedAt, documents } : 'damaged';
}

export const countEvents = (documents: StoredDocument[]) =>
  documents.filter(({ collection }) => collection === 'events').length;

/** Events that were entered or changed after the backup, so that restoring it would lose something. */
export const newerThan = (backup: Backup, events: AppEvent[]) =>
  events.filter(({ updatedAt }) => updatedAt > backup.savedAt).length;

/** "event-manager-2027-01-16-1805.json" */
export const fileName = ({ date, time }: LocalMoment) => `${APP}-${date}-${time.replace(':', '')}.json`;

/** Whether an event is in no backup as it is now, and the time without a backup has been long. */
export function needsBackup(events: AppEvent[], lastBackup: Date | null, now: LocalMoment): boolean {
  const limit = instantOf(now).getTime() - MAX_DAYS_WITHOUT * DAY_MS;
  // Counts from the last backup and not from the change, or every further change would start the wait again.
  if (lastBackup) return lastBackup.getTime() < limit && events.some(({ updatedAt }) => updatedAt > lastBackup);
  return events.some(({ createdAt }) => createdAt.getTime() < limit);
}
