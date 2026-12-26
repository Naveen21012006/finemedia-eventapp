import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Dialog } from './Dialog';

/** Asks before a page with unsaved changes is left. The page shows `question` and calls `allow` after saving. */
export function useLeaveGuard(hasChanges: boolean) {
  const [isAllowed, setIsAllowed] = useState(false);
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const stopGuarding = usePreventRemove(hasChanges && !isAllowed, ({ repeat }) => setLeave(() => repeat));

  return {
    allow: () => {
      setIsAllowed(true);
      stopGuarding();
    },
    question: (
      <Dialog visible={leave !== null} title="Leave without saving?" onClose={() => setLeave(null)}>
        <AppText color={colors.textMuted}>What you have entered here will be lost.</AppText>
        <View style={{ gap: spacing.sm }}>
          <Button
            label="Leave without saving"
            variant="danger"
            onPress={() => {
              setIsAllowed(true);
              setLeave(null);
              leave?.();
            }}
          />
          <Button label="Keep editing" variant="secondary" onPress={() => setLeave(null)} />
        </View>
      </Dialog>
    ),
  };
}
