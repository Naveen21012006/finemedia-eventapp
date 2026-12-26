import { detailsOf, type EventDetails } from '@/features/events/domain/event';
import { testEvent } from '@/features/events/domain/testing';

import { eventMessage } from './message';

const event: EventDetails = {
  ...detailsOf(testEvent({ endTime: '01:00' })),
  contactNumber: '+971 50 123 4567',
  location: 'https://maps.example.com/?q=1&r=2',
  description: 'Stage and sound from 4 PM.\nDress code: black.',
  internalNotes: 'Deposit not paid',
};

test('the full message', () => {
  expect(eventMessage(event, 'Bright Events')).toBe(
    [
      '*Event confirmed: Sharma Wedding*',
      '',
      'Category: Wedding',
      'Date: Sat, 16 Jan 2027',
      'Time: 6:00 PM to 1:00 AM (next day)',
      'Venue: Grand Hall',
      'Location: https://maps.example.com/?q=1&r=2',
      'Client: Priya Nair',
      '',
      'Stage and sound from 4 PM.',
      'Dress code: black.',
      '',
      'Bright Events',
    ].join('\n'),
  );
});

test('empty fields leave no gaps', () => {
  const message = eventMessage({ ...event, location: '', description: '' }, '');
  expect(message).not.toContain('Location');
  expect(message).not.toMatch(/\n{3}|\n$/);
});

test('the phone number of the client and the internal notes stay out of the group', () => {
  const message = eventMessage(event, 'Bright Events');
  expect(message).not.toContain(event.contactNumber);
  expect(message).not.toContain(event.internalNotes);
});

test('an asterisk in the name does not break the bold heading', () => {
  expect(eventMessage({ ...event, name: 'Five * Gala' }, '').split('\n')[0]).toBe('*Event confirmed: Five  Gala*');
});
