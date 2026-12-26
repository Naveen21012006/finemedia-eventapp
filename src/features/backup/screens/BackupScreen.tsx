import { View } from 'react-native';

import { formatInstant } from '@/domain/dates';
import { countOf } from '@/domain/text';
import { useAllEvents } from '@/features/events/state/events';
import { AppText, Button, Card, colors, ConfirmButton, Dialog, Notice, Screen, spacing } from '@/ui';

import { useLastBackup } from '../state/lastBackup';
import { useRestoreBackup } from '../state/useRestoreBackup';
import { useSaveBackup } from '../state/useSaveBackup';

export function BackupScreen() {
  return (
    <Screen>
      <Save />
      <Restore />
    </Screen>
  );
}

function Save() {
  const { savedAt } = useLastBackup();
  const { share, isAsking, markSaved, notSaved } = useSaveBackup();

  return (
    <Card>
      <AppText variant="heading">Save a backup</AppText>
      <AppText>The app keeps your events on this phone. Deleting the app deletes all of them.</AppText>
      <AppText>
        A backup is a file with all events, messages and settings. Keep it somewhere else, for example in Google Drive,
        together with the installation file of the app. A new phone needs both.
      </AppText>
      <AppText variant="small" color={colors.textMuted}>
        Anyone who has the file can read the names and phone numbers of your clients.
      </AppText>
      <AppText color={colors.textMuted}>{savedAt ? `Last backup: ${formatInstant(savedAt)}` : 'No backup yet'}</AppText>
      {share.error ? <Notice tone="error" message={share.error} /> : null}
      <Button label="Save a backup" loading={share.busy} onPress={() => void share.run()} />

      <Dialog visible={isAsking} title="Is the file saved outside this phone?" onClose={notSaved}>
        <AppText color={colors.textMuted}>Android does not tell the app, so only you know.</AppText>
        {markSaved.error ? <Notice tone="error" message={markSaved.error} /> : null}
        <View style={{ gap: spacing.sm }}>
          <Button label="Yes, it is saved" loading={markSaved.busy} onPress={() => void markSaved.run()} />
          <Button label="No" variant="secondary" disabled={markSaved.busy} onPress={notSaved} />
        </View>
      </Dialog>
    </Card>
  );
}

function Restore() {
  const { length: eventCount } = useAllEvents();
  const { pick, found, dismiss, restore, replaced, undo } = useRestoreBackup();

  return (
    <Card>
      <AppText variant="heading">Restore a backup</AppText>
      <AppText>For a new phone, or when the app was deleted.</AppText>
      <AppText variant="small" color={colors.textMuted}>
        Android opens a list of files. Its menu also leads to Drive and Downloads. If you sent the file by email,
        download it first.
      </AppText>
      {pick.error ? <Notice tone="error" message={pick.error} /> : null}
      <Button label="Choose a file" variant="secondary" loading={pick.busy} onPress={() => void pick.run()} />
      {replaced ? (
        <>
          <Notice
            tone="success"
            title="The backup is restored"
            message={`The app has ${countOf(eventCount, 'event')} now. If it was the wrong file, you can undo this until the app is closed.`}
          />
          <ConfirmButton
            label="Undo"
            variant="secondary"
            title="Undo the restore?"
            message={`The app goes back to the ${countOf(replaced.eventCount, 'event')} from before. What you entered since the restore will be lost.`}
            confirmLabel="Yes, undo it"
            action={undo}
          />
        </>
      ) : null}

      <Dialog visible={found !== null} title="Restore this backup?" onClose={dismiss}>
        {found ? (
          <>
            <AppText color={colors.textMuted}>
              {`It was saved on ${formatInstant(found.savedAt)} and has ${countOf(found.eventCount, 'event')}. It replaces everything in the app, where there ${eventCount === 1 ? 'is' : 'are'} ${countOf(eventCount, 'event')} now.`}
            </AppText>
            {found.lostCount > 0 ? (
              <Notice
                tone="warning"
                message={`${countOf(found.lostCount, 'event')} ${found.lostCount === 1 ? 'was' : 'were'} entered or changed after this backup. These changes will be lost.`}
              />
            ) : null}
          </>
        ) : null}
        {restore.error ? <Notice tone="error" message={restore.error} /> : null}
        <View style={{ gap: spacing.sm }}>
          <Button label="Yes, restore it" loading={restore.busy} onPress={() => void restore.run()} />
          <Button label="Go back" variant="secondary" disabled={restore.busy} onPress={dismiss} />
        </View>
      </Dialog>
    </Card>
  );
}
