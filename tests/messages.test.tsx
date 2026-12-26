import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { testEvent } from '@/features/events/domain/testing';
import { changeStatus, deleteEvent, updateEvent, useEventStore } from '@/features/events/state/events';
import { DEFAULT_SETTINGS } from '@/features/settings/domain/settings';
import { saveSettings } from '@/features/settings/state/settings';
import { GroupNotice } from '@/features/whatsapp/components/GroupNotice';
import { openWhatsApp, shareWithSheet } from '@/features/whatsapp/data/handOff';
import { newLog, type MessageLog } from '@/features/whatsapp/domain/log';
import { eventMessage } from '@/features/whatsapp/domain/message';
import { MessageScreen } from '@/features/whatsapp/screens/MessageScreen';
import { refreshMessages } from '@/features/whatsapp/state/messages';
import { AppError } from '@/services/errors';
import { write } from '@/services/store';

import { phoneWith, stored } from './phone';

jest.mock('@/features/whatsapp/data/handOff');
// The pages are shown here without the navigation around them.
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

const event = testEvent({ status: 'confirmed' });
const currentText = eventMessage(event, 'Blue Lantern');
const prepared = newLog('L1', currentText, new Date('2027-01-14T06:00:00Z'));
const handedOver: MessageLog = { ...prepared, channel: 'whatsapp', handedOverAt: new Date('2027-01-14T06:01:00Z') };
const markedSent: MessageLog = { ...handedOver, markedSentAt: new Date('2027-01-14T06:02:00Z') };

const QUESTION = 'Did you post it in “Team”?';
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const logs = () => stored('messages').E1 as Record<string, unknown>[] | undefined;

function phoneWithMessages(...before: MessageLog[]) {
  phoneWith({ events: [event], settings: { whatsappGroupName: 'Team' } });
  if (before.length > 0) write([{ collection: 'messages', id: 'E1', data: before }]);
  refreshMessages();
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2027-01-14T07:00:00Z') });
  phoneWithMessages();
  jest.mocked(openWhatsApp).mockResolvedValue('whatsapp');
  jest.mocked(shareWithSheet).mockResolvedValue('share_sheet');
});

describe('the message page', () => {
  test('prepared, handed over and marked as sent are three separate records', async () => {
    let seenByWhatsApp: unknown;
    jest.mocked(openWhatsApp).mockImplementation(async () => {
      seenByWhatsApp = logs();
      return 'whatsapp';
    });
    await render(<MessageScreen eventId="E1" />);
    await press('Open WhatsApp');
    expect(openWhatsApp).toHaveBeenCalledWith(currentText);
    // The record exists before WhatsApp opens, in case Android closes this app meanwhile.
    expect(seenByWhatsApp).toEqual([expect.objectContaining({ text: currentText, handedOverAt: null })]);
    expect(logs()).toEqual([
      expect.objectContaining({ channel: 'whatsapp', handedOverAt: expect.any(String), markedSentAt: null }),
    ]);
    expect(screen.getByText('Not marked as sent')).toBeTruthy();
    expect(screen.queryByText('Marked as sent')).toBeNull();

    expect(screen.getByText(QUESTION)).toBeTruthy();
    await press('Yes, it is posted');
    expect(logs()).toEqual([expect.objectContaining({ markedSentAt: expect.any(String) })]);
    expect(screen.getByText('Marked as sent')).toBeTruthy();
    expect(screen.queryByText(QUESTION)).toBeNull();
  });

  test('“Not yet” records nothing and leaves the message ready to share again', async () => {
    phoneWithMessages(handedOver);
    await render(<MessageScreen eventId="E1" />);
    await press('Not yet');
    expect(screen.queryByText(QUESTION)).toBeNull();
    expect(logs()).toEqual([expect.objectContaining({ id: 'L1', markedSentAt: null })]);

    await press('Open WhatsApp');
    expect(logs()).toEqual([expect.objectContaining({ id: 'L1', markedSentAt: null })]);
    expect(screen.getByText(QUESTION)).toBeTruthy();
  });

  test('the share menu is not reported as handed to WhatsApp', async () => {
    await render(<MessageScreen eventId="E1" />);
    await press('Share another way');
    expect(screen.getByText(/^Share menu opened: /)).toBeTruthy();
    expect(screen.queryByText(/^Handed to WhatsApp/)).toBeNull();
  });

  test('nothing counts as handed over when no app took the message', async () => {
    jest.mocked(openWhatsApp).mockRejectedValueOnce(new AppError('WhatsApp could not be opened.'));
    await render(<MessageScreen eventId="E1" />);
    await press('Open WhatsApp');
    expect(screen.getByText('WhatsApp could not be opened.')).toBeTruthy();
    expect(screen.getByText('Not handed over yet')).toBeTruthy();
    expect(screen.queryByText(QUESTION)).toBeNull();
  });

  test('says when the message in the group is out of date', async () => {
    phoneWithMessages(markedSent);
    await render(<MessageScreen eventId="E1" />);
    expect(screen.getByText('The message has not changed since then.')).toBeTruthy();
    await act(() => updateEvent('E1', { ...event, venue: 'Garden' }));
    expect(screen.getByText('The message is out of date')).toBeTruthy();
  });

  test('an old error goes away when the other way works', async () => {
    jest.mocked(openWhatsApp).mockRejectedValueOnce(new AppError('WhatsApp could not be opened.'));
    await render(<MessageScreen eventId="E1" />);
    await press('Open WhatsApp');
    await press('Share another way');
    expect(screen.queryByText('WhatsApp could not be opened.')).toBeNull();
    expect(screen.getByText(QUESTION)).toBeTruthy();
  });

  test('asks for the company name only while there is none', async () => {
    await render(<MessageScreen eventId="E1" />);
    expect(screen.queryByText('Add your company name')).toBeNull();
    await act(() => saveSettings({ ...DEFAULT_SETTINGS, companyName: '' }));
    expect(screen.getByText('Add your company name')).toBeTruthy();
  });

  test('an event that is not confirmed has nothing to share', async () => {
    changeStatus('E1', 'cancelled');
    await render(<MessageScreen eventId="E1" />);
    expect(screen.getByText('Nothing to share yet')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Open WhatsApp' })).toBeNull();
  });

  test('its records are deleted together with the event', () => {
    phoneWithMessages(markedSent);
    deleteEvent('E1');
    expect(stored('messages')).toEqual({});
  });
});

describe('the notice about the group', () => {
  const TITLE = 'Tell your WhatsApp group';
  const OUT_OF_DATE = 'The WhatsApp message is out of date';
  function EventPage() {
    const shown = useEventStore(({ E1 }) => E1);
    return shown ? <GroupNotice event={shown} /> : null;
  }

  test.each([
    ['cancelled', 'is cancelled now'],
    ['pending_confirmation', 'is waiting for confirmation again'],
  ] as const)('an event that is %s after its message was shared needs a word to the group', async (status, words) => {
    phoneWithMessages(prepared, handedOver);
    changeStatus('E1', status);
    await render(<EventPage />);
    expect(screen.getByText(TITLE)).toBeTruthy();
    expect(screen.getByText(new RegExp(words))).toBeTruthy();

    // The group has heard that by now, so a new confirmation needs a new message, although its text is the same.
    await act(() => changeStatus('E1', 'confirmed'));
    expect(screen.queryByText(TITLE)).toBeNull();
    expect(screen.getByText(OUT_OF_DATE)).toBeTruthy();
  });

  test('a confirmed event needs a new message only when the old one is out of date', async () => {
    phoneWithMessages(handedOver);
    await render(<EventPage />);
    expect(screen.queryByText(OUT_OF_DATE)).toBeNull();
    await act(() => updateEvent('E1', { ...event, contactNumber: '+971 50 123 4567' }));
    expect(screen.queryByText(OUT_OF_DATE)).toBeNull();
    await act(() => updateEvent('E1', { ...event, venue: 'Garden' }));
    expect(screen.getByText(OUT_OF_DATE)).toBeTruthy();
  });

  test('a message that never left the app is a reminder to share it, and nothing to take back', async () => {
    phoneWithMessages(prepared);
    await render(<EventPage />);
    expect(screen.getByText('Not shared from this app yet')).toBeTruthy();
    await act(() => changeStatus('E1', 'cancelled'));
    expect(screen.toJSON()).toBeNull();
  });

  test('a message that was opened in WhatsApp stays on the list until it is marked as sent', async () => {
    phoneWithMessages(handedOver);
    const { rerender } = await render(<EventPage />);
    expect(screen.getByText('Not marked as sent yet')).toBeTruthy();
    phoneWithMessages(markedSent);
    await rerender(<EventPage />);
    expect(screen.toJSON()).toBeNull();
  });

  test('a message that is marked as sent stays so when it is opened once more', async () => {
    phoneWithMessages(markedSent, { ...handedOver, id: 'L2', preparedAt: new Date() });
    await render(<EventPage />);
    expect(screen.toJSON()).toBeNull();
  });

  test('opening the new message is not enough to forget that the group has the old one', async () => {
    phoneWithMessages({ ...markedSent, text: 'The old venue' }, { ...handedOver, id: 'L2', preparedAt: new Date() });
    await render(<EventPage />);
    expect(screen.queryByText(OUT_OF_DATE)).toBeNull();
    expect(screen.getByText('Not marked as sent yet')).toBeTruthy();
  });

  test.each([
    ['shared', [handedOver]],
    ['never shared', []],
  ])('says nothing about an event that is over and was %s', async (_what, messages) => {
    phoneWithMessages(...messages);
    changeStatus('E1', 'cancelled');
    updateEvent('E1', { ...event, eventDate: '2027-01-12' });
    await render(<EventPage />);
    expect(screen.toJSON()).toBeNull();
    await act(() => changeStatus('E1', 'confirmed'));
    expect(screen.toJSON()).toBeNull();
  });
});
