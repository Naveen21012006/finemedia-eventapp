import type { AppEvent } from '@/features/events/domain/event';
import { byStart, isExpired } from '@/features/events/domain/schedule';
import { useAllEvents } from '@/features/events/state/events';
import { useNow } from '@/services/clock';

interface Confirmations {
  /** Still ahead or running, the next one first. */
  waiting: AppEvent[];
  /** Over without an answer, the latest first. */
  expired: AppEvent[];
}

/** Everything that needs an answer. It comes straight from the events, so it is complete even if no reminder came. */
export function useConfirmations(): Confirmations {
  const now = useNow();
  const pending = useAllEvents()
    .filter((event) => event.status === 'pending_confirmation')
    .sort(byStart);
  return {
    waiting: pending.filter((event) => !isExpired(event, now)),
    expired: pending.filter((event) => isExpired(event, now)).reverse(),
  };
}
