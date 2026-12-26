import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { formatShortDay, weekdayName, type LocalDate } from '@/domain/dates';
import { EVENT_STATUSES, statusWords, type EventStatus } from '@/domain/status';
import type { AppEvent } from '@/features/events/domain/event';
import { AppText, colors, radius, spacing, statusColors } from '@/ui';

const MAX_MARKS = 3;

interface MonthGridProps {
  /** Full weeks, Monday to Sunday. */
  days: LocalDate[];
  /** The chosen date. Its month is the one on show. */
  date: LocalDate;
  today: LocalDate;
  eventsByDay: Map<LocalDate, AppEvent[]>;
  onChoose: (date: LocalDate) => void;
}

export function MonthGrid({ days, date, today, eventsByDay, onChoose }: MonthGridProps) {
  const weeks = Array.from({ length: days.length / 7 }, (_, week) => days.slice(week * 7, week * 7 + 7));

  return (
    <View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {days.slice(0, 7).map((day) => (
          <AppText key={day} variant="caption" color={colors.textMuted} style={styles.weekday}>
            {weekdayName(day)}
          </AppText>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={styles.week}>
          {week.map((day) => (
            <Day
              key={day}
              day={day}
              isChosen={day === date}
              isToday={day === today}
              isOutside={day.slice(0, 7) !== date.slice(0, 7)}
              events={eventsByDay.get(day) ?? []}
              onPress={() => onChoose(day)}
            />
          ))}
        </View>
      ))}
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        {EVENT_STATUSES.map((status) => (
          <View key={status} style={styles.entry}>
            <Mark status={status} color={statusColors[status].dot} />
            <AppText variant="caption" color={colors.textMuted}>
              {statusWords[status]}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Each status has a shape of its own, so it does not depend on colour alone. */
function Mark({ status, color, isFaint = false }: { status: EventStatus; color: string; isFaint?: boolean }) {
  return <View style={[styles.mark, shapes[status](color), isFaint && styles.faint]} />;
}

interface DayProps {
  day: LocalDate;
  isChosen: boolean;
  isToday: boolean;
  isOutside: boolean;
  events: AppEvent[];
  onPress: () => void;
}

function Day({ day, isChosen, isToday, isOutside, events, onPress }: DayProps) {
  const spoken = EVENT_STATUSES.map((status) => ({
    status,
    count: events.filter((event) => event.status === status).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => `${count} ${statusWords[status]}`)
    .join(', ');
  let color: string = isOutside ? colors.textMuted : colors.text;
  if (isToday) color = colors.accent;
  if (isChosen) color = colors.onPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${formatShortDay(day)}${isToday ? ', today' : ''}, ${spoken || 'no events'}`}
      accessibilityState={{ selected: isChosen }}
      onPress={onPress}
      style={({ pressed }) => [styles.day, isChosen && styles.chosen, pressed && !isChosen && styles.pressed]}
    >
      <AppText variant={isToday || isChosen ? 'label' : 'small'} color={color}>
        {Number(day.slice(8))}
      </AppText>
      <View style={styles.marks}>
        {events.slice(0, MAX_MARKS).map((event) => (
          <Mark
            key={event.id}
            status={event.status}
            color={isChosen ? colors.onPrimary : statusColors[event.status].dot}
            isFaint={isOutside}
          />
        ))}
        {events.length > MAX_MARKS ? (
          <AppText variant="caption" color={color} style={styles.more}>
            +
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const shapes: Record<EventStatus, (color: string) => ViewStyle> = {
  confirmed: (color) => ({ backgroundColor: color }),
  pending_confirmation: (color) => ({ borderWidth: 1.5, borderColor: color }),
  cancelled: (color) => ({ height: 2, borderRadius: 0, backgroundColor: color }),
};

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', paddingBottom: spacing.xs },
  day: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: radius.sm,
  },
  chosen: { backgroundColor: colors.primary },
  pressed: { backgroundColor: colors.accentSoft },
  marks: { height: 8, flexDirection: 'row', alignItems: 'center', gap: 3 },
  mark: { width: 7, height: 7, borderRadius: 4 },
  faint: { opacity: 0.4 },
  more: { fontSize: 10, lineHeight: 10 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, paddingTop: spacing.sm },
  entry: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
