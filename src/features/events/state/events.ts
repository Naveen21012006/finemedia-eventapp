import { create } from 'zustand';

import type { LocalDate } from '@/domain/dates';
import type { EventStatus } from '@/domain/status';
import { AppError } from '@/services/errors';
import { useAction, type Action } from '@/services/useAction';

import { loadEvents, removeEvent, saveEvent } from '../data/events';
import { newEvent, withDetails, withStatus, type AppEvent, type EventDetails } from '../domain/event';

/** All events, by ID. Every change is stored on the phone before it appears here. */
export const useEventStore = create<Record<string, AppEvent>>(() => ({}));

export function refreshEvents(): void {
  useEventStore.setState(Object.fromEntries(loadEvents().map((event) => [event.id, event])), true);
}

function store(event: AppEvent): void {
  saveEvent(event);
  useEventStore.setState({ [event.id]: event });
}

function current(id: string): AppEvent {
  const event = useEventStore.getState()[id];
  if (!event) throw new AppError('This event has been deleted.');
  return event;
}

/** The time makes it unique. The random part is there in case the clock of the phone is set back. */
export const newEventId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** With an ID that exists already, it is stored in place of that event. Saving twice never makes two events. */
export const createEvent = (id: string, details: EventDetails) => store(newEvent(id, details, new Date()));

export const updateEvent = (id: string, details: EventDetails) => store(withDetails(current(id), details, new Date()));

export const changeStatus = (id: string, status: EventStatus) => store(withStatus(current(id), status, new Date()));

export function deleteEvent(id: string): void {
  removeEvent(id);
  const { [id]: _, ...others } = useEventStore.getState();
  useEventStore.setState(others, true);
}

export const useAllEvents = (): AppEvent[] => Object.values(useEventStore());

export const useEvent = (id: string): AppEvent | undefined => useEventStore((events) => events[id]);

/** The events of a period, both dates included. */
export const useEvents = (from: LocalDate, to: LocalDate): AppEvent[] =>
  useAllEvents().filter(({ eventDate }) => eventDate >= from && eventDate <= to);

interface EventActions {
  confirm: Action<[]>;
  cancel: Action<[]>;
  reopen: Action<[]>;
  remove: Action<[]>;
}

export function useEventActions(id: string): EventActions {
  return {
    confirm: useAction(() => changeStatus(id, 'confirmed')),
    cancel: useAction(() => changeStatus(id, 'cancelled')),
    reopen: useAction(() => changeStatus(id, 'pending_confirmation')),
    remove: useAction(() => deleteEvent(id)),
  };
}
