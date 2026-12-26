import { create } from 'zustand';

import { refreshLastBackup } from '@/features/backup/state/lastBackup';
import { refreshEvents } from '@/features/events/state/events';
import { refreshSettings } from '@/features/settings/state/settings';
import { refreshMessages } from '@/features/whatsapp/state/messages';
import { isDamaged } from '@/services/errors';

export const useStart = create<{ state: 'starting' | 'ready' | 'failed' | 'damaged' }>(() => ({
  state: 'starting',
}));

/** Reads everything from the storage of the phone: when the app starts, and after a backup took its place. */
export function readEverything(): void {
  refreshSettings();
  refreshEvents();
  refreshMessages();
  refreshLastBackup();
}

export function start(): void {
  try {
    readEverything();
    useStart.setState({ state: 'ready' });
  } catch (error) {
    console.warn('The stored data could not be read', error);
    useStart.setState({ state: isDamaged(error) ? 'damaged' : 'failed' });
  }
}
