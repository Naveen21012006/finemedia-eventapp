import { isLocalDate, isLocalTime } from '@/domain/dates';
import { checkText, type FieldErrors } from '@/domain/forms';

import type { EventDetails } from './event';

/** The longest text for each field. Whatever is longer was pasted by mistake. */
export const LIMITS = {
  name: 120,
  category: 40,
  clientName: 120,
  venue: 160,
  location: 500,
  description: 2000,
  internalNotes: 4000,
} as const;

export function validateEvent(event: EventDetails): FieldErrors<EventDetails> {
  const errors: FieldErrors<EventDetails> = {};
  checkText(errors, event, 'name', LIMITS.name, 'Enter the event name.');
  checkText(errors, event, 'category', LIMITS.category);
  checkText(errors, event, 'clientName', LIMITS.clientName, 'Enter the client name.');
  checkText(errors, event, 'venue', LIMITS.venue);
  checkText(errors, event, 'location', LIMITS.location);
  checkText(errors, event, 'description', LIMITS.description);
  checkText(errors, event, 'internalNotes', LIMITS.internalNotes);

  const contact = event.contactNumber.trim();
  if (contact && !/^\+?[\d\s().-]{6,29}$/.test(contact)) {
    errors.contactNumber = 'Enter a phone number, such as +971 50 123 4567.';
  }
  if (!isLocalDate(event.eventDate)) errors.eventDate = 'Choose the date.';
  if (!isLocalTime(event.startTime)) errors.startTime = 'Choose the start time.';
  if (!isLocalTime(event.endTime)) errors.endTime = 'Choose the end time.';
  else if (event.endTime === event.startTime) errors.endTime = 'The end time must differ from the start time.';
  return errors;
}
