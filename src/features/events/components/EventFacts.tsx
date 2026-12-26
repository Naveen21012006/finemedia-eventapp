import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { formatDay, relativeDay } from '@/domain/dates';
import { useNow } from '@/services/clock';
import { AppText, Card, colors, Icon, spacing, StatusBadge, type IconName } from '@/ui';

import { callLink, timeNote, type AppEvent } from '../domain/event';
import { formatTimeRange } from '../domain/schedule';

export function EventFacts({ event }: { event: AppEvent }) {
  const now = useNow();
  const note = timeNote(event, now);

  return (
    <>
      <Card>
        <StatusBadge status={event.status} live />
        <View>
          <AppText variant="title" accessibilityRole="header">
            {event.name}
          </AppText>
          {note ? <AppText color={colors.textMuted}>{note}</AppText> : null}
        </View>
        <Fact
          icon="calendar"
          label="Date"
          value={`${formatDay(event.eventDate)} (${relativeDay(event.eventDate, now.date).toLowerCase()})`}
        />
        <Fact icon="clock" label="Time" value={formatTimeRange(event)} />
        <Fact icon="category" label="Category" value={event.category} />
      </Card>
      <Card>
        <Fact icon="company" label="Venue" value={event.venue} />
        <Fact
          icon="place"
          label="Location"
          value={event.location}
          link={mapLink(event.location)}
          action="Open the map"
        />
        <Fact icon="person" label="Client" value={event.clientName} />
        <Fact icon="phone" label="Contact number" value={event.contactNumber} link={callLink(event)} action="Call" />
        <Fact icon="text" label="Description" value={event.description} />
      </Card>
    </>
  );
}

function mapLink(location: string): string {
  const url = /https?:\/\/\S+/.exec(location)?.[0];
  return url ?? `geo:0,0?q=${encodeURIComponent(location)}`;
}

interface FactProps {
  icon: IconName;
  label: string;
  value: string;
  link?: string | null;
  action?: string;
}

function Fact({ icon, label, value, link, action }: FactProps) {
  if (!value) return null;
  const content = (
    <>
      <Icon name={icon} />
      <View style={styles.text}>
        <AppText variant="caption" color={colors.textMuted}>
          {label}
        </AppText>
        <AppText color={link ? colors.accent : colors.text}>{value}</AppText>
      </View>
    </>
  );
  if (!link) {
    return (
      <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint={action}
      // A phone without a map or phone app has nothing to open, and the text stays readable.
      onPress={() => void Linking.openURL(link).catch(() => undefined)}
      style={styles.row}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md, minHeight: 44 },
  text: { flex: 1 },
});
