import { Tabs, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatDay, relativeDay } from '@/domain/dates';
import { EventCard } from '@/features/events/components/EventCard';
import { NewEventButton } from '@/features/events/components/NewEventButton';
import type { AppEvent } from '@/features/events/domain/event';
import { AppText, Button, Card, colors, IconButton, Screen, Segmented, spacing } from '@/ui';

import { MonthGrid } from '../components/MonthGrid';
import { useCalendar } from '../state/useCalendar';

const VIEWS = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
] as const;

export function CalendarScreen() {
  const calendar = useCalendar();
  const { view, date, today, days, eventsByDay } = calendar;
  // Month and day views list one date. The week lists all of its days.
  const listed = view === 'week' ? days : [date];
  // A new event starts with the day on show. The week shows seven, and today is only where the calendar begins.
  const dateForNew = view !== 'week' && date > today ? date : undefined;

  return (
    <Screen>
      <Tabs.Screen options={{ headerRight: () => <NewEventButton date={dateForNew} /> }} />
      <Segmented label="Calendar view" value={view} options={VIEWS} onChange={calendar.setView} />

      <View style={styles.navigation}>
        <IconButton icon="back" label={`Previous ${view}`} onPress={() => calendar.move(-1)} />
        <AppText variant="heading" accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>
          {calendar.title}
        </AppText>
        <IconButton icon="forward" label={`Next ${view}`} onPress={() => calendar.move(1)} />
      </View>

      {view === 'month' ? (
        <Card>
          <MonthGrid days={days} date={date} today={today} eventsByDay={eventsByDay} onChoose={calendar.choose} />
        </Card>
      ) : null}
      {date !== today ? <Button label="Go to today" variant="secondary" onPress={calendar.goToToday} /> : null}

      {listed.map((day) => (
        <DayList
          key={day}
          heading={view === 'day' ? null : `${formatDay(day)} (${relativeDay(day, today).toLowerCase()})`}
          events={eventsByDay.get(day) ?? []}
        />
      ))}
    </Screen>
  );
}

interface DayListProps {
  /** Left out where the title of the page names the day already. */
  heading: string | null;
  events: AppEvent[];
}

function DayList({ heading, events }: DayListProps) {
  const router = useRouter();

  return (
    <View style={styles.day}>
      {heading ? (
        <AppText variant="label" accessibilityRole="header">
          {heading}
        </AppText>
      ) : null}
      {events.length === 0 ? <AppText color={colors.textMuted}>No events</AppText> : null}
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          showDate={false}
          onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center' },
  day: { gap: spacing.sm },
});
