import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, minTouchTarget, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

export interface FieldProps {
  label: string;
  /** Says what is wrong. Shown in red below the field. */
  error?: string;
  /** Explains the field. An error takes its place. */
  hint?: string;
  optional?: boolean;
}

/** Label above, message below: the frame that every form field shares. */
export function Field({ label, error, hint, optional = false, children }: FieldProps & { children: ReactNode }) {
  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <AppText variant="label">{label}</AppText>
        {optional ? (
          <AppText variant="caption" color={colors.textMuted}>
            Optional
          </AppText>
        ) : null}
      </View>
      {children}
      {error ? (
        <AppText variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.textMuted}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: minTouchTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
  },
  boxError: { borderColor: colors.danger },
});

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
