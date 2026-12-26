import { formatDay } from '@/domain/dates';
import type { EventDetails } from '@/features/events/domain/event';
import { formatTimeRange } from '@/features/events/domain/schedule';

// WhatsApp shows *text* as bold, so an asterisk in a name would end the bold part early.
const bold = (text: string) => `*${text.replaceAll('*', '')}*`;

/**
 * The text for the company's WhatsApp group. The client's phone number and the internal notes are left out on purpose:
 * a group keeps every message for everyone in it, including people who have left the company by then.
 */
export function eventMessage(event: EventDetails, companyName: string): string {
  const facts = [
    ['Category', event.category],
    ['Date', formatDay(event.eventDate)],
    ['Time', formatTimeRange(event)],
    ['Venue', event.venue],
    ['Location', event.location],
    ['Client', event.clientName],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => `${label}: ${value}`);

  return [bold(`Event confirmed: ${event.name}`), facts.join('\n'), event.description, companyName]
    .filter(Boolean)
    .join('\n\n');
}
