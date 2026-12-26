import { isLocalDate, isLocalTime, type LocalDate, type LocalMoment, type LocalTime } from '@/domain/dates';
import { EVENT_STATUSES, type EventStatus } from '@/domain/status';
import { dateOf, isRecord, textOf } from '@/domain/stored';

import { hasPassed, isExpired } from './schedule';

/** What the admin types into the event form. */
export interface EventDetails {
  name: string;
  category: string;
  clientName: string;
  contactNumber: string;
  eventDate: LocalDate;
  startTime: LocalTime;
  endTime: LocalTime;
  venue: string;
  location: string;
  description: string;
  internalNotes: string;
}

export interface AppEvent extends EventDetails {
  id: string;
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
  confirmedAt: Date | null;
  cancelledAt: Date | null;
}

export const emptyDetails: EventDetails = {
  name: '',
  category: '',
  clientName: '',
  contactNumber: '',
  eventDate: '',
  startTime: '',
  endTime: '',
  venue: '',
  location: '',
  description: '',
  internalNotes: '',
};

/** Picks the details out of an event or a form, without accidental spaces around the texts. */
export function detailsOf(source: { [Field in keyof EventDetails]: unknown }): EventDetails {
  const details = { ...emptyDetails };
  for (const field of Object.keys(details) as (keyof EventDetails)[]) details[field] = textOf(source[field]).trim();
  return details;
}

const UNANSWERED = { status: 'pending_confirmation', confirmedAt: null, cancelledAt: null } as const;

/** Every new event waits for a confirmation. */
export function newEvent(id: string, details: EventDetails, now: Date): AppEvent {
  return { ...detailsOf(details), id, ...UNANSWERED, createdAt: now, updatedAt: now };
}

/** The client agreed to one date. A confirmed event therefore goes back to pending when its date changes. */
export function losesConfirmation(event: Pick<AppEvent, 'status' | 'eventDate'>, details: EventDetails): boolean {
  return event.status === 'confirmed' && event.eventDate !== details.eventDate;
}

export function withDetails(event: AppEvent, details: EventDetails, now: Date): AppEvent {
  const answer = losesConfirmation(event, details) ? UNANSWERED : {};
  return { ...event, ...detailsOf(details), ...answer, updatedAt: now };
}

export function withStatus(event: AppEvent, status: EventStatus, now: Date): AppEvent {
  const answers: Record<EventStatus, Partial<AppEvent>> = {
    pending_confirmation: UNANSWERED,
    confirmed: { status, confirmedAt: now, cancelledAt: null },
    cancelled: { status, cancelledAt: now },
  };
  return { ...event, ...answers[status], updatedAt: now };
}

/** Reads a stored event. Returns null when it is damaged, so that one broken event cannot stop all the others. */
export function readEvent(data: unknown): AppEvent | null {
  if (!isRecord(data)) return null;
  const id = textOf(data.id);
  const details = detailsOf(data as { [Field in keyof EventDetails]: unknown });
  const status = EVENT_STATUSES.find((known) => known === data.status);
  const createdAt = dateOf(data.createdAt);
  const updatedAt = dateOf(data.updatedAt);
  if (!id || !details.name || !status || !createdAt || !updatedAt) return null;
  if (!isLocalDate(details.eventDate) || !isLocalTime(details.startTime) || !isLocalTime(details.endTime)) return null;
  const confirmedAt = dateOf(data.confirmedAt);
  const cancelledAt = dateOf(data.cancelledAt);
  return { ...details, id, status, createdAt, updatedAt, confirmedAt, cancelledAt };
}

/** What to say about an event in addition to its status. */
export function timeNote(event: AppEvent, now: LocalMoment): string | null {
  if (isExpired(event, now)) return 'Passed without confirmation';
  return hasPassed(event, now) ? 'Over' : null;
}

/** A pasted number can bring along invisible marks for the direction of the text, and dashes that only look right. */
export const plainNumber = (text: string): string =>
  text.replace(/[\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-');

/** Opens the phone with the number filled in. Null when there is no number. */
export function callLink({ contactNumber }: Pick<AppEvent, 'contactNumber'>): string | null {
  // The zero in "+971 (0)50 123 4567" or "+91 (022) 2345 6789" is only for calls inside the country. Italy keeps it.
  const number = contactNumber.replace(/^((?:\+|00)(?!39).*)\(0/, '$1').replace(/[^\d+]/g, '');
  return number ? `tel:${number}` : null;
}

/** True when any of the texts that people search by contains every word of the search. */
export function matchesSearch(event: AppEvent, search: string): boolean {
  const text = [event.name, event.clientName, event.venue, event.category, event.location].join(' ').toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}
