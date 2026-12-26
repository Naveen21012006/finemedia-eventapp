export const EVENT_STATUSES = ['pending_confirmation', 'confirmed', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

/** For counts and labels within a sentence, such as "2 pending". */
export const statusWords: Record<EventStatus, string> = {
  pending_confirmation: 'pending',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
};
