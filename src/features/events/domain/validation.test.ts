import { hasErrors } from '@/domain/forms';

import { detailsOf, emptyDetails, type EventDetails } from './event';
import { testEvent } from './testing';
import { LIMITS, validateEvent } from './validation';

const details: EventDetails = { ...detailsOf(testEvent()), contactNumber: '+971 50 123 4567' };

test('a complete event has no errors', () => {
  expect(validateEvent(details)).toEqual({});
  expect(hasErrors(validateEvent({ ...details, contactNumber: '' }))).toBe(false);
});

test('every required field has its own message', () => {
  const required = ['clientName', 'endTime', 'eventDate', 'name', 'startTime'];
  expect(Object.keys(validateEvent(emptyDetails)).sort()).toEqual(required);
  expect(validateEvent({ ...details, name: '  ' })).toHaveProperty('name');
});

test('text at the limit is accepted, one character more is not', () => {
  for (const field of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    expect(validateEvent({ ...details, [field]: 'x'.repeat(LIMITS[field]) })).toEqual({});
    expect(validateEvent({ ...details, [field]: 'x'.repeat(LIMITS[field] + 1) })).toHaveProperty(field);
  }
});

test.each(['+971 50 123 4567', '(022) 2345-6789', '98765.43210'])('accepts the phone number %s', (contactNumber) => {
  expect(validateEvent({ ...details, contactNumber })).toEqual({});
});

test.each(['12345', 'call Priya', '+91 98765 43210 ext 4', '9'.repeat(31)])('refuses %s', (contactNumber) => {
  expect(validateEvent({ ...details, contactNumber })).toHaveProperty('contactNumber');
});

test('an event may end after midnight, but not when it starts', () => {
  expect(validateEvent({ ...details, endTime: '02:00' })).toEqual({});
  expect(validateEvent({ ...details, endTime: details.startTime })).toHaveProperty('endTime');
});
