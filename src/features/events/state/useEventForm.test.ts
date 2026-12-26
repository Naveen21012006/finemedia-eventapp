import { act, renderHook } from '@testing-library/react-native';

import { phoneWith, stored } from '../../../../tests/phone';
import { detailsOf, emptyDetails } from '../domain/event';
import { testEvent } from '../domain/testing';
import { useEventStore } from './events';
import { useEventForm } from './useEventForm';

const complete = detailsOf(testEvent());
const saved = testEvent({ status: 'confirmed', confirmedAt: new Date('2027-01-11T08:00:00Z') });

beforeEach(() => phoneWith({ events: [saved], settings: { eventCategories: ['Birthday', 'Corporate'] } }));

describe('a new event', () => {
  test('mistakes are pointed out only after the first try to save', async () => {
    const { result } = await renderHook(() => useEventForm(null));
    expect(result.current.errors).toEqual({});
    await act(() => void expect(result.current.check()).toBe(false));
    expect(result.current.errors.name).toBeTruthy();

    await act(() => result.current.set('name', 'Gala'));
    expect(result.current.errors.name).toBeUndefined();
  });

  test('saving twice makes one event, because the ID stays the same', async () => {
    const { result } = await renderHook(() => useEventForm(null, { ...complete, name: 'Gala' }));
    expect(result.current.check()).toBe(true);
    await act(async () => expect(await result.current.save.run()).toBe(true));
    await act(async () => expect(await result.current.save.run()).toBe(true));
    const ids = Object.keys(stored('events'));
    expect(ids.sort()).toEqual(['E1', result.current.id].sort());
    expect(useEventStore.getState()[result.current.id]).toMatchObject({ name: 'Gala', status: 'pending_confirmation' });
  });

  test.each([
    ['2027-01-13', true],
    ['2027-01-14', false],
    ['2027-01-15', false],
  ])('a date of %s asks about the past: %s', async (eventDate, asks) => {
    const { result } = await renderHook(() => useEventForm(null, { ...complete, eventDate }));
    expect(result.current.movedToPast).toBe(asks);
  });
});

describe('an existing event', () => {
  test('is changed in place', async () => {
    const { result } = await renderHook(() => useEventForm(saved));
    await act(() => result.current.set('venue', 'Garden'));
    await act(async () => void (await result.current.save.run()));
    expect(stored('events')).toEqual({ E1: expect.objectContaining({ venue: 'Garden', status: 'confirmed' }) });
  });

  test('says that a new date takes the confirmation back', async () => {
    const { result } = await renderHook(() => useEventForm(saved));
    expect(result.current.losesConfirmation).toBe(false);
    await act(() => result.current.set('eventDate', '2027-01-20'));
    expect(result.current.losesConfirmation).toBe(true);
  });

  test('that is already over can be corrected without a question about its date', async () => {
    phoneWith({ events: [saved], now: '2027-02-01 09:00' });
    const { result } = await renderHook(() => useEventForm(saved));
    expect(result.current.movedToPast).toBe(false);
    await act(() => result.current.set('eventDate', '2027-01-17'));
    expect(result.current.movedToPast).toBe(true);
  });

  test('keeps a category that has been removed from the settings', async () => {
    const { result } = await renderHook(() => useEventForm(saved));
    expect(result.current.categories).toEqual(['Birthday', 'Corporate', 'Wedding']);
    // Also after another choice, or a wrong tap could not be undone.
    await act(() => result.current.set('category', ''));
    expect(result.current.categories).toEqual(['Birthday', 'Corporate', 'Wedding']);
  });
});

test('an empty form offers the categories from the settings only', async () => {
  const { result } = await renderHook(() => useEventForm(null, emptyDetails));
  expect(result.current.categories).toEqual(['Birthday', 'Corporate']);
});
