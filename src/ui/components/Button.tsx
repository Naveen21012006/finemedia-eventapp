import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { colors, minTouchTarget, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerOutline';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Shows a spinner and blocks further presses while work is in progress. */
  loading?: boolean;
}

const variants: Record<ButtonVariant, { base: string; pressed: string; text: string; border: string }> = {
  primary: { base: colors.primary, pressed: colors.primaryPressed, text: colors.onPrimary, border: colors.primary },
  secondary: { base: colors.surface, pressed: colors.background, text: colors.primary, border: colors.border },
  danger: { base: colors.danger, pressed: colors.dangerPressed, text: colors.onDanger, border: colors.danger },
  dangerOutline: { base: colors.surface, pressed: colors.background, text: colors.danger, border: colors.border },
};

export function Button({ label, onPress, variant = 'primary', disabled = false, loading = false }: ButtonProps) {
  const palette = variants[variant];
  const blocked = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? palette.pressed : palette.base, borderColor: palette.border },
        disabled && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <AppText variant="label" color={palette.text} style={styles.label}>
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  label: { textAlign: 'center' },
  disabled: { opacity: 0.5 },
});
