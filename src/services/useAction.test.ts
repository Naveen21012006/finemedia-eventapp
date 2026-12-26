import { act, renderHook } from '@testing-library/react-native';

import { AppError } from './errors';
import { useAction } from './useAction';

test('runs one piece of work at a time, so that two quick taps save once', async () => {
  let finish = () => undefined as void;
  const work = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const { result } = await renderHook(() => useAction(work));

  let first: Promise<boolean> | undefined;
  let second: Promise<boolean> | undefined;
  await act(() => {
    first = result.current.run();
    second = result.current.run();
  });
  expect(work).toHaveBeenCalledTimes(1);
  expect(result.current.busy).toBe(true);
  await expect(second).resolves.toBe(false);

  await act(() => finish());
  await expect(first).resolves.toBe(true);
  expect(result.current.busy).toBe(false);
});

test('a failure leaves a message, which the next try clears', async () => {
  const work = jest.fn().mockRejectedValueOnce(new AppError('This event has been deleted.'));
  const { result } = await renderHook(() => useAction(work));

  await act(async () => expect(await result.current.run()).toBe(false));
  expect(result.current).toMatchObject({ busy: false, error: 'This event has been deleted.' });

  await act(async () => expect(await result.current.run()).toBe(true));
  expect(result.current.error).toBeNull();
});

test('an unexpected failure is in the log only, and its message can be cleared', async () => {
  const log = jest.spyOn(console, 'warn').mockImplementation();
  const failure = new Error('INTERNAL DETAILS');
  const { result } = await renderHook(() => useAction(() => Promise.reject(failure)));
  await act(async () => void (await result.current.run()));
  expect(result.current.error).toBe('Something went wrong. Please try again.');
  expect(log).toHaveBeenCalledWith('An action failed', failure);
  await act(() => result.current.clearError());
  expect(result.current.error).toBeNull();
});
