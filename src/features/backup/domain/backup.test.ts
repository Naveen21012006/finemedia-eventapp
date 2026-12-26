import type { StoredDocument } from '@/domain/stored';
import { at } from '@/domain/testing';
import { testEvent } from '@/features/events/domain/testing';
import { DEFAULT_SETTINGS } from '@/features/settings/domain/settings';
import { newLog } from '@/features/whatsapp/domain/log';

import versionOne from '../../../../tests/backup-version-1.json';
import { countEvents, fileName, needsBackup, newerThan, readBackup, writeBackup } from './backup';

const now = new Date('2027-01-14T08:00:00Z');
/** As the storage gives them back: every date is a text. */
const documents: StoredDocument[] = JSON.parse(
  JSON.stringify([
    { collection: 'events', id: 'E1', data: testEvent() },
    { collection: 'events', id: 'E2', data: testEvent({ id: 'E2', name: 'Gala “Ünal” 🎉' }) },
    { collection: 'messages', id: 'E1', data: [newLog('L1', 'text', now)] },
    { collection: 'settings', id: 'app', data: DEFAULT_SETTINGS },
  ]),
);
const written = (changes: object = {}) =>
  JSON.stringify({ ...JSON.parse(writeBackup(documents, now)), ...changes }, null, 1);

test('what is written can be read back, word for word', () => {
  const backup = readBackup(writeBackup(documents, now));
  if (typeof backup === 'string') throw new Error(backup);
  expect(backup.savedAt).toEqual(now);
  expect(backup.documents).toEqual(documents);
  expect(countEvents(backup.documents)).toBe(2);
});

// This file must stay as it is. Whatever changes in the app, backups that people have saved must still open.
test('a backup from the first version of the app can still be read', () => {
  const backup = readBackup(JSON.stringify(versionOne));
  if (typeof backup === 'string') throw new Error(backup);
  expect(backup.documents).toHaveLength(5);
  expect(countEvents(backup.documents)).toBe(3);
});

test('knows how many events are newer than the file', () => {
  const backup = { savedAt: now, documents };
  const later = testEvent({ updatedAt: new Date('2027-01-14T08:00:01Z') });
  expect(newerThan(backup, [testEvent(), later, later])).toBe(2);
});

test('a document that the app cannot read itself is left out, so it never spoils the file', () => {
  const text = writeBackup([...documents, { collection: 'events', id: 'E3', data: null }], now);
  expect(readBackup(text)).toEqual({ savedAt: now, documents });
});

test('an empty app gives a backup without events', () => {
  expect(readBackup(writeBackup([], now))).toEqual({ savedAt: now, documents: [] });
});

test.each([
  ['nothing', '', 'foreign'],
  ['a photo', '\u0089PNG\r\n', 'foreign'],
  ['another JSON file', '{"name":"package"}', 'foreign'],
  ['a list', '[]', 'foreign'],
  ['a file that was cut off', written().slice(0, -20), 'damaged'],
  ['a file of a later version', written({ version: 2, documents: 'other' }), 'newer'],
  ['a file without a date', written({ savedAt: 'soon' }), 'damaged'],
  ['a file without documents', written({ documents: undefined }), 'damaged'],
  ['a document that is none', written({ documents: [...documents, 7] }), 'damaged'],
  ['an unknown kind of document', written({ documents: [{ collection: 'x', id: '1', data: {} }] }), 'damaged'],
  [
    'an event with an impossible date',
    written({ documents: [{ ...documents[0], data: { ...testEvent(), eventDate: '2027-02-30' } }] }),
    'damaged',
  ],
  ['an event under the wrong ID', written({ documents: [{ ...documents[0], id: 'E9' }] }), 'damaged'],
  ['a damaged message', written({ documents: [{ collection: 'messages', id: 'E1', data: [{}] }] }), 'damaged'],
])('refuses %s', (_what, text, problem) => {
  expect(readBackup(text)).toBe(problem);
});

test('the name of the file says when it was saved', () => {
  expect(fileName(at('2027-01-14 09:05'))).toBe('event-manager-2027-01-14-0905.json');
});

describe('asking for a backup', () => {
  const entered = (created: string, changed = created) =>
    testEvent({ createdAt: new Date(`${created}T08:00:00Z`), updatedAt: new Date(`${changed}T08:00:00Z`) });
  const today = at('2027-01-20 09:00');

  test.each([
    ['there is nothing to lose', [], null, false],
    ['the first event is new', [entered('2027-01-19')], null, false],
    ['there was no backup since the first event, a week ago', [entered('2027-01-12')], null, true],
    ['the same, but the event was changed just now', [entered('2027-01-05', '2027-01-19')], null, true],
    ['everything is in the last backup', [entered('2027-01-05')], '2027-01-06', false],
    ['an event is new, and the last backup is old', [entered('2027-01-19')], '2027-01-06', true],
    [
      'an event was changed again, and the last backup is old',
      [entered('2027-01-05', '2027-01-19')],
      '2027-01-06',
      true,
    ],
    ['an event was changed, but the last backup is recent', [entered('2027-01-05', '2027-01-19')], '2027-01-15', false],
  ])('when %s', (_case, events, lastBackup, asks) => {
    expect(needsBackup(events, lastBackup === null ? null : new Date(lastBackup), today)).toBe(asks);
  });
});
