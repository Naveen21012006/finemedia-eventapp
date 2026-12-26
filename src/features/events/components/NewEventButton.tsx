import { useRouter } from 'expo-router';

import type { LocalDate } from '@/domain/dates';
import { colors, IconButton } from '@/ui';

/** For the page header. */
export function NewEventButton({ date }: { date?: LocalDate }) {
  const router = useRouter();
  return (
    <IconButton
      icon="add"
      label="New event"
      color={colors.onPrimary}
      onPress={() => router.push({ pathname: '/events/new', params: date ? { date } : {} })}
    />
  );
}
