import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, minTouchTarget, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Dialog } from './Dialog';
import type { FieldProps } from './Field';
import { Icon } from './Icon';
import { PressableField } from './PressableField';

export interface Option<T> {
  value: T;
  label: string;
}

interface SelectFieldProps<T> extends FieldProps {
  value: T | undefined;
  options: Option<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
}

/** Shows the choices in a list that opens from the bottom. */
export function SelectField<T extends string | number>({
  value,
  options,
  onChange,
  placeholder = 'Choose',
  ...field
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((option) => option.value === value);

  return (
    <>
      <PressableField
        {...field}
        value={chosen?.label ?? ''}
        placeholder={placeholder}
        icon="expand"
        onPress={() => setOpen(true)}
      />
      <Dialog visible={open} title={field.label} onClose={() => setOpen(false)}>
        <View>
          {options.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: option === chosen }}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <AppText style={styles.label}>{option.label}</AppText>
              {option === chosen ? <Icon name="check" color={colors.accent} /> : null}
            </Pressable>
          ))}
        </View>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  option: { minHeight: minTouchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { flex: 1 },
  pressed: { backgroundColor: colors.background },
});
