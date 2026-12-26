import { useRouter } from 'expo-router';
import { useState } from 'react';

import { formatMonth } from '@/domain/dates';
import { useNow } from '@/services/clock';
import { ListScreen, Segmented, StateView, TextField, type ListSection } from '@/ui';

import { EventCard } from '../components/EventCard';
import { matchesSearch, type AppEvent } from '../domain/event';
import { byStart, hasPassed } from '../domain/schedule';
import { useAllEvents } from '../state/events';

const PERIODS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
] as const;

function byMonth(events: AppEvent[]): ListSection<AppEvent>[] {
  const sections: ListSection<AppEvent>[] = [];
  for (const event of events) {
    const title = formatMonth(event.eventDate);
    const last = sections.at(-1);
    if (last?.title === title) last.data.push(event);
    else sections.push({ title, data: [event] });
  }
  return sections;
}

export function EventListScreen() {
  const router = useRouter();
  const now = useNow();
  const events = useAllEvents();
  const [period, setPeriod] = useState<'upcoming' | 'past'>('upcoming');
  const [search, setSearch] = useState('');
  const isPast = period === 'past';

  const found = events
    .filter((event) => hasPassed(event, now) === isPast && matchesSearch(event, search))
    .sort(isPast ? (a, b) => byStart(b, a) : byStart);

  return (
    <ListScreen
      sections={byMonth(found)}
      keyOf={(event) => event.id}
      renderItem={(event) => (
        <EventCard event={event} onPress={() => router.push({ pathname: '/events/[id]', params: { id: event.id } })} />
      )}
      header={
        <>
          <Segmented label="Period" value={period} options={PERIODS} onChange={setPeriod} />
          <TextField
            label="Search"
            placeholder="Name, client, venue or category"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </>
      }
      empty={
        search.trim() ? (
          <StateView
            kind="empty"
            title="Nothing found"
            message={`Try another word, or look under “${isPast ? 'Upcoming' : 'Past'}”.`}
          />
        ) : (
          <StateView kind="empty" title={isPast ? 'No past events' : 'No upcoming events'} />
        )
      }
    />
  );
}
