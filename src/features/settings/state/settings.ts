import { create } from 'zustand';

import { loadSettings, storeSettings } from '../data/settings';
import { DEFAULT_SETTINGS, trimSettings, type AppSettings } from '../domain/settings';

export const useSettings = create<AppSettings>(() => DEFAULT_SETTINGS);

export const refreshSettings = () => useSettings.setState(loadSettings());

export function saveSettings(settings: AppSettings): void {
  const { reminderTime, ...before } = useSettings.getState();
  const remindersChangedAt = settings.reminderTime === reminderTime ? before.remindersChangedAt : new Date();
  const saved = { ...trimSettings(settings), remindersChangedAt };
  storeSettings(saved);
  useSettings.setState(saved);
}
