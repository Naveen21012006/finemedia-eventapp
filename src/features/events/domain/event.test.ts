import { at } from '@/domain/testing';

import {
  callLink,
  detailsOf,
  losesConfirmation,
  matchesSearch,
  newEvent,
  plainNumber,
  readEvent,
  timeNote,
  withDetails,
  withStatus,
} from './event';
import { testEvent } from './testing';
import { validateEvent } from './validation';

const event = testEvent({ location: 'Beach Road 12', internalNotes: 'Deposit not paid' });
const confirmed = withStatus(event, 'confirmed', new Date('2027-01-11T08:00:00Z'));
const now = new Date('2027-01-12T08:00:00Z');

test('a new event waits for a confirmation, without spaces around its texts', () => {
  const details = { ...detailsOf(event), name: '  Sharma Wedding ', venue: 'Grand Hall\n' };
  expect(newEvent('E1', details, now)).toEqual({ ...event, createdAt: now, updatedAt: now });
});

describe('a change of the details', () => {
  test('a new date takes the confirmation back, because the client agreed to the old one', () => {
    const details = { ...detailsOf(confirmed), eventDate: '2027-01-17' };
    expect(losesConfirmation(confirmed, details)).toBe(true);
    expect(withDetails(confirmed, details, now)).toEqual({ ...event, eventDate: '2027-01-17', updatedAt: now });
  });

  test('another time or place leaves the confirmation as it is', () => {
    const details = { ...detailsOf(confirmed), startTime: '19:00', venue: 'Garden' };
    expect(losesConfirmation(confirmed, details)).toBe(false);
    expect(withDetails(confirmed, details, now)).toEqual({ ...confirmed, ...details, updatedAt: now });
  });

  test('a pending event has no confirmation to lose, and a cancelled one stays cancelled', () => {
    const details = { ...detailsOf(event), eventDate: '2027-01-17' };
    expect(losesConfirmation(event, details)).toBe(false);
    const cancelled = withStatus(event, 'cancelled', now);
    expect(withDetails(cancelled, details, now)).toMatchObject({ status: 'cancelled', eventDate: '2027-01-17' });
  });
});

test('each answer is stored with its time', () => {
  expect(confirmed).toMatchObject({ status: 'confirmed', confirmedAt: new Date('2027-01-11T08:00:00Z') });
  const cancelled = withStatus(confirmed, 'cancelled', now);
  expect(cancelled).toMatchObject({ status: 'cancelled', cancelledAt: now, confirmedAt: confirmed.confirmedAt });
  expect(withStatus(cancelled, 'pending_confirmation', now)).toEqual({ ...event, updatedAt: now });
});

describe('reading a stored event', () => {
  const stored = (changes: object = {}) => ({ ...JSON.parse(JSON.stringify(confirmed)), ...changes });

  test('gives back exactly what was stored', () => {
    expect(readEvent(stored())).toEqual(confirmed);
  });

  test('a field that an older version did not have is empty', () => {
    expect(readEvent(stored({ internalNotes: undefined }))).toEqual({ ...confirmed, internalNotes: '' });
  });

  test.each([
    ['no ID', { id: '' }],
    ['no name', { name: ' ' }],
    ['an unknown status', { status: 'done' }],
    ['an impossible date', { eventDate: '2027-02-30' }],
    ['an impossible time', { startTime: '25:00' }],
    ['no end time', { endTime: undefined }],
    ['a damaged timestamp', { updatedAt: 'yesterday' }],
  ])('refuses an event with %s', (_what, changes) => {
    expect(readEvent(stored(changes))).toBeNull();
  });

  test.each([null, undefined, 'text', 7, [], {}])('refuses %p', (data) => {
    expect(readEvent(data)).toBeNull();
  });
});

test.each([
  ['pending_confirmation', '2027-01-16 23:00', null],
  ['pending_confirmation', '2027-01-16 23:01', 'Passed without confirmation'],
  ['confirmed', '2027-01-16 23:00', null],
  ['confirmed', '2027-01-16 23:01', 'Over'],
  ['cancelled', '2027-01-17 08:00', 'Over'],
] as const)('a %s event at %s says %p', (status, moment, note) => {
  expect(timeNote({ ...event, status }, at(moment))).toBe(note);
});

test.each([
  ['+971 50 123 4567', 'tel:+971501234567'],
  ['+971 (0)50 123 4567', 'tel:+971501234567'],
  ['00971 (0)50 123 4567', 'tel:00971501234567'],
  ['+91 (022) 2345 6789', 'tel:+912223456789'],
  ['+39 (06) 1234 5678', 'tel:+390612345678'],
  ['(050) 123-4567', 'tel:0501234567'],
  ['', null],
])('calling "%s" opens %p', (contactNumber, link) => {
  expect(callLink({ contactNumber })).toBe(link);
});

test('invisible marks and special dashes would make a pasted number invalid, so they are replaced', () => {
  const pasted = '\u202A+971 50\u2011123\u20134567\u202C';
  expect(validateEvent({ ...event, contactNumber: pasted })).toHaveProperty('contactNumber');
  expect(plainNumber(pasted)).toBe('+971 50-123-4567');
  expect(validateEvent({ ...event, contactNumber: plainNumber(pasted) })).toEqual({});
});

test.each([
  ['', true],
  ['sharma', true],
  ['NAIR grand', true],
  ['beach wedding', true],
  ['  hall  ', true],
  ['sharma arena', false],
])('searching for "%s" finds the event: %p', (search, found) => {
  expect(matchesSearch(event, search)).toBe(found);
});
