import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, maxContentWidth, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface DialogProps {
  visible: boolean;
  title: string;
  /** Called by the back button, by the cross, and by a tap outside. */
  onClose: () => void;
  children: ReactNode;
}

/** A panel at the bottom of the screen, within reach of the thumb. It scrolls when large text needs more room. */
export function Dialog({ visible, title, onClose, children }: DialogProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.window}>
        {/* Hidden from screen readers, which would otherwise start with it instead of the title. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessible={false}
          importantForAccessibility="no"
        />
        <View style={[styles.panel, { marginTop: insets.top + spacing.xl }]}>
          <View style={styles.top}>
            <AppText variant="heading" accessibilityRole="header" style={styles.title}>
              {title}
            </AppText>
            <IconButton icon="close" label="Close" color={colors.textMuted} onPress={onClose} />
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + spacing.xl }]}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.scrim },
  panel: {
    flexShrink: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: maxContentWidth,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingLeft: spacing.xl,
    paddingRight: spacing.sm,
  },
  title: { flex: 1 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  body: { gap: spacing.lg, paddingTop: spacing.sm, paddingHorizontal: spacing.xl },
});
