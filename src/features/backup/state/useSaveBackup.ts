import { useState } from 'react';

import { localMoment } from '@/domain/dates';
import { useAction } from '@/services/useAction';

import { readDocuments } from '../data/documents';
import { shareFile } from '../data/files';
import { fileName, writeBackup } from '../domain/backup';
import { recordBackup } from './lastBackup';

export function useSaveBackup() {
  const [handedOver, setHandedOver] = useState<Date | null>(null);

  return {
    share: useAction(async () => {
      const now = new Date();
      await shareFile(fileName(localMoment(now)), writeBackup(readDocuments(), now));
      setHandedOver(now);
    }),
    /** The file was handed to another app, and only the admin knows whether it was saved there. */
    isAsking: handedOver !== null,
    markSaved: useAction(() => {
      if (handedOver) recordBackup(handedOver);
      setHandedOver(null);
    }),
    notSaved: () => setHandedOver(null),
  };
}
