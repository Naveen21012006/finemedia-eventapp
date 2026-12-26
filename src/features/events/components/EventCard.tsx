import { StyleSheet, View } from 'react-native';

import { formatShortDay, relativeDay } from '@/domain/dates';
import { statusWords } from '@/domain/status';
import { useNow } from '@/services/clock';
import { AppText, Card, colors, spacing, StatusBadge } from '@/ui';

import { timeNote, type AppEvent } from '../domain/event';
import { formatTimeRange } from '../domain/schedule';

interface EventCardProps {
  event: AppEvent;
  onPress: () => void;
  /** Leave the date out where a heading already shows it. */
  showDate?: boolean;
}

/** One event in a list. */
export function EventCard({ event, onPress, showDate = true }: EventCardProps) {
  const now = useNow();
  const time = formatTimeRange(event);
  const day = `${formatShortDay(event.eventDate)} (${relativeDay(event.eventDate, now.date).toLowerCase()})`;
  const lines = [...(showDate ? [time] : []), event.venue, `Client: ${event.clientName}`].filter(Boolean);
  const note = timeNote(event, now);

  return (
    <Card
      onPress={onPress}
      label={[event.name, statusWords[event.status], showDate ? day : time, ...lines, note].filter(Boolean).join(', ')}
    >
      <View style={styles.top}>
        <AppText variant="label" color={colors.textMuted} style={styles.grow}>
          {showDate ? day : time}
        </AppText>
        <StatusBadge status={event.status} />
      </View>
      <View>
        <AppText variant="heading">{event.name}</AppText>
        {lines.map((line) => (
          <AppText key={line} variant="small" color={colors.textMuted}>
            {line}
          </AppText>
        ))}
      </View>
      {note ? (
        <AppText variant="caption" color={colors.textMuted}>
          {note}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  grow: { flex: 1 },
});
