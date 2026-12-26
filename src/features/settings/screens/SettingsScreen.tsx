import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

import { formatInstant } from '@/domain/dates';
import { useLastBackup } from '@/features/backup/state/lastBackup';
import { AppText, Card, colors, ListRow, Screen } from '@/ui';

export function SettingsScreen() {
  const router = useRouter();
  const { savedAt: lastBackup } = useLastBackup();

  return (
    <Screen>
      <Card>
        <ListRow
          icon="company"
          title="Company and reminders"
          detail="Name, WhatsApp group, reminder time, categories"
          onPress={() => router.push('/company')}
        />
        <ListRow
          icon="backup"
          title="Backup"
          detail={lastBackup ? `Last one: ${formatInstant(lastBackup)}` : 'No backup yet'}
          onPress={() => router.push('/backup')}
        />
      </Card>
      <AppText variant="small" color={colors.textMuted}>
        The app keeps everything on this phone, needs no account and sends nothing to a server. If backup is switched on
        in the settings of the phone, Android may also keep a copy in your Google account.
      </AppText>
      <AppText variant="caption" color={colors.textMuted}>
        {`Version ${Constants.expoConfig?.version ?? ''}`}
      </AppText>
    </Screen>
  );
}
