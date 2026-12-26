import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { Collection, Key, StoredDocument } from '@/domain/stored';

import { AppError } from './errors';

let database: SQLiteDatabase | null = null;

/** Everything the app keeps is in this one file on the phone. Opens it, or creates it at the first start. */
function open(): SQLiteDatabase {
  if (!database) {
    const opened = openDatabaseSync('event-manager.db');
    opened.execSync(
      `CREATE TABLE IF NOT EXISTS documents (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (collection, id)
      )`,
    );
    database = opened;
  }
  return database;
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    console.warn('A stored document could not be read', error);
    return null;
  }
}

export function readAll(collection: Collection): StoredDocument[] {
  return open()
    .getAllSync<{ id: string; data: string }>('SELECT id, data FROM documents WHERE collection = ?', collection)
    .map(({ id, data }) => ({ collection, id, data: parse(data) }));
}

function inOneStep(work: (database: SQLiteDatabase) => void): void {
  try {
    const opened = open();
    opened.withTransactionSync(() => work(opened));
  } catch (error) {
    console.warn('The change could not be stored', error);
    throw new AppError('This could not be saved. Check that the phone has free storage, then try again.');
  }
}

function put(opened: SQLiteDatabase, { collection, id, data }: StoredDocument): void {
  opened.runSync(
    'INSERT OR REPLACE INTO documents (collection, id, data) VALUES (?, ?, ?)',
    collection,
    id,
    JSON.stringify(data),
  );
}

/** Stores and deletes documents. Either all of it happens or nothing. */
export function write(documents: StoredDocument[], deleted: Key[] = []): void {
  inOneStep((opened) => {
    for (const { collection, id } of deleted) {
      opened.runSync('DELETE FROM documents WHERE collection = ? AND id = ?', collection, id);
    }
    for (const document of documents) put(opened, document);
  });
}

/** Puts these documents in the place of everything that is stored. Either all of it happens or nothing. */
export function replaceAll(documents: StoredDocument[]): void {
  inOneStep((opened) => {
    opened.runSync('DELETE FROM documents');
    for (const document of documents) put(opened, document);
  });
}
