import {
  clearLastNotificationResponse,
  getPermissionsAsync,
  requestPermissionsAsync,
  useLastNotificationResponse,
} from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Linking } from 'react-native';

import { testEvent } from '@/features/events/domain/testing';
import * as events from '@/features/events/data/events';
import { useStart } from '@/features/start/state/start';

import { phoneWith, stored } from './phone';
import { scheduled } from './stubs/alarms';

// The whole app is real here, from the pages to the storage. Only Android itself is replaced.
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));

const settle = () => act(() => jest.advanceTimersByTimeAsync(50));
const press = async (name: string) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await settle();
};

const permission = (granted: boolean, canAskAgain: boolean) =>
  jest.mocked(getPermissionsAsync).mockResolvedValue({ granted, canAskAgain } as never);
/** What Android's question does when the person allows it. */
const allowWhenAsked = () =>
  jest.mocked(requestPermissionsAsync).mockImplementationOnce(async () => {
    permission(true, true);
    return { granted: true } as never;
  });
const waitUntil = async (instant: string) => {
  jest.setSystemTime(new Date(instant));
  await act(() => jest.advanceTimersByTimeAsync(6000));
};

beforeEach(() => {
  // Two days before the event, an hour before the reminder.
  jest.useFakeTimers({ now: new Date('2027-01-14T07:00:00Z') });
  jest.spyOn(console, 'warn').mockReturnValue(undefined);
  phoneWith({ events: [testEvent({ internalNotes: 'Deposit not paid' })] });
  useStart.setState({ state: 'starting' });
});
afterEach(() => jest.restoreAllMocks());

/** Starts the app and then goes to an address, as a link inside the app does. */
async function open(url?: Href) {
  const app = await renderRouter('./src/app');
  await settle();
  if (url) {
    await act(() => router.push(url));
    await settle();
  }
  return app;
}

test.each([
  ['/', 'Blue Lantern'],
  ['/calendar', 'January 2027'],
  ['/confirmations', 'Waiting for an answer'],
  ['/reminders', 'Next reminders'],
  ['/settings', 'Company and reminders'],
  ['/events', 'January 2027'],
  ['/events/new', 'Create event'],
  ['/events/E1', 'Deposit not paid'],
  ['/events/E1/edit', 'Save changes'],
  ['/events/E1/message', 'Nothing to share yet'],
  ['/events/gone', 'This event does not exist'],
  ['/company', 'Save settings'],
  ['/backup', 'Save a backup'],
] as const)('%s shows "%s"', async (url, text) => {
  await open(url as Href);
  expect(screen).toHavePathname(url);
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
});

test('from the reminder to the WhatsApp message', async () => {
  await open('/confirmations');
  expect(scheduled.size).toBe(4);
  await press('Confirm');
  expect(screen.getByText('The client agreed to Sat, 16 Jan 2027. The reminders stop.')).toBeTruthy();
  await press('Yes, confirm');
  expect(screen).toHavePathname('/events/E1/message');
  expect(screen.getByRole('button', { name: 'Open WhatsApp' })).toBeTruthy();
  expect(stored('events').E1).toMatchObject({ status: 'confirmed' });
  expect(scheduled.size).toBe(0);
});

test('deleting an event leads back to where it was opened', async () => {
  await open('/events/E1');
  await press('Delete event');
  await press('Yes, delete for good');
  expect(screen).toHavePathname('/');
  expect(screen.getByText('Enter the first event')).toBeTruthy();
  expect(stored('events')).toEqual({});
});

test.each([
  ['a pending event', {}, ' To keep a record, cancel it instead.'],
  ['a pending event that is over', { eventDate: '2027-01-12' }, ' To keep a record, confirm or cancel it instead.'],
  ['a confirmed event', { status: 'confirmed' }, ' To keep a record, cancel it instead.'],
  ['a confirmed event that took place', { status: 'confirmed', eventDate: '2027-01-12' }, ''],
  ['a cancelled event', { status: 'cancelled' }, ''],
] as const)('the question before deleting %s says what keeps a record: "%s"', async (_which, changes, advice) => {
  phoneWith({ events: [testEvent(changes)] });
  await open('/events/E1');
  await press('Delete event');
  expect(screen.getByText(`The event and its notes are gone for good.${advice}`)).toBeTruthy();
});

test.each([
  ['pending', {}, 'The event stays in the app as cancelled, and its reminders stop.'],
  ['confirmed', { status: 'confirmed' }, 'The event stays in the app as cancelled.'],
] as const)(
  'the question before cancelling a %s event names its reminders only if it has any',
  async (_, changes, text) => {
    phoneWith({ events: [testEvent(changes)] });
    await open('/events/E1');
    await press('Cancel event');
    expect(screen.getByText(text)).toBeTruthy();
  },
);

test('an event that passed without an answer can be cancelled where the alert leads', async () => {
  phoneWith({ events: [testEvent({ eventDate: '2027-01-12' })] });
  await open('/confirmations');
  await press('Cancel event');
  await press('Yes, cancel the event');
  expect(stored('events').E1).toMatchObject({ status: 'cancelled' });
  expect(screen.getByText('Nothing to confirm')).toBeTruthy();
});

test('two quick taps open a form once, so that no second one brings the old values back', async () => {
  await open('/events/E1');
  const edit = screen.getByRole('button', { name: 'Edit' });
  await fireEvent.press(edit);
  await fireEvent.press(edit);
  await settle();
  await fireEvent.changeText(screen.getByLabelText('Venue'), 'Garden');
  await press('Save changes');
  expect(screen).toHavePathname('/events/E1');
  expect(stored('events').E1).toMatchObject({ venue: 'Garden' });
});

test('a pasted number loses its invisible marks and special dashes in the form', async () => {
  await open('/events/E1/edit');
  await fireEvent.changeText(screen.getByLabelText('Contact number'), '\u202A+971 50\u2011123\u20134567\u202C');
  await press('Save changes');
  expect(stored('events').E1).toMatchObject({ contactNumber: '+971 50-123-4567' });
});

test('a search without a result points to the other period', async () => {
  phoneWith({ events: [testEvent({ eventDate: '2027-01-12' })] });
  await open('/events');
  await fireEvent.changeText(screen.getByLabelText('Search'), 'sharma');
  expect(screen.getByText('Try another word, or look under “Past”.')).toBeTruthy();
});

test('a link opens its page with the dashboard below it, so that there is a way back', async () => {
  await renderRouter('./src/app', { initialUrl: '/events/E1/edit' });
  await settle();
  expect(screen).toHavePathname('/events/E1/edit');
  await act(() => router.back());
  await settle();
  expect(screen).toHavePathname('/');
  expect(screen.getByText('Blue Lantern')).toBeTruthy();
});

test('storage that cannot be opened is reported, and trying again helps', async () => {
  const load = jest.spyOn(events, 'loadEvents').mockImplementationOnce(() => {
    throw new Error('disk I/O error');
  });
  await open();
  expect(screen.getByText('Your events could not be opened')).toBeTruthy();
  load.mockRestore();
  await press('Try again');
  expect(screen.getByText('Blue Lantern')).toBeTruthy();
});

test('a damaged file leads to the settings of the phone, because trying again cannot help', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  jest.spyOn(events, 'loadEvents').mockImplementationOnce(() => {
    throw new Error('Error code 11: database disk image is malformed');
  });
  await open();
  expect(screen.getByText('The storage of the app is damaged')).toBeTruthy();
  await press('Open phone settings');
  expect(openSettings).toHaveBeenCalled();
});

describe('the first start', () => {
  test('explains the app and offers the backup of an old phone', async () => {
    phoneWith({ settings: { companyName: '', reminderTime: '07:30', reminderLeadDays: 3 } });
    await open();
    expect(
      screen.getByText(/^Enter an event\. From 3 days before it, a reminder comes every day at 7:30 AM/),
    ).toBeTruthy();
    expect(screen.queryByText('Next 7 days')).toBeNull();
    await press('New phone?, Restore a backup to get your events back');
    expect(screen).toHavePathname('/backup');
  });

  test('leads to the first event', async () => {
    phoneWith();
    await open();
    await press('Enter the first event');
    expect(screen).toHavePathname('/events/new');
  });
});

describe('the permission for notifications', () => {
  let openSettings: jest.SpyInstance;
  beforeEach(() => {
    openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
  });
  afterEach(() => permission(true, true));

  test('is asked for only when the admin taps the button', async () => {
    permission(false, true);
    await open();
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
    expect(screen.getByText('Allow reminders on this phone')).toBeTruthy();

    allowWhenAsked();
    await press('Turn on reminders');
    expect(screen.queryByText('Allow reminders on this phone')).toBeNull();
    expect(openSettings).not.toHaveBeenCalled();
  });

  test('a refusal does not send the admin to the settings of the phone', async () => {
    permission(false, true);
    await open();
    await press('Turn on reminders');
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(openSettings).not.toHaveBeenCalled();
    expect(screen.getByText('Allow reminders on this phone')).toBeTruthy();
  });

  test('when Android does not ask any more, the button opens its settings', async () => {
    permission(false, false);
    await open('/events/E1');
    expect(screen.getByText('Reminders are off')).toBeTruthy();
    await press('Turn on reminders');
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
    expect(openSettings).toHaveBeenCalled();
  });

  test('without it, no test is promised', async () => {
    permission(false, true);
    await open('/reminders');
    await press('Send a test reminder');
    expect(screen.getByText('Turn on reminders first. Until then, no test can appear.')).toBeTruthy();
    expect(scheduled.has('test')).toBe(false);
    expect(stored('reminders').check).toBeUndefined();

    allowWhenAsked();
    await press('Turn on reminders');
    expect(screen.queryByText(/^Turn on reminders first/)).toBeNull();
  });

  test('a reminder that was due before it was given is not asked about', async () => {
    permission(false, true);
    await open();
    await waitUntil('2027-01-14T08:00:00Z');
    allowWhenAsked();
    await press('Turn on reminders');
    expect(screen.queryByText('Did the reminder appear?')).toBeNull();
    expect(screen.getByText('Try a test reminder')).toBeTruthy();
  });
});

test('the dashboard suggests a test reminder until one was sent', async () => {
  await open();
  await press('Try a test reminder, Some phones hold reminders back until you change a setting');
  expect(screen).toHavePathname('/reminders');
  await press('Send a test reminder');
  expect(scheduled.get('test')).toMatchObject({ trigger: { type: 'timeInterval', seconds: 60 } });
  expect(screen.getByText(/^Swipe the app away and lock the phone now/)).toBeTruthy();
  await act(() => router.navigate('/'));
  expect(screen.queryByText('Try a test reminder')).toBeNull();
});

describe('after a reminder was due', () => {
  const QUESTION = 'Did the reminder appear?';

  test('the dashboard asks whether it appeared, and helps when it did not', async () => {
    await open();
    expect(screen.queryByText(QUESTION)).toBeNull();
    await waitUntil('2027-01-14T08:00:00Z');
    expect(screen.getByText(QUESTION)).toBeTruthy();
    expect(screen.getByText(/due on Thu, 14 Jan 2027, 9:00 AM/)).toBeTruthy();

    await press('No');
    expect(screen).toHavePathname('/reminders');
    expect(screen.getByText('So that reminders always appear')).toBeTruthy();
    expect(stored('reminders').check).toMatchObject({ seenOn: '', missed: '2027-01-14 09:00' });
    await act(() => router.navigate('/'));
    expect(screen.queryByText(QUESTION)).toBeNull();

    await waitUntil('2027-01-15T08:00:00Z');
    await press('Yes, I saw it');
    await waitUntil('2027-01-16T08:00:00Z');
    expect(screen.queryByText(QUESTION)).toBeNull();
  });
});

describe('a form with unsaved text', () => {
  const back = async () => {
    await act(() => router.back());
    await settle();
  };
  const QUESTION = 'Leave without saving?';

  test('asks before it is left', async () => {
    await open('/events/new');
    await fireEvent.changeText(screen.getByLabelText('Event name'), 'Garden party');
    await back();
    expect(screen.getByText(QUESTION)).toBeTruthy();
    await press('Keep editing');
    expect(screen).toHavePathname('/events/new');
    expect(screen.getByDisplayValue('Garden party')).toBeTruthy();

    await back();
    await press('Leave without saving');
    expect(screen).toHavePathname('/');
  });

  test('is left without a question when nothing was entered, or after saving', async () => {
    await open('/events/new');
    await back();
    expect(screen).toHavePathname('/');

    await act(() => router.push('/events/E1/edit'));
    await fireEvent.changeText(screen.getByLabelText('Venue'), 'Garden');
    await press('Save changes');
    expect(screen.queryByText(QUESTION)).toBeNull();
    expect(screen).toHavePathname('/');
    expect(stored('events').E1).toMatchObject({ venue: 'Garden' });
  });

  test('the settings ask as well, and save a category that was typed but not added', async () => {
    await open('/company');
    await fireEvent.changeText(screen.getByLabelText('New category'), ' Catering');
    await back();
    expect(screen.getByText(QUESTION)).toBeTruthy();
    await press('Keep editing');
    await press('Save settings');
    expect(screen).toHavePathname('/');
    expect((stored('settings').app as { eventCategories: string[] }).eventCategories.at(-1)).toBe('Catering');
  });
});

test('a category that was chosen by mistake can be taken away', async () => {
  await open('/events/E1/edit');
  await press('Category');
  await fireEvent.press(screen.getByRole('radio', { name: 'No category' }));
  await press('Save changes');
  expect(stored('events').E1).toMatchObject({ category: '' });
});

test('a new event takes over the day that is chosen in the calendar', async () => {
  await open('/calendar');
  await press('Wed, 20 Jan, no events');
  await press('New event');
  expect(screen).toHavePathname('/events/new');
  expect(screen.getByText('Wed, 20 Jan 2027')).toBeTruthy();
});

test('the calendar says how the events of a day stand', async () => {
  phoneWith({ events: [testEvent(), testEvent({ id: 'E2', status: 'cancelled' })] });
  await open('/calendar');
  expect(screen.getByRole('button', { name: 'Sat, 16 Jan, 1 pending, 1 cancelled' })).toBeTruthy();
});

describe('a tapped reminder', () => {
  const tap = (identifier = 'reminder 2027-01-14 09:00') => {
    jest.mocked(useLastNotificationResponse).mockReturnValue({ notification: { request: { identifier } } } as never);
    jest
      .mocked(clearLastNotificationResponse)
      .mockImplementation(() => void jest.mocked(useLastNotificationResponse).mockReturnValue(null));
  };

  const tapWhileOpen = async () => {
    tap();
    // The real hook makes the app look again by itself.
    await act(() => useStart.setState({ state: 'ready' }));
    await settle();
  };

  test('that starts the app opens the confirmation centre, once', async () => {
    tap();
    await open();
    expect(screen).toHavePathname('/confirmations');
    expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
    expect(stored('reminders').check).toMatchObject({ seenOn: '2027-01-14', missed: '' });
  });

  test('leads from any page back to the tabs, without a second set of them', async () => {
    const app = await open('/events/E1');
    await tapWhileOpen();
    expect(screen).toHavePathname('/confirmations');
    const [root] = app.getRouterState()?.routes ?? [];
    expect(root?.state?.routes).toHaveLength(1);
  });

  test('does not throw away what is being typed', async () => {
    await open('/events/new');
    await fireEvent.changeText(screen.getByLabelText('Event name'), 'Garden party');
    await tapWhileOpen();
    expect(screen.getByText('Leave without saving?')).toBeTruthy();
    await press('Keep editing');
    expect(screen.getByDisplayValue('Garden party')).toBeTruthy();
  });

  test('does not count when it was only the test', async () => {
    tap('test');
    await open();
    expect(screen).toHavePathname('/confirmations');
    expect(stored('reminders').check).toBeUndefined();
  });
});
