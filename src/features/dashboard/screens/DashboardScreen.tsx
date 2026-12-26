import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatDay, formatMonth } from '@/domain/dates';
import { EventCard } from '@/features/events/components/EventCard';
import { useAllEvents } from '@/features/events/state/events';
import { ReminderNotice } from '@/features/reminders/components/ReminderNotice';
import { ReminderQuestion } from '@/features/reminders/components/ReminderQuestion';
import { useSettings } from '@/features/settings/state/settings';
import { useToday } from '@/services/clock';
import { AppText, Button, colors, Screen, spacing, StateView, statusColors } from '@/ui';

import { MonthCard } from '../components/MonthCard';
import { StatTile } from '../components/StatTile';
import { ToDo } from '../components/ToDo';
import { Welcome } from '../components/Welcome';
import { useDashboard } from '../state/useDashboard';

const SHOWN = 5;

export function DashboardScreen() {
  const { companyName } = useSettings();
  const today = useToday();
  const hasEvents = useAllEvents().length > 0;

  return (
    <Screen>
      <View>
        <AppText variant="title" accessibilityRole="header">
          {companyName || 'Event Manager'}
        </AppText>
        <AppText color={colors.textMuted}>{formatDay(today)}</AppText>
      </View>
      {hasEvents ? <Overview /> : <Welcome />}
    </Screen>
  );
}

function Overview() {
  const router = useRouter();
  const { today, next, stats, month } = useDashboard();

  return (
    <>
      <ReminderNotice />
      <ReminderQuestion />
      <ToDo />

      <View style={styles.tiles}>
        <StatTile label="Today" value={stats.today} />
        <StatTile label="Next 7 days" value={stats.nextSevenDays} />
        <StatTile label="Pending" value={stats.pending} dot={statusColors.pending_confirmation.dot} />
        <StatTile label="Confirmed" value={stats.confirmed} dot={statusColors.confirmed.dot} />
      </View>
      <MonthCard title={formatMonth(today)} counts={month} />

      <AppText variant="heading" accessibilityRole="header">
        Next events
      </AppText>
      {next.slice(0, SHOWN).map((event) => (
        <EventCard
          key={event.id}
          event={event}
          onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
        />
      ))}
      {next.length === 0 ? (
        <>
          <StateView kind="empty" title="No upcoming events" />
          <Button label="New event" onPress={() => router.push('/events/new')} />
        </>
      ) : null}
      <Button label="All events" variant="secondary" onPress={() => router.push('/events')} />
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
