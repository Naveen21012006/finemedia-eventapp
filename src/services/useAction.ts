import { useRef, useState } from 'react';

import { AppError, messageOf } from './errors';

export interface Action<Args extends unknown[]> {
  /** Resolves to true when the work succeeded. Ignores calls while an earlier one is still running. */
  run: (...args: Args) => Promise<boolean>;
  busy: boolean;
  error: string | null;
  clearError: () => void;
}

/** Runs one piece of work at a time and turns a failure into a message for the screen. */
export function useAction<Args extends unknown[]>(work: (...args: Args) => unknown): Action<Args> {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (...args: Args) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await work(...args);
      return true;
    } catch (failure) {
      // The person gets no details of an unexpected failure, so they go to the log.
      if (!(failure instanceof AppError)) console.warn('An action failed', failure);
      setError(messageOf(failure));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  return { run, busy, error, clearError: () => setError(null) };
}
