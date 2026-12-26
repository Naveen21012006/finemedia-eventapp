import { StyleSheet, View } from 'react-native';

import type { EventStatus } from '@/domain/status';

import { radius, spacing, statusColors } from '../theme/tokens';
import { AppText } from './AppText';

const labels: Record<EventStatus, string> = {
  pending_confirmation: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
};

interface StatusBadgeProps {
  status: EventStatus;
  /** Lets screen readers read out a new status as soon as it changes. */
  live?: boolean;
}

/** Always shows the status as text, so it never depends on colour alone. */
export function StatusBadge({ status, live = false }: StatusBadgeProps) {
  const palette = statusColors[status];

  return (
    <View
      accessible
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      accessibilityLabel={`Status: ${labels[status]}`}
      style={[styles.badge, { backgroundColor: palette.background }]}
    >
      <View style={[styles.dot, { backgroundColor: palette.dot }]} />
      <AppText variant="label" color={palette.text}>
        {labels[status]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
