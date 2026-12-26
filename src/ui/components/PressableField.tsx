import { Pressable, StyleSheet } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Field, fieldStyles, type FieldProps } from './Field';
import { Icon, type IconName } from './Icon';

interface PressableFieldProps extends FieldProps {
  /** The chosen value as text, or empty. */
  value: string;
  placeholder: string;
  icon: IconName;
  onPress: () => void;
}

/** A field that opens a picker instead of the keyboard. */
export function PressableField({ value, placeholder, icon, onPress, ...field }: PressableFieldProps) {
  return (
    <Field {...field}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={field.label}
        accessibilityValue={{ text: value || placeholder }}
        accessibilityHint={field.error}
        onPress={onPress}
        style={({ pressed }) => [
          fieldStyles.box,
          styles.row,
          field.error ? fieldStyles.boxError : null,
          pressed && styles.pressed,
        ]}
      >
        <AppText color={value ? colors.text : colors.textMuted} style={styles.value}>
          {value || placeholder}
        </AppText>
        <Icon name={icon} />
      </Pressable>
    </Field>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.sm },
  value: { flex: 1 },
  pressed: { backgroundColor: colors.background },
});
