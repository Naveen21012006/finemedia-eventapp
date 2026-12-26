import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { colors, spacing, typography } from '../theme/tokens';
import { Field, fieldStyles, type FieldProps } from './Field';

type InputProps = Pick<
  TextInputProps,
  'autoCapitalize' | 'autoCorrect' | 'keyboardType' | 'multiline' | 'onSubmitEditing' | 'placeholder'
>;

interface TextFieldProps extends FieldProps, InputProps {
  value: string;
  onChangeText: (text: string) => void;
}

export function TextField({ label, error, hint, optional, multiline, ...input }: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Field label={label} error={error} hint={hint} optional={optional}>
      <View style={[fieldStyles.box, focused && styles.focused, error ? fieldStyles.boxError : null]}>
        <TextInput
          {...input}
          multiline={multiline}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.accent}
          style={[styles.input, multiline && styles.multiline]}
        />
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  input: { ...typography.body, flex: 1, minWidth: 0, paddingVertical: spacing.md, color: colors.text },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  focused: { borderColor: colors.accent },
});
