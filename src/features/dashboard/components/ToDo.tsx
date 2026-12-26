import { useRouter } from 'expo-router';

import { countOf } from '@/domain/text';
import { useNeedsBackup } from '@/features/backup/state/lastBackup';
import { useConfirmations } from '@/features/confirmations/state/useConfirmations';
import { useNeedsTest } from '@/features/reminders/state/reminders';
import { Card, ListRow } from '@/ui';

/** What waits for the admin. Shows nothing when all is done. */
export function ToDo() {
  const router = useRouter();
  const { waiting, expired } = useConfirmations();
  const needsBackup = useNeedsBackup();
  const needsTest = useNeedsTest();
  const hasOpenEvents = waiting.length + expired.length > 0;
  if (!hasOpenEvents && !needsBackup && !needsTest) return null;

  return (
    <Card>
      {hasOpenEvents ? (
        <ListRow
          icon="confirmations"
          title={
            waiting.length > 0
              ? `${countOf(waiting.length, 'event')} waiting for confirmation`
              : 'Passed without confirmation'
          }
          detail={expired.length > 0 ? `${countOf(expired.length, 'event')} passed without an answer` : undefined}
          onPress={() => router.navigate('/confirmations')}
        />
      ) : null}
      {needsTest ? (
        <ListRow
          icon="reminders"
          title="Try a test reminder"
          detail="Some phones hold reminders back until you change a setting"
          onPress={() => router.navigate('/reminders')}
        />
      ) : null}
      {needsBackup ? (
        <ListRow
          icon="backup"
          title="Save a backup"
          detail="Your latest events are in no backup yet"
          onPress={() => router.push('/backup')}
        />
      ) : null}
    </Card>
  );
}
