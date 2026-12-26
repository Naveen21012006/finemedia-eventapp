import { useLocalSearchParams } from 'expo-router';

import { NewEventScreen } from '@/features/events/screens/NewEventScreen';

export default function NewEventRoute() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  return <NewEventScreen date={date} />;
}
