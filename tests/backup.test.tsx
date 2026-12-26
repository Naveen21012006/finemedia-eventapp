import { File } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { BackupScreen } from '@/features/backup/screens/BackupScreen';
import { useReplaced } from '@/features/backup/state/useRestoreBackup';
import { detailsOf } from '@/features/events/domain/event';
import { testEvent } from '@/features/events/domain/testing';
import { createEvent, deleteEvent, useEventStore } from '@/features/events/state/events';
import { useSettings } from '@/features/settings/state/settings';
import { useMessageStore } from '@/features/whatsapp/state/messages';
import { write } from '@/services/store';

import { phoneWith, stored } from './phone';
import { files } from './stubs/expo-file-system';

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
/** The person chooses this file, or none. */
const choose = (text: string | null, size = text?.length ?? 0) =>
  jest.mocked(File.pickFileAsync).mockResolvedValueOnce({
    result: text === null ? null : { size, text: async () => text },
    canceled: text === null,
  } as never);

const savedFiles = () => [...files].filter(([address]) => address.endsWith('.json'));

beforeEach(() => {
  files.clear();
  useReplaced.setState({ replaced: [] });
  jest.useFakeTimers({ now: new Date('2027-01-14T08:05:00Z') });
  phoneWith({ events: [testEvent(), testEvent({ id: 'E2', name: 'Gala' })], settings: { reminderTime: '07:30' } });
});

async function saveBackup(): Promise<string> {
  await render(<BackupScreen />);
  await press('Save a backup');
  const [[address, text] = ['', '']] = savedFiles();
  expect(address).toMatch(/\/event-manager-2027-01-14-0905\.json$/);
  expect(shareAsync).toHaveBeenCalledWith(address, expect.objectContaining({ mimeType: 'application/json' }));
  return text;
}

test('a backup counts only after the admin says that the file is saved', async () => {
  await saveBackup();
  expect(screen.getByText('No backup yet')).toBeTruthy();
  await press('No');
  expect(stored('settings').backup).toBeUndefined();

  await press('Save a backup');
  await press('Yes, it is saved');
  expect(screen.getByText('Last backup: Thu, 14 Jan 2027, 9:05 AM')).toBeTruthy();
  expect(stored('settings').backup).toEqual({ savedAt: '2027-01-14T08:05:00.000Z' });
  expect(savedFiles()).toHaveLength(1);
});

test('a lost phone: everything is back on the new one', async () => {
  write([
    { collection: 'messages', id: 'E1', data: [{ id: 'L1', text: 'Hi', preparedAt: '2027-01-13T08:00:00.000Z' }] },
  ]);
  const before = { events: stored('events'), messages: stored('messages'), app: stored('settings').app };
  const text = await saveBackup();
  await screen.unmount();

  phoneWith({ settings: { companyName: '' } });
  await render(<BackupScreen />);
  choose(text);
  await press('Choose a file');
  expect(screen.getByText(/saved on Thu, 14 Jan 2027, 9:05 AM and has 2 events.*there are 0 events now/)).toBeTruthy();
  expect(stored('events')).toEqual({});

  await press('Yes, restore it');
  expect(screen.getByText(/^The app has 2 events now\./)).toBeTruthy();
  expect({ events: stored('events'), messages: stored('messages'), app: stored('settings').app }).toEqual(before);
  expect(useEventStore.getState().E2?.name).toBe('Gala');
  expect(useSettings.getState()).toMatchObject({ companyName: 'Blue Lantern', reminderTime: '07:30' });
  expect(useMessageStore.getState().E1).toHaveLength(1);
});

test('restoring replaces what is in the app, after a question', async () => {
  const text = await saveBackup();
  await press('No');
  deleteEvent('E1');
  write([{ collection: 'events', id: 'E3', data: testEvent({ id: 'E3' }) }]);

  choose(text);
  await press('Choose a file');
  await press('Go back');
  expect(Object.keys(stored('events')).sort()).toEqual(['E2', 'E3']);

  choose(text);
  await press('Choose a file');
  await press('Yes, restore it');
  expect(Object.keys(stored('events')).sort()).toEqual(['E1', 'E2']);
});

test('restoring the wrong file is announced, and can be undone', async () => {
  const text = await saveBackup();
  await press('No');
  write([{ collection: 'reminders', id: 'check', data: { seenOn: '2027-01-13' } }]);
  jest.setSystemTime(new Date('2027-01-14T09:00:00Z'));
  await act(() => createEvent('E3', detailsOf(testEvent({ name: 'Trade fair' }))));
  const before = { events: stored('events'), settings: stored('settings') };

  choose(text);
  await press('Choose a file');
  expect(
    screen.getByText('1 event was entered or changed after this backup. These changes will be lost.'),
  ).toBeTruthy();
  await press('Yes, restore it');
  expect(useEventStore.getState().E3).toBeUndefined();
  // What is known about the reminders of this phone has nothing to do with the file.
  expect(stored('reminders').check).toEqual({ seenOn: '2027-01-13' });

  await press('Undo');
  expect(screen.getByText(/goes back to the 3 events from before/)).toBeTruthy();
  await press('Yes, undo it');
  expect({ events: stored('events'), settings: stored('settings') }).toEqual(before);
  expect(useEventStore.getState().E3?.name).toBe('Trade fair');
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test('after a wrong file and the right one, undoing leads back step by step', async () => {
  const right = await saveBackup();
  await press('No');
  await act(() => deleteEvent('E2'));
  await press('Save a backup');
  const [[, wrong] = ['', '']] = savedFiles();
  await press('No');
  await act(() => createEvent('E3', detailsOf(testEvent({ name: 'Trade fair' }))));

  for (const file of [wrong, right]) {
    choose(file);
    await press('Choose a file');
    await press('Yes, restore it');
  }
  expect(Object.keys(stored('events')).sort()).toEqual(['E1', 'E2']);

  for (const left of [['E1'], ['E1', 'E3']]) {
    await press('Undo');
    await press('Yes, undo it');
    expect(Object.keys(stored('events')).sort()).toEqual(left);
  }
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

test.each([
  ['another file', '{"name":"package"}', /not a backup of this app/],
  ['a damaged backup', '{"app":"event-manager","version":1}', /damaged, so nothing was changed/],
  ['a backup of a later version', '{"app":"event-manager","version":2}', /newer version/],
])('%s changes nothing and says why', async (_what, text, message) => {
  await render(<BackupScreen />);
  const before = stored('events');
  choose(text);
  await press('Choose a file');
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.queryByText('Restore this backup?')).toBeNull();
  expect(stored('events')).toEqual(before);
});

test('a video chosen by mistake is not even opened', async () => {
  const text = jest.fn();
  jest.mocked(File.pickFileAsync).mockResolvedValueOnce({ result: { size: 2e9, text }, canceled: false } as never);
  await render(<BackupScreen />);
  await press('Choose a file');
  expect(text).not.toHaveBeenCalled();
  expect(screen.getByText(/not a backup of this app/)).toBeTruthy();
});

test('choosing nothing says nothing', async () => {
  await render(<BackupScreen />);
  choose(null);
  await press('Choose a file');
  expect(screen.queryByText('Restore this backup?')).toBeNull();
  expect(screen.queryByText(/not a backup/)).toBeNull();
});
