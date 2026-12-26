import { useState } from 'react';
import { create } from 'zustand';

import type { StoredDocument } from '@/domain/stored';
import { useAllEvents } from '@/features/events/state/events';
import { readEverything } from '@/features/start/state/start';
import { AppError } from '@/services/errors';
import { useAction } from '@/services/useAction';

import { readDocuments, replaceDocuments } from '../data/documents';
import { pickFile } from '../data/files';
import { countEvents, newerThan, readBackup, type Backup, type BackupProblem } from '../domain/backup';
import { useLastBackup } from './lastBackup';

const problems: Record<BackupProblem, string> = {
  foreign: 'This file is not a backup of this app. The name of a backup starts with "event-manager".',
  newer: 'This backup comes from a newer version of the app. Install that version first.',
  damaged: 'This backup is damaged, so nothing was changed. Try an older one.',
};

interface Replaced {
  documents: StoredDocument[];
  savedAt: Date | null;
}

/** What restored backups took the place of, the latest at the end. Kept until the app is closed, for a wrong file. */
export const useReplaced = create<{ replaced: Replaced[] }>(() => ({ replaced: [] }));

export function useRestoreBackup() {
  const events = useAllEvents();
  const { replaced } = useReplaced();
  const latest = replaced.at(-1);
  const [found, setFound] = useState<Backup | null>(null);

  return {
    pick: useAction(async () => {
      const text = await pickFile();
      if (text === null) return;
      const backup = readBackup(text);
      if (typeof backup === 'string') throw new AppError(problems[backup]);
      setFound(backup);
    }),
    /** The backup that was chosen, until the admin decides. */
    found: found && {
      savedAt: found.savedAt,
      eventCount: countEvents(found.documents),
      lostCount: newerThan(found, events),
    },
    dismiss: () => setFound(null),
    restore: useAction(() => {
      if (!found) return;
      const before = { documents: readDocuments(), savedAt: useLastBackup.getState().savedAt };
      replaceDocuments(found.documents, found.savedAt);
      readEverything();
      useReplaced.setState({ replaced: [...replaced, before] });
      setFound(null);
    }),
    /** Undefined until a backup was restored. */
    replaced: latest && { eventCount: countEvents(latest.documents) },
    undo: useAction(() => {
      if (!latest) return;
      replaceDocuments(latest.documents, latest.savedAt);
      readEverything();
      useReplaced.setState({ replaced: replaced.slice(0, -1) });
    }),
  };
}
