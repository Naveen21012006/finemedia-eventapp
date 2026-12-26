import { StyleSheet, View } from 'react-native';

import { EVENT_STATUSES, statusWords, type EventStatus } from '@/domain/status';
import { countOf } from '@/domain/text';
import { AppText, Card, colors, radius, spacing, statusColors } from '@/ui';

interface MonthCardProps {
  title: string;
  counts: Record<EventStatus, number>;
}

/** All events of a month by status. The bar repeats the numbers, which are always there as text. */
export function MonthCard({ title, counts }: MonthCardProps) {
  const total = EVENT_STATUSES.reduce((sum, status) => sum + counts[status], 0);

  return (
    <Card>
      <View style={styles.top}>
        <AppText variant="heading">{title}</AppText>
        <AppText color={colors.textMuted}>{countOf(total, 'event')}</AppText>
      </View>
      {total > 0 ? (
        <View style={styles.bar} importantForAccessibility="no-hide-descendants">
          {EVENT_STATUSES.filter((status) => counts[status] > 0).map((status) => (
            <View key={status} style={{ flex: counts[status], backgroundColor: statusColors[status].dot }} />
          ))}
        </View>
      ) : null}
      <View style={styles.legend}>
        {EVENT_STATUSES.map((status) => (
          <View key={status} style={styles.entry}>
            <View style={[styles.dot, { backgroundColor: statusColors[status].dot }]} />
            <AppText variant="small">{`${counts[status]} ${statusWords[status]}`}</AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  bar: { flexDirection: 'row', height: 8, gap: 2, borderRadius: radius.pill, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg, rowGap: spacing.xs },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
});
