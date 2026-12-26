import { Pressable, StyleSheet, View } from 'react-native';

import { colors, minTouchTarget, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ListRowProps {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
}

/** A line that leads to another page. */
export function ListRow({ icon, title, detail, onPress }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name={icon} color={colors.accent} />
      <View style={styles.text}>
        <AppText>{title}</AppText>
        {detail ? (
          <AppText variant="caption" color={colors.textMuted}>
            {detail}
          </AppText>
        ) : null}
      </View>
      <Icon name="forward" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: minTouchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  text: { flex: 1 },
  pressed: { opacity: 0.6 },
});
