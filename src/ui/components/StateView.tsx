import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

type StateViewProps =
  | { kind: 'empty'; title: string; message?: string }
  | { kind: 'error'; title?: string; message: string; onRetry?: () => void; retryLabel?: string };

/** Shared empty and error states, so every page handles them the same way. */
export function StateView(props: StateViewProps) {
  const isError = props.kind === 'error';
  return (
    <View style={styles.container} accessibilityLiveRegion={isError ? 'polite' : 'none'}>
      <AppText variant="heading" color={isError ? colors.danger : colors.text} style={styles.centered}>
        {props.title ?? 'Something went wrong'}
      </AppText>
      {props.message ? (
        <AppText color={colors.textMuted} style={styles.centered}>
          {props.message}
        </AppText>
      ) : null}
      {props.kind === 'error' && props.onRetry ? (
        <Button label={props.retryLabel ?? 'Try again'} variant="secondary" onPress={props.onRetry} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.md, padding: spacing.xl },
  centered: { textAlign: 'center' },
});
