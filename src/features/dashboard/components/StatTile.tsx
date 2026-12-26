import { StyleSheet, View } from 'react-native';

import { AppText, colors, radius, spacing } from '@/ui';

interface StatTileProps {
  label: string;
  value: number;
  /** Marks the tile with the colour of a status. */
  dot?: string;
}

export function StatTile({ label, value, dot }: StatTileProps) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.tile}>
      <AppText variant="title">{value}</AppText>
      <View style={styles.label}>
        {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
        <AppText variant="small" color={colors.textMuted}>
          {label}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
