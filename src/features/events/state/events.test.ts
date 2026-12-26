import { AppError } from '@/services/errors';

import { phoneWith, stored } from '../../../../tests/phone';
import { detailsOf } from '../domain/event';
import { testEvent } from '../domain/testing';
import {
  changeStatus,
  createEvent,
  deleteEvent,
  newEventId,
  refreshEvents,
  updateEvent,
  useEventStore,
} from './events';

const details = detailsOf(testEvent());

beforeEach(() => {
  phoneWith({ events: [testEvent()] });
  jest.spyOn(console, 'warn').mockReturnValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

test('what is saved is there again after the next start', () => {
  createEvent('E2', { ...details, name: 'Gala' });
  updateEvent('E1', { ...details, venue: 'Garden' });
  changeStatus('E1', 'confirmed');
  const before = useEventStore.getState();
  useEventStore.setState({}, true);
  refreshEvents();
  expect(useEventStore.getState()).toEqual(before);
  expect(before).toMatchObject({ E1: { venue: 'Garden', status: 'confirmed' }, E2: { name: 'Gala' } });
});

test('a deleted event is gone from the storage as well, and cannot be changed any more', () => {
  deleteEvent('E1');
  expect(useEventStore.getState()).toEqual({});
  expect(stored('events')).toEqual({});
  expect(() => updateEvent('E1', details)).toThrow(AppError);
  expect(() => changeStatus('E1', 'confirmed')).toThrow('This event has been deleted.');
  expect(stored('events')).toEqual({});
});

test('an event that could not be stored does not appear either', () => {
  jest.spyOn(JSON, 'stringify').mockImplementationOnce(() => {
    throw new Error('The disk is full');
  });
  expect(() => createEvent('E2', details)).toThrow('free storage');
  expect(Object.keys(useEventStore.getState())).toEqual(['E1']);
});

test('two events never get the same ID', () => {
  expect(new Set(Array.from({ length: 1000 }, newEventId)).size).toBe(1000);
});
