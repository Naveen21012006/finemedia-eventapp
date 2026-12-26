import { AppState } from 'react-native';
import { create } from 'zustand';

import { localMoment, type LocalMoment } from '@/domain/dates';

/** The date and time on the phone, kept up to date by the minute. */
export const useClock = create<LocalMoment>(() => localMoment(new Date()));

export const useNow = () => useClock();
export const useToday = () => useClock((now) => now.date);

function update() {
  const now = useClock.getState();
  const next = localMoment(new Date());
  if (next.date !== now.date || next.time !== now.time) useClock.setState(next);
}

export function startClock(): () => void {
  update();
  const timer = setInterval(update, 5000);
  const appState = AppState.addEventListener('change', update);
  return () => {
    clearInterval(timer);
    appState.remove();
  };
}
