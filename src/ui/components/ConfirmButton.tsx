import { useState } from 'react';
import { View } from 'react-native';

import type { Action } from '@/services/useAction';

import { colors, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Button, type ButtonVariant } from './Button';
import { Dialog } from './Dialog';
import { Notice } from './Notice';

interface ConfirmButtonProps {
  label: string;
  variant?: ButtonVariant;
  title: string;
  message: string;
  confirmLabel: string;
  action: Action<[]>;
  onDone?: () => void;
}

/** Asks before it acts. The question stays open when the action fails, together with the reason. */
export function ConfirmButton({
  label,
  variant = 'primary',
  title,
  message,
  confirmLabel,
  action,
  onDone,
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);

  const close = () => {
    if (!action.busy) setOpen(false);
  };
  const confirm = async () => {
    if (!(await action.run())) return;
    setOpen(false);
    onDone?.();
  };

  return (
    <>
      <Button
        label={label}
        variant={variant}
        onPress={() => {
          action.clearError();
          setOpen(true);
        }}
      />
      <Dialog visible={open} title={title} onClose={close}>
        <AppText color={colors.textMuted}>{message}</AppText>
        {action.error ? <Notice tone="error" message={action.error} /> : null}
        <View style={{ gap: spacing.sm }}>
          <Button
            label={confirmLabel}
            variant={variant === 'danger' || variant === 'dangerOutline' ? 'danger' : 'primary'}
            loading={action.busy}
            onPress={() => void confirm()}
          />
          <Button label="Go back" variant="secondary" disabled={action.busy} onPress={close} />
        </View>
      </Dialog>
    </>
  );
}
