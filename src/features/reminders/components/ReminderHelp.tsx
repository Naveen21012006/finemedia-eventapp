import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAction } from '@/services/useAction';
import { AppText, Button, Card, colors, Notice, spacing } from '@/ui';

import { openPhoneSettings, sendTestReminder } from '../state/reminders';

/** The names differ from maker to maker. These are the ones that the makers and Android use themselves. */
const SETTINGS = [
  'Notifications: allowed',
  'Battery: unrestricted, or background activity allowed',
  'Autostart or auto launch: on',
  'Manage app if unused, or Pause app activity if unused: off',
  'Samsung: add the app to “Never auto sleeping apps” in the battery settings of the phone',
];

export function ReminderHelp() {
  const [isSent, setIsSent] = useState(false);
  const test = useAction(async () => {
    await sendTestReminder();
    setIsSent(true);
  });

  return (
    <Card>
      <AppText variant="heading">So that reminders always appear</AppText>
      <AppText variant="small" color={colors.textMuted}>
        Many phones hold apps back to save battery, and the app cannot see that. Open the settings of the phone for this
        app and check these points, as far as your phone has them:
      </AppText>
      <View style={{ gap: spacing.xs }}>
        {SETTINGS.map((setting) => (
          <View key={setting} accessible style={styles.point}>
            <AppText variant="small">•</AppText>
            <AppText variant="small" style={styles.setting}>
              {setting}
            </AppText>
          </View>
        ))}
      </View>
      <Button label="Open phone settings" variant="secondary" onPress={() => void openPhoneSettings()} />
      {isSent ? (
        <Notice
          tone="info"
          message="Swipe the app away and lock the phone now. The test should come in about a minute. If it does not, one of the settings above is still wrong."
        />
      ) : null}
      {test.error ? <Notice tone="error" message={test.error} /> : null}
      <Button label="Send a test reminder" variant="secondary" loading={test.busy} onPress={() => void test.run()} />
      <AppText variant="small" color={colors.textMuted}>
        A phone that is switched off at the reminder time skips the reminder. If the event is still ahead, the next one
        comes a day later.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: spacing.sm },
  setting: { flex: 1 },
});
