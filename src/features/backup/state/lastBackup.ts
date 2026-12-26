import { create } from 'zustand';

import { useAllEvents } from '@/features/events/state/events';
import { useNow } from '@/services/clock';

import { loadLastBackup, storeLastBackup } from '../data/documents';
import { needsBackup } from '../domain/backup';

/** When the admin last said that a backup was saved. */
export const useLastBackup = create<{ savedAt: Date | null }>(() => ({ savedAt: null }));

export const refreshLastBackup = () => useLastBackup.setState({ savedAt: loadLastBackup() });

export function recordBackup(savedAt: Date): void {
  storeLastBackup(savedAt);
  useLastBackup.setState({ savedAt });
}

export function useNeedsBackup(): boolean {
  return needsBackup(useAllEvents(), useLastBackup().savedAt, useNow());
}
